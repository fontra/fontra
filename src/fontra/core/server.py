from __future__ import annotations

import errno
import json
import logging
import pathlib
import socket
import sys
import traceback
from dataclasses import dataclass
from datetime import datetime, timezone
from functools import partial
from importlib import resources
from importlib.metadata import entry_points
from importlib.resources.abc import Traversable
from typing import Any, Optional

from aiohttp import WSCloseCode, web

from .protocols import ProjectManager
from .remote import RemoteObjectConnection, RemoteObjectConnectionException
from .serverutils import apiFunctions
from .subprocess import shutdownProcessPool

logger = logging.getLogger(__name__)


# mimetypes.guess_type() is unreliable as it depends on system configuration
mimeTypes = {
    "css": "text/css",
    "csv": "text/csv",
    "html": "text/html",
    "ico": "image/x-icon",
    "js": "application/javascript",
    "json": "application/json",
    "svg": "image/svg+xml",
    "txt": "text/plain",
    "woff2": "font/woff2",
    "wasm": "application/wasm",
}


@dataclass(kw_only=True)
class FontraServer:
    host: str
    httpPort: int
    projectManager: ProjectManager
    launchWebBrowser: bool = False
    versionToken: Optional[str] = None
    cookieMaxAge: int = 7 * 24 * 60 * 60
    allowedFileExtensions: frozenset[str] = frozenset(mimeTypes.keys())
    contentRoot: pathlib.Path | None = None
    pluginsDirectory: pathlib.Path | None = None

    def setup(self) -> None:
        self.startupTime = datetime.now(timezone.utc).replace(microsecond=0)
        self.httpApp = web.Application()
        self.projectManager.setupWebRoutes(self)
        routes = []
        routes.append(web.get("/", self.rootDocumentHandler))
        routes.append(web.get("/websocket", self.websocketHandler))
        routes.append(web.get("/projectlist", self.projectListHandler))
        routes.append(web.get("/serverinfo", self.serverInfoHandler))
        routes.append(web.get("/plugininfo", self.pluginInfoHandler))
        routes.append(web.post("/api/{function:.*}", self.webAPIHandler))

        for ep in entry_points(group="fontra.webcontent"):
            routes.append(
                web.get(
                    f"/{ep.name}/{{path:.*}}",
                    partial(
                        self.staticContentHandler,
                        contentRoot=getPackageResourcePath(ep.value),
                        pathPrefix=f"/{ep.name}",
                    ),
                )
            )

        if self.pluginsDirectory is not None:
            routes.append(
                web.get(
                    "/plugins/{path:.*}",
                    partial(
                        self.staticContentHandler,
                        contentRoot=self.pluginsDirectory.resolve(),
                        pathPrefix="/plugins",
                    ),
                )
            )

        contentRoot = (
            (
                self.projectManager.getContentRoot()
                if hasattr(self.projectManager, "getContentRoot")
                else getPackageResourcePath("fontra.client")
            )
            if self.contentRoot is None
            else self.contentRoot.resolve()
        )

        routes.append(
            web.get(
                "/{path:.*}",
                partial(self.staticContentHandler, contentRoot=contentRoot),
            )
        )

        self.httpApp.add_routes(routes)

        if self.launchWebBrowser:
            self.httpApp.on_startup.append(self.launchWebBrowserCallback)
        self.httpApp.on_shutdown.append(self.closeActiveWebsockets)
        self.httpApp.on_shutdown.append(self.closeProjectManager)
        self.httpApp.on_shutdown.append(self.shutdownProcessPool)
        self._activeWebsockets: set = set()

    def run(self, showLaunchBanner: bool = True) -> None:
        host = self.host
        httpPort = self.httpPort
        if showLaunchBanner:
            navigating = "Navigating to:" if self.launchWebBrowser else "Navigate to:  "
            pad = " " * (22 - len(str(httpPort)) - len(host))
            print("+---------------------------------------------------+")
            print("|                                                   |")
            print("|      Fontra!                                      |")
            print("|                                                   |")
            print(f"|      {navigating}                               |")
            print(f"|      http://{host}:{httpPort}/{pad}              |")
            print("|                                                   |")
            print("+---------------------------------------------------+")
        web.run_app(self.httpApp, host=host, port=httpPort)

    async def launchWebBrowserCallback(self, httpApp: web.Application) -> None:
        import asyncio
        import webbrowser

        # Create async task with a delay, so the aiohttp startup won't
        # wait for this, and gets a chance to fail before the browser
        # is launched.

        async def _launcher():
            await asyncio.sleep(0.1)
            webbrowser.open(f"http://{self.host}:{self.httpPort}/")

        asyncio.create_task(_launcher())

    async def closeActiveWebsockets(self, httpApp: web.Application) -> None:
        for websocket in list(self._activeWebsockets):
            await websocket.close(
                code=WSCloseCode.GOING_AWAY, message="Server shutdown"
            )

    async def closeProjectManager(self, httpApp: web.Application) -> None:
        await self.projectManager.aclose()

    async def shutdownProcessPool(self, httpApp: web.Application) -> None:
        shutdownProcessPool()

    async def websocketHandler(self, request: web.Request) -> web.WebSocketResponse:
        projectIdentifier = request.query.get("project")
        if projectIdentifier is None:
            raise web.HTTPNotFound()

        readOnly = request.query.get("read-only", "").lower() == "true"

        remote = request.headers.get("X-FORWARDED-FOR", request.remote)
        logger.info(f"incoming connection from {remote} for {projectIdentifier!r}")

        token = await self.projectManager.authorize(request) or ""

        websocket = web.WebSocketResponse(heartbeat=55, max_msg_size=0x2000000)
        await websocket.prepare(request)
        self._activeWebsockets.add(websocket)
        try:
            subject = await self.getSubject(
                websocket, projectIdentifier, token, readOnly
            )
        except RemoteObjectConnectionException as e:
            logger.info("refused websocket request: %s", e)
            await websocket.close()
        except Exception as e:
            logger.error("error while handling incoming websocket messages: %r", e)
            traceback.print_exc()
            await websocket.send_json({"initialization-error": repr(e)})
            await websocket.close()
        else:
            connection = RemoteObjectConnection(
                websocket,
                projectIdentifier,
                subject,
                True,
                authorizationToken=token,
            )
            async with subject.useConnection(connection):
                await connection.handleConnection()
        finally:
            self._activeWebsockets.discard(websocket)

        return websocket

    async def getSubject(
        self,
        websocket: web.WebSocketResponse,
        projectIdentifier: str,
        token: str,
        readOnly: bool = False,
    ) -> Any:
        subject = await self.projectManager.getRemoteSubject(
            projectIdentifier, token, readOnly
        )
        if subject is None:
            raise RemoteObjectConnectionException("unauthorized")
        return subject

    async def projectListHandler(self, request: web.Request) -> web.Response:
        authToken = await self.projectManager.authorize(request)
        if not authToken:
            raise web.HTTPUnauthorized()
        projectList = await self.projectManager.getProjectList(authToken)
        return web.Response(
            text=json.dumps(projectList), content_type="application/json"
        )

    async def serverInfoHandler(self, request: web.Request) -> web.Response:
        from .. import __version__ as fontraVersion

        authToken = await self.projectManager.authorize(request)
        if not authToken:
            raise web.HTTPUnauthorized()

        isFreeThreaded = hasattr(sys, "_is_gil_enabled") and not sys._is_gil_enabled()
        info = sys.version_info

        pythonVersion = f"{info.major}.{info.minor}.{info.micro}" + (
            " free-threading" if isFreeThreaded else ""
        )

        if info.releaselevel != "final":
            pythonVersion += info.releaselevel

        serverInfo = {
            "Fontra version": fontraVersion,
            "Python version": pythonVersion,
            "Startup time": self.startupTime.isoformat(),
            "View plugins": ", ".join(
                ep.name for ep in entry_points(group="fontra.views")
            ),
            "Project manager": self.projectManager.__class__.__name__,
        }

        filesystemBackends = "\n".join(
            f".{ep.name} ({ep.value})"
            for ep in sorted(entry_points(group="fontra.filesystem.backends"))
        )
        if filesystemBackends:
            serverInfo["Filesystem backends"] = filesystemBackends

        extensions = sorted(getattr(self.projectManager, "extensions", ()))
        if extensions:
            serverInfo["Supported file extensions"] = ", ".join(extensions)

        return web.Response(
            text=json.dumps(serverInfo), content_type="application/json"
        )

    async def pluginInfoHandler(self, request: web.Request) -> web.Response:
        plugins = []

        if self.pluginsDirectory is not None:
            pluginsDirectory = self.pluginsDirectory.resolve()
            for p in pluginsDirectory.glob("*/plugin.json"):
                pluginDirName = p.parent.parts[-1]
                try:
                    pluginInfo = json.loads(p.read_text(encoding="utf-8"))
                except json.JSONDecodeError as e:
                    logger.error(
                        f"error while reading plugin info for {pluginDirName}: {e!r}",
                    )
                    continue

                plugins.append(
                    {"address": f"/plugins/{pluginDirName}", "info": pluginInfo}
                )

        return web.Response(
            text=json.dumps({"plugins": plugins}), content_type="application/json"
        )

    async def webAPIHandler(self, request: web.Request) -> web.Response:
        authToken = await self.projectManager.authorize(request)
        if not authToken:
            raise web.HTTPUnauthorized()

        functionName = request.match_info["function"]
        function = apiFunctions.get(functionName)
        if function is None:
            raise web.HTTPNotFound()
        kwargs = await request.json()
        try:
            returnValue = function(**kwargs)
        except Exception as e:
            traceback.print_exc()
            result = {"error": repr(e)}
        else:
            result = {"returnValue": returnValue}
        return web.Response(text=json.dumps(result), content_type="application/json")

    async def staticContentHandler(
        self, request: web.Request, *, contentRoot: Traversable, pathPrefix: str = ""
    ) -> web.Response:
        path = request.path
        if pathPrefix and path.startswith(pathPrefix):
            path = path[len(pathPrefix) :]

        ifModSince = request.if_modified_since
        if ifModSince is not None and ifModSince >= self.startupTime:
            raise web.HTTPNotModified()

        parts = path.split("/")
        if ".." in parts:
            raise web.HTTPNotFound()

        resourcePath = contentRoot.joinpath(*parts)
        if isinstance(resourcePath, pathlib.Path) and isinstance(
            contentRoot, pathlib.Path
        ):
            resourcePath = resourcePath.resolve()
            if not resourcePath.is_relative_to(contentRoot):
                raise web.HTTPNotFound()

        try:
            data = resourcePath.read_bytes()
        except (FileNotFoundError, IsADirectoryError, ModuleNotFoundError):
            raise web.HTTPNotFound()

        resourceName = resourcePath.name
        ext = resourceName.rsplit(".", 1)[-1].lower()
        if ext not in self.allowedFileExtensions:
            raise web.HTTPNotFound()
        contentType = mimeTypes.get(resourceName.rsplit(".")[-1], "")
        response = web.Response(body=data, content_type=contentType)
        response.last_modified = self.startupTime
        return response

    async def notFoundHandler(self, request: web.Request) -> web.Response:
        return web.HTTPNotFound()

    async def rootDocumentHandler(self, request: web.Request) -> web.Response:
        response = await self.projectManager.rootDocumentHandler(request)
        return response


def getPackageResourcePath(packageName: str) -> Traversable:
    rootPart, *children = packageName.split(".")
    path = resources.files(rootPart).joinpath(*children)
    # Resolve the path if possible, so later containment checks can
    # work consistently, even if the original path is a symlink.
    return path.resolve() if isinstance(path, pathlib.Path) else path


def splitVersionToken(fileName: str) -> tuple[str, str | None]:
    parts = fileName.rsplit(".", 2)
    if len(parts) == 3:
        fileName, versionToken, ext = parts
        return f"{fileName}.{ext}", versionToken
    return fileName, None


def findFreeTCPPort(startPort: int = 8000, host: str = "localhost") -> int:
    port = startPort
    while True:
        tcp = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        try:
            tcp.bind((host, port))
        except OSError as e:
            if e.errno != errno.EADDRINUSE:
                raise
            port += 1
        else:
            break
        finally:
            tcp.close()
    return port

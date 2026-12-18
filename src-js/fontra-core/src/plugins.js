import {
  applicationSettings,
  applicationSettingsController,
} from "./application-settings.js";
import { fetchJSON } from "./utils.ts";

function upconvertLegacyPlugins() {
  if (!applicationSettings.plugins?.length) {
    const legacyPlugins = localStorage.getItem("fontra.pluginsplugins");

    if (legacyPlugins) {
      applicationSettings.plugins = JSON.parse(legacyPlugins);
      localStorage.removeItem("fontra.pluginsplugins");
    }
  }

  applicationSettings.plugins = applicationSettings.plugins.map((plugin) => {
    if (!plugin.entryPoints && plugin.address) {
      plugin = { ...plugin };
      plugin.types = ["editor"];
    }
    return plugin;
  });
}

upconvertLegacyPlugins();

const importTimeStamp = Date.now(); /* for cache busting */

async function fetchPluginInfo(pluginPath) {
  const url = `${pluginPath}/plugin.json?t=${importTimeStamp}`;

  let response;

  try {
    response = await fetch(url);
  } catch (e) {
    return { error: "plugin-manager.warning.fetching-error" };
  }

  if (response.status === 404) {
    return { error: "plugin-manager.warning.not-found" };
  }

  const pluginInfo = await response.json();

  // Upconvert plugin meta data
  if (!pluginInfo["entry-points"]) {
    pluginInfo["entry-points"] = [
      {
        type: "editor",
        script: pluginInfo.init,
        function: pluginInfo.function,
      },
    ];

    delete pluginInfo.init;
    delete pluginInfo.function;
  }

  return { pluginInfo };
}

export async function loadPlugins(pluginType, pluginOwner, internals) {
  const serverInfo = await fetchJSON("/serverinfo");
  const fontraVersion = normalizeFontraVersion(serverInfo["Fontra version"]);

  for (const { address, types } of applicationSettings.plugins) {
    if (!types.includes(pluginType)) {
      continue;
    }

    const pluginPath = parsePluginBasePath(address);

    const { pluginInfo, error } = await fetchPluginInfo(pluginPath);
    if (error) {
      console.error(`Skipping plugin "${address}": ${error}`);
      continue;
    }

    if (pluginInfo["minimum-fontra-version"]) {
      const minimumFontraVersion = normalizeFontraVersion(
        pluginInfo["minimum-fontra-version"]
      );
      if (fontraVersion < minimumFontraVersion) {
        console.error(
          `Plugin "${pluginInfo.name || address}" requires Fontra ${
            pluginInfo["minimum-fontra-version"] // Original min version, not normalized
          } or up`
        );
        continue;
      }
    }

    const entryPoint = pluginInfo["entry-points"].find(
      ({ type }) => type === pluginType
    );
    if (!entryPoint) {
      console.error(
        `Skipping plugin "${
          pluginInfo.name || address
        }": no entry point found for ${pluginType}`
      );
      continue;
    }
    const initScript = entryPoint.script;
    const functionName = entryPoint.function;
    let module;

    try {
      // webpackIgnore: keep this a real dynamic import at runtime; the plug-in
      // lives outside the bundle (a URL or a server path), webpack must not
      // try to resolve it at build time.
      module = await import(
        /* webpackIgnore: true */ `${pluginPath}/${initScript}?t=${importTimeStamp}`
      );
    } catch (e) {
      console.error("Module didn't load");
      console.log(e);
      continue;
    }

    try {
      module[functionName](pluginOwner, pluginPath, internals);
    } catch (e) {
      console.error(
        `Error occured when running (${pluginInfo.name || address}) plugin.`
      );
      console.log(e);
      continue;
    }
  }
}

export async function validatePlugin(pluginPath) {
  if (
    applicationSettings.plugins.some(
      ({ address }) => parsePluginBasePath(address) === pluginPath
    )
  ) {
    return { error: "plugin-manager.warning.plugin-exists" };
  }

  return await fetchPluginInfo(pluginPath);
}

export function parsePluginBasePath(address, version = "latest") {
  let baseURL;

  if (hasScheme(address) || address.startsWith("/")) {
    baseURL = address.endsWith("/") ? address.slice(0, -1) : address;
  } else {
    baseURL = `https://cdn.jsdelivr.net/gh/${address}@${version}`;
  }

  return baseURL;
}

function hasScheme(url) {
  return /^[a-z][a-z\d+.-]*:\/\//i.test(url);
}

function normalizeFontraVersion(versionString) {
  let [year, month, patch, dev] = versionString.split(".");
  month = month.padStart(2, "0");
  patch = patch.padStart(4, "0");
  dev = dev ? `.${dev}` : "";

  return `${year}.${month}.${patch}${dev}`;
}

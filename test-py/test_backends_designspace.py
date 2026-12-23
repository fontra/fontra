import pathlib
import shutil
import uuid
from contextlib import aclosing
from copy import deepcopy
from dataclasses import asdict, replace

import pytest
from fontTools.designspaceLib import DesignSpaceDocument
from fontTools.misc import plistlib
from fontTools.ufoLib import UFOLibError, UFOReaderWriter

from fontra.backends import getFileSystemBackend, newFileSystemBackend
from fontra.backends.copy import copyFont
from fontra.backends.designspace import (
    DesignspaceBackend,
    UFOBackend,
    UFOFontInfo,
    UFOLayer,
    convertImageData,
)
from fontra.backends.null import NullBackend
from fontra.core.classes import (
    Anchor,
    Axes,
    BackgroundImage,
    ConditionalSubstitutions,
    CrossAxisMapping,
    FontAxis,
    FontInfo,
    FontSource,
    GlyphAxis,
    GlyphSource,
    Guideline,
    ImageType,
    Layer,
    LineMetric,
    OpenTypeFeatures,
    StaticGlyph,
    SubstitutionCondition,
    SubstitutionConditionSet,
    SubstitutionRule,
    unstructure,
)

dataDir = pathlib.Path(__file__).resolve().parent / "data"


def getTestFont():
    return DesignspaceBackend.fromPath(
        dataDir / "mutatorsans" / "MutatorSans.designspace"
    )


@pytest.fixture
def testFont():
    return getTestFont()


def getFontSingleUFO():
    return UFOBackend.fromPath(dataDir / "mutatorsans" / "MutatorSansLightWide.ufo")


@pytest.fixture
def testFontSingleUFO():
    return getFontSingleUFO()


@pytest.fixture
def writableTestFont(tmpdir):
    mutatorPath = dataDir / "mutatorsans"
    for sourcePath in mutatorPath.iterdir():
        if sourcePath.suffix not in {".designspace", ".ufo", ".fea"}:
            continue
        destPath = tmpdir / sourcePath.name
        if sourcePath.is_dir():
            shutil.copytree(sourcePath, destPath)
        else:
            shutil.copy(sourcePath, destPath)
    return DesignspaceBackend.fromPath(tmpdir / "MutatorSans.designspace")


@pytest.fixture
def rtlTestFont():
    return UFOBackend.fromPath(
        dataDir / "right-to-left-kerning-ufo" / "right-to-left-kerning.ufo"
    )


@pytest.fixture
def writableRTLTestFont(tmpdir):
    sourcePath = dataDir / "right-to-left-kerning-ufo" / "right-to-left-kerning.ufo"
    destPath = tmpdir / sourcePath.name
    shutil.copytree(sourcePath, destPath)
    return UFOBackend.fromPath(destPath)


@pytest.fixture
def writableTestFontSingleUFO(tmpdir):
    sourcePath = dataDir / "mutatorsans" / "MutatorSansLightCondensed.ufo"
    destPath = tmpdir / sourcePath.name
    shutil.copytree(sourcePath, destPath)
    return UFOBackend.fromPath(destPath)


def readGLIFData(glyphName, ufoLayers: list[UFOLayer]) -> dict[str, str]:
    glyphSets = {layer.fontraLayerName: layer.glyphSetReader for layer in ufoLayers}
    return {
        layerName: glyphSet.getGLIF(glyphName).decode("utf-8").replace("\r\n", "\n")
        for layerName, glyphSet in glyphSets.items()
        if glyphName in glyphSet
    }


@pytest.mark.parametrize(
    "glyphName", ["A", "B", "C", "Q", "R.alt", "varcotest1", "varcotest2"]
)
async def test_roundTripGlyph(writableTestFont, glyphName):
    existingData = readGLIFData(glyphName, writableTestFont.ufoLayers)
    glyphMap = await writableTestFont.getGlyphMap()
    glyph = await writableTestFont.getGlyph(glyphName)

    await writableTestFont.putGlyph(glyphName, glyph, glyphMap[glyphName])

    newData = readGLIFData(glyphName, writableTestFont.ufoLayers)
    for layerName in existingData:
        assert existingData[layerName] == newData[layerName], layerName
    assert existingData == newData  # just in case the keys differ


async def test_styleName_familyName_designspace(writableTestFont):
    async with aclosing(writableTestFont):
        info = await writableTestFont.getFontInfo()
        assert info.familyName == "MutatorMathTest"

        sources = await writableTestFont.getSources()
        for source in sources.values():
            source.name = source.name + " Testing"

        info.familyName = "New Family Name"
        await writableTestFont.putFontInfo(info)
        await writableTestFont.putSources(sources)

    for dsSource in writableTestFont.dsDoc.sources:
        reader = UFOReaderWriter(dsSource.path)
        ufoInfo = UFOFontInfo()
        reader.readInfo(ufoInfo)

        assert ufoInfo.familyName == "New Family Name"
        assert ufoInfo.styleName.endswith(" Testing")

    reopenedFont = getFileSystemBackend(writableTestFont.path)
    reopenedSources = await reopenedFont.getSources()
    assert reopenedSources == sources


@pytest.mark.parametrize("glyphName", ["A"])
async def test_roundTripGlyphSingleUFO(writableTestFontSingleUFO, glyphName):
    existingData = readGLIFData(glyphName, writableTestFontSingleUFO.ufoLayers)
    glyphMap = await writableTestFontSingleUFO.getGlyphMap()
    glyph = await writableTestFontSingleUFO.getGlyph(glyphName)

    await writableTestFontSingleUFO.putGlyph(glyphName, glyph, glyphMap[glyphName])

    newData = readGLIFData(glyphName, writableTestFontSingleUFO.ufoLayers)
    for layerName in existingData:
        assert existingData[layerName] == newData[layerName], layerName
    assert existingData == newData  # just in case the keys differ


async def test_getCustomDataSingleUFO(testFontSingleUFO):
    customData = await testFontSingleUFO.getCustomData()
    assert 14 == len(customData)


async def test_putCustomDataSingleUFO(writableTestFontSingleUFO):
    customData = await writableTestFontSingleUFO.getCustomData()
    assert 16 == len(customData)
    customData["testing"] = 12
    await writableTestFontSingleUFO.putCustomData(customData)
    customData = await writableTestFontSingleUFO.getCustomData()
    assert 17 == len(customData)


async def test_styleName_familyName_SingleUFO(writableTestFontSingleUFO):
    async with aclosing(writableTestFontSingleUFO):
        info = await writableTestFontSingleUFO.getFontInfo()
        assert info.familyName == "MutatorMathTest"

        sources = await writableTestFontSingleUFO.getSources()
        [source] = sources.values()
        assert source.name == "LightCondensed"

        info.familyName = "New Family Name"
        await writableTestFontSingleUFO.putFontInfo(info)
        source.name = "New Style Name"
        await writableTestFontSingleUFO.putSources(sources)

    reader = UFOReaderWriter(writableTestFontSingleUFO.path)
    ufoInfo = UFOFontInfo()
    reader.readInfo(ufoInfo)

    assert ufoInfo.familyName == "New Family Name"
    assert ufoInfo.styleName == "New Style Name"


@pytest.mark.parametrize(
    "location, expectedDSSource",
    [
        (
            {"italic": 0, "weight": 400, "width": 0},
            dict(
                location=dict(italic=0, weight=400, width=0),
                styleName="mid",
                filename="MutatorSansLightCondensed.ufo",
                layerName="mid",
            ),
        ),
        (
            {"italic": 0, "weight": 400, "width": 1000},
            dict(
                location=dict(italic=0, weight=400, width=1000),
                styleName="mid",
                filename="MutatorSansLightWide.ufo",
                layerName="mid",
            ),
        ),
    ],
)
async def test_addNewSparseSource(writableTestFont, location, expectedDSSource):
    glyphName = "A"
    glyphMap = await writableTestFont.getGlyphMap()
    glyph = await writableTestFont.getGlyph(glyphName)
    dsSources = unpackSources(writableTestFont.dsDoc.sources)

    targetUFOPath = pathlib.Path(
        [
            source.path
            for source in writableTestFont.dsDoc.sources
            if source.filename == expectedDSSource["filename"]
        ][0]
    )

    ufoFileNamesPre = set(fileNamesFromDir(targetUFOPath))

    glyph.sources.append(GlyphSource(name="mid", location=location, layerName="mid"))
    glyph.layers["mid"] = Layer(glyph=StaticGlyph(xAdvance=100))

    await writableTestFont.putGlyph(glyphName, glyph, glyphMap[glyphName])

    newDSDoc = DesignSpaceDocument.fromfile(writableTestFont.path)
    newDSSources = unpackSources(newDSDoc.sources)
    assert dsSources == newDSSources[: len(dsSources)]
    assert len(newDSSources) == len(dsSources) + 1
    assert newDSSources[-1] == expectedDSSource

    ufoFileNamesPost = set(fileNamesFromDir(targetUFOPath))

    assert {"glyphs.mid"} == ufoFileNamesPost - ufoFileNamesPre

    reopenedBackend = getFileSystemBackend(writableTestFont.path)
    fontSources = await reopenedBackend.getSources()
    reopenedGlyph = await reopenedBackend.getGlyph(glyphName)

    glyph = normalizeGlyphSources(glyph, fontSources)
    reopenedGlyph = normalizeGlyphSources(reopenedGlyph, fontSources)
    assert glyph == reopenedGlyph


async def test_addNewDenseSource(writableTestFont):
    glyphName = "A"
    axisIndex = 1
    assert writableTestFont.dsDoc.axes[axisIndex].name == "width"

    # Move the width axis maximum
    writableTestFont.dsDoc.axes[axisIndex].maximum = 1500
    writableTestFont.__init__(writableTestFont.dsDoc)  # hacky reload from ds doc

    glyphMap = await writableTestFont.getGlyphMap()
    glyph = await writableTestFont.getGlyph(glyphName)
    dsSources = unpackSources(writableTestFont.dsDoc.sources)

    glyph.sources.append(
        GlyphSource(name="widest", location={"width": 1500}, layerName="widest")
    )
    glyph.layers["widest"] = Layer(glyph=StaticGlyph())

    await writableTestFont.putGlyph(glyphName, glyph, glyphMap[glyphName])

    newDSDoc = DesignSpaceDocument.fromfile(writableTestFont.path)
    newDSSources = unpackSources(newDSDoc.sources)
    assert dsSources == newDSSources[: len(dsSources)]
    assert len(newDSSources) == len(dsSources) + 1
    assert newDSSources[-1] == dict(
        location=dict(italic=0, weight=150, width=1500),
        styleName="widest",
        filename="MutatorSans_widest.ufo",
        layerName=None,
    )


async def test_makeSourceDense(writableTestFont):
    sources = await writableTestFont.getSources()

    for sourceIdentifier, source in sources.items():
        if source.isSparse:
            source.isSparse = False
            break

    with pytest.raises(ValueError, match="cannot be made not sparse"):
        await writableTestFont.putSources(sources)


async def test_makeSourceSparse(writableTestFont):
    oldDSDoc = DesignSpaceDocument.fromfile(writableTestFont.path)
    [dsSource] = [
        dsSource for dsSource in oldDSDoc.sources if dsSource.name == "bold-wide"
    ]
    assert dsSource.layerName is None

    sources = await writableTestFont.getSources()

    source = sources["bold-wide"]
    assert not source.isSparse
    source.isSparse = True

    await writableTestFont.putSources(sources)

    reopenedBackend = getFileSystemBackend(writableTestFont.path)
    reopenedFontSources = await reopenedBackend.getSources()
    reopenedSource = reopenedFontSources["bold-wide"]
    assert reopenedSource.isSparse

    newDSDoc = DesignSpaceDocument.fromfile(writableTestFont.path)
    [dsSource] = [
        dsSource for dsSource in newDSDoc.sources if dsSource.name == "bold-wide"
    ]
    assert dsSource.layerName == "foreground"


async def test_addLocalAxis(writableTestFont):
    glyphName = "period"
    glyphMap = await writableTestFont.getGlyphMap()
    glyph = await writableTestFont.getGlyph(glyphName)

    glyph.axes.append(GlyphAxis(name="test", minValue=0, defaultValue=50, maxValue=100))

    await writableTestFont.putGlyph(glyphName, glyph, glyphMap[glyphName])

    savedGlyph = await writableTestFont.getGlyph(glyphName)

    assert asdict(glyph) == asdict(savedGlyph)


async def test_addNewGlyph_glyphOrder(writableTestFont):
    glyphName = "testglyph"
    sourceGlyphName = "period"
    glyph = await writableTestFont.getGlyph(sourceGlyphName)
    await writableTestFont.putGlyph(glyphName, glyph, [])

    count = 0

    for ufoLayer in writableTestFont.ufoLayers:
        lib = ufoLayer.reader.readLib()
        if glyphName in lib.get("public.glyphOrder", []):
            count += 1

    assert count > 0, (count, len(writableTestFont.ufoLayers))


# NOTE: font guidelines are tested via test_getSources, no need to repeat here


async def test_getGuidelines(writableTestFont):
    glyph = await writableTestFont.getGlyph("E")

    layerName = "light-condensed"
    layer = glyph.layers[layerName]

    assert 1 == len(layer.glyph.guidelines)
    assert Guideline(name="E Bar", x=0, y=334, angle=0) == layer.glyph.guidelines[0]
    # TODO: Guideline test customData, eg. identifier, color, etc.
    # assert (
    #     Guideline(
    #         name="E Bar", x=0, y=334, angle=0, customData={"identifier": "wb94MzpUaN"}
    #     )
    #     == layer.glyph.guidelines[0]
    # )


async def test_addGuidelines(writableTestFont):
    glyphName = "E"
    glyphMap = await writableTestFont.getGlyphMap()
    glyph = await writableTestFont.getGlyph(glyphName)

    layerName = "test"
    glyph.layers[layerName] = Layer(glyph=StaticGlyph(xAdvance=0))
    glyph.layers[layerName].glyph.guidelines.append(
        Guideline(name="Left", x=60, angle=90, locked=True)
    )
    # add guideline without a name
    glyph.layers[layerName].glyph.guidelines.append(Guideline(y=500))

    await writableTestFont.putGlyph(glyphName, glyph, glyphMap[glyphName])

    savedGlyph = await writableTestFont.getGlyph(glyphName)

    assert (
        glyph.layers[layerName].glyph.guidelines
        == savedGlyph.layers[layerName].glyph.guidelines
    )


async def test_getAnchors(writableTestFont):
    glyph = await writableTestFont.getGlyph("E")

    layerName = "light-condensed"
    layer = glyph.layers[layerName]

    assert 1 == len(layer.glyph.anchors)
    assert Anchor(name="top", x=207, y=746) == layer.glyph.anchors[0]


async def test_addAnchor(writableTestFont):
    glyphName = "E"
    glyphMap = await writableTestFont.getGlyphMap()
    glyph = await writableTestFont.getGlyph(glyphName)

    layerName = "test"
    glyph.layers[layerName] = Layer(glyph=StaticGlyph(xAdvance=0))
    glyph.layers[layerName].glyph.anchors.append(Anchor(name="top", x=207, y=746))

    await writableTestFont.putGlyph(glyphName, glyph, glyphMap[glyphName])

    savedGlyph = await writableTestFont.getGlyph(glyphName)

    assert (
        glyph.layers[layerName].glyph.anchors
        == savedGlyph.layers[layerName].glyph.anchors
    )


async def test_getGlyphSourceStatusCode(testFont):
    glyph = await testFont.getGlyph("E")

    statusCodes = [
        source.customData.get("fontra.development.status") for source in glyph.sources
    ]
    assert statusCodes == [4, 3, None, None, None]


async def test_putGlyphSourceStatusCode(writableTestFont):
    glyph = await writableTestFont.getGlyph("E")
    source2 = glyph.sources[2]
    source2.customData["fontra.development.status"] = 2

    await writableTestFont.putGlyph("E", glyph, [ord("E")])

    roundTrippedGlyph = await writableTestFont.getGlyph("E")

    statusCodes = [
        source.customData.get("fontra.development.status")
        for source in roundTrippedGlyph.sources
    ]

    assert statusCodes == [4, 3, 2, None, None]


async def test_read_glyph_locked(testFont):
    glyphName = "space"
    glyph = await testFont.getGlyph(glyphName)

    assert glyph.customData.get("fontra.glyph.locked") is True


async def test_write_glyph_locked(writableTestFont):
    glyphName = "space"
    glyphMap = await writableTestFont.getGlyphMap()
    glyph = await writableTestFont.getGlyph(glyphName)
    glyph.customData["fontra.glyph.locked"] = True

    await writableTestFont.putGlyph(glyphName, glyph, glyphMap[glyphName])

    savedGlyph = await writableTestFont.getGlyph(glyphName)

    assert glyph.customData.get("fontra.glyph.locked") == savedGlyph.customData.get(
        "fontra.glyph.locked"
    )


async def test_readGlyphNote(testFont):
    glyph = await testFont.getGlyph("space")
    assert glyph.customData.get("fontra.glyph.note") == "This is a glyph note"


async def test_readGlyphNote_None(testFont):
    glyph = await testFont.getGlyph("A")
    assert glyph.customData.get("fontra.glyph.note") is None


async def test_writeGlyphNote(writableTestFont):
    glyphName = "space"
    glyphMap = await writableTestFont.getGlyphMap()
    glyph = await writableTestFont.getGlyph(glyphName)
    glyph.customData["fontra.glyph.note"] = "A glyph note"

    await writableTestFont.putGlyph(glyphName, glyph, glyphMap[glyphName])

    savedGlyph = await writableTestFont.getGlyph(glyphName)
    assert savedGlyph.customData.get("fontra.glyph.note") == "A glyph note"


async def test_addLocalAxisAndSource(writableTestFont):
    glyphName = "period"
    glyphMap = await writableTestFont.getGlyphMap()
    glyph = await writableTestFont.getGlyph(glyphName)

    layerName = "test"

    glyph.axes.append(GlyphAxis(name="test", minValue=0, defaultValue=50, maxValue=100))
    glyph.sources.append(
        GlyphSource(
            name="test",
            locationBase="light-condensed",
            location={"test": 100},
            layerName=layerName,
        )
    )
    glyph.layers[layerName] = Layer(glyph=StaticGlyph(xAdvance=0))

    await writableTestFont.putGlyph(glyphName, glyph, glyphMap[glyphName])

    savedGlyph = await writableTestFont.getGlyph(glyphName)

    assert asdict(glyph) == asdict(savedGlyph)


async def test_getBackgroundImage(testFont):
    glyphName = "C"
    glyph = await testFont.getGlyph(glyphName)
    for layerName, layer in glyph.layers.items():
        bgImage = layer.glyph.backgroundImage
        if bgImage is not None:
            break

    imageData = await testFont.getBackgroundImage(bgImage.identifier)
    assert len(imageData.data) == 60979
    assert imageData.data[:4] == b"\x89PNG"


async def test_putBackgroundImage(writableTestFont):
    glyph = await writableTestFont.getGlyph("C")
    for layerName, layer in glyph.layers.items():
        bgImage = layer.glyph.backgroundImage
        if bgImage is not None:
            break

    imageData = await writableTestFont.getBackgroundImage(bgImage.identifier)
    assert len(imageData.data) == 60979
    assert imageData.data[:4] == b"\x89PNG"

    glyphName = "D"
    imageIdentifier = str(uuid.uuid4())
    await writableTestFont.putBackgroundImage(imageIdentifier, imageData)
    glyph2 = deepcopy(glyph)
    glyph2.layers[layerName].glyph.backgroundImage.identifier = imageIdentifier
    await writableTestFont.putGlyph(glyphName, glyph2, [ord("D")])

    imageData2 = await writableTestFont.getBackgroundImage(imageIdentifier)

    assert imageData2 == imageData


async def test_putGlyph_with_backgroundImage_new_font(testFont, tmpdir):
    tmpdir = pathlib.Path(tmpdir)
    newFont = DesignspaceBackend.createFromPath(tmpdir / "test.designspace")

    await newFont.putAxes(await testFont.getAxes())
    await newFont.putSources(await testFont.getSources())

    glyph = await testFont.getGlyph("C")

    await newFont.putGlyph("C", glyph, [ord("C")])
    glyph2 = await newFont.getGlyph("C")
    assert glyph == glyph2
    for layer in glyph2.layers.values():
        if layer.glyph.backgroundImage is not None:
            assert layer.glyph.backgroundImage.color.red == 0.84399
            break
    else:
        assert 0, "expected backgroundImage"


async def test_putBackgroundImage_JPEG(writableTestFont):
    glyph = await writableTestFont.getGlyph("C")
    for layerName, layer in glyph.layers.items():
        bgImage = layer.glyph.backgroundImage
        if bgImage is not None:
            break

    imageDataPNG = await writableTestFont.getBackgroundImage(bgImage.identifier)
    imageDataJPEG = convertImageData(imageDataPNG, ImageType.JPEG)
    assert imageDataJPEG.type == ImageType.JPEG

    glyphName = "D"
    imageIdentifier = str(uuid.uuid4())
    bgImage = BackgroundImage(identifier=imageIdentifier)

    glyphD = await writableTestFont.getGlyph(glyphName)
    firstLayerName = list(glyphD.layers.keys())[0]
    layer = glyphD.layers[firstLayerName]
    layer.glyph.backgroundImage = bgImage

    await writableTestFont.putGlyph(glyphName, glyphD, [ord("D")])
    await writableTestFont.putBackgroundImage(imageIdentifier, imageDataJPEG)

    imageRoundtripped = await writableTestFont.getBackgroundImage(imageIdentifier)
    assert imageRoundtripped.type == ImageType.PNG


async def test_putAxes(writableTestFont):
    axes = await writableTestFont.getAxes()
    axes.axes.append(
        FontAxis(
            name="Testing",
            tag="TEST",
            label="Testing",
            minValue=10,
            defaultValue=20,
            maxValue=30,
            mapping=[[10, 0], [20, 100], [21, 200]],
        )
    )
    await writableTestFont.putAxes(axes)

    path = writableTestFont.path
    newFont = DesignspaceBackend.fromPath(path)
    newAxes = await newFont.getAxes()
    assert axes == newAxes


@pytest.mark.parametrize(
    "sourceFont, fileName, initialExpectedFileNames, expectedFileNames, referenceUFO",
    [
        (
            getTestFont(),
            "Test.designspace",
            ["Test.designspace"],
            [
                "Test.designspace",
                "Test_BoldCondensed.ufo",
                "Test_BoldWide.ufo",
                "Test_LightCondensed.ufo",
                "Test_LightCondensedItalic.ufo",
                "Test_LightWide.ufo",
            ],
            "Test_LightWide.ufo",
        ),
        (
            getFontSingleUFO(),
            "Test_Regular.ufo",
            ["Test_Regular.ufo"],
            ["Test_Regular.ufo"],
            "Test_Regular.ufo",
        ),
    ],
)
async def test_newFileSystemBackend(
    tmpdir,
    sourceFont,
    fileName,
    initialExpectedFileNames,
    expectedFileNames,
    referenceUFO,
):
    tmpdir = pathlib.Path(tmpdir)
    destPath = tmpdir / fileName
    font = newFileSystemBackend(destPath)
    assert [] == (await font.getAxes()).axes
    assert initialExpectedFileNames == fileNamesFromDir(tmpdir)

    await font.putAxes(await sourceFont.getAxes())

    sources = {
        sourceIdentifier: source
        for sourceIdentifier, source in (await sourceFont.getSources()).items()
        if ".S." not in source.name  # to simplify designspace vs ufo test
    }
    await font.putSources(sources)

    glyphMap = await sourceFont.getGlyphMap()
    glyph = await sourceFont.getGlyph("H")
    await font.putGlyph("H", glyph, glyphMap["H"])

    assert expectedFileNames == fileNamesFromDir(tmpdir)

    assert (tmpdir / referenceUFO).exists(), fileNamesFromDir(tmpdir)

    assert ["H_.glif", "contents.plist"] == fileNamesFromDir(
        tmpdir / referenceUFO / "glyphs"
    )

    assert [
        "fontinfo.plist",
        "glyphs",
        # "glyphs.support.S_.wide",  # see sources filter above
        "layercontents.plist",
        "lib.plist",
        "metainfo.plist",
    ] == fileNamesFromDir(tmpdir / referenceUFO)

    newGlyph = await font.getGlyph("H")
    assert glyph == newGlyph

    # Check with freshly opened font
    referenceFont = getFileSystemBackend(destPath)

    referenceGlyph = await referenceFont.getGlyph("H")

    assert normalizeGlyphSourceOrder(glyph, sources) == normalizeGlyphSourceOrder(
        referenceGlyph, sources
    )


def normalizeGlyphSources(glyph, fontSources):
    return replace(
        glyph,
        sources=[
            replace(
                source,
                name=getSourceName(source, fontSources),
                location=getSourceLocation(source, fontSources),
                locationBase=None,
            )
            for source in glyph.sources
        ],
    )


def normalizeGlyphSourceOrder(glyph, fontSources):
    glyph = normalizeGlyphSources(glyph, fontSources)
    return replace(
        glyph,
        sources=sorted(
            glyph.sources,
            key=lambda source: tuple(sorted(source.location.items())),
        ),
    )


def getSourceName(source, fontSources):
    fontSourceName = (
        fontSources[source.locationBase].name
        if source.locationBase in fontSources
        else {}
    )
    return fontSourceName or source.name


def getSourceLocation(source, fontSources):
    fontSourceLocation = (
        fontSources[source.locationBase].location
        if source.locationBase in fontSources
        else {}
    )
    return fontSourceLocation | source.location


async def test_writeCorrectLayers(tmpdir, testFont):
    # Check that no redundant layers are written
    tmpdir = pathlib.Path(tmpdir)
    dsPath = tmpdir / "Test.designspace"
    font = newFileSystemBackend(dsPath)

    await font.putAxes(await testFont.getAxes())
    await font.putSources(await testFont.getSources())
    glyphMap = await testFont.getGlyphMap()
    glyph = await testFont.getGlyph("A")

    await font.putGlyph("A", glyph, glyphMap["A"])
    await font.putGlyph("A.alt", glyph, [])

    assert [
        "fontinfo.plist",
        "glyphs",
        "glyphs.support",
        "glyphs.support.S_.middle",
        "glyphs.support.crossbar",
        "layercontents.plist",
        "lib.plist",
        "metainfo.plist",
    ] == fileNamesFromDir(tmpdir / "Test_LightCondensed.ufo")


async def test_deleteGlyph(writableTestFont: DesignspaceBackend) -> None:
    glyphName = "A"
    assert any(
        glyphName in layer.glyphSetReader for layer in writableTestFont.ufoLayers
    )
    assert any(
        glyphName in layer.glyphSetReader.contents
        for layer in writableTestFont.ufoLayers
    )
    await writableTestFont.deleteGlyph(glyphName)
    assert not any(
        glyphName in layer.glyphSetReader for layer in writableTestFont.ufoLayers
    )
    assert not any(
        glyphName in layer.glyphSetReader.contents
        for layer in writableTestFont.ufoLayers
    )
    assert await writableTestFont.getGlyph(glyphName) is None

    # test that we removed the glyph from public.glyphOrder
    for ufoLayer in writableTestFont.ufoLayers:
        lib = ufoLayer.reader.readLib()
        assert glyphName not in lib.get("public.glyphOrder", [])


async def test_deleteGlyph_addGlyph(writableTestFont):
    # Test that the public.glyphOrder is unchanged after we delete a glyph and
    # then re-add it.

    beforeGlyphOrders = [
        dsSource.layer.reader.readLib().get("public.glyphOrder")
        for dsSource in writableTestFont.dsSources
    ]

    glyphName = "A"
    glyphMap = await writableTestFont.getGlyphMap()
    glyph = await writableTestFont.getGlyph(glyphName)
    await writableTestFont.deleteGlyph(glyphName)
    assert await writableTestFont.getGlyph(glyphName) is None

    await writableTestFont.putGlyph(glyphName, glyph, glyphMap[glyphName])

    afterGlyphOrders = [
        dsSource.layer.reader.readLib().get("public.glyphOrder")
        for dsSource in writableTestFont.dsSources
    ]

    for beforeGlyphOrder, afterGlyphOrder in zip(
        beforeGlyphOrders, afterGlyphOrders, strict=True
    ):
        if beforeGlyphOrder is not None:
            assert glyphName in beforeGlyphOrder
            assert glyphName in afterGlyphOrder
        assert beforeGlyphOrder == afterGlyphOrder


async def test_deleteUnknownGlyph(writableTestFont):
    glyphName = "A.doesnotexist"
    glyphMap = await writableTestFont.getGlyphMap()
    assert glyphName not in glyphMap
    # .deleteGlyph() should *not* raise an error if glyphName doesn't exist
    await writableTestFont.deleteGlyph(glyphName)


async def test_findGlyphsThatUseGlyph(writableTestFont):
    async with aclosing(writableTestFont):
        assert [
            "Aacute",
            "Adieresis",
            "varcotest1",
        ] == await writableTestFont.findGlyphsThatUseGlyph("A")
        await writableTestFont.deleteGlyph("Adieresis")
        assert [
            "Aacute",
            "varcotest1",
        ] == await writableTestFont.findGlyphsThatUseGlyph("A")
        glyph = await writableTestFont.getGlyph("Aacute")
        await writableTestFont.putGlyph("B", glyph, [ord("B")])
        assert [
            "Aacute",
            "B",
            "varcotest1",
        ] == await writableTestFont.findGlyphsThatUseGlyph("A")


getSourcesTestData = [
    {
        "location": {"italic": 0.0, "weight": 150.0, "width": 0.0},
        "name": "LightCondensed",
        "lineMetricsHorizontalLayout": {
            "ascender": {"value": 700, "zone": 16},
            "capHeight": {"value": 700, "zone": 16},
            "descender": {"value": -200, "zone": -16},
            "xHeight": {"value": 500, "zone": 16},
            "baseline": {"value": 0, "zone": -16},
        },
        "guidelines": [
            {"name": "Guideline Cap Height", "y": 700},
            {"name": "Guideline Left", "x": 60, "angle": 90},
            {"name": "Guideline Baseline Overshoot", "y": -10},
        ],
        "customData": {
            "openTypeOS2TypoAscender": 700,
            "openTypeOS2TypoDescender": -200,
        },
    },
    {
        "location": {"italic": 0.0, "weight": 850.0, "width": 0.0},
        "name": "BoldCondensed",
        "lineMetricsHorizontalLayout": {
            "ascender": {"value": 800, "zone": 16},
            "capHeight": {"value": 800, "zone": 16},
            "descender": {"value": -200, "zone": -16},
            "xHeight": {"value": 500, "zone": 16},
            "baseline": {"value": 0, "zone": -16},
        },
    },
    {
        "location": {"italic": 0.0, "weight": 150.0, "width": 1000.0},
        "name": "LightWide",
        "lineMetricsHorizontalLayout": {
            "ascender": {"value": 700, "zone": 16},
            "capHeight": {"value": 700, "zone": 16},
            "descender": {"value": -200, "zone": -16},
            "xHeight": {"value": 500, "zone": 16},
            "baseline": {"value": 0, "zone": -16},
        },
    },
    {
        "location": {"italic": 0.0, "weight": 850.0, "width": 1000.0},
        "name": "BoldWide",
        "lineMetricsHorizontalLayout": {
            "ascender": {"value": 800, "zone": 16},
            "capHeight": {"value": 800, "zone": 16},
            "descender": {"value": -200, "zone": -16},
            "xHeight": {"value": 500, "zone": 16},
            "baseline": {"value": 0, "zone": -16},
        },
    },
    {
        "location": {"italic": 0.0, "weight": 595.0, "width": 0.0},
        "name": "support.crossbar",
        "isSparse": True,
    },
    {
        "location": {"italic": 0.0, "weight": 595.0, "width": 1000.0},
        "name": "support.S.wide",
        "isSparse": True,
    },
    {
        "location": {"italic": 0.0, "weight": 595.0, "width": 569.078},
        "name": "support.S.middle",
        "isSparse": True,
    },
    {
        "location": {"italic": 1.0, "weight": 150.0, "width": 0.0},
        "name": "LightCondensedItalic",
        "lineMetricsHorizontalLayout": {
            "ascender": {"value": 750, "zone": 16},
            "capHeight": {"value": 750, "zone": 16},
            "descender": {"value": -250, "zone": -16},
            "xHeight": {"value": 500, "zone": 16},
            "baseline": {"value": 0, "zone": -16},
        },
    },
]


async def test_getSources(testFont):
    sources = await testFont.getSources()
    sources = unstructure(sources)
    sourcesList = list(sources.values())  # ignore UUIDs
    assert sourcesList == getSourcesTestData


async def test_putSources(writableTestFont):
    sources = deepcopy(await writableTestFont.getSources())
    testSource = sources["light-condensed"]

    assert testSource.lineMetricsHorizontalLayout["ascender"].value == 700
    assert testSource.lineMetricsHorizontalLayout["ascender"].zone == 16
    testSource.lineMetricsHorizontalLayout["ascender"].value = 800
    testSource.lineMetricsHorizontalLayout["ascender"].zone = 10
    assert testSource.guidelines[0].y == 700
    testSource.guidelines[0].y = 750

    await writableTestFont.putSources(sources)

    reopenedBackend = getFileSystemBackend(writableTestFont.path)
    reopenedSources = await reopenedBackend.getSources()
    testSource = reopenedSources["light-condensed"]
    assert testSource.lineMetricsHorizontalLayout["ascender"].value == 800
    assert testSource.lineMetricsHorizontalLayout["ascender"].zone == 10
    assert testSource.guidelines[0].y == 750
    assert sources == reopenedSources


async def test_putSources_delete_revive(writableTestFont):
    originalSources = await writableTestFont.getSources()
    originalGlyph = await writableTestFont.getGlyph("E")
    assert [source.name for source in originalGlyph.sources] == ["", "", "", "", ""]
    assert {layerName for layerName in originalGlyph.layers} == {
        "light-condensed",
        "support.crossbar",
        "bold-condensed",
        "light-wide",
        "bold-wide",
    }

    changedSources = deepcopy(originalSources)
    del changedSources["bold-wide"]

    await writableTestFont.putSources(changedSources)

    changedGlyph = await writableTestFont.getGlyph("E")
    assert changedGlyph != originalGlyph
    assert [source.name for source in changedGlyph.sources] == ["", "", "", ""]
    assert {layerName for layerName in changedGlyph.layers} == {
        "light-condensed",
        "support.crossbar",
        "bold-condensed",
        "light-wide",
    }

    await writableTestFont.putSources(originalSources)

    revivedGlyph = await writableTestFont.getGlyph("E")
    assert revivedGlyph == originalGlyph


async def test_putSources_variable_glyph_bug(writableTestFont):
    # https://github.com/fontra/fontra/issues/2040
    fontSources = await writableTestFont.getSources()
    await writableTestFont.putSources(fontSources)

    glyph = await writableTestFont.getGlyph("varcotest2")
    assert glyph is not None


async def test_putSources_source_name(writableTestFont):
    fontSources = await writableTestFont.getSources()
    for i, source in enumerate(fontSources.values()):
        source.name = f"source{i}"
    await writableTestFont.putSources(fontSources)

    reopenedBackend = getFileSystemBackend(writableTestFont.path)
    reopenedFontSources = await reopenedBackend.getSources()

    assert [s.name for s in reopenedFontSources.values()] == [
        s.name for s in fontSources.values()
    ]
    assert reopenedFontSources == fontSources


expectedAxesWithMappings = Axes(
    axes=[
        FontAxis(
            name="Diagonal",
            label="Diagonal",
            tag="DIAG",
            minValue=0.0,
            defaultValue=0.0,
            maxValue=100.0,
        ),
        FontAxis(
            name="Horizontal",
            label="Horizontal",
            tag="HORI",
            minValue=0.0,
            defaultValue=0.0,
            maxValue=100.0,
            hidden=True,
        ),
        FontAxis(
            name="Vertical",
            label="Vertical",
            tag="VERT",
            minValue=0.0,
            defaultValue=0.0,
            maxValue=100.0,
            hidden=True,
        ),
    ],
    mappings=[
        CrossAxisMapping(
            description="Default mapping",
            groupDescription="Mappings group one",
            inputLocation={"Diagonal": 0.0},
            outputLocation={"Horizontal": 0.0, "Vertical": 0.0},
        ),
        CrossAxisMapping(
            groupDescription="Mappings group one",
            inputLocation={"Diagonal": 25.0},
            outputLocation={"Horizontal": 0.0, "Vertical": 33.0},
        ),
        CrossAxisMapping(
            groupDescription="Mappings group one",
            inputLocation={"Diagonal": 75.0},
            outputLocation={"Horizontal": 100.0, "Vertical": 67.0},
        ),
        CrossAxisMapping(
            groupDescription="Mappings group one",
            inputLocation={"Diagonal": 100.0},
            outputLocation={"Horizontal": 100.0, "Vertical": 100.0},
        ),
    ],
)


async def test_getAxes_with_mappings():
    backend = getFileSystemBackend(dataDir / "avar2" / "DemoAvar2.designspace")
    axes = await backend.getAxes()
    assert expectedAxesWithMappings == axes


async def test_putAxes_with_mappings(tmpdir):
    outputPath = tmpdir / "TmpFont.designspace"
    outputBackend = newFileSystemBackend(outputPath)

    axes = deepcopy(expectedAxesWithMappings)
    axes.mappings[-1].inactive = True

    async with aclosing(outputBackend):
        await outputBackend.putAxes(axes)

    reopenedBackend = getFileSystemBackend(outputPath)
    roundTrippedAxes = await reopenedBackend.getAxes()
    assert axes == roundTrippedAxes


async def test_putFeatures(writableTestFont):
    featureText = "# dummy feature data"

    async with aclosing(writableTestFont):
        await writableTestFont.putFeatures(OpenTypeFeatures(text=featureText))

    reopenedBackend = getFileSystemBackend(writableTestFont.path)
    features = await reopenedBackend.getFeatures()
    assert features.text == featureText


async def test_getFeatures(testFont):
    features = await testFont.getFeatures()
    assert "# Included feature text" in features.text


async def test_glyphDependencies(testFont) -> None:
    assert isinstance(testFont, DesignspaceBackend)
    deps = await testFont.glyphDependencies
    assert set(deps.usedBy) == {
        "A",
        "acute",
        "dieresis",
        "O",
        "period",
        "dot",
        "comma",
        "varcotest2",
        "varcotest1",
    }
    assert set(deps.madeOf) == {
        "Aacute",
        "Adieresis",
        "Q",
        "colon",
        "dieresis",
        "nestedcomponents",
        "quotedblbase",
        "quotedblleft",
        "quotedblright",
        "quotesinglbase",
        "semicolon",
        "varcotest1",
    }


async def test_glyphDependencies_new_font(tmpdir) -> None:
    tmpdir = pathlib.Path(tmpdir)
    destPath = tmpdir / "Test.designspace"
    font = newFileSystemBackend(destPath)
    assert isinstance(font, DesignspaceBackend)
    deps = await font.glyphDependencies
    assert deps.usedBy == {}
    assert deps.madeOf == {}


async def test_write_designspace_after_first_implicit_source_issue_1468(
    tmpdir, testFontSingleUFO
) -> None:
    tmpdir = pathlib.Path(tmpdir)
    destPath = tmpdir / "Test.designspace"
    font = newFileSystemBackend(destPath)

    glyph = await testFontSingleUFO.getGlyph("A")
    await font.putGlyph("A", glyph, [])

    dsDoc = DesignSpaceDocument.fromfile(destPath)
    assert dsDoc.sources


async def test_putFontInfo_no_sources_issue_1465(tmpdir, testFontSingleUFO):
    tmpdir = pathlib.Path(tmpdir)
    destPath = tmpdir / "Test.designspace"
    font = newFileSystemBackend(destPath)
    info = FontInfo(familyName="Testing")
    await font.putFontInfo(info)
    glyph = await testFontSingleUFO.getGlyph("A")
    await font.putGlyph("A", glyph, [])

    reopenedBackend = getFileSystemBackend(destPath)
    reopenedInfo = await reopenedBackend.getFontInfo()
    assert reopenedInfo.familyName == "Testing"


async def test_putFontInfoCustomData(writableTestFont):
    info = FontInfo(
        familyName="Testing",
        customData={"openTypeNameUniqueID": "This is Unique Font ID"},
    )
    async with aclosing(writableTestFont):
        await writableTestFont.putFontInfo(info)

    reopenedBackend = getFileSystemBackend(writableTestFont.path)
    reopenedInfo = await reopenedBackend.getFontInfo()
    assert reopenedInfo.customData == info.customData


async def test_putFontInfo_keeps_unchanged_source_values_issue_2791(writableTestFont):
    defaultPath = writableTestFont.defaultDSSource.layer.path
    otherPath = next(
        dsSource.layer.path
        for dsSource in writableTestFont.dsSources
        if not dsSource.isSparse and dsSource.layer.path != defaultPath
    )

    for path, weightClass in [(defaultPath, 400), (otherPath, 700)]:
        writer = UFOReaderWriter(path)
        ufoInfo = UFOFontInfo()
        writer.readInfo(ufoInfo)
        ufoInfo.openTypeOS2WeightClass = weightClass
        ufoInfo.openTypeOS2Selection = [] if path == defaultPath else [8]
        writer.writeInfo(ufoInfo)

    info = await writableTestFont.getFontInfo()
    info.description = "Some description"
    async with aclosing(writableTestFont):
        await writableTestFont.putFontInfo(info)

    ufoInfo = UFOFontInfo()
    UFOReaderWriter(otherPath).readInfo(ufoInfo)

    assert ufoInfo.openTypeNameDescription == "Some description"
    assert ufoInfo.openTypeOS2WeightClass == 700
    assert ufoInfo.openTypeOS2Selection == [8]


async def test_putFontInfo_value_modified_in_place(writableTestFont):
    info = await writableTestFont.getFontInfo()
    info.customData["openTypeOS2Selection"] = [7]
    async with aclosing(writableTestFont):
        await writableTestFont.putFontInfo(info)
        info.customData["openTypeOS2Selection"].append(8)
        await writableTestFont.putFontInfo(info)

    reopenedBackend = getFileSystemBackend(writableTestFont.path)
    reopenedInfo = await reopenedBackend.getFontInfo()
    assert reopenedInfo.customData["openTypeOS2Selection"] == [7, 8]


async def test_putFontInfoCustomData_before_first_source(tmpdir):
    destPath = pathlib.Path(tmpdir) / "Test.designspace"
    info = FontInfo(
        familyName="Testing",
        customData={"openTypeOS2WeightClass": 400},
    )
    axis = FontAxis(
        name="Weight",
        label="Weight",
        tag="wght",
        minValue=400,
        defaultValue=400,
        maxValue=700,
    )
    font = newFileSystemBackend(destPath)
    async with aclosing(font):
        await font.putFontInfo(info)
        await font.putAxes(Axes(axes=[axis]))
        await font.putSources(
            {
                "a": FontSource(name="Regular"),
                "b": FontSource(name="Bold", location={"Weight": 700}),
            }
        )
        await font.putFontInfo(info)

    reopenedBackend = getFileSystemBackend(destPath)
    reopenedInfo = await reopenedBackend.getFontInfo()
    assert reopenedInfo.customData == info.customData

    # The value belongs to the default source, don't copy it to the others
    boldInfo = UFOFontInfo()
    UFOReaderWriter(destPath.parent / "Test_Bold.ufo").readInfo(boldInfo)
    assert boldInfo.familyName == "Testing"
    assert not hasattr(boldInfo, "openTypeOS2WeightClass")


async def test_putFontInfo_after_failed_write(writableTestFont):
    info = await writableTestFont.getFontInfo()
    info.description = "Some description"
    info.customData["openTypeOS2WeightClass"] = "not a number"
    async with aclosing(writableTestFont):
        with pytest.raises(UFOLibError):
            await writableTestFont.putFontInfo(info)

        del info.customData["openTypeOS2WeightClass"]
        await writableTestFont.putFontInfo(info)

    reopenedBackend = getFileSystemBackend(writableTestFont.path)
    reopenedInfo = await reopenedBackend.getFontInfo()
    assert reopenedInfo.description == "Some description"


async def test_putFontInfoDeleteDescription(writableTestFont):
    info = await writableTestFont.getFontInfo()
    info.description = "Some description"
    # First add info.description
    async with aclosing(writableTestFont):
        await writableTestFont.putFontInfo(info)

    # Then delete, and later look if it still exists.
    del info.description
    await writableTestFont.putFontInfo(info)

    reopenedBackend = getFileSystemBackend(writableTestFont.path)
    reopenedInfo = await reopenedBackend.getFontInfo()
    assert reopenedInfo == info


async def test_changeUnitsPerEmCheckFontInfo(writableTestFont):
    info = deepcopy(await writableTestFont.getFontInfo())
    # change UnitsPerEm
    await writableTestFont.putUnitsPerEm(999)

    reopenedBackend = getFileSystemBackend(writableTestFont.path)
    reopenedInfo = await reopenedBackend.getFontInfo()
    assert reopenedInfo == info


async def test_putUnitsPerEmMissing(tmpdir, writableTestFont):
    # https://github.com/fontra/fontra/issues/2196

    await writableTestFont.putUnitsPerEm(2000)
    await writableTestFont.putFeatures(OpenTypeFeatures(text=""))
    assert await writableTestFont.getUnitsPerEm() == 2000

    outPath = tmpdir / "test.designspace"
    outBackend = newFileSystemBackend(outPath)

    await copyFont(writableTestFont, outBackend)

    reopened = getFileSystemBackend(outPath)
    unitsPerEm = await reopened.getUnitsPerEm()
    assert unitsPerEm == 2000


async def test_lineMetricsVerticalLayout(tmpdir):
    tmpdir = pathlib.Path(tmpdir)
    fontPath = tmpdir / "test.designspace"
    font = newFileSystemBackend(fontPath)

    sources = {
        "testsource": FontSource(
            name="Regular",
            lineMetricsVerticalLayout={
                "ascender": LineMetric(value=500),
                "descender": LineMetric(value=500),
            },
        )
    }
    await font.putSources(sources)

    reopenedFont = getFileSystemBackend(fontPath)
    reopenedSources = await reopenedFont.getSources()
    assert (
        reopenedSources["testsource"].lineMetricsVerticalLayout
        == sources["testsource"].lineMetricsVerticalLayout
    )


async def test_glyphMetricsVerticalLayout(writableTestFont):
    glyph = await writableTestFont.getGlyph("A")

    for layer in glyph.layers.values():
        layer.glyph.verticalOrigin = 880
        layer.glyph.yAdvance = 1000

    await writableTestFont.putGlyph("A", glyph, [ord("A")])

    reopenedFont = getFileSystemBackend(writableTestFont.path)

    reopenedGlyph = await reopenedFont.getGlyph("A")
    assert glyph == reopenedGlyph


async def test_kerning_read_write(writableTestFont):
    kerning = await writableTestFont.getKerning()

    assert len(kerning["kern"].sourceIdentifiers) == 5
    kerning["kern"].values["A"]["J"] = [None, -25, -30, -15, None]
    kerning["kern"].groupsSide1["A"].append("X")

    await writableTestFont.putKerning(kerning)

    reopenedFont = getFileSystemBackend(writableTestFont.path)
    reopenedKerning = await reopenedFont.getKerning()
    assert reopenedKerning["kern"].values["A"]["J"] == [None, -25, -30, -15, None]
    assert reopenedKerning["kern"].groupsSide1["A"] == [
        "A",
        "Aacute",
        "Adieresis",
        "X",
    ]

    assert reopenedKerning["kern"].values["@A"]["T"] == [
        None,
        None,
        -190,
        None,
        None,
    ]
    assert reopenedKerning["kern"].values["T"]["@A"] == [
        -75,
        None,
        -215,
        -150,
        None,
    ]

    # verify we wrote the correct prefixes
    # https://github.com/fontra/fontra/issues/2238
    someKerningPath = pathlib.Path(reopenedFont.dsDoc.sources[0].path) / "kerning.plist"
    someKerningData = someKerningPath.read_text()
    assert "<key>public.kern2.A</key>" in someKerningData


async def test_roundtrip_single_UFO(testFontSingleUFO, tmpdir):
    tmpdir = pathlib.Path(tmpdir)
    outPath = tmpdir / "roundtripped.ufo"
    outBackend = newFileSystemBackend(outPath)
    await copyFont(testFontSingleUFO, outBackend)
    reopenedBackend = getFileSystemBackend(outPath)
    assert await testFontSingleUFO.getGlyph("A") == await reopenedBackend.getGlyph("A")
    assert await testFontSingleUFO.getGlyph("Q") == await reopenedBackend.getGlyph("Q")
    assert await testFontSingleUFO.getGlyphMap() == await reopenedBackend.getGlyphMap()
    assert await testFontSingleUFO.getFontInfo() == await reopenedBackend.getFontInfo()
    assert await testFontSingleUFO.getKerning() == await reopenedBackend.getKerning()
    assert await testFontSingleUFO.getSources() == await reopenedBackend.getSources()


@pytest.mark.parametrize("suffix", [".ufo", ".designspace"])
async def test_null_output(tmpdir, suffix):
    tmpdir = pathlib.Path(tmpdir)
    outPath = tmpdir / ("null" + suffix)
    outBackend = newFileSystemBackend(outPath)
    inputBackend = NullBackend()
    async with aclosing(outBackend):
        await copyFont(inputBackend, outBackend)


@pytest.mark.parametrize("suffix", [".ufo", ".designspace"])
async def test_empty_layers_have_contents_plist(tmpdir, suffix, testFont):
    tmpdir = pathlib.Path(tmpdir)
    outPath = tmpdir / ("test" + suffix)

    sources = await testFont.getSources()

    outBackend = newFileSystemBackend(outPath)
    await outBackend.putSources(sources)

    for ufoPath in tmpdir.glob("*.ufo"):
        for glyphsDir in ufoPath.glob("glyphs*"):
            assert (glyphsDir / "contents.plist").exists()


async def test_sparse_master_background_layers(writableTestFont):
    glyphName = "B"
    layerName = "support.crossbar"
    bgLayerName = f"{layerName}^backgroundtest"

    glyph = await writableTestFont.getGlyph(glyphName)
    glyph.layers[bgLayerName] = deepcopy(glyph.layers[layerName])

    await writableTestFont.putGlyph(glyphName, glyph, [ord(glyphName)])

    reopenedBackend = getFileSystemBackend(writableTestFont.path)
    reopenedGlyph = await reopenedBackend.getGlyph(glyphName)

    assert glyph == reopenedGlyph


async def test_deterministicFontSourceIdentifiers(writableTestFont):
    dsDoc = writableTestFont.dsDoc
    dsPath = writableTestFont.path
    for source in dsDoc.sources:
        source.name = None
    dsDoc.write(dsPath)

    firstBackend = getFileSystemBackend(dsPath)
    firstSources = await firstBackend.getSources()
    secondBackend = getFileSystemBackend(dsPath)
    secondSources = await secondBackend.getSources()

    assert firstSources == secondSources


async def test_uniqueFontSourceIdentifiers(writableTestFont):
    dsDoc = writableTestFont.dsDoc
    dsPath = writableTestFont.path
    for source in dsDoc.sources:
        source.name = "non-unique-name"
    dsDoc.write(dsPath)

    backend = getFileSystemBackend(dsPath)
    sources = await backend.getSources()
    assert len(sources) == len(dsDoc.sources)


async def test_missingUFOError(writableTestFont):
    dsDoc = writableTestFont.dsDoc
    dsPath = writableTestFont.path
    dsDoc.sources[0].path += ".invalid"
    dsDoc.write(dsPath)

    with pytest.raises(FileNotFoundError, match=r".*\.invalid$"):
        _ = getFileSystemBackend(dsPath)


async def test_write_italicAngle(writableTestFont):
    sources = await writableTestFont.getSources()
    assert sources["light-condensed"].italicAngle == 0
    sources["light-condensed"].italicAngle = -15
    await writableTestFont.putSources(sources)

    reopenedFont = getFileSystemBackend(writableTestFont.path)
    reopenedSources = await reopenedFont.getSources()
    assert reopenedSources["light-condensed"].italicAngle == -15


async def test_rtl_kerning(writableRTLTestFont):
    ufoPath = writableRTLTestFont.dsDoc.sources[0].path
    reader = UFOReaderWriter(ufoPath)
    ufoGroups = reader.readGroups()
    ufoKerning = reader.readKerning()

    allFontraKerning = await writableRTLTestFont.getKerning()
    fontraKerning = allFontraKerning["kern"]

    ltrPairs = [("V", "@A"), ("@T", "@o")]
    rtlPairs = [("@yeh.isol", "@heh.fina"), ("tehArabic.isol", "@jim.isol.alt")]

    _modifyFontraPairs(fontraKerning.values, ltrPairs, -10)
    _modifyFontraPairs(fontraKerning.values, rtlPairs, -20)

    _modifyUFOPairs(ufoKerning, ltrPairs, -10, False)
    _modifyUFOPairs(ufoKerning, rtlPairs, -20, True)

    await writableRTLTestFont.putKerning(allFontraKerning)

    ufoGroupsAfter = reader.readGroups()
    ufoKerningAfter = reader.readKerning()

    assert ufoGroups == ufoGroupsAfter
    assert ufoKerning == ufoKerningAfter


def _modifyFontraPairs(kerningValues, pairs, delta):
    for left, right in pairs:
        kerningValues[left][right][0] += delta


def _modifyUFOPairs(kerning, pairs, delta, swap):
    if swap:
        pairs = [(right, left) for left, right in pairs]

    pairs = [(_toUfoGroup(left, 1), _toUfoGroup(right, 2)) for left, right in pairs]

    for pair in pairs:
        kerning[pair] += delta


def _toUfoGroup(name, side):
    return f"public.kern{side}.{name[1:]}" if name[0] == "@" else name


async def test_glyphClassifications(rtlTestFont):
    expectedLTRGlyphs = {
        "A",
        "B",
        "C",
        "O",
        "T",
        "V",
        "W",
        "a",
        "b",
        "c",
        "d",
        "e",
        "four",
        "four.denominator",
        "four.numerator",
        "four.tlf",
        "fourinferior",
        "foursuperior",
        "o",
        "one",
        "one.denominator",
        "one.numerator",
        "one.tlf",
        "oneinferior",
        "onesuperior",
        "ordfeminine",
        "ordmasculine",
        "three",
        "three.denominator",
        "three.numerator",
        "three.tlf",
        "threeinferior",
        "threesuperior",
        "two",
        "two.denominator",
        "two.numerator",
        "two.tlf",
        "twoinferior",
        "twosuperior",
        "v",
        "w",
        "z",
        "zero",
        "zero.denominator",
        "zero.numerator",
        "zero.tlf",
        "zeroinferior",
        "zerosuperior",
    }
    expectedRTLGlyphs = {
        "alef",
        "alef.fina",
        "alef.isol",
        "alefHamzeAbove",
        "alefHamzeAbove.fina",
        "alefHamzeAbove.isol",
        "alefHamzeBelow",
        "alefHamzeBelow.fina",
        "alefHamzeBelow.isol",
        "alefMaghsureh",
        "alefMaghsureh.alt",
        "alefMaghsureh.fina",
        "alefMaghsureh.fina.alt",
        "alefMaghsureh.isol",
        "alefMaghsureh.isol.alt",
        "allah",
        "beh",
        "beh.fina",
        "beh.init",
        "beh.isol",
        "beh.medi",
        "dal",
        "dal.fina",
        "dal.isol",
        "eyn",
        "eyn.alt",
        "eyn.fina",
        "eyn.fina.alt",
        "eyn.fina.jump.alt",
        "eyn.init",
        "eyn.init.alt",
        "eyn.isol",
        "eyn.isol.alt",
        "eyn.medi",
        "feh",
        "feh.fina",
        "feh.init",
        "feh.isol",
        "feh.medi",
        "ghaf",
        "ghaf.fina",
        "ghaf.init",
        "ghaf.isol",
        "ghaf.medi",
        "hah",
        "hah.alt",
        "hah.fina",
        "hah.fina.alt",
        "hah.init",
        "hah.init.alt",
        "hah.isol",
        "hah.isol.alt",
        "hah.medi",
        "hah.medi.alt",
        "heh",
        "heh.fina",
        "heh.init",
        "heh.isol",
        "heh.medi",
        "jim",
        "jim.alt",
        "jim.fina",
        "jim.fina.alt",
        "jim.init",
        "jim.init.alt",
        "jim.isol",
        "jim.isol.alt",
        "jim.medi",
        "jim.medi.alt",
        "kafArabic",
        "kafArabic.fina",
        "kafArabic.init",
        "kafArabic.isol",
        "kafArabic.medi",
        "kheh",
        "kheh.fina",
        "kheh.init",
        "kheh.isol",
        "kheh.medi",
        "lam",
        "lam.fina",
        "lam.init",
        "lam.init_alef.fina",
        "lam.init_alefHamzeAbove.fina",
        "lam.init_alefHamzeBelow.fina",
        "lam.isol",
        "lam.medi",
        "lam.medi_alef.fina",
        "lam.medi_alefHamzeAbove.fina",
        "lam.medi_alefHamzeBelow.fina",
        "mim",
        "mim.fina",
        "mim.init",
        "mim.isol",
        "mim.medi",
        "noon",
        "noon.fina",
        "noon.init",
        "noon.isol",
        "noon.medi",
        "reh",
        "reh.fina",
        "reh.isol",
        "sad",
        "sad.fina",
        "sad.init",
        "sad.isol",
        "sad.medi",
        "shin",
        "shin.fina",
        "shin.init",
        "shin.isol",
        "shin.medi",
        "sin",
        "sin.fina",
        "sin.init",
        "sin.isol",
        "sin.medi",
        "ta",
        "ta.fina",
        "ta.init",
        "ta.isol",
        "ta.medi",
        "teh",
        "teh.fina",
        "teh.init",
        "teh.isol",
        "teh.medi",
        "tehArabic",
        "tehArabic.fina",
        "tehArabic.isol",
        "unencodedrtlglyph",
        "vav",
        "vav.fina",
        "vav.isol",
        "yehArabic",
        "yehArabic.fina",
        "yehArabic.init",
        "yehArabic.isol",
        "yehArabic.medi",
        "zad",
        "zad.fina",
        "zad.init",
        "zad.isol",
        "zad.medi",
        "zal",
        "zal.fina",
        "zal.isol",
        "zeh",
        "zeh.fina",
        "zeh.isol",
    }
    assert (rtlTestFont.ltrGlyphs, rtlTestFont.rtlGlyphs) == (
        expectedLTRGlyphs,
        expectedRTLGlyphs,
    )


async def test_putGlyphInfos(writableTestFont):
    newGlyphsInfos = {
        "dot": {"category": "Mark", "subcategory": "Nonspacing"},
        "A": {"subcategory": "Ligature"},
        "B": {"custom": "anything"},
    }

    async with aclosing(writableTestFont):
        glyphInfos = await writableTestFont.getGlyphInfos()
        assert glyphInfos == {}
        await writableTestFont.putGlyphInfos(newGlyphsInfos)

    reopenedFont = getFileSystemBackend(writableTestFont.path)
    glyphInfos = await reopenedFont.getGlyphInfos()
    assert glyphInfos == newGlyphsInfos


async def test_noWriteOnRead(writableTestFont):
    # Test that we don't write metainfo.plist when simply opening a font

    varPath = writableTestFont.path
    singlePath = writableTestFont.dsDoc.sources[0].path
    await writableTestFont.aclose()

    for fontPath in [varPath, singlePath]:
        font = getFileSystemBackend(fontPath)
        ufoPath = font.dsDoc.sources[0].path
        await font.aclose()

        metaInfoPath = pathlib.Path(ufoPath) / "metainfo.plist"
        metaInfo = plistlib.loads(metaInfoPath.read_bytes())

        # Serialize with non-standard formatting
        metaInfoPath.write_bytes(plistlib.dumps(metaInfo, pretty_print=False))

        metaInfoTextBefore = metaInfoPath.read_text()

        # Open/read, metainfo.plist should not have changed
        font = getFileSystemBackend(fontPath)
        glyph = await font.getGlyph("A")
        assert glyph is not None

        metaInfoTextAfter = metaInfoPath.read_text()
        assert metaInfoTextBefore == metaInfoTextAfter

        # Write/close, *now* we expect a changed metainfo.plist
        await font.putGlyph("A", glyph, [ord("A")])
        await font.aclose()

        metaInfoTextAfter = metaInfoPath.read_text()
        assert metaInfoTextBefore != metaInfoTextAfter


expectedConditionalSubstitutions = ConditionalSubstitutions(
    featureTags=["rclt"],
    rules=[
        SubstitutionRule(
            name="fold_I_serifs",
            conditionSets=[
                SubstitutionConditionSet(
                    conditions=[
                        SubstitutionCondition(
                            name="width", minValue=0.0, maxValue=328.0
                        )
                    ]
                )
            ],
            substitutions={"I": "I.narrow"},
        ),
        SubstitutionRule(
            name="fold_S_terminals",
            conditionSets=[
                SubstitutionConditionSet(
                    conditions=[
                        SubstitutionCondition(
                            name="width", minValue=0.0, maxValue=1000.0
                        ),
                        SubstitutionCondition(
                            name="weight", minValue=0.0, maxValue=500.0
                        ),
                    ]
                )
            ],
            substitutions={"S": "S.closed"},
        ),
    ],
)


async def test_readWriteConditionalSubstitutions(writableTestFont):
    substitutions = await writableTestFont.getConditionalSubstitutions()
    assert substitutions == expectedConditionalSubstitutions

    modfiedExpected = deepcopy(expectedConditionalSubstitutions)
    modfiedExpected.rules[1].substitutions["A"] = "B"

    await writableTestFont.putConditionalSubstitutions(modfiedExpected)
    await writableTestFont.aclose()

    reopenedFont = getFileSystemBackend(writableTestFont.path)
    reopenedSubstitutions = await reopenedFont.getConditionalSubstitutions()
    assert reopenedSubstitutions == modfiedExpected


def fileNamesFromDir(path):
    return sorted(p.name for p in path.iterdir())


def unpackSources(sources):
    return [
        {k: getattr(s, k) for k in ["location", "styleName", "filename", "layerName"]}
        for s in sources
    ]

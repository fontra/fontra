import * as hb from "harfbuzzjs";
import { assert, enumerate, mapObjectValues, range, reversed } from "./utils.ts";

export function getShaper(shaperSupport) {
  const shaperClass = shaperSupport.fontData ? HBShaper : DumbShaper;

  return new shaperClass(shaperSupport);
}

export const MAX_UNICODE = 0x0110000;

class ShaperBase {
  static _emulatedFeatureTags = [];

  constructor(shaperSupport) {
    const {
      nominalGlyphFunc,
      glyphOrder,
      isGlyphMarkFunc,
      insertMarkers,
      fallbackXAdvance,
      disableEmulation,
    } = shaperSupport;

    this.glyphOrder = glyphOrder;
    this.isGlyphMarkFunc = isGlyphMarkFunc;
    this.insertMarkers = insertMarkers?.filter((marker) =>
      this.constructor._emulatedFeatureTags.includes(marker.tag)
    );
    this.emulatedDefaultValues = !disableEmulation
      ? Object.fromEntries(
          this.constructor._emulatedFeatureTags.map((emulatedTag) => [
            emulatedTag,
            !this.insertMarkers ||
              !!this.insertMarkers.find(({ tag }) => tag === emulatedTag),
          ])
        )
      : {};
    this.fallbackXAdvance = fallbackXAdvance ?? 500;

    if (glyphOrder) {
      this.glyphNameToID = {};
      for (const [i, glyphName] of enumerate(glyphOrder)) {
        this.glyphNameToID[glyphName] = i;
      }
    }
    this.nominalGlyph = nominalGlyphFunc
      ? (codePoint) =>
          codePoint >= MAX_UNICODE
            ? this.glyphOrder[codePoint - MAX_UNICODE]
            : nominalGlyphFunc(codePoint)
      : null;
  }

  _getInitialSkipEmulatedFeatures(emulatedFeatures) {
    if (!emulatedFeatures) {
      emulatedFeatures = {};
    }
    return new Set(
      this.constructor._emulatedFeatureTags.filter(
        (tag) => !(emulatedFeatures[tag] ?? this.emulatedDefaultValues[tag])
      )
    );
  }

  getGlyphNameCodePoint(glyphName) {
    let glyphID = this.glyphNameToID[glyphName];
    if (glyphID === undefined) {
      glyphID = this.glyphOrder.length;
      this.glyphOrder.push(glyphName);
      this.glyphNameToID[glyphName] = glyphID;
    }
    return glyphID + MAX_UNICODE;
  }

  getFeatureInfo(otTableTag) {
    return otTableTag == "GPOS-emulated"
      ? this.insertMarkers
        ? Object.fromEntries(
            this.constructor._emulatedFeatureTags.map((tag) => [
              `${tag}-emulated`,
              {
                defaultOn: this.emulatedDefaultValues[tag],
              },
            ])
          )
        : {}
      : null;
  }

  applyEmulatedPositioning(
    glyphs,
    glyphObjects,
    skipFeatures,
    kerningPairFunc,
    direction,
    messageFunc = null
  ) {
    const isRTL = direction == "rtl";

    if (!skipFeatures?.has("curs")) {
      applyCursiveAttachments(glyphs, glyphObjects, isRTL, messageFunc);
    }

    if (kerningPairFunc && !skipFeatures?.has("kern")) {
      applyKerning(glyphs, kerningPairFunc, isRTL, messageFunc);
    }

    if (!skipFeatures?.has("mark")) {
      applyMarkToBasePositioning(glyphs, glyphObjects, isRTL, messageFunc);
    }

    if (!skipFeatures?.has("mkmk")) {
      applyMarkToMarkPositioning(glyphs, glyphObjects, isRTL, messageFunc);
    }
  }
}

class HBShaper extends ShaperBase {
  static _emulatedFeatureTags = ["curs", "kern", "mark", "mkmk"];

  constructor(shaperSupport) {
    super(shaperSupport);
    const { fontData } = shaperSupport;

    this.blob = new hb.Blob(fontData);
    this.face = new hb.Face(this.blob, 0);
    this.font = new hb.Font(this.face);

    this.fontFuncs = new hb.FontFuncs();

    if (this.nominalGlyph) {
      this.fontFuncs.setNominalGlyphFunc((font, codePoint) =>
        this._getNominalGlyph(font, codePoint)
      );
    }

    if (this.glyphOrder) {
      this.fontFuncs.setGlyphHAdvanceFunc((font, glyphID) =>
        this._getHAdvanceFunc(font, glyphID)
      );
    }

    const subFont = this.font.subFont();
    subFont.setFuncs(this.fontFuncs);
    this.font = subFont;
  }

  shape(codePoints, glyphObjects, options) {
    const { variations, features, direction, script, language } = options;

    if (!codePoints.length) {
      return { glyphs: [], requiredGlyphs: [], direction };
    }

    const buffer = new hb.Buffer();
    buffer.addCodePoints(codePoints);

    buffer.setClusterLevel(1); // HB_BUFFER_CLUSTER_LEVEL_MONOTONE_CHARACTERS
    if (direction) {
      let hbDirection;
      switch (direction) {
        case "ltr":
          hbDirection = hb.Direction.LTR;
          break;
        case "rtl":
          hbDirection = hb.Direction.RTL;
          break;
        default:
          throw new Error(`Unknown or unsupported direction: ${direction}`);
      }
      buffer.setDirection(hbDirection);
    }
    if (script) {
      buffer.setScript(hb.otTagToScript(script));
    }
    if (language) {
      buffer.setLanguage(hb.otTagToLanguage(language));
    }

    buffer.guessSegmentProperties(); // Guess script, language and direction if not provided.

    this.font.setVariations(
      Object.entries(variations || {}).map(
        ([axis, value]) => new hb.Variation(axis, value)
      )
    );

    this._messages = options.trace ? [] : null;
    this._glyphsAtBreakIndex = null;
    this._previousGlyphsSerialized = null;
    const emulatedFeaturesMessageFunc = options.trace
      ? (glyphs, message) =>
          this._emulatedFeaturesMessageFunc(glyphs, message, options.traceBreakIndex)
      : null;

    const { skipFeatures, messageFunc } = this.setupInsertFeatures(
      options,
      emulatedFeaturesMessageFunc
    );

    this._glyphObjects = glyphObjects;

    if (messageFunc) {
      buffer.setMessageFunc(messageFunc);
      messageFunc(buffer, this.font, "start processing");
    }

    hb.shape(
      this.font,
      buffer,
      (features ?? []).map(([tag, value]) => new hb.Feature(tag, value))
    );

    const glyphs = this.getGlyphInfoFromBuffer(buffer);

    // If we are *not* using the message API (we're not tracing, and *all* insertMarkers
    // indicate that emulation should be done "at the end"), then we may still have some
    // emulation to do.
    if (glyphObjects) {
      this.applyEmulatedPositioning(
        glyphs,
        glyphObjects,
        skipFeatures,
        options.kerningPairFunc,
        options.direction,
        emulatedFeaturesMessageFunc
      );
    }

    emulatedFeaturesMessageFunc?.(glyphs, "end processing");

    delete this._glyphObjects;

    let requiredGlyphs = glyphs.map((g) => g.glyphname);
    if (this._glyphsAtBreakIndex) {
      requiredGlyphs = Array.from(
        new Set(requiredGlyphs.concat(this._glyphsAtBreakIndex.map((g) => g.glyphname)))
      );
    }

    return {
      glyphs: this._glyphsAtBreakIndex ?? glyphs,
      shaperMessages: this._messages,
      direction,
      requiredGlyphs,
    };
  }

  getGlyphInfoFromBuffer(buffer) {
    const glyphs = buffer.getGlyphInfosAndPositions();

    const bufferContainsUnicode =
      buffer.getContentType() != hb.BufferContentType.GLYPHS;

    if (bufferContainsUnicode) {
      // Convert Unicode code points to glyph IDs
      glyphs.forEach((glyph) => {
        const glyphName = this.nominalGlyph(glyph.codepoint);
        glyph.codepoint = glyphName ? (this.glyphNameToID[glyphName] ?? 0) : 0;
      });
    }

    glyphs.forEach((glyph) => {
      const glyphName = this.glyphOrder
        ? this.glyphOrder[glyph.codepoint]
        : this.font.glyphName(glyph.codepoint);
      if (glyph.xAdvance == undefined || bufferContainsUnicode) {
        // 1. During the GSUB phase, the positioning fields are undefined, so
        //    we fill them in so we can render something.
        // 2. When the buffer has been populated with code points, the
        //    positioning fields are still zero, which doesn't render nice.
        glyph.xAdvance = Math.round(
          this._glyphObjects[glyphName]?.xAdvance ?? this.fallbackXAdvance
        );
        glyph.yAdvance = 0; // TODO
        glyph.xOffset = 0;
        glyph.yOffset = 0;
      }

      glyph.glyphname = glyphName;
      glyph.mark = this.face.getGlyphClass(glyph.codepoint) == hb.GlyphClass.MARK;

      if (glyph.mark) {
        glyph.xAdvance = 0; // Force marks to be zero-width
      }
    });

    return glyphs;
  }

  setupInsertFeatures(options, emulatedFeaturesMessageFunc) {
    const { emulatedFeatures, kerningPairFunc, direction } = options;

    const messages = this._messages;

    const skipFeatures = this._getInitialSkipEmulatedFeatures(emulatedFeatures);

    if (
      !messages &&
      !this.insertMarkers?.some(({ lookupId }) => lookupId !== undefined)
    ) {
      // An "undefined" lookupId means "do the emulation after HB is done"
      // So if all lookupIds are undefined, we don't need to use the insertion
      // mechanism at all.
      return { skipFeatures, messageFunc: null };
    }

    const isRTL = direction == "rtl";

    let gposPhase = false;
    let glyphsFollowWritingDirection = true;

    const messageFunc = (buffer, font, message) => {
      const match =
        gposPhase || messages ? message.match(/(^start )?lookup (\d+)/) : null;
      const lookupId = match ? parseInt(match[2]) : undefined;

      if (gposPhase) {
        if (match?.[1] || message.startsWith("end table GPOS")) {
          let glyphs;
          const glyphObjects = this._glyphObjects;
          let didModify = false;
          const beforeLookupId = lookupId;

          for (const { tag, lookupId } of this.insertMarkers ?? []) {
            if (
              !skipFeatures.has(tag) &&
              (beforeLookupId >= lookupId || beforeLookupId == undefined)
            ) {
              if (glyphs == undefined) {
                glyphs = this.getGlyphInfoFromBuffer(buffer);
                if (isRTL) {
                  glyphs.reverse();
                }
              }

              const applyDidModify = applyEmulatedPositioningForFeature(
                tag,
                glyphs,
                glyphObjects,
                kerningPairFunc,
                isRTL,
                emulatedFeaturesMessageFunc
              );

              didModify ||= applyDidModify;

              skipFeatures.add(tag);
            }
          }

          if (didModify) {
            if (isRTL) {
              glyphs.reverse();
            }
            buffer.updateGlyphPositions(glyphs);
          }
        }
      } else if (message.startsWith("start table GPOS")) {
        gposPhase = true;
      }

      if (messages) {
        if (message.startsWith("start postprocess-glyphs")) {
          glyphsFollowWritingDirection = false;
        }

        const glyphs = this.getGlyphInfoFromBuffer(buffer);
        if (glyphsFollowWritingDirection && isRTL) {
          glyphs.reverse();
        }

        if (options.traceBreakIndex == messages.length) {
          this._glyphsAtBreakIndex = glyphs;
        }

        const glyphsSerialized = JSON.stringify(glyphs);

        const debugInfo = this.debugInfo;
        const sourceInfo = debugInfo
          ? debugInfo["com.github.fonttools.feaLib"]?.[gposPhase ? "GPOS" : "GSUB"]?.[
              lookupId
            ]
          : undefined;
        const sourceLocation = sourceInfo?.[0];
        const lookupName = sourceInfo?.[1];

        messages.push({
          message,
          changed:
            this._previousGlyphsSerialized &&
            glyphsSerialized != this._previousGlyphsSerialized,
          sourceLocation,
          lookupName,
        });

        this._previousGlyphsSerialized = glyphsSerialized;

        if (message.startsWith("end table GPOS")) {
          glyphsFollowWritingDirection = false;
        }
      }

      return true;
    };

    return { skipFeatures, messageFunc };
  }

  _emulatedFeaturesMessageFunc(glyphs, message, traceBreakIndex) {
    if (traceBreakIndex == this._messages.length) {
      this._glyphsAtBreakIndex = copyGlyphInfos(glyphs);
    }

    const glyphsSerialized = JSON.stringify(glyphs);

    this._messages.push({
      message,
      changed: glyphsSerialized != this._previousGlyphsSerialized,
    });

    this._previousGlyphsSerialized = glyphsSerialized;
  }

  _getNominalGlyph(font, codePoint) {
    const glyphName = this.nominalGlyph(codePoint);
    return glyphName ? (this.glyphNameToID[glyphName] ?? 0) : 0;
  }

  _getHAdvanceFunc(font, glyphID) {
    const glyphName = this.glyphOrder[glyphID];
    return Math.round(this._glyphObjects[glyphName]?.xAdvance ?? this.fallbackXAdvance);
  }

  getFeatureInfo(otTableTag) {
    let info = super.getFeatureInfo(otTableTag);
    if (info) {
      return info;
    }

    const tags = this.face.getTableFeatureTags(otTableTag);
    info = {};

    for (const [featureIndex, tag] of enumerate(tags)) {
      if (tag in info) {
        continue;
      }
      const nameIds = this.face.getFeatureNameIds(otTableTag, featureIndex);
      info[tag] = nameIds?.uiLabelNameId
        ? { uiLabelName: this.face.getName(nameIds.uiLabelNameId, "en") }
        : {};
    }

    return info;
  }

  getScriptAndLanguageInfo() {
    const results = [];

    for (const otTableTag of ["GSUB", "GPOS"]) {
      const tableResults = {};
      this.face.getTableScriptTags(otTableTag).forEach((script, scriptIndex) => {
        tableResults[script] = [];
        this.face.getScriptLanguageTags(otTableTag, scriptIndex).forEach((language) => {
          tableResults[script].push(language);
        });
      });

      results.push(tableResults);
    }

    // Merge GSUB and GPOS
    const result = results[0];

    for (const [script, languages] of Object.entries(results[1])) {
      if (results[script]) {
        languages.forEach((language) => {
          if (!result[script].includes(language)) {
            result[script].push(language);
          }
        });
      } else {
        results[script] = languages;
      }
      results[script].sort();
    }

    return result;
  }

  get debugInfo() {
    if (this._debugInfo === undefined) {
      const debgTable = this.face.referenceTable("Debg");
      this._debugInfo = debgTable
        ? JSON.parse(new TextDecoder().decode(debgTable))
        : null;
    }

    return this._debugInfo;
  }
}

function applyEmulatedPositioningForFeature(
  tag,
  glyphs,
  glyphObjects,
  kerningPairFunc,
  isRTL,
  emulatedFeaturesMessageFunc
) {
  let applyDidModify = false;

  switch (tag) {
    case "curs":
      applyDidModify = applyCursiveAttachments(
        glyphs,
        glyphObjects,
        isRTL,
        emulatedFeaturesMessageFunc
      );
      break;
    case "kern":
      applyDidModify = applyKerning(
        glyphs,
        kerningPairFunc,
        isRTL,
        emulatedFeaturesMessageFunc
      );
      break;
    case "mark":
      applyDidModify = applyMarkToBasePositioning(
        glyphs,
        glyphObjects,
        isRTL,
        emulatedFeaturesMessageFunc
      );
      break;
    case "mkmk":
      applyDidModify = applyMarkToMarkPositioning(
        glyphs,
        glyphObjects,
        isRTL,
        emulatedFeaturesMessageFunc
      );
      break;
  }

  return applyDidModify;
}

class DumbShaper extends ShaperBase {
  shape(codePoints, glyphObjects, options) {
    const { direction } = options;
    const glyphs = [];

    for (const [i, codePoint] of enumerate(codePoints)) {
      const glyphName = this.nominalGlyph(codePoint);

      glyphs.push({
        codepoint: glyphName ? this.glyphNameToID[glyphName] : 0,
        cluster: i,
        flags: 0,
        glyphname: glyphName ?? ".notdef",
        mark: false,
        xAdvance: Math.round(
          glyphObjects[glyphName]?.xAdvance ?? this.fallbackXAdvance
        ),
        yAdvance: 0,
        xOffset: 0,
        yOffset: 0,
      });
    }

    if (direction === "rtl") {
      glyphs.reverse();
    }

    const requiredGlyphs = glyphs.map((g) => g.glyphname);

    return { glyphs, requiredGlyphs, direction };
  }

  getFeatureInfo(otTableTag) {
    return {};
  }

  getScriptAndLanguageInfo() {
    return {};
  }
}

export function applyKerning(
  glyphs,
  pairFunc,
  rightToLeft = false,
  messageFunc = null
) {
  let didModify = false;
  let previousGlyph;

  const adjustForDirection = rightToLeft ? (i) => glyphs.length - i + 1 : (i) => i;

  messageFunc?.(glyphs, "start emulated feature 'kern'");

  glyphs.forEach((glyph, index) => {
    if (glyph.mark) {
      return;
    }
    const glyphName = glyph.glyphname;
    if (previousGlyph != undefined) {
      const displayIndex =
        messageFunc && rightToLeft ? adjustForDirection(index) : index;

      messageFunc?.(
        glyphs,
        `try kerning glyphs at ${displayIndex - 1},${displayIndex}`
      );
      const previousGlyphName = previousGlyph.glyphname;
      const kernValue = Math.round(pairFunc(previousGlyphName, glyphName) ?? 0);
      if (kernValue) {
        if (rightToLeft) {
          glyph.xAdvance += kernValue;
          glyph.xOffset += kernValue;
        } else {
          previousGlyph.xAdvance += kernValue;
        }
        messageFunc?.(glyphs, `kerned glyphs at ${displayIndex - 1},${displayIndex}`);
        didModify = true;
      }
      messageFunc?.(
        glyphs,
        `tried kerning glyphs at ${displayIndex - 1},${displayIndex}`
      );
    }
    previousGlyph = glyph;
  });

  if (!didModify) {
    messageFunc?.(glyphs, "skipped emulated feature 'kern' because no glyph matches");
  }

  messageFunc?.(glyphs, "end emulated feature 'kern'");

  return didModify;
}

export function applyCursiveAttachments(
  glyphs,
  glyphObjects,
  rightToLeft = false,
  messageFunc
) {
  let didModify = false;

  const [leftPrefix, rightPrefix] = rightToLeft ? ["exit", "entry"] : ["entry", "exit"];
  const adjustForDirection = rightToLeft ? (i) => glyphs.length - 1 - i : (i) => i;

  let previousGlyph;
  let previousXAdvance = 0;
  let previousExitAnchors = {};

  messageFunc?.(glyphs, "start emulated feature 'curs'");

  for (const [glyphIndex, glyph] of enumerate(glyphs)) {
    if (glyph.mark) {
      continue;
    }

    const glyphObject = glyphObjects[glyph.glyphname];
    if (!glyphObject) {
      previousExitAnchors = {};
      continue;
    }

    const entryAnchors = collectAnchors(
      glyphIndex,
      glyphObject.propagatedAnchors,
      leftPrefix
    );

    for (const suffix of Object.keys(entryAnchors)) {
      const exitAnchor = previousExitAnchors[suffix];
      if (exitAnchor) {
        const entryAnchor = entryAnchors[suffix];

        messageFunc?.(
          glyphs,
          `cursive attaching glyph at ${adjustForDirection(
            glyphIndex
          )} to glyph at ${adjustForDirection(exitAnchor.glyphIndex)}`
        );

        // Horizontal adjustment
        previousGlyph.xAdvance = Math.max(
          0,
          Math.round(previousGlyph.xAdvance + exitAnchor.x - previousXAdvance)
        );
        glyph.xAdvance = Math.max(0, glyph.xAdvance - Math.round(entryAnchor.x));
        glyph.xOffset -= Math.round(entryAnchor.x);

        // Vertical adjustment
        glyph.yOffset = Math.round(
          previousGlyph.yOffset + exitAnchor.y - entryAnchor.y
        );

        didModify = true;

        messageFunc?.(
          glyphs,
          `cursive attached glyph at ${adjustForDirection(
            glyphIndex
          )} to glyph at ${adjustForDirection(exitAnchor.glyphIndex)}`
        );

        break;
      }
    }

    previousGlyph = glyph;
    previousXAdvance = glyphObject.xAdvance;
    previousExitAnchors = collectAnchors(
      glyphIndex,
      glyphObject.propagatedAnchors,
      rightPrefix
    );
  }

  if (!didModify) {
    messageFunc?.(glyphs, "skipped emulated feature 'curs' because no glyph matches");
  }

  messageFunc?.(glyphs, "end emulated feature 'curs'");

  return didModify;
}

export function applyMarkToBasePositioning(
  glyphs,
  glyphObjects,
  rightToLeft = false,
  messageFunc = null
) {
  return _applyMarkPositioning(glyphs, glyphObjects, rightToLeft, false, messageFunc);
}

export function applyMarkToMarkPositioning(
  glyphs,
  glyphObjects,
  rightToLeft = false,
  messageFunc = null
) {
  return _applyMarkPositioning(glyphs, glyphObjects, rightToLeft, true, messageFunc);
}

// hb-ot-layout.hh
const IS_LIG_BASE = 0x10;

function _applyMarkPositioning(
  glyphs,
  glyphObjects,
  rightToLeft,
  markToMark,
  messageFunc
) {
  // For simplicity, we treat non-ligatures as ligatures with a single component
  let baseAnchors = [{}];
  let didModify = false;
  let baseLigatureId = 0;
  let previousCluster = -1;

  const featureTag = markToMark ? "mkmk" : "mark";

  messageFunc?.(glyphs, `start emulated feature '${featureTag}'`);

  const ordered = rightToLeft ? reversed : (v) => v;

  for (const [glyphIndex, glyph] of enumerate(ordered(glyphs))) {
    const glyphObject = glyphObjects[glyph.glyphname];
    if (!glyphObject) {
      baseAnchors = [{}];
      continue;
    }

    // Digging into HarfBuzz internals to get ligature info so we can do
    // mark-to-ligature positioning
    const ligatureProps = (glyph.var1 >> 16) & 0xff;
    const componentLigatureId = ligatureProps >> 5;
    const componentIndexOneBased = ligatureProps & 0x0f;

    if (!glyph.mark) {
      // HarfBuzz flags every ligature substitution result as a ligature. Treat
      // it as one only if it has numbered anchors ("top_1"); otherwise marks
      // attach to it as to a base, as with a MarkBasePos lookup.
      const isLigature =
        ligatureProps & IS_LIG_BASE &&
        hasLigatureAnchors(glyphObject.propagatedAnchors);
      baseLigatureId = isLigature ? ligatureProps >> 5 : 0;
      const numLigatureComponents = isLigature ? ligatureProps & 0x0f : 1;

      if (markToMark) {
        // Set up an array with empty anchor dicts, to be populated by
        // marks, for mark-to-mark positioning
        baseAnchors = splitLigatureAnchors(numLigatureComponents, {});
      } else {
        const glyphAnchors = collectAnchors(
          glyphIndex,
          glyphObject.propagatedAnchors,
          "",
          "",
          glyph.xOffset - (rightToLeft ? 0 : glyph.xAdvance),
          glyph.yOffset
        );

        if (isLigature) {
          baseAnchors = splitLigatureAnchors(numLigatureComponents, glyphAnchors);
        } else {
          baseLigatureId = 0;

          const newBaseAnchors = glyphAnchors;

          if (glyph.cluster != previousCluster) {
            baseAnchors = [newBaseAnchors];
          } else {
            // We're still in the same cluster, don't throw away the previous base anchors
            baseAnchors.splice(-1, 1, {
              ...moveAnchors(
                baseAnchors.at(-1),
                rightToLeft ? glyph.xAdvance : -glyph.xAdvance
              ),
              ...newBaseAnchors,
            });
          }
        }
      }
    } else {
      // NOTE: for marks, we *don't* use glyphObject.propagedAnchors, but
      // only the anchors defined in the glyph proper.
      const markAnchors = collectAnchors(glyphIndex, glyphObject.anchors, "_");

      // If a mark has the same ligature id as the ligature, it attaches to it
      // and it will have a (1-based) ligature component indicating which component
      // it attaches to. If it has a different ligature id or the component is 0,
      // then it attaches to the last component in the ligature.

      const componentIndex =
        baseLigatureId == componentLigatureId && componentIndexOneBased
          ? componentIndexOneBased - 1
          : baseAnchors.length - 1;

      for (const anchorName of Object.keys(markAnchors)) {
        const baseAnchor = baseAnchors[componentIndex][anchorName];
        if (baseAnchor) {
          const markAnchor = markAnchors[anchorName];

          messageFunc?.(
            glyphs,
            `attaching mark glyph at ${glyphIndex} to glyph at ${baseAnchor.glyphIndex}`
          );

          glyph.xOffset = Math.round(baseAnchor.x - markAnchor.x);
          glyph.yOffset = Math.round(baseAnchor.y - markAnchor.y);
          didModify = true;

          messageFunc?.(
            glyphs,
            `attached mark glyph at ${glyphIndex} to glyph at ${baseAnchor.glyphIndex}`
          );

          break;
        }
      }

      if (markToMark) {
        // We don't use glyphObject.propagedAnchors for marks
        const markBaseAnchors = collectAnchors(
          glyphIndex,
          glyphObject.anchors,
          "",
          "_"
        );
        for (const [anchorName, markAnchor] of Object.entries(markBaseAnchors)) {
          baseAnchors[componentIndex][anchorName] = {
            name: anchorName,
            x: markAnchor.x + glyph.xOffset,
            y: markAnchor.y + glyph.yOffset,
            glyphIndex,
          };
        }
      }
    }

    previousCluster = glyph.cluster;
  }

  if (!didModify) {
    messageFunc?.(
      glyphs,
      `skipped emulated feature '${featureTag}' because no glyph matches`
    );
  }

  messageFunc?.(glyphs, `end emulated feature '${featureTag}'`);

  return didModify;
}

function collectAnchors(
  glyphIndex,
  anchors,
  prefix = "",
  skipPrefix = "",
  dx = 0,
  dy = 0
) {
  const lenPrefix = prefix.length;
  const anchorsBySuffix = {};

  for (const { name, x, y } of anchors || []) {
    if (name.startsWith(prefix) && (!skipPrefix || !name.startsWith(skipPrefix))) {
      const suffix = name.slice(lenPrefix);
      if (!(suffix in anchorsBySuffix)) {
        anchorsBySuffix[suffix] = { name, x: x + dx, y: y + dy, glyphIndex };
      }
    }
  }

  return anchorsBySuffix;
}

function hasLigatureAnchors(anchors) {
  return (anchors || []).some(({ name }) => /^.+_\d+$/.test(name));
}

function splitLigatureAnchors(numLigatureComponents, anchors) {
  const ligatureAnchors = new Array(numLigatureComponents).fill(null).map(() => ({}));

  for (const [anchorName, anchor] of Object.entries(anchors)) {
    const match = anchorName.match(/^(.+)_(\d+)$/);
    if (!match) {
      continue;
    }
    const baseAnchorName = match[1];
    const componentIndex = parseInt(match[2]) - 1; // base 1
    if (componentIndex >= numLigatureComponents || baseAnchorName == "caret") {
      // Invalid anchor number or caret anchor
      continue;
    }
    ligatureAnchors[componentIndex][baseAnchorName] = anchor;
  }

  return ligatureAnchors;
}

export function characterGlyphMapping(clusters, numChars) {
  /*
   * This implements character to glyph mapping and vice versa, using
   * cluster information from HarfBuzz. It should be correct for HB
   * clustering support levels 0 and 1, see:
   *
   *     https://harfbuzz.github.io/working-with-harfbuzz-clusters.html
   *
   * "Each character belongs to the cluster that has the highest cluster
   * value not larger than its initial cluster value.""
   *
   * (ported from FontGoggles)
   */

  const sortedUniqueClusters = [...new Set(clusters)].sort((a, b) => a - b);
  assert(!sortedUniqueClusters.length || sortedUniqueClusters.at(-1) < numChars);
  assert(!sortedUniqueClusters.length || sortedUniqueClusters[0] == 0);

  const clusterToChars = new Map();

  for (let i = 0; i < sortedUniqueClusters.length; i++) {
    const cl = sortedUniqueClusters[i];
    const clNext = sortedUniqueClusters[i + 1] ?? numChars;
    const chars = [...range(cl, clNext)];
    clusterToChars.set(cl, chars);
  }

  const glyphToChars = clusters.map((cl) => clusterToChars.get(cl));
  const charToGlyphs = new Array(numChars).fill(null).map((item) => []);

  glyphToChars.forEach((charIndices, glyphIndex) => {
    charIndices.forEach((ci) => {
      charToGlyphs[ci].push(glyphIndex);
    });
  });

  charToGlyphs.forEach((glyphIndices) => glyphIndices.sort((a, b) => a - b));

  return { glyphToChars, charToGlyphs };
}

function copyGlyphInfos(glyphs) {
  return glyphs.map((glyph) => ({ ...glyph }));
}

function moveAnchors(anchors, dx = 0, dy = 0) {
  return mapObjectValues(anchors, (anchor) => ({
    ...anchor,
    x: anchor.x + dx,
    y: anchor.y + dy,
  }));
}

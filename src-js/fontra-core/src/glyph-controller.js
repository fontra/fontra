import {
  pointInConvexPolygon,
  rectIntersectsPolygon,
  simplePolygonArea,
} from "./convex-hull.js";
import {
  DiscreteVariationModel,
  findNearestLocationIndex,
} from "./discrete-variation-model.js";
import { VariationError } from "./errors.js";
import { filterPathByPointIndices } from "./path-functions.js";
import { PathHitTester } from "./path-hit-tester.js";
import {
  centeredRect,
  rectFromPoints,
  rectToPoints,
  sectRect,
  unionRect,
} from "./rectangle.ts";
import {
  getRepresentation,
  registerRepresentationFactory,
} from "./representation-cache.js";
import { setPopFirst } from "./set-ops.js";
import {
  Transform,
  decomposedToTransform,
  prependTransformToDecomposed,
} from "./transform.js";
import {
  areGuidelinesCompatible,
  assert,
  compare,
  enumerate,
  filterObject,
  mapObjectValues,
  normalizeGuidelines,
  parseSelection,
  range,
  reversed,
  zip,
} from "./utils.ts";
import { addItemwise } from "./var-funcs.js";
import { StaticGlyph, copyComponent } from "./var-glyph.js";
import {
  locationToString,
  makeDefaultLocation,
  makeSparseLocation,
  makeSparseNormalizedLocation,
  normalizeLocation,
} from "./var-model.js";
import { VarPackedPath, joinPaths } from "./var-path.js";

export const BACKGROUND_LAYER_SEPARATOR = "^";

export class VariableGlyphController {
  constructor(glyph, fontController) {
    this.glyph = glyph;
    this._fontController = fontController;
    this._getGlyphFunc = (glyphName) => fontController.getGlyph(glyphName);
    this._locationToSourceIndex = {};
    this._layerGlyphControllers = {};
    this._layerNameToSourceIndex = {};
    this._sourceIndexToSourceLayerNames = new Map();
    this._locationStringToSourceIndex = null;
  }

  get name() {
    return this.glyph.name;
  }

  get axes() {
    return this.glyph.axes;
  }

  get sources() {
    return this.glyph.sources;
  }

  get layers() {
    return this.glyph.layers;
  }

  get fontAxesSourceSpace() {
    return this._fontController.fontAxesSourceSpace;
  }

  get fontSources() {
    return this._fontController.sources;
  }

  get combinedAxes() {
    if (this._combinedAxes === undefined) {
      this._setupAxisMapping();
    }
    return this._combinedAxes;
  }

  get glyphAxisNames() {
    return new Set(this.axes.map((axis) => axis.name));
  }

  get fontAxisNames() {
    if (this._fontAxisNames === undefined) {
      const glyphAxisNames = this.glyphAxisNames;
      this._fontAxisNames = new Set(
        this.fontAxesSourceSpace
          .map((axis) => axis.name)
          .filter((axisName) => !glyphAxisNames.has(axisName))
      );
    }
    return this._fontAxisNames;
  }

  get continuousFontAxisNames() {
    return new Set(
      this.fontAxesSourceSpace.filter((axis) => !axis.values).map((axis) => axis.name)
    );
  }

  get discreteFontAxisNames() {
    return new Set(
      this.fontAxesSourceSpace.filter((axis) => !!axis.values).map((axis) => axis.name)
    );
  }

  getSourceName(source) {
    return source.name || this.fontSources[source.locationBase]?.name;
  }

  getSourceLocation(source) {
    return { ...this.fontSources?.[source.locationBase]?.location, ...source.location };
  }

  _setupAxisMapping() {
    const combinedAxes = Array.from(this.axes);
    const glyphAxisNames = this.glyphAxisNames;

    for (let fontAxis of this.fontAxesSourceSpace) {
      if (!glyphAxisNames.has(fontAxis.name)) {
        combinedAxes.push(fontAxis);
      }
    }
    this._combinedAxes = combinedAxes;
  }

  getSourceIndex(sourceLocation) {
    const locationStr = locationToString(sourceLocation);
    // TODO: fix the unboundedness of the _locationToSourceIndex cache
    if (!(locationStr in this._locationToSourceIndex)) {
      this._locationToSourceIndex[locationStr] = this._getSourceIndex(sourceLocation);
    }
    return this._locationToSourceIndex[locationStr];
  }

  _getSourceIndex(sourceLocation) {
    sourceLocation = this.expandNLIAxes(sourceLocation);
    for (let i = 0; i < this.sources.length; i++) {
      const source = this.sources[i];
      if (source.inactive) {
        continue;
      }
      const location = this.getSourceLocation(source);
      const seen = new Set();
      let found = true;
      for (const axis of this.axes.concat(this.fontAxesSourceSpace)) {
        if (seen.has(axis.name)) {
          // Skip font axis if we have a glyph axis by that name
          continue;
        }
        seen.add(axis.name);
        let varValue = sourceLocation[axis.name];
        let sourceValue = location[axis.name];
        if (varValue === undefined) {
          varValue = axis.defaultValue;
        }
        if (sourceValue === undefined) {
          sourceValue = axis.defaultValue;
        }
        if (Math.abs(varValue - sourceValue) > 0.000000001) {
          found = false;
          break;
        }
      }
      if (found) {
        return i;
      }
    }
    return undefined;
  }

  getAllComponentNames() {
    // Return a set of all component names used by all layers of all sources
    const componentNames = new Set();
    for (const layer of Object.values(this.glyph.layers)) {
      for (const component of layer.glyph.components) {
        componentNames.add(component.name);
      }
    }
    return componentNames;
  }

  clearCaches() {
    this.clearDeltasCache();
    this.clearModelCache();
  }

  clearDeltasCache() {
    // Call this when a source layer changed
    delete this._deltas;
  }

  clearModelCache() {
    // Call this when global or local design spaces changed
    delete this._model;
    delete this._deltas;
    delete this._sourceInterpolationStatus;
    delete this._combinedAxes;
    delete this._fontAxisNames;
    this._locationToSourceIndex = {};
    this._layerGlyphControllers = {};
    this._layerNameToSourceIndex = {};
    this._sourceIndexToSourceLayerNames = new Map();
    this._locationStringToSourceIndex = null;
  }

  get model() {
    if (this._model === undefined) {
      const locations = this.sources
        .filter((source) => !source.inactive)
        .map((source) => this.getSourceLocation(source));
      this._model = new DiscreteVariationModel(locations, this.combinedAxes);
    }
    return this._model;
  }

  _getLocationErrors() {
    // XXXX This method is currently not used, and also broken wrt. discrete axes
    const locationStrings = this.sources.map((source) =>
      source.inactive
        ? null
        : locationToString(
            makeSparseNormalizedLocation(
              normalizeLocation(source.location, this.combinedAxes)
            )
          )
    );
    const bag = {};
    for (const [i, s] of enumerate(locationStrings)) {
      if (s) {
        if (bag[s]) {
          bag[s].push(i);
        } else {
          bag[s] = [i];
        }
      }
    }
    return locationStrings.map((s) =>
      bag[s]?.length > 1
        ? `location is not unique in sources ${bag[s] // TODO: translation
            .map((i) => this.sources[i].name)
            .join(", ")}`
        : null
    );
  }

  getDeltas(glyphDependencies) {
    if (this._deltas === undefined) {
      const masterValues = ensureGlyphCompatibility(
        this.sources
          .filter((source) => !source.inactive)
          .map((source) => ({
            sourceLocation: this.getDenseSourceLocationForSource(source),
            glyph: this.layers[source.layerName].glyph,
          })),
        glyphDependencies
      );

      this._deltas = this.model.getDeltas(masterValues);
    }
    return this._deltas;
  }

  async getDeltasAsync() {
    const glyphDependencies = await getGlyphAndDependenciesShallow(
      this.name,
      this._getGlyphFunc
    );
    return this.getDeltas(glyphDependencies);
  }

  get sourceInterpolationStatus() {
    if (this._sourceInterpolationStatus === undefined) {
      this._sourceInterpolationStatus = this._computeSourceInterpolationStatus();
    }
    return this._sourceInterpolationStatus;
  }

  _computeSourceInterpolationStatus() {
    const status = new Array(this.sources.length);
    status.fill({});
    for (const sourcesInfo of this._splitSourcesByDiscreteLocation()) {
      const { errors, referenceLayerName } = this._computeInterpolStatusForSources(
        sourcesInfo.sources,
        sourcesInfo.defaultSourceLayerName
      );

      for (const { sourceIndex, source, discreteLocationKey } of sourcesInfo.sources) {
        if (this._modelErrors?.[i]) {
          status[sourceIndex] = {
            error: this._modelErrors[i],
            isModelError: true,
            discreteLocationKey,
          };
        } else {
          const error = errors[referenceLayerName][source.layerName];
          status[sourceIndex] = error
            ? { error, discreteLocationKey }
            : { discreteLocationKey };
        }
      }
    }
    return status;
  }

  _computeInterpolStatusForSources(sources, defaultSourceLayerName) {
    const layerGlyphs = {};
    for (const { source } of sources) {
      if (source.layerName in layerGlyphs) {
        continue;
      }
      layerGlyphs[source.layerName] = stripNonInterpolatablesAndSortAnchors(
        this.layers[source.layerName].glyph
      );
    }

    let layerNames = Object.keys(layerGlyphs);
    layerNames = [
      defaultSourceLayerName,
      ...layerNames.filter((name) => name !== defaultSourceLayerName),
    ].slice(0, Math.ceil(layerNames.length / 2));

    const errors = {};
    let referenceLayerName = defaultSourceLayerName;
    for (const layerName of layerNames) {
      errors[layerName] = checkInterpolationCompatibility(
        layerName,
        layerGlyphs,
        errors
      );
      if (Object.keys(errors[layerName]).length <= sources.length / 2) {
        // The number of incompatible sources is half of all sources or less:
        // we've found the optimal reference layer.
        referenceLayerName = layerName;
        break;
      }
    }
    return { errors, referenceLayerName };
  }

  _splitSourcesByDiscreteLocation() {
    const splitSources = {};
    for (const [sourceIndex, source] of enumerate(this.sources)) {
      const splitLoc = this.model.splitDiscreteLocation(this.getSourceLocation(source));
      const key = JSON.stringify(splitLoc.discreteLocation);
      if (!(key in splitSources)) {
        const defaultSourceIndex = this.model.getDefaultSourceIndexForDiscreteLocation(
          splitLoc.discreteLocation
        );
        const defaultSourceLayerName = this.sources[defaultSourceIndex].layerName;
        splitSources[key] = { sources: [], defaultSourceIndex, defaultSourceLayerName };
      }
      splitSources[key].sources.push({ sourceIndex, source, discreteLocationKey: key });
    }
    return Object.values(splitSources);
  }

  getInterpolationContributions(sourceLocation) {
    sourceLocation = this.expandNLIAxes(sourceLocation);
    const contributions = this.model.getSourceContributions(sourceLocation);

    let sourceIndex = 0;
    const orderedContributions = [];
    for (const source of this.sources) {
      if (source.inactive) {
        orderedContributions.push(null);
      } else {
        const value = contributions[sourceIndex];
        orderedContributions.push(value);
        sourceIndex++;
      }
    }
    return orderedContributions;
  }

  async getLayerGlyphController(layerName, sourceIndex) {
    const cacheKey = `${layerName}/${sourceIndex}`;
    let instanceController = this._layerGlyphControllers[cacheKey];
    if (instanceController === undefined) {
      const layer = this.layers[layerName];
      if (layer) {
        instanceController = new StaticGlyphController(
          this.name,
          layer.glyph,
          sourceIndex,
          layerName,
          undefined,
          this
        );
        await instanceController.setupComponents(
          this._getGlyphFunc,
          filterLocation(
            this.getSourceLocation(this.sources[sourceIndex]),
            this.fontAxisNames
          ),
          this.fontAxisNames
        );
      } else {
        instanceController = null;
      }
      this._layerGlyphControllers[cacheKey] = instanceController;
    }
    return instanceController;
  }

  async instantiate(sourceLocation) {
    const glyphDependencies = await getGlyphAndDependenciesShallow(
      this.name,
      this._getGlyphFunc
    );
    return this.instantiateSync(sourceLocation, glyphDependencies);
  }

  instantiateSync(sourceLocation, glyphDependencies) {
    let { instance, errors } = this.model.interpolateFromDeltas(
      sourceLocation,
      this.getDeltas(glyphDependencies)
    );
    if (errors) {
      errors = errors.map((error) => {
        return { ...error, glyphs: [this.name] };
      });
    }
    return { instance, errors };
  }

  async instantiateController(sourceLocation, layerName) {
    let sourceIndex = this.getSourceIndex(sourceLocation);
    sourceLocation = this.expandNLIAxes(sourceLocation);

    if (!layerName || !(layerName in this.layers)) {
      if (sourceIndex !== undefined) {
        layerName = this.sources[sourceIndex].layerName;
      }
    }
    if (layerName && sourceIndex === undefined) {
      for (const [i, source] of enumerate(this.sources)) {
        if (source.layerName === layerName) {
          sourceIndex = i;
          break;
        }
      }
    }

    if (layerName != undefined && sourceIndex != undefined) {
      return await this.getLayerGlyphController(layerName, sourceIndex);
    }

    const { instance, errors } = await this.instantiate(sourceLocation);

    if (!instance) {
      throw new Error("assert -- instance is undefined");
    }
    const instanceController = new StaticGlyphController(
      this.name,
      instance,
      sourceIndex,
      layerName,
      errors,
      this
    );

    await instanceController.setupComponents(
      this._getGlyphFunc,
      filterLocation(sourceLocation, this.fontAxisNames),
      this.fontAxisNames
    );
    return instanceController;
  }

  getDenseSourceLocationForSourceIndex(sourceIndex) {
    return this.getDenseSourceLocationForSource(this.sources[sourceIndex]);
  }

  splitLocation(location) {
    const glyphAxisNames = this.glyphAxisNames;

    const fontLocation = {};
    const glyphLocation = {};

    for (const [axisName, axisValue] of Object.entries(location)) {
      if (glyphAxisNames.has(axisName)) {
        glyphLocation[axisName] = axisValue;
      } else {
        fontLocation[axisName] = axisValue;
      }
    }

    return { fontLocation, glyphLocation };
  }

  getDenseSourceLocationForSource(source) {
    const sourceLocation = this.getSourceLocation(source);
    return { ...this.getDenseDefaultSourceLocation(), ...sourceLocation };
  }

  getDenseDefaultSourceLocation() {
    const fontDefaultLocation = makeDefaultLocation(this.fontAxesSourceSpace);
    const glyphDefaultLocation = makeDefaultLocation(this.axes);
    return { ...fontDefaultLocation, ...glyphDefaultLocation };
  }

  findNearestSourceForSourceLocation(sourceLocation, skipInactive = false) {
    sourceLocation = this.expandNLIAxes(sourceLocation);

    // Ensure locations are *not* sparse

    const defaultLocation = Object.fromEntries(
      this.combinedAxes.map((axis) => [axis.name, axis.defaultValue])
    );

    const targetLocation = { ...defaultLocation, ...sourceLocation };
    const sourceIndexMapping = [];
    const activeLocations = [];
    for (const [index, source] of enumerate(this.sources)) {
      if (source.inactive) {
        continue;
      }
      sourceIndexMapping.push(index);
      activeLocations.push({ ...defaultLocation, ...this.getSourceLocation(source) });
    }

    const nearestIndex = findNearestLocationIndex(targetLocation, activeLocations);
    return sourceIndexMapping[nearestIndex];
  }

  getSourceIndexForLayerName(layerName) {
    let sourceIndex = this._layerNameToSourceIndex[layerName];
    if (sourceIndex === undefined) {
      for (const i of range(this.sources.length)) {
        const names = this.getSourceLayerNamesForSourceIndex(i);
        const layerNames = names.map((layer) => layer.fullName);
        if (layerNames.includes(layerName)) {
          sourceIndex = i;
          break;
        }
      }
    }
    return sourceIndex;
  }

  getSourceLayerNamesForSourceIndex(sourceIndex) {
    let sourceLayerNames = this._sourceIndexToSourceLayerNames.get(sourceIndex);

    if (!sourceLayerNames) {
      const source = this.sources[sourceIndex];
      if (!source) {
        return []; // Hmm
      }
      this._layerNameToSourceIndex[source.layerName] = sourceIndex;

      const layerNamePrefix = source.layerName + BACKGROUND_LAYER_SEPARATOR;
      const layerNames = Object.keys(this.glyph.layers).filter(
        (layerName) =>
          layerName.startsWith(layerNamePrefix) &&
          layerName.length > layerNamePrefix.length
      );
      layerNames.forEach((layerName) => {
        this._layerNameToSourceIndex[layerName] = sourceIndex;
      });
      sourceLayerNames = [{ fullName: source.layerName, shortName: null }];
      sourceLayerNames.push(
        ...layerNames.map((layerName) => ({
          fullName: layerName,
          shortName: layerName.slice(layerNamePrefix.length),
        }))
      );
      this._sourceIndexToSourceLayerNames.set(sourceIndex, sourceLayerNames);
    }

    return sourceLayerNames;
  }

  getSourceIndexForSourceLocationString(sourceLocationString) {
    if (!this._locationStringToSourceIndex) {
      this._buildLocationStringToSourceIndexMapping();
    }
    return this._locationStringToSourceIndex[sourceLocationString];
  }

  _buildLocationStringToSourceIndexMapping() {
    this._locationStringToSourceIndex = {};
    for (const [sourceIndex, source] of enumerate(this.sources)) {
      this._locationStringToSourceIndex[this.getSparseLocationStringForSource(source)] =
        sourceIndex;
    }
  }

  getSparseLocationStringForSource(source) {
    return this.getSparseLocationStringForSourceLocation(
      this.getSourceLocation(source)
    );
  }

  getSparseLocationStringForSourceLocation(sourceLocation) {
    return locationToString(makeSparseLocation(sourceLocation, this.combinedAxes));
  }

  getSparseDefaultLocationString() {
    return locationToString(
      makeSparseLocation(this.getDenseDefaultSourceLocation(), this.combinedAxes)
    );
  }

  expandNLIAxes(sourceLocation) {
    return mapLocationExpandNLI(sourceLocation, this.axes);
  }

  foldNLIAxes(sourceLocation) {
    return mapLocationFoldNLI(sourceLocation);
  }

  async getGlyphDependenciesDeep() {
    const glyphNames = new Set();

    for (const compoName of this.getAllComponentNames()) {
      const glyphDependencies = await getGlyphAndDependenciesDeep(
        compoName,
        this._getGlyphFunc
      );
      for (const glyphName of Object.keys(glyphDependencies)) {
        glyphNames.add(glyphName);
      }
    }

    return glyphNames;
  }
}

export class StaticGlyphController {
  constructor(name, instance, sourceIndex, layerName, errors, varGlyph) {
    this.name = name;
    this.instance = instance;
    this.sourceIndex = sourceIndex;
    this.layerName = layerName;
    this.errors = errors;
    this.varGlyph = varGlyph;
    this.canEdit = layerName != undefined;
    this.components = [];
  }

  async setupComponents(getGlyphFunc, parentLocation, fontAxisNames) {
    this.components = [];
    const componentErrors = [];
    for (const compo of this.instance.components) {
      const glyphDependencies = await getGlyphAndDependenciesDeep(
        compo.name,
        getGlyphFunc
      );
      const compoController = new ComponentController(
        compo,
        parentLocation,
        glyphDependencies,
        fontAxisNames,
        [this.name]
      );
      if (compoController.errors) {
        componentErrors.push(...compoController.errors);
      }
      this.components.push(compoController);
    }
    this._extendErrors(componentErrors);
  }

  _extendErrors(errors) {
    if (!errors.length) {
      return;
    }
    if (!this.errors) {
      this.errors = [];
    }
    this.errors.push(...errors);
  }

  get xAdvance() {
    return this.instance.xAdvance;
  }

  get yAdvance() {
    return this.instance.yAdvance;
  }

  get leftMargin() {
    return this.bounds ? this.bounds.xMin : undefined;
  }

  get rightMargin() {
    return this.bounds ? this.instance.xAdvance - this.bounds.xMax : undefined;
  }

  get verticalOrigin() {
    return this.instance.verticalOrigin;
  }

  get anchors() {
    return this.instance.anchors;
  }

  get guidelines() {
    return this.instance.guidelines;
  }

  get path() {
    return this.instance.path;
  }

  get backgroundImage() {
    return this.instance.backgroundImage;
  }

  get flattenedPath() {
    return getRepresentation(this, "flattenedPath");
  }

  get flattenedPath2d() {
    return getRepresentation(this, "flattenedPath2d");
  }

  get closedContoursPath2d() {
    return getRepresentation(this, "closedContoursPath2d");
  }

  get componentsPath() {
    return getRepresentation(this, "componentsPath");
  }

  get bounds() {
    return getRepresentation(this, "bounds");
  }

  get controlBounds() {
    return getRepresentation(this, "controlBounds");
  }

  get isEmptyIsh() {
    return getRepresentation(this, "isEmptyIsh");
  }

  get convexHull() {
    return getRepresentation(this, "convexHull");
  }

  get convexHullArea() {
    return getRepresentation(this, "convexHullArea");
  }

  get pathHitTester() {
    return getRepresentation(this, "pathHitTester");
  }

  get flattenedPathHitTester() {
    return getRepresentation(this, "flattenedPathHitTester");
  }

  get propagatedAnchors() {
    return getRepresentation(this, "propagatedAnchors");
  }

  getSelectionBounds(selection, getBackgroundImageBoundsFunc = undefined) {
    if (!selection.size) {
      return undefined;
    }

    let {
      point: pointIndices,
      component: componentIndices,
      anchor: anchorIndices,
      backgroundImage: backgroundImageIndices,
    } = parseSelection(selection);

    pointIndices = pointIndices || [];
    componentIndices = componentIndices || [];
    anchorIndices = anchorIndices || [];
    backgroundImageIndices = backgroundImageIndices || [];

    const selectionRects = [];
    if (pointIndices.length) {
      const pathBounds = filterPathByPointIndices(
        this.instance.path,
        pointIndices
      ).getBounds();
      if (pathBounds) {
        selectionRects.push(pathBounds);
      }
    }

    for (const componentIndex of componentIndices) {
      const component = this.components[componentIndex];
      if (!component || !component.bounds) {
        continue;
      }
      selectionRects.push(component.bounds);
    }

    for (const anchorIndex of anchorIndices) {
      const anchor = this.instance.anchors[anchorIndex];
      if (anchor) {
        selectionRects.push(centeredRect(anchor.x, anchor.y, 0));
      }
    }

    for (const imageIndex of backgroundImageIndices) {
      assert(imageIndex == 0, "we currently only support a single bg image");
      const backgroundImage = this.instance.backgroundImage;
      if (!backgroundImage) {
        continue;
      }
      if (!getBackgroundImageBoundsFunc) {
        continue;
      }
      const backgroundImageBounds = getBackgroundImageBoundsFunc(
        backgroundImage.identifier
      );
      if (!backgroundImageBounds) {
        // might be undefined if the image is not loaded yet
        continue;
      }
      const rectPoly = rectToPoints(backgroundImageBounds);
      const affine = decomposedToTransform(backgroundImage.transformation);
      const polygon = rectPoly.map((point) => affine.transformPointObject(point));

      selectionRects.push(rectFromPoints(polygon));
    }

    return unionRect(...selectionRects);
  }
}

registerRepresentationFactory(StaticGlyphController, "flattenedPath", (glyph) => {
  return joinPaths([glyph.instance.path, glyph.componentsPath]);
});

registerRepresentationFactory(StaticGlyphController, "flattenedPath2d", (glyph) => {
  const flattenedPath2d = new Path2D();
  glyph.flattenedPath.drawToPath2d(flattenedPath2d);
  return flattenedPath2d;
});

registerRepresentationFactory(
  StaticGlyphController,
  "closedContoursPath2d",
  (glyph) => {
    const closedContoursPath2d = new Path2D();
    const path = glyph.flattenedPath;
    if (path.contourInfo.every((contour) => contour.isClosed)) {
      // No open contours found, just use flattenedPath2d
      return glyph.flattenedPath2d;
    }
    for (const [i, contour] of enumerate(path.contourInfo)) {
      if (contour.isClosed) {
        path.drawContourToPath2d(closedContoursPath2d, i);
      }
    }
    return closedContoursPath2d;
  }
);

registerRepresentationFactory(StaticGlyphController, "componentsPath", (glyph) => {
  return joinPaths(glyph.components.map((compo) => compo.path));
});

registerRepresentationFactory(StaticGlyphController, "bounds", (glyph) => {
  return glyph.flattenedPath.getBounds();
});

registerRepresentationFactory(StaticGlyphController, "controlBounds", (glyph) => {
  return glyph.flattenedPath.getControlBounds();
});

registerRepresentationFactory(StaticGlyphController, "isEmptyIsh", (glyph) => {
  let startPoint = 0;
  for (const contour of glyph.flattenedPath.contourInfo) {
    const endPoint = contour.endPoint;
    if (endPoint - startPoint > 1) {
      // If the contour has more than two points, we consider it not empty-ish
      return false;
    }
    startPoint = endPoint + 1;
  }
  return true;
});

registerRepresentationFactory(StaticGlyphController, "convexHull", (glyph) => {
  return glyph.flattenedPath.getConvexHull();
});

registerRepresentationFactory(StaticGlyphController, "convexHullArea", (glyph) => {
  return glyph.convexHull ? Math.abs(simplePolygonArea(glyph.convexHull)) : 0;
});

registerRepresentationFactory(StaticGlyphController, "pathHitTester", (glyph) => {
  return new PathHitTester(glyph.path, glyph.controlBounds);
});

registerRepresentationFactory(
  StaticGlyphController,
  "flattenedPathHitTester",
  (glyph) => {
    return new PathHitTester(glyph.flattenedPath, glyph.controlBounds);
  }
);

registerRepresentationFactory(StaticGlyphController, "propagatedAnchors", (glyph) => {
  // TODO: analyze the component traversal strategy and see what we really need.

  // Try to behave similar to glyphsLib, and only let "receiving anchors" through
  // for the component that is closest to the origin. We should only do that if
  // we are a mark ligature glyph, but we can't know that here for sure. Still,
  // the presence of a receiving mark in the "closest" component could be a clue.

  const hasReceivingAnchors = glyph.components.some((compo) =>
    compo.anchors.some((anchor) => anchor.name?.startsWith("_"))
  );

  const closestToOrigin = hasReceivingAnchors
    ? findClosestToOrigin(glyph.components)
    : null;

  const componentAnchors = glyph.components.map((compo) =>
    !hasReceivingAnchors || compo === closestToOrigin
      ? compo.anchors
      : compo.anchors.filter((anchor) => anchor.name && !anchor.name.startsWith("_"))
  );
  componentAnchors.reverse();

  return glyph.anchors.concat(componentAnchors.flat());
});

function findClosestToOrigin(components) {
  // Weird heuristic, but matches glyphsLib
  if (!components.length) {
    return null;
  }

  const withDistance = components.map((compo) => ({
    compo,
    distance: Math.hypot(...boundsOrigin(compo)),
  }));

  withDistance.sort((a, b) => a.distance - b.distance);

  return withDistance[0].compo;
}

function boundsOrigin(compo) {
  const bounds = compo.controlBounds;
  return bounds ? [bounds.xMin, bounds.yMin] : [0, 0];
}

class ComponentController {
  constructor(
    compo,
    parentLocation,
    glyphDependencies,
    fontAxisNames,
    parentGlyphNames
  ) {
    this.compo = compo;
    const { path, anchors, errors } = flattenComponent(
      compo,
      glyphDependencies,
      parentLocation,
      parentGlyphNames,
      fontAxisNames
    );

    this.path = path;
    this.errors = errors;

    const componentAnchor =
      compo.customData?.["com.glyphsapp.component.anchor"] || undefined;

    this.anchors = componentAnchor?.includes("_")
      ? upgradeLigatureAnchors(componentAnchor, anchors)
      : anchors;
  }

  get path2d() {
    if (this._path2d === undefined) {
      this._path2d = new Path2D();
      this.path.drawToPath2d(this._path2d);
    }
    return this._path2d;
  }

  get bounds() {
    if (this._bounds === undefined) {
      this._bounds = this.path.getBounds();
    }
    return this._bounds;
  }

  get controlBounds() {
    if (this._controlBounds === undefined) {
      this._controlBounds = this.path.getControlBounds();
    }
    return this._controlBounds;
  }

  get convexHull() {
    if (this._convexHull === undefined) {
      this._convexHull = this.path.getConvexHull();
    }
    return this._convexHull;
  }

  get unpackedContours() {
    if (this._unpackedContours === undefined) {
      const unpackedContours = [];
      for (let i = 0; i < this.path.numContours; i++) {
        const contour = this.path.getUnpackedContour(i);
        contour.controlBounds = this.path.getControlBoundsForContour(i);
        unpackedContours.push(contour);
      }
      this._unpackedContours = unpackedContours;
    }
    return this._unpackedContours;
  }

  intersectsRect(rect) {
    const controlBounds = this.controlBounds;
    return (
      controlBounds &&
      sectRect(rect, controlBounds) &&
      (pointInConvexPolygon(rect.xMin, rect.yMin, this.convexHull) ||
        rectIntersectsPolygon(rect, this.convexHull)) &&
      this.unpackedContours.some(
        (contour) =>
          sectRect(rect, contour.controlBounds) &&
          rectIntersectsPolygon(rect, contour.points)
      )
    );
  }
}

function flattenComponent(
  compo,
  glyphDependencies,
  parentLocation,
  parentGlyphNames,
  fontAxisNames
) {
  let componentErrors = [];
  const paths = [];
  const allAnchors = [];
  for (const { path, anchors, errors } of iterFlattenedComponentPaths(
    compo,
    glyphDependencies,
    parentLocation,
    parentGlyphNames,
    fontAxisNames
  )) {
    paths.push(path);
    allAnchors.push(...anchors);
    if (errors) {
      componentErrors.push(...errors);
    }
  }
  if (!componentErrors.length) {
    componentErrors = undefined;
  }
  return { path: joinPaths(paths), anchors: allAnchors, errors: componentErrors };
}

function* iterFlattenedComponentPaths(
  compo,
  glyphDependencies,
  parentLocation,
  parentGlyphNames,
  fontAxisNames,
  transformation = null,
  seenGlyphNames = null
) {
  if (!seenGlyphNames) {
    seenGlyphNames = new Set();
  } else if (seenGlyphNames.has(compo.name)) {
    // Avoid infinite recursion
    return;
  }
  seenGlyphNames.add(compo.name);
  parentGlyphNames = [...parentGlyphNames, compo.name];

  const compoLocation = mergeLocations(parentLocation, compo.location);
  const glyph = glyphDependencies[compo.name];
  let inst, instErrors;
  if (!glyph) {
    // console.log(`component glyph ${compo.name} was not found`);
    inst = makeMissingComponentPlaceholderGlyph();
  } else {
    const { instance, errors } = glyph.instantiateSync(
      compoLocation,
      glyphDependencies
    );
    inst = instance;
    instErrors = errors?.map((error) => {
      return { ...error, glyphs: parentGlyphNames };
    });
    if (!inst.path.numPoints && !inst.components.length) {
      inst = makeEmptyComponentPlaceholderGlyph();
    }
  }
  let t = decomposedToTransform(compo.transformation);
  if (transformation) {
    t = transformation.transform(t);
  }

  if (inst.path.numPoints) {
    yield {
      path: inst.path.transformed(t),
      anchors: inst.anchors.map((anchor) => ({
        name: anchor.name,
        ...t.transformPointObject(anchor),
      })),
      errors: instErrors,
    };
  }

  for (const subCompo of inst.components) {
    yield* iterFlattenedComponentPaths(
      subCompo,
      glyphDependencies,
      filterLocation(compoLocation, fontAxisNames),
      parentGlyphNames,
      fontAxisNames,
      t,
      seenGlyphNames
    );
  }
  seenGlyphNames.delete(compo.name);
}

export async function decomposeComponents(
  components,
  componentIndices,
  parentSourceLocation,
  getGlyphFunc
) {
  if (!componentIndices) {
    componentIndices = range(instance.components.length);
  }

  const newPaths = [];
  const newComponents = [];
  const newAnchors = [];
  for (const index of componentIndices) {
    const component = components[index];
    const baseGlyph = await getGlyphFunc(component.name);
    if (!baseGlyph) {
      // Missing base glyph
      continue;
    }
    const location = {
      ...parentSourceLocation,
      ...component.location,
    };

    const { instance: compoInstance, errors } = await baseGlyph.instantiate(location);
    const t = decomposedToTransform(component.transformation);
    newPaths.push(compoInstance.path.transformed(t));
    for (const nestedCompo of compoInstance.components) {
      const newComponent = copyComponent(nestedCompo);
      newComponent.transformation = prependTransformToDecomposed(
        t,
        nestedCompo.transformation
      );
      newComponents.push(newComponent);
    }
    for (const anchor of compoInstance.anchors) {
      const [x, y] = t.transformPoint(anchor.x, anchor.y);
      newAnchors.push({
        name: anchor.name,
        x,
        y,
      });
    }
  }
  const newPath = joinPaths(newPaths);
  return { path: newPath, components: newComponents, anchors: newAnchors };
}

function upgradeLigatureAnchors(componentAnchor, anchors) {
  // If the component was placed as a ligature mark, upgrade *its* anchors to
  // become ligature anchors, so subsequent marks can be attached correctly.
  // To achieve this, change any anchor's name to that of `componentAnchor`
  // - if the anchor is a base anchor (does not start with "_")
  // - and if `componentAnchor` starts with the anchor's name + "_"
  // - and if there exists a matching mark anchor: "_" + the anchor's name
  //
  // Example: if `componentAnchor` is "top_1", and our component has anchors
  // named "top" and "_top", then rename the "top" anchor to "top_1".

  anchors = anchors.map((anchor) =>
    anchor.name &&
    !anchor.name.startsWith("_") &&
    componentAnchor.startsWith(anchor.name + "_") &&
    anchors.find((otherAnchor) => otherAnchor.name == "_" + anchor.name)
      ? { ...anchor, name: componentAnchor }
      : anchor
  );
  return anchors;
}

export function getAxisBaseName(axisName) {
  return axisName.split("*", 1)[0];
}

function mapLocationExpandNLI(userLocation, axes) {
  const nliAxes = {};
  for (const axis of axes) {
    const baseName = axis.name.split("*", 1)[0];
    if (baseName !== axis.name) {
      if (!(baseName in nliAxes)) {
        nliAxes[baseName] = [];
      }
      nliAxes[baseName].push(axis.name);
    }
  }
  const location = {};
  for (const [baseName, value] of Object.entries(userLocation)) {
    for (const realName of nliAxes[baseName] || [baseName]) {
      location[realName] = value;
    }
  }
  return location;
}

function mapLocationFoldNLI(location, axes) {
  const userLocation = {};
  for (const [axisName, axisValue] of Object.entries(location)) {
    const baseName = axisName.split("*", 1)[0];
    userLocation[baseName] = axisValue;
  }
  return userLocation;
}

function mergeLocations(loc1, loc2) {
  if (!loc1) {
    return loc2 || {};
  }
  return { ...loc1, ...loc2 };
}

function filterLocation(loc, axisNames) {
  return Object.fromEntries(
    Object.entries(loc).filter((entry) => axisNames.has(entry[0]))
  );
}

function subsetLocation(location, axes) {
  const subsettedLocation = {};
  for (const axis of axes) {
    if (axis.name in location) {
      subsettedLocation[axis.name] = location[axis.name];
    }
  }
  return subsettedLocation;
}

function makeMissingComponentPlaceholderGlyph() {
  const path = new VarPackedPath();
  path.moveTo(0, 0);
  path.lineTo(0, 350);
  path.lineTo(350, 350);
  path.lineTo(350, 0);
  path.closePath();
  path.moveTo(20, 10);
  path.lineTo(175, 165);
  path.lineTo(330, 10);
  path.lineTo(340, 20);
  path.lineTo(185, 175);
  path.lineTo(340, 330);
  path.lineTo(330, 340);
  path.lineTo(175, 185);
  path.lineTo(20, 340);
  path.lineTo(10, 330);
  path.lineTo(165, 175);
  path.lineTo(10, 20);
  path.closePath();
  return StaticGlyph.fromObject({ path: path });
}

function makeEmptyComponentPlaceholderGlyph() {
  const path = new VarPackedPath();
  const numSq = 12;
  const side = 14;
  const dist = side * 2;

  function sq(x, y) {
    path.moveTo(x, y);
    path.lineTo(x, y + side);
    path.lineTo(x + side, y + side);
    path.lineTo(x + side, y);
    path.closePath();
  }

  for (const i of range(numSq)) {
    sq(dist * i, 0);
    sq(0, dist + dist * i);
    sq(dist + dist * i, 12 * dist);
    sq(12 * dist, dist * i);
  }

  return StaticGlyph.fromObject({ path: path });
}

function ensureGlyphCompatibility(layers, glyphDependencies) {
  const layerGlyphs = layers.map(({ glyph }) => glyph);

  const componentsAreCompatible = areComponentsCompatible(layerGlyphs);
  let componentCustomDatasAreCompatible = false;

  if (componentsAreCompatible) {
    componentCustomDatasAreCompatible = setupComponentLocationFallbackValues(
      layers,
      glyphDependencies
    );
  }

  const guidelinesAreCompatible = areGuidelinesCompatible(layerGlyphs);

  return layers.map(({ sourceLocation, glyph, componentLocationFallbackValues }) =>
    StaticGlyph.fromObject(
      {
        ...glyph,
        components: componentsAreCompatible
          ? normalizeComponents(
              glyph,
              sourceLocation,
              componentLocationFallbackValues,
              componentCustomDatasAreCompatible
            )
          : stripComponentCustomData(glyph.components),
        anchors: glyph.anchors.slice().sort((a, b) => compare(a.name, b.name)),
        guidelines: guidelinesAreCompatible
          ? normalizeGuidelines(glyph.guidelines, true)
          : [],
        backgroundImage: undefined, // The background image isn't meant to interpolate
      },
      true // noCopy
    )
  );
}

function areComponentsCompatible(glyphs) {
  const allComponents = glyphs.map((glyph) => glyph.components);
  const firstComponents = allComponents[0];

  for (const components of allComponents.slice(1)) {
    if (firstComponents.length != components.length) {
      return false;
    }
    for (const [a, b] of zip(firstComponents, components)) {
      if (a.name != b.name) {
        return false;
      }
    }
  }

  return true;
}

function setupComponentLocationFallbackValues(layers, glyphDependencies) {
  const componentInfo = layers[0].glyph.components.map((compo) => ({
    name: compo.name,
    usedAxisNames: new Set(),
    customData: compo.customData,
  }));

  let customDatasCompatible = true;

  const baseGlyphAxesByName = Object.fromEntries(
    componentInfo.map(({ name }) => [
      name,
      glyphDependencies[name]
        ? Object.fromEntries(
            glyphDependencies[name].combinedAxes.map((axis) => [axis.name, axis])
          )
        : {},
    ])
  );

  const baseGlyphAxisNames = mapObjectValues(
    baseGlyphAxesByName,
    (axesByName) => new Set(Object.keys(axesByName))
  );

  const numComponents = layers[0].glyph.components.length;

  // populate usedAxisNames, check customData
  for (const componentIndex of range(numComponents)) {
    for (const { sourceLocation, glyph } of layers) {
      const compo = glyph.components[componentIndex];
      const info = componentInfo[componentIndex];
      for (const axisName of Object.keys(compo.location)) {
        if (baseGlyphAxisNames[compo.name]?.has(axisName)) {
          info.usedAxisNames.add(axisName);
        }
      }

      try {
        const _ = addItemwise(info.customData, compo.customData);
      } catch (error) {
        customDatasCompatible = false;
      }
    }
  }

  // populate componentLocationFallbackValues
  for (const layer of layers) {
    layer.componentLocationFallbackValues = componentInfo.map(
      ({ name, usedAxisNames }) => {
        return Object.fromEntries(
          [...usedAxisNames].map((axisName) => [
            axisName,
            glyphDependencies[name].fontAxisNames.has(axisName)
              ? layer.sourceLocation[axisName]
              : baseGlyphAxesByName[name][axisName].defaultValue,
          ])
        );
      }
    );
  }

  return customDatasCompatible;
}

function normalizeComponents(
  glyph,
  sourceLocation,
  componentLocationFallbackValues,
  customDatasCompatible = true
) {
  const normalizedComponents = [];

  for (const [compo, fallbackValues] of zip(
    glyph.components,
    componentLocationFallbackValues
  )) {
    const location = {
      ...fallbackValues,
      ...filterObject(compo.location, (axisName, axisValue) =>
        fallbackValues.hasOwnProperty(axisName)
      ),
    };
    normalizedComponents.push({
      name: compo.name,
      transformation: compo.transformation,
      location,
      customData: customDatasCompatible ? compo.customData : {},
    });
  }

  return normalizedComponents;
}

function stripComponentCustomData(components) {
  return components.map((component) => ({
    name: component.name,
    transformation: component.transformation,
    location: component.location,
  }));
}

function areCustomDatasCompatible(customDatas) {
  if (customDatas.length <= 1) {
    return true;
  }

  console.log(customDatas);

  const firstCustomData = customDatas[0];

  for (const customData of customDatas.slice(1)) {
    try {
      addItemwise(firstCustomData, customData);
    } catch (error) {
      return false;
    }
  }

  return true;
}

function stripNonInterpolatablesAndSortAnchors(glyph) {
  return StaticGlyph.fromObject(
    {
      ...glyph,
      components: glyph.components.map((component) => {
        return {
          name: component.name,
          transformation: component.transformation,
          location: {},
          customData: {},
        };
      }),
      anchors: glyph.anchors.slice().sort((a, b) => compare(a.name, b.name)),
      guidelines: [],
      backgroundImage: undefined,
    },
    true // noCopy
  );
}

function checkInterpolationCompatibility(
  referenceLayerName,
  layerGlyphs,
  previousErrors
) {
  const referenceGlyph = layerGlyphs[referenceLayerName];
  const errors = {};
  for (const [layerName, glyph] of Object.entries(layerGlyphs)) {
    if (layerName === referenceLayerName) {
      continue;
    }
    if (layerName in previousErrors) {
      const error = previousErrors[layerName][referenceLayerName];
      if (error) {
        errors[layerName] = error;
      }
    } else {
      try {
        const _ = addItemwise(referenceGlyph, glyph);
      } catch (error) {
        errors[layerName] = error.message;
      }
    }
  }
  return errors;
}

async function getGlyphAndDependenciesShallow(glyphName, getGlyphFunc) {
  const glyphs = {};
  const glyph = await getGlyphFunc(glyphName);
  glyphs[glyphName] = glyph;

  for (const compoName of glyph.getAllComponentNames()) {
    if (!(compoName in glyphs)) {
      glyphs[compoName] = await getGlyphFunc(compoName);
    }
  }
  return glyphs;
}

async function getGlyphAndDependenciesDeep(glyphName, getGlyphFunc) {
  const glyphs = {};
  const todo = new Set([glyphName]);

  while (todo.size) {
    const glyphName = setPopFirst(todo);
    const glyph = await getGlyphFunc(glyphName);
    if (!glyph) {
      continue;
    }
    glyphs[glyphName] = glyph;
    for (const compoName of glyph.getAllComponentNames()) {
      if (!(compoName in glyphs)) {
        todo.add(compoName);
      }
    }
  }
  return glyphs;
}

export function roundComponentOrigins(components) {
  components.forEach((component) => {
    component.transformation.translateX = Math.round(
      component.transformation.translateX
    );
    component.transformation.translateY = Math.round(
      component.transformation.translateY
    );
  });
}

import { ObservableController } from "./observable-object.ts";

export const applicationSettingsController = new ObservableController({
  clipboardFormat: "glif",
  rectSelectLiveModifierKeys: false,
  glyphSourcesSortOptions: "by-axis-value",
  alwaysShowGlobalAxesInComponentLocation: false,
  sortComponentLocationGlyphAxes: true,
  disableAdHocMarks: false,
  shapingDebuggerShowIneffectiveItems: false,
  outputGlyphsShowKerningForAdvance: true,
  arrowKeyNudgeValue: 1,
  arrowKeyNudgeValueShift: 10,
  arrowKeyNudgeValueShiftControl: 100,
  plugins: [],
  physicalUnitScale: 1.0, // This scaling value calibrates the "Size" field of "Text layout options"
  pinEditingGlyphSide: "center", // left, center, right
});

export const applicationSettings = applicationSettingsController.model;

applicationSettingsController.synchronizeWithLocalStorage(
  "fontra-application-settings-"
);

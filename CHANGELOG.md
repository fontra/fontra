# Changelog for Fontra

## 2026-12-?? [version 2026.12.2]

### New Features

### Improvements

### Fixes

- [designspace backend] When font info is edited, only write the changed values to the UFOs, so values that differ between sources are no longer overwritten with those of the default source. [Issue 2791](https://github.com/fontra/fontra/issues/2791)
- [editor/sources panel] Fix the default sorting of sources, both in the "Sources" font info panel, and in the "Glyph sources" list in the designspace navigation panel in the glyph editor. [PR 2870](https://github.com/fontra/fontra/pull/2870)
- [plugins] Fix custom scene settings key behavior. [PR 2869](https://github.com/fontra/fontra/pull/2869)

## 2026-12-21 [version 2026.12.1]

### New features

- [plugins] Expose local plugins with a new web endpoint. This for a future version of the Plugin Manager panel. [PR 2868](https://github.com/fontra/fontra/pull/2868)

### Improvements

- [plugins/editor] Ask the user to reload the page after a change in plugin configuration. [PR 2865](https://github.com/fontra/fontra/pull/2865)
- [plugins] Enable plugins to use the settings-in-URL mehanism. [PR 2867](https://github.com/fontra/fontra/pull/2867)
- [fontra-pak] Shut down the Fontra server when Fontra Pak exits unexpectedly. This prevents orphan processes when the Fontra Pak application crashes. Contributed by Adrien Alais. [Issue 325](https://github.com/fontra/fontra-pak/issues/325), [PR 342](https://github.com/fontra/fontra-pak/pull/342)
- [fontra-pak] Improve layout and behavior of the preferences panel. Contributed by Adrien Alais. [PR 341](https://github.com/fontra/fontra-pak/pull/341)

## 2026-12-18 [version 2026.12.0]

### New features

- [editor] Make pin behavior during layout changes (such as designspace navigation) for the editing glyph customizable. [PR 2856](https://github.com/fontra/fontra/pull/2856)
- [editor] Add a customizable scale factor for the text size, to users can calibrate the text size to match physical reality. There is a new field for this in the "Editor Behavior" panel (part of the "Fontra" menu). See also [this article](https://graphicore.github.io/varla-varfo/explorations/calibrate/) by Lasse Fister. [Issue 2651](https://github.com/fontra/fontra/issues/2651), [PR 2855](https://github.com/fontra/fontra/pull/2855)
- [plugins] Plugin `start` functions will get passed a third argument containing selected Fontra modules. [PR 2854](https://github.com/fontra/fontra/pull/2854)
- [fontra-pak] Add "Open Recent" menu. Contributed by Adrien Alais. [fontra-pak Issue 305](https://github.com/fontra/fontra-pak/issues/305), [fontra-pak PR 319](https://github.com/fontra/fontra-pak/pull/319)
- [plugins] Use a user-settable local folder for plugins, to make it easier to develop plugins locally. Fontra Pak now has a Preferences panel for this. [PR 2839](https://github.com/fontra/fontra/pull/2839), [fontra-pak PR 317](https://github.com/fontra/fontra-pak/pull/317)

### Improvements

- [plugins] Miscellaneous improvements for plugins: expose more core internals; expose web components; allow plugins to specify a minimum Fontra version. [PR 2864](https://github.com/fontra/fontra/pull/2864)
- [fontra pak/windows/linux] Raise existing instance when launched without arguments. Contributed by Adrien Alais. [fontra-pak PR 337](https://github.com/fontra/fontra-pak/pull/337)
- [fontra pak] Make manually checking for updates non-blocking. Contributed by Adrien Alais. [fontra-pak PR 334](https://github.com/fontra/fontra-pak/pull/334)
- [fontra pak] Handle reporting unsupported file types more consistently. Contributed by Adrien Alais. [fontra-pak PR 333](https://github.com/fontra/fontra-pak/pull/333)
- [plugins] Make addSidebarPanel() register the (shortcut) action, so plugin sidebar panels can get shortcuts, too. [PR 2859](https://github.com/fontra/fontra/pull/2859)
- [plugins] Make addEditTool() register the (shortcut) action, so plugin tools can get shortcuts, too. Also let plugin tools provide their own name. [Issue 2846](https://github.com/fontra/fontra/issues/2846), [PR 2858](https://github.com/fontra/fontra/pull/2858), [PR 2860](https://github.com/fontra/fontra/pull/2860)
- [fontra-pak] Delete temporary export log file when an export is cancelled. Contributed by Adrien Alais. [fontra-pak PR 331](https://github.com/fontra/fontra-pak/pull/331)
- [plugins] Improve the URL scheme a bit: use plugin URLs with a scheme or local urls starting with a slash as-is; other paths are interpreted as github paths and routed via jsdelivr. [Issue 2847](https://github.com/fontra/fontra/issues/2847), [PR 2857](https://github.com/fontra/fontra/pull/2857)
- [fontra pak] Improve persistence of main window geometry. Contributed by Adrien Alais. [fontra-pak PR 330](https://github.com/fontra/fontra-pak/pull/330)
- [fontra pak/windows] Fix browser focusing issue on Windows. Contributed by Adrien Alais. [fontra-pak PR 324](https://github.com/fontra/fontra-pak/pull/324)
- [fontra pak/windows/linux] Speed up opening fonts when Fontra Pak is already running. Contributed by Adrien Alais. [fontra-pak PR 322](https://github.com/fontra/fontra-pak/pull/322)
- [fontra pak] Prevent confusing errors when unrecognized file types are dropped onto the drop area. Contributed by Adrien Alais. [fontra-pak PR 318](https://github.com/fontra/fontra-pak/pull/318)
- [fontra pak] Miscellaneous visual and coding improvements, contributed by Adrien Alais. [fontra-pak PR 312](https://github.com/fontra/fontra-pak/pull/312)
- [fontra pak/windows] Register selected file types with the Fontra Pak application. Contributed by Tarik Rokhsane. [fontra-pak Issue 210](https://github.com/fontra/fontra-pak/issues/210), [fontra-pak PR 306](https://github.com/fontra/fontra-pak/pull/306), [fontra-pak PR 315](https://github.com/fontra/fontra-pak/pull/315), [fontra-pak PR 316](https://github.com/fontra/fontra-pak/pull/316)
- [fontra pak] Added Help menu, added Quit menu item, reorganized buttons, improved tabbing behavior. Contributed by Adrien Alais. [fontra-pak PR 307](https://github.com/fontra/fontra-pak/pull/307), [fontra-pak PR 308](https://github.com/fontra/fontra-pak/pull/308), [fontra-pak PR 309](https://github.com/fontra/fontra-pak/pull/309)

### Fixes

- [persistent settings] Prevent localStorage event feedback loop. [PR 2862](https://github.com/fontra/fontra/pull/2862)
- [shaping] Fix an incompatibility with Fontra's mark-to-ligature emulation: attach marks to a ligature without numbered anchors as to a base. Contributed by Santhosh Thottingal. [PR 2861](https://github.com/fontra/fontra/pull/2861)
- [fontra pak/windows] Fix visual glitch when the user changes the OS light/dark settings. Contributed by Adrien Alais. [fontra-pak PR 338](https://github.com/fontra/fontra-pak/pull/338)
- [fontra pak] Check for open projects when quitting via Quit action. Contributed by Adrien Alais. [fontra-pak PR 332](https://github.com/fontra/fontra-pak/pull/332)
- [fontra pak/linux] Fix a bundling issue on Linux, preventing a crash in some environments. Contributed by Tarik Rokhsane. [fontra-pak PR 323](https://github.com/fontra/fontra-pak/pull/323)
- [fontra pak] Don't show download menu when running as flatpak. Contributed by Adrien Alais. [fontra-pak PR 328](https://github.com/fontra/fontra-pak/pull/328)
- [fontra pak] Fix dialog display when the main window is minimized. Contributed by Adrien Alais. [fontra-pak PR 329](https://github.com/fontra/fontra-pak/pull/329)

## 2026-10-30 [version 2026.10.2]

### Fixes

- [fontra pak] Fixed extracting OpenType features from binary files. This was caused by a bundling problem. [fontra-pak Issue 302](https://github.com/fontra/fontra-pak/issues/302), [PR 2828](https://github.com/fontra/fontra/pull/2828), [fontra-pak PR 303](https://github.com/fontra/fontra-pak/pull/303)

## 2026-10-30 [version 2026.10.1]

### New features

- [languages] Norwegian (bokmål) contributed by Peder Vatn Austad. [PR 2817](https://github.com/fontra/fontra/pull/2817)
- [opentype backend] Extract kerning from binary fonts. [Issue 2137](https://github.com/fontra/fontra/issues/2137), [PR 2827](https://github.com/fontra/fontra/pull/2827)
- [opentype backend] Convert OpenType features to .fea code when reading. This preserves features when exporting as (say) .fontra. This uses the new `sr-aef` tool by Simon Cozens, with contributions by Khaled Hosny. [Issue 2294](https://github.com/fontra/fontra/issues/2294), [PR 2810](https://github.com/fontra/fontra/pull/2810)
- [fontra pak] When starting the application from the command line, open any fonts passed as arguments. Contributed by Tarik Rokhsane. [fontra-pak PR 292](https://github.com/fontra/fontra-pak/pull/292)
- [fontra pak/linux] Add native Linux install and uninstall script. [fontra-pak PR 289](https://github.com/fontra/fontra-pak/pull/289)

### Fixes

- [fontra pak/macOS/Intel/x86] Made Fontra Pak work again on macOS/Intel. [fontra-pak Issue 298](https://github.com/fontra/fontra-pak/issues/298), [fontra-pak PR 299](https://github.com/fontra/fontra-pak/pull/299)
- [opentype feature code editor] Make "select all" (and other shortcuts) work in read-only mode. [PR 2824](https://github.com/fontra/fontra/pull/2824)
- [editor] Fix proposed x/y coordinates for "Add Anchor" and "Add Guideline" dialogs in the case they are triggered by a shortcut instead of the context menu. [Issue 2813](https://github.com/fontra/fontra/issues/2813), [PR 2814](https://github.com/fontra/fontra/pull/2814)
- [vivaldi] Make shortcuts work in the Vivaldi browser. [Issue 2807](https://github.com/fontra/fontra/issues/2807), [PR 2808](https://github.com/fontra/fontra/pull/2808)
- [fontra-workflow] Fixed instantiating named guidelines. Among other things, this fixes exporting a variable font made with variable components that use named guidelines. [Issue 2800](https://github.com/fontra/fontra/issues/2800), [Issue 2799](https://github.com/fontra/fontra/issues/2799), [PR 2801](https://github.com/fontra/fontra/pull/2801)

### Improvements

- [fontra pak/windows] Show the Fontra icon in the titlebar. Contributed by Tarik Rokhsane. [PR 297](https://github.com/fontra/fontra-pak/pull/297)
- [opentype] Updated the OpenType reader so it can correctly read fonts with variable components according to the latest `VARC` specification. [PR 2819](https://github.com/fontra/fontra/pull/2819)
- [fontra pak/linux/windows] On Windows and Linux, launch files in an existing Fontra Pak instance instead of opening a new one. Contributed by Tarik Rokhsane. [fontra-pak PR 295](https://github.com/fontra/fontra-pak/pull/295)
- [editor] Prevent adding components that would cause a cyclic reference. [Issue 517](https://github.com/fontra/fontra/issues/517), [PR 2818](https://github.com/fontra/fontra/pull/2818)
- [export] Improve the error message when exporting a font that contains a glyph with a cyclic component reference. [PR 2815](https://github.com/fontra/fontra/pull/2815)

## 2026-10-05 [version 2026.10.0]

### New features

- [fontra pak] Added an "Open Font..." button to the main window, using a modified Open dialog that can select font projects that are folders, such as `.fontra` and `.ufo`. Contributed by Khaled Hosny. [fontra-pak Issue 253](https://github.com/fontra/fontra-pak/issues/253), [fontra-pak PR 281](https://github.com/fontra/fontra-pak/pull/281), [fontra-pak PR 282](https://github.com/fontra/fontra-pak/pull/282)
- [fontra pak] Added a menu bar with a "File" menu, that has two items: "New Font..." and "Open Font...". [fontra-pak Issue 89](https://github.com/fontra/fontra-pak/issues/89), [fontra-pak PR 283](https://github.com/fontra/fontra-pak/pull/283)
- [fontra pak] Made drop area double-clickable as an alternative to open a font. Contributed by Tarik Rokhsane. [fontra-pak PR 288](https://github.com/fontra/fontra-pak/pull/288)

### Fixes

- [font overview] Fix glitch with translated "Group by" labels. [Issue 2787](https://github.com/fontra/fontra/issues/2787), [PR 2788](https://github.com/fontra/fontra/pull/2788)
- [designspace/ufo/features] Reworded Designspace/UFO feature editing warning to match reality. [PR 2794](https://github.com/fontra/fontra/pull/2794)
- [fontra pak/linux] Fix bundling problem with opening URLs. [fontra-pak Issue 286](https://github.com/fontra/fontra-pak/issues/286), [fontra-pak PR 287](https://github.com/fontra/fontra-pak/pull/287)

## 2026-09-29 [version 2026.9.2]

- [languages] Tweaks and improvements to various languages: English, Spanish, French, Italian, Portuguese and Russian. [PR 2786](https://github.com/fontra/fontra/pull/2786)

## 2026-09-29 [version 2026.9.1]

### New features

- [glyph editor] Show the background image for otherwise empty glyphs, even when not editing, so background images can be used as placeholders or references white using the spacing tool. [Issue 2775](https://github.com/fontra/fontra/issues/2775), [PR 2783](https://github.com/fontra/fontra/pull/2783)
- [glyph editor] Allow the arrow key nudge values to be customized. [Issue 2772](https://github.com/fontra/fontra/issues/2772), [PR 2773](https://github.com/fontra/fontra/pull/2773)
- [font overview / glyph cell] Add tooltip for each glyph, showing the full glyph name, unicode character, code point and unicode name. [Issue 2767](https://github.com/fontra/fontra/issues/2767), [PR 2768](https://github.com/fontra/fontra/pull/2768)

### Fixes

- [glyph editor] When a guideline overlaps with a (line) segment, make sure that we can select the line segment by clicking on it. Improve visualization of hovered and selected guidelines. [Issue 2777](https://github.com/fontra/fontra/issues/2777), [PR 2781](https://github.com/fontra/fontra/pull/2781), [Issue 2782](https://github.com/fontra/fontra/pull/2782)
- [fontra-pak/linux] Fix GNOME Wayland appearance issues by upgrading PyQt. [Issue 271](https://github.com/fontra/fontra-pak/issues/271), [PR 278](https://github.com/fontra/fontra-pak/pull/278)
- [fontra-pak/linux] Revert GNOME Wayland appearance fixes as they caused crashes. [fontra-pak PR 270](https://github.com/fontra/fontra-pak/pull/270)
- [fontra-pak/linux] Skip version check when running as a flatpak. [PR 277](https://github.com/fontra/fontra-pak/pull/277)
- [fontra-pak/linux] Fix a bug in the version check. [fontra-pak PR 269](https://github.com/fontra/fontra-pak/pull/269)
- [conditional substitutions] Respond to changes in the set of glyphs, and update the glyphname suggestions in the substitution fields. [PR 2771](https://github.com/fontra/fontra/pull/2771)

### Improvements

- [tooltips] Use standard HTML "title" tooltip functionality instead of custom and error-prone CSS solution. Looks a little different, works a lot better. [PR 2769](https://github.com/fontra/fontra/pull/2769)

### Miscellaneous

- [source code] Drop support for Python 3.10. [PR 2774](https://github.com/fontra/fontra/pull/2774)

## 2026-09-14 [version 2026.9.0]

### New features

- [text entry panel] Add fields to set the text size and line height. Add new "Text layout options" accordion section for text alignment, text size and line height. [Issue 105](https://github.com/fontra/fontra/issues/105), [Issue 1400](https://github.com/fontra/fontra/issues/1400), [PR 2765](https://github.com/fontra/fontra/pull/2765)
- [command line] The `fontra` command line tool got a new subcommand `new`, for creating a new font. [Discussion 2761](https://github.com/fontra/fontra/discussions/2761), [PR 2762](https://github.com/fontra/fontra/pull/2762)

### Fixes

- [glyph editor] Fix behavior when moving a window between screens with different resolutions. [PR 2766](https://github.com/fontra/fontra/pull/2766)
- [fontra-pak/linux] Fix window appearance and behavior on GNOME Wayland. [fontra-pak PR 267](https://github.com/fontra/fontra-pak/pull/267)
- [opentype features panel] Recompile when glyphs are being added to or deleted from the font. [PR 2764](https://github.com/fontra/fontra/pull/2764)
- [firefox] Work around text selection problem within draggable boxes. [PR 2763](https://github.com/fontra/fontra/pull/2763)
- [glyph editor] Fix text align change when in auto-view-box mode. [PR 2758](https://github.com/fontra/fontra/pull/2758)
- [woff/woff2] Fix shaping and OpenType features for woff/woff2 fonts. [PR 2753](https://github.com/fontra/fontra/pull/2753)
- Remove confusing kerning visualization when "Apply text shaping and features" is off. [PR 2748](https://github.com/fontra/fontra/pull/2748)
- Refuse to edit kerning when it can't or won't be shown. [Issue 2692](https://github.com/fontra/fontra/issues/2692), [PR 2750](https://github.com/fontra/fontra/pull/2750)

### Improvements

- [font info] Make sure various font info can't be edited when in read-only mode. [PR 2759](https://github.com/fontra/fontra/pull/2759)
- [shaping debugger] Make showing kerning as part of the advance width field opt-out. [Issue 2522](https://github.com/fontra/fontra/issues/2522), [PR 2749](https://github.com/fontra/fontra/pull/2749)

## 2026-08-29 [version 2026.8.0]

### New features

- Added a new font info panel to author and edit conditional substitutions (Designspace "Rules"). [Issue 2688](https://github.com/fontra/fontra/issues/2688), [PR 2743](https://github.com/fontra/fontra/pull/2743)
- [fontra-glyphs] Support reading of Glyphs-specific feature variation syntax. [fontra-glyphs Issue 144](https://github.com/fontra/fontra-glyphs/issues/144), [fontra-glyphs PR 154](https://github.com/fontra/fontra-glyphs/pull/154), [PR 2736](https://github.com/fontra/fontra/pull/2736)
- Allow the font size in the OpenType code editor to be changed with Zoom In and Zoom out menu items (command/control plus/minus) in the (new) View menu. [Issue 2470](https://github.com/fontra/fontra/issues/2470), [PR 2735](https://github.com/fontra/fontra/pull/2735)
- Optionally show handles and nodes in background layers. To toggle, use the "Nodes and handles for background layers" menu in "View -> Glyph editor appearance". [PR 2733](https://github.com/fontra/fontra/pull/2733)
- [languages] Initial Russian translation contributed by Dmitry Sivukhin. [PR 2738](https://github.com/fontra/fontra/pull/2738)
- [languages] Initial Italian translation. [PR 2732](https://github.com/fontra/fontra/pull/2732)
- [languages] Separate Spanish for Spain and Latin America. [PR 2732](https://github.com/fontra/fontra/pull/2732)

### Fixes

- Fix editing the left sidebearing in the Selection Info panel: move anchors and guidelines as well. [Issue 2745](https://github.com/fontra/fontra/issues/2745), [PR 2746](https://github.com/fontra/fontra/pull/2746)
- Support glyph names with spaces. [Issue 2740](https://github.com/fontra/fontra/issues/2740), [PR 2741](https://github.com/fontra/fontra/pull/2741)
- Fix the menu item background color in dark mode when the item has a submenu; Don't dismiss a menu panel when clicking on an item with a submenu. [PR 2739](https://github.com/fontra/fontra/pull/2739)
- Fixes behavior when a character is not encoded, but the (suggested) glyph name for it does exist in the font. [PR 2724](https://github.com/fontra/fontra/pull/2724)

### Improvements

- Spanish, Portuguese, Chinese, French improvements. [PR 2732](https://github.com/fontra/fontra/pull/2732)

## 2026-07-23 [version 2026.7.2]

### New features

- [languages] Add Spanish translations contributed by Adolfo Jayme Barrientos, Miguel A. Contreras, Gen Ramirez and Romina Hernández. [PR 2717](https://github.com/fontra/fontra/pull/2717), [PR 2718](https://github.com/fontra/fontra/pull/2718)
- [languages] Add Portuguese translations contributed by Hallef Henrique P. Sousa, Eduardo Omine and Hugo Carvalho. [PR 2708](https://github.com/fontra/fontra/pull/2708), [PR 2710](https://github.com/fontra/fontra/pull/2710), [PR 2711](https://github.com/fontra/fontra/pull/2711), [PR 2714](https://github.com/fontra/fontra/pull/2714), [PR 2718](https://github.com/fontra/fontra/pull/2718)

### Improvements

- [languages] Added more French strings contributed by Gaëtan Baehr. [PR 2717](https://github.com/fontra/fontra/pull/2717)
- [languages] Added more opportunities for localizations. [PR 2709](https://github.com/fontra/fontra/pull/2709)
- [languages] Add missing Dutch translations. [PR 2713](https://github.com/fontra/fontra/pull/2713)

## 2026-07-17 [version 2026.7.1]

### Improvements

- [designspace] Respond to external changes in include()'d feature files. [PR 2703](https://github.com/fontra/fontra/pull/2703)
- [fontra-glyphs] Respond to external changes in include()'d feature files. [fontra-glyphs PR 151](https://github.com/fontra/fontra-glyphs/pull/151)

### Fixes

- [fontra-glyphs] Fix handling of external feature files. [fontra-glyphs Issue 149](https://github.com/fontra/fontra-glyphs/issues/149), [fontra-glyphs PR 150](https://github.com/fontra/fontra-glyphs/pull/150)
- Fix unintended "linking" issue with pasting a single anchor (or guideline) into multiple sources. [Issue 2705](https://github.com/fontra/fontra/issues/2705), [PR 2707](https://github.com/fontra/fontra/pull/2707)
- [menu bar] Fixes regression with submenus. [PR 2696](https://github.com/fontra/fontra/pull/2696)
- [Fontra Pak export/designspace] Fix/work around TTF/OTF export problem by writing features to all source UFOs. [PR 2697](https://github.com/fontra/fontra/pull/2697)

## 2026-07-10 [version 2026.7.0]

### New features

- [font overview] Support cross-axis mappings, put hidden axes in a separate section, and in general bring the axes UI in line with the glyph editor. [Issue 2652](https://github.com/fontra/fontra/issues/2652), [PR 2691](https://github.com/fontra/fontra/pull/2691)
- [font overview] Allow quick glyph selection by typing a glyph name or a character. [Issue 2677](https://github.com/fontra/fontra/issues/2677), [PR 2682](https://github.com/fontra/fontra/pull/2682)
- [font overview] Add "Copy Glyph Name(s) and "Copy Character(s)" context menus. [Issue 2676](https://github.com/fontra/fontra/issues/2676), [PR 2681](https://github.com/fontra/fontra/pull/2681)

### Improvements

- [menus] Make menus behave well when the items don't fit the viewport. [PR 2694](https://github.com/fontra/fontra/pull/2694)
- [editor] Improve zoom in/out behavior when there is no selection. This used to use the scene center, and now uses the view port center, which behaves much better with larger texts. [Issue 2686](https://github.com/fontra/fontra/issues/2686), [PR 2687](https://github.com/fontra/fontra/pull/2687)
- [font overview] Change the behavior of "Select All" to really select all, and not skip glyphs that aren't in the font (but are in the combined selected glyph sets) [PR 2681](https://github.com/fontra/fontra/pull/2681)
- [glyphsets] Updated the Google Fonts glyphsets to 1.1.3. [Issue 2673](https://github.com/fontra/fontra/issues/2673), [PR 2675](https://github.com/fontra/fontra/pull/2675)
- [languages] Some new strings and some improved strings for Simplified Chinese and Traditional Chinese, contributed by 湖远星（Lake桑）. [PR 2674](https://github.com/fontra/fontra/pull/2674)

### Fixes

- Fix bug with font source interpolation after toggling the "Is Sparse" flag. [PR 2693](https://github.com/fontra/fontra/pull/2693)
- [font overview, Firefox] Prevent opening two tabs instead of one when typing Enter to open the selection in the glyph editor. [Issue 2678](https://github.com/fontra/fontra/issues/2678) [PR 2680](https://github.com/fontra/fontra/pull/2680)

## 2026-06-28 [version 2026.6.5]

### Fixes

- [languages] Fix caching behavior for language files (UI strings), to ensure we always see the latest version. [Issue 2668](https://github.com/fontra/fontra/issues/2668), [PR 2669](https://github.com/fontra/fontra/pull/2669)
- [tests] Ensure tests written in TypeScript are run as part of the test suite. [Issue 2664](https://github.com/fontra/fontra/issues/2664), [PR 2670](https://github.com/fontra/fontra/pull/2670)

## 2026-06-26 [version 2026.6.4]

### New features

- [editor] Add contextual menus for curve type conversion (to cubic, to quadratic). [Issue 151](https://github.com/fontra/fontra/issues/151), [Issue 2662](https://github.com/fontra/fontra/issues/2662), [PR 2666](https://github.com/fontra/fontra/pull/2666)
- [editor] Use tab key to cycle through the selectable items (points, components, anchors, guidelines). [Issue 2638](https://github.com/fontra/fontra/issues/2638), [PR 2645](https://github.com/fontra/fontra/pull/2645)

### Improvements

- [Safari] Work around Safari performance problem with long canvas texts. Found and fixed by Qwerasd [Issue 2654](https://github.com/fontra/fontra/issues/2654), [PR 2665](https://github.com/fontra/fontra/pull/2665)
- [editor] Make the middle mouse button a shortcut for the hand tool (for panning), as is common in drawing applications. [Issue 2659](https://github.com/fontra/fontra/issues/2659), [PR 2661](https://github.com/fontra/fontra/pull/2661)
- [browser] Keep forward history when using the browser back button. [PR 2660](https://github.com/fontra/fontra/pull/2660)
- Make page/view titles more consistent, remove "Fontra" prefixes. [Issue 2650](https://github.com/fontra/fontra/issues/2650), [PR 2657](https://github.com/fontra/fontra/pull/2657)

### Fixes

- Work around a problem with dead-key text input on Chromium browsers on Windows. [Issue 2628](https://github.com/fontra/fontra/issues/2628), [PR 2631](https://github.com/fontra/fontra/pull/2631)

## 2026-06-15 [version 2026.6.3]

### Fixes

- Fix erratic behavior when .fontra data is stored in a folder that is managed by iCloud. [Issue 2626](https://github.com/fontra/fontra/issues/2626), [PR 2630](https://github.com/fontra/fontra/pull/2630)

## 2026-06-11 [version 2026.6.2]

### Improvements

- [cross-axis-mappings] Add checkbox to deactivate individual mappings. [PR 2627](https://github.com/fontra/fontra/pull/2627)
- [cross-axis-mappings] Improve behavior in the presence of discrete axes, by ignoring them. [Issue 2623](https://github.com/fontra/fontra/issues/2623), [PR 2624](https://github.com/fontra/fontra/pull/2624), [PR 2625](https://github.com/fontra/fontra/pull/2625)
- [fontra-workflow] Add a `drop-kerning` filter. [PR 2622](https://github.com/fontra/fontra/pull/2622)
- [fontra-pak] Fix "check for updates" functionality. [fontra-pak PR 252](https://github.com/fontra/fontra-pak/pull/252)

## 2026-06-08 [version 2026.6.1]

### Improvements

- [fontra-workflow] Improve performance of full instantiation, especially when there are many axes. [PR 2621](https://github.com/fontra/fontra/pull/2621)

## 2026-06-07 [version 2026.6.0]

### Improvements

- [fontra-workflow] Reformatted the .yaml test files so that each step starts with its operational keyword, which reads a lot better. [PR 2620](https://github.com/fontra/fontra/pull/2620)
- [fontra-workflow] Add support for instantiating with cross-axis mappings [PR 2619](https://github.com/fontra/fontra/pull/2619)
- [fontra-workflow] Make the fontra-workflow backend respond to external changes to the .yaml file. [PR 2618](https://github.com/fontra/fontra/pull/2618)
- [shaping] Gracefully handle invalid conditional substitution rules that use unknown axes. [PR 2598](https://github.com/fontra/fontra/pull/2598)
- [glyph search] Allow `U+`- or `0x`-prefixed hex code points in various glyph search fields, to find glyphs by their hexadecimal code point. [Issue 2606](https://github.com/fontra/fontra/issues/2606), [PR 2608](https://github.com/fontra/fontra/pull/2608)
- [cross-axis mappings] When a font has cross axis mappings, activate "show effective location" by default. [PR 2609](https://github.com/fontra/fontra/pull/2609)
- [cross-axis mappings] When creating a new cross-axis mapping, make sure it is in view by scrolling to the end. This improves the experience when there are many mappings. [PR 2610](https://github.com/fontra/fontra/pull/2610)

## 2026-05-12 [version 2026.5.1]

### New features

- [Designspace navigation panel] Add a new accordion section for hidden axes. Add an associated view option (under its hamburger menu button) "Show only effective location", similar to "Show effective location", but that will only show (inactive) sliders for the effective location. This is useful when the hidden axes are all controlled by the non-hidden axes via cross-axis mappings (aka `avar-2`). [Issue 2553](https://github.com/fontra/fontra/issues/2553), [PR 2584](https://github.com/fontra/fontra/pull/2584)
- [Axes panel] Add "Hidden" checkbox to Axis box and New Axis dialog, so we can finally edit the "hidden" axis flag. [Issue 1373](https://github.com/fontra/fontra/issues/1373), [PR 2582](https://github.com/fontra/fontra/pull/2582)

### Improvements

- [front-end code] Our highly competent contributor Qwerasd started to convert part of the front-end code base from JavaScript to TypeScript. This process will in the long term improve maintainability and stability. [PR 2585](https://github.com/fontra/fontra/pull/2585), [PR 2590](https://github.com/fontra/fontra/pull/2590)

### Fixes

- [fontra-pak] Fix "Open fonts in read-only mode" on Windows: this new checkbox sometimes had an unpredictable effect. [PR 249](https://github.com/fontra/fontra-pak/pull/249)

## 2026-05-06 [version 2026.5.0]

### New features

- [fontra pak] Add a checkbox to the launcher window that (when checked) causes fonts to be opened in read-only mode. [fontra-pak Issue 247](https://github.com/fontra/fontra-pak/issues/247), [fontra-pak PR 248](https://github.com/fontra/fontra-pak/pull/248), [PR 2581](https://github.com/fontra/fontra/pull/2581)

### Improvements

- [help menu] Added links to the Blog and the Discord invite. Contributed by Dave Crossland. [PR 2580](https://github.com/fontra/fontra/pull/2580)
- [editor view] Make minimum zoom limit relative to em size (units-per-em). Contributed by Qwerasd. [Issue 2573](https://github.com/fontra/fontra/issues/2573), [PR 2574](https://github.com/fontra/fontra/pull/2574)
- [shaping] When the "Apply text shaping and features" option is _off_, don't do any positioning emulation. [Issue 2517](https://github.com/fontra/fontra/issues/2517), [PR 2571](https://github.com/fontra/fontra/pull/2571)
- [shaping debugger] Improved message formatting in feature debugger. Contributed by Khaled Hosny. [PR 2566](https://github.com/fontra/fontra/pull/2566)
- [opentype feature editor] When navigating to a line from an error message or from the shaping debugger, scroll the selected line into the center of the view like most editors do, instead of near the edge. Contributed by Khaled Hosny. [PR 2565](https://github.com/fontra/fontra/pull/2565)

### Fixes

- [editor view] Fix inconsistent advance widths for undefined glyphs. [Issue 2572](https://github.com/fontra/fontra/issues/2572), [PR 2575](https://github.com/fontra/fontra/pull/2575)
- [editor view] Fix display glitch with Safari on very large screens. Contributed by Qwerasd. [PR 2567](https://github.com/fontra/fontra/pull/2567)
- [fontra-glyphs] Use the correct encoding when reading .plist files. This fixes read errors with certain .glyphs and .glyphspackage files. [fontra-glyphs Issue 140](https://github.com/fontra/fontra-glyphs/issues/140), [fontra-glyphs PR 141](https://github.com/fontra/fontra-glyphs/pull/141)

## 2026-04-29 [version 2026.4.4]

### New features

- [Windows installer] Add option to add a desktop shortcut. [fontra-pak Issue 239](https://github.com/fontra/fontra-pak/issues/239), [fontra-pak PR 240](https://github.com/fontra/fontra-pak/pull/240)

### Fixes

- [fontra-pak] Reinstate export as .rcjk. This was accidentally removed when .rcjk was removed as an option for new fonts. [fontra-pak PR 244](https://github.com/fontra/fontra-pak/pull/244)
- [rcjk] Fix .rcjk export by ignoring empty conditional substitutions. [PR 2557](https://github.com/fontra/fontra/pull/2557)
- [conditional substitutions] Fix axis (`avar`) mapping logic for conditional substitutions. Previously Fontra could substitute glyphs at not quite the correct locations, if an axis had an `avar` mapping. [Issue 2556](https://github.com/fontra/fontra/issues/2556), [PR 2558](https://github.com/fontra/fontra/pull/2558)
- [conditional substitutions] Fix previewing behavior when a rule has multiple condition sets. [build-shaper-font Issue 30](https://github.com/fontra/build-shaper-font/issues/30), [build-shaper-font PR 31](https://github.com/fontra/build-shaper-font/pull/31)

## 2026-04-15 [version 2026.4.3]

### New features

- [shaping debugger] Link lookups back to the feature source code, via the `Debg` table. [PR 2550](https://github.com/fontra/fontra/pull/2550)

### Fixes

- [opentype backend] When reading .ttf or .otf, don't error when the font has an older version of the OS/2 table. [Issue 2548](https://github.com/fontra/fontra/issues/2548), [PR 2549](https://github.com/fontra/fontra/pull/2549)

## 2026-04-14 [version 2026.4.2]

- [fontra-pak Windows] Add an .msi installer to the release assets. Contributed by Dr Anirban Mitra [fontra-pak Issue 209](https://github.com/fontra/fontra-pak/issues/209), [fontra-pak PR 238](https://github.com/fontra/fontra-pak/pull/238)

## 2026-04-08 [version 2026.4.1]

### New features

- Add support for conditional substitutions, or "designspace rules". This allows Fontra to view these substitutions from .designspace or .fontra files. A user interface to _author_ these rules will follow later. [Issue 2460](https://github.com/fontra/fontra/issues/2460), [PR 2539](https://github.com/fontra/fontra/pull/2539)
- [pointer tool] Convert a line to a curve with alt-click (eliminating the need to switch to the pen tool for this) [PR 2538](https://github.com/fontra/fontra/pull/2538)

### Fixes

- [font overview] Accept the alt/option key as a modifier to toggle the glyph selection (when clicking or dragging). This can already be done with the command/Windows/meta key, but that has an annoying side effect on Windows. [Issue 2536](https://github.com/fontra/fontra/issues/2536), [PR 2537](https://github.com/fontra/fontra/pull/2537)

## 2026-04-01 [version 2026.4.0]

### New features

- [fontra-pak] Add "Download latest Fontra Pak" button for Linux platform. Contributed by Dr Anirban Mitra. [PR 233](https://github.com/fontra/fontra-pak/pull/233)
- [fontra-pak] Added "Webfont" (.woff2) export option. Contributed by Dr Anirban Mitra. [PR 232](https://github.com/fontra/fontra-pak/pull/232)
- Added a "Shaping debugger", as part of the "Input characters and output glyphs" panel. It sits in a new closed-by-default accordion item between "Input characters" and "Output glyphs" and allows the user to step through all the processing steps involved with text shaping and OpenType feature application, such as character reordering, glyph substition and glyph positioning. The user can see what effect each step has on the rendered string, both visually in the canvas and textually/numerically in the output glyphs list. This builds on the HarfBuzz "message API", and offers similar functionality to the [Crowbar](https://github.com/simoncozens/crowbar) tool. [PR 2500](https://github.com/fontra/fontra/pull/2500)

### Improvements

- Improved browser tab management significantly: when navigating to the font info view or to the font overview, activate an existing tab for that view. This avoids opening redundant new tabs, and allows the user to switch tabs with the "Font" menu. [PR 2520](https://github.com/fontra/fontra/pull/2520)

### Fixes

- [ufo] Prevent ufo write error and export error when a path contains an invalid number of subsequent cubic off-curve points. [PR 2529](https://github.com/fontra/fontra/pull/2529)
- [shaping] Fixed emulated mark positioning around "multiplied" glyph. [Issue 2521](https://github.com/fontra/fontra/issues/2521), [PR 2523](https://github.com/fontra/fontra/pull/2523)
- Prevent editing of metrics and kerning when the font is read-only, and prevent editing metrics when glyphs are locked. [Issue 2407](https://github.com/fontra/fontra/issues/2407), [PR 2513](https://github.com/fontra/fontra/pull/2513)

## 2026-03-24 [version 2026.3.5]

### New features

- [fontra-pak] Make .fontra the default format when creating a new font, and remove the .rcjk legacy format from the new font format options. [fontra-pak PR 231](https://github.com/fontra/fontra-pak/pull/231)
- [translations] Added Tagalog (Filipino) translations, contributed by FlaviusChromacitrin. [Issue 2503](https://github.com/fontra/fontra/issues/2503), [PR 2506](https://github.com/fontra/fontra/pull/2506)

### Fixes

- [Windows + OneDrive] Work around erroneous reloads that disrupt editing, caused by OneDrive on Windows: if files are stored in a OneDrive folder, each file write by Fontra causes OneDrive to change the modification time again a bit later, causing Fontra to receive a "file changed" event, even though the file didn't really change. We work around this by also comparing the contents of the file, and ignore the event if it's still the same. [PR 2511](https://github.com/fontra/fontra/pull/2511)
- [shaping] Make explicit non-mark glyph category take precedence over ad-hoc mark detection. [Issue 2507](https://github.com/fontra/fontra/issues/2507), [PR 2508](https://github.com/fontra/fontra/pull/2508)
- [designspace/ufo] Don't unnecessarily modify UFO's metainfo.plist file when reading. This happened when the metainfo.plist file was formatted differently from how fontTools.ufoLib would do it. [Issue 2504](https://github.com/fontra/fontra/issues/2504), [PR 2505](https://github.com/fontra/fontra/pull/2505)
- [fontra-glyphs] Fixed support for smart components that don't respond to font axes, yet use master layers that do. Reported and mostly fixed by Zachary Quinn Scheuren. [fontra-glyphs PR 133](https://github.com/fontra/fontra-glyphs/pull/133) and [fontra-glyphs PR 134](https://github.com/fontra/fontra-glyphs/pull/134)
- [ttx] Fixed .ttx support for fonts that contain a format 2 `post` table. [PR 2501](https://github.com/fontra/fontra/pull/2501)

## 2026-03-17 [version 2026.3.4]

### Fixes

- [shaping] A GDEF table in the feature code must override our own glyph-is-mark logic. [Issue 2495](https://github.com/fontra/fontra/issues/2495), [PR 2496](https://github.com/fontra/fontra/pull/2496)
- [cross-axis mapping/avar-2] Fix edge case where we specify an output axis value at the default, while the corresponding input value is _not_ at the default. [PR 2492](https://github.com/fontra/fontra/pull/2492)
- Prevent unnecessary .designspace lib pollution by not writing the "project glyph sets" list if it is empty. [PR 2491](https://github.com/fontra/fontra/pull/2491)
- Fixed write-on-initial-read bug that was especially harmful for .designspace: Fontra should never write files when it is only reading. [PR 2499](https://github.com/fontra/fontra/pull/2499)

## 2026-03-12 [version 2026.3.3]

- Fix font info navigation regression.

## 2026-03-12 [version 2026.3.2]

### New features

- [shaping] Add app-level switch to opt-out of ad hoc mark detection. This setting is needed to correctly render glyphs that use "receiving" marks (starting with an underscore) that are not meant to be marks. The default behavior still matches fontmake's default. [Issue 2487](https://github.com/fontra/fontra/issues/2487), [PR 2490](https://github.com/fontra/fontra/pull/2490)
- [editor] Bring the "glyph sets" functionality from the font overview to the editor. The glyph set selection UI was added to the glyph search panel. Importantly, this finally allows us to use custom glyph name/code point mappings in the editor. [PR 2489](https://github.com/fontra/fontra/pull/2489)
- [translations] Added a full Traditional Chinese set of translation strings, contributed by 湖远星（Lake桑）. They also filled some gaps in the Simplified Chinese strings. [PR 2479](https://github.com/fontra/fontra/pull/2479)
- [fontra-pak] Add a sample text field to the launcher window. If this is empty, launch into the font overview, but if it is not, launch into the editor with the text. [fontra-pak PR 228](https://github.com/fontra/fontra-pak/pull/228)

### Fixes

- Don't draw incorrect placeholder strings for empty unencoded glyphs [PR 2486](https://github.com/fontra/fontra/pull/2486)
- [fontra-pak] Reinstate support for macOS 11, which was accidentally dropped by unnecessarily upgrading the PyQt6 dependency. [fontra-pak PR 229](https://github.com/fontra/fontra-pak/pull/229)
- [opentype] Use the previous working shaper font if compilation fails during editing of OpenType features. This avoids jarring text breackage during feature editing. [Issue 2469](https://github.com/fontra/fontra/issues/2469), [PR 2480](https://github.com/fontra/fontra/pull/2480)

## 2026-03-06 [version 2026.3.1]

- Fix editing kerning and sidebearings, making the glyph list metrics update correctly when using these tools. [PR 2468](https://github.com/fontra/fontra/pull/2468)

## 2026-03-06 [version 2026.3.0]

- [OpenType] Initial support for OpenType features has landed! This requires a longer explanation, but in short:
  - Fontra will now apply text shaping and OpenType features. The user interface for this lives in the text entry panel.
  - Fontra now uses HarfBuzz for text shaping and OpenType features, via [harfbuzzjs](https://github.com/harfbuzz/harfbuzzjs). Khaled Hosny contributed many improvements to `harfbuzzjs` to make this possible.
  - For `.otf` and `.ttf` fonts, Fontra will use the actual OpenType features from the fonts.
  - For source files (`.designspace`, `.ufo`, `.glyphs`, `.fontra`), it will compile a so called "shaper font" on the fly, using the brand new [build-shaper-font](https://github.com/fontra/build-shaper-font) functionality, written by Khaled Hosny, using parts of the `fontc` code base written in Rust. This runs in the browser using Web Assembly. It is amazing.
  - Some glyph positioning features are emulated on the fly using data in the font: `curs`, `kern`, `mark` and `mkmk`. This uses live kerning data and glyph anchors and allows the user to make edit and immediately see the effects in the rendered text.
  - The OpenType feature code editor was improved to do live error checking and reporting (also using the `build-shaper-font` functionality). You can have two windows or tabs side-by-side, and see changes in the feature code being reflected in the glyph editor virtually instantaneously.
  - There is a new right sidebar panel called "Input characters and output glyphs" that contains two lists:
    - The input characters, and a little bit of unicode information for each character
    - The output glyphs, showing the glyph name, advance width, positioning offsets and character cluster index for each glyph.
  - There are still some open issues, and things may still be a little rough around the edges. See [Issue 2381](https://github.com/fontra/fontra/issues/2381) for past and ongoing work.
- [designspace/ufo] Fix editing the style name for single-UFO projects, by making sure to write the `fontSource.name` property to the `styleName` UFO font info property. [PR 2464](https://github.com/fontra/fontra/pull/2464)
- [fontra-workflow] Add `propagate-anchors` filter, that tries to match `glyphsLib` behavior. [Issue 2453](https://github.com/fontra/fontra/issues/2453), [PR 2457](https://github.com/fontra/fontra/pull/2457)
- [fontra-pak] When exporting `.ttf` or `.otf`, apply the `propagate-anchors` filter. This allows us to export .glyphs files more correctly. [fontra-pak PR 226](https://github.com/fontra/fontra-pak/pull/226)
- [designspace/ufo] Fix writing of guidelines that have angles outside of the 0..360 range. [PR 2454](https://github.com/fontra/fontra/pull/2454)
- [glyph sets] Remove Black Foundry glyph sets, they are unmaintained. [PR 2446](https://github.com/fontra/fontra/pull/2446)
- [kerning emulation] Ignore mark glyphs when emulating kerning. [Issue 2443](https://github.com/fontra/fontra/issues/2443), [PR 2444](https://github.com/fontra/fontra/pull/2444)
- Improve font source interpolation when custom data isn't interpolatable. [PR 2445](https://github.com/fontra/fontra/pull/2445)
- [glyph sets] Add JustFont jf 7000 Chinese/Taiwanese character sets. Suggested by user MidnightOwl123. [PR 2428](https://github.com/fontra/fontra/pull/2428)
- [fontra-glyphs] Fixed a bug where writing OpenType features caused internal data problems, making Fontra unable to read glyphs afterwards. [fontra-glyphs PR 125](https://github.com/fontra/fontra-glyphs/pull/125)
- Fixed bug that made Fontra unable to show a glyph if the feature code was invalid. [Issue 2423](https://github.com/fontra/fontra/issues/2423), [PR 2424](https://github.com/fontra/fontra/pull/2424)
- [fontra-glyphs] Add support for right-to-left kerning. [fontra-glyphs PR 124](https://github.com/fontra/fontra-glyphs/pull/124)
- [selection info / dimensions field] When a single off-curve point is selected, show the dimensions of the handle instead of (0, 0). Suggested by Aleksandra Samuļenkova. [PR 2418](https://github.com/fontra/fontra/pull/2418)
- [designspace/ufo] Fix reading and writing of right-to-left kerning. [PR 2416](https://github.com/fontra/fontra/pull/2416), [PR 2417](https://github.com/fontra/fontra/pull/2417)
- Fix a bug in anchor sorting, so inconsistently ordered anchors can now really be interpolated. This fixes a bug in the previous attempt to fix this. [PR 2415](https://github.com/fontra/fontra/pull/2415)
- [fontra-glyphs] When reading OpenType features, expand include statements and Glyphs-specific dynamic feature syntax into traditional feature syntax. [fontra-glyphs PR 123](https://github.com/fontra/fontra-glyphs/pull/123)
- [fontra-glyphs] Accept invalid OpenType feature code, as this is inevitable when editing, given Fontra's autosave nature. [fontra-glyphs PR 122](https://github.com/fontra/fontra-glyphs/pull/122)
- Ignore component custom data when interpolating. This fixes interpolation for .glyphs files that have inconsistent component align settings. [PR 2409](https://github.com/fontra/fontra/pull/2409)
- Make the topic list of the application settings and font info views foldable. [PR 2408](https://github.com/fontra/fontra/pull/2408)
- Fix minor layout bug in glyph sets UI. [Commit b292d8ee](https://github.com/fontra/fontra/commit/b292d8ee980438a4152da8d3af1b8fb5408f2f75)

## 2026-02-03 [version 2026.2.0]

- [ufo] Fix creating a single-UFO project. [PR 2405](https://github.com/fontra/fontra/pull/2405)
- [designspace/ufo] Fix regression in editing OpenType features, caused by unneeded reloading. [PR 2404](https://github.com/fontra/fontra/pull/2404)
- [opentype backend] When reading TrueType or OpenType, setup font sources, so we can see the line metrics in the editor, and so that glyph sources will reference font sources where possible. [Issue 2399](https://github.com/fontra/fontra/issues/2399), [PR 2401](https://github.com/fontra/fontra/pull/2401)
- [opentype backend] When reading TrueType or OpenType, use the user-visible axis ranges instead of normalized values for glyph source locations. [PR 2398](https://github.com/fontra/fontra/pull/2398)

## 2026-01-24 [version 2026.1.3]

- [designspace] Fix a writing failure when multiple glyphs use the same layer name but for different locations. [Issue 2393](https://github.com/fontra/fontra/issues/2393), [PR 2394](https://github.com/fontra/fontra/pull/2394)
- [designspace] Fix writing the `italicAngle` property to source UFOs. [Issue 2386](https://github.com/fontra/fontra/issues/2386), [PR 2389](https://github.com/fontra/fontra/pull/2389)

## 2026-01-15 [version 2026.1.2]

- [designspace] Fix a synchronization problem when doing Undo/Redo faster than the backend handles writing the changed glyphs. This would be most noticable with a multiple-glyph selection in the font overview and a complex designspace, where each glyph is represented by many .glif files on disk. [PR 2374](https://github.com/fontra/fontra/pull/2374)

## 2026-01-12 [version 2026.1.1]

- Add read support for .ttx [PR 2372](https://github.com/fontra/fontra/pull/2372)
- Implement automatic reload for .ttf/.otf/.woff/.woff2/.ttx [PR 2372](https://github.com/fontra/fontra/pull/2372)

## 2026-01-11 [version 2026.1.0]

### Font overview

- Implement copy/paste, with multi-glyph selection. [Issue 2356](https://github.com/fontra/fontra/issues/2356), [PR 2366](https://github.com/fontra/fontra/pull/2366), [PR 2369](https://github.com/fontra/fontra/pull/2369), [PR 2367](https://github.com/fontra/fontra/pull/2367), [PR 2370](https://github.com/fontra/fontra/pull/2370)
- Implement glyph deletion, added context menu, implement "select all" and "select none". [Issue 2354](https://github.com/fontra/fontra/issues/2354), [PR 2355](https://github.com/fontra/fontra/pull/2355)

### Responding to external changes

- [fontra-glyphs] Respond to external changes. [fontra-glyphs Issue 117](https://github.com/fontra/fontra-glyphs/issues/117), [fontra-glyphs PR 118](https://github.com/fontra/fontra-glyphs/pull/118), [fontra-glyphs PR 119](https://github.com/fontra/fontra-glyphs/pull/119).
- [designspace] Respond to more external changes: font info, kerning, groups, features, encoding/cmap changes [Issue 2360](https://github.com/fontra/fontra/issues/2360), [Issue 2338](https://github.com/fontra/fontra/issues/2338), [PR 2361](https://github.com/fontra/fontra/pull/2361)
- [.fontra backend] Respond to external changes. [Issue 1872](https://github.com/fontra/fontra/issues/1872), [PR 2364](https://github.com/fontra/fontra/pull/2364)
- [.ufo .fontra] Reload when a .ufo or .fontra folder gets replaced externally. [PR 2368](https://github.com/fontra/fontra/pull/2368)

### Miscellaneous

- [editor] Reworked "paste" logic so it works better in Firefox and Safari. [Issue 2339](https://github.com/fontra/fontra/issues/2339), [PR 2367](https://github.com/fontra/fontra/pull/2367)
- [designspace] Maintain glyph order when re-adding a previously deleted glyph. [PR 2357](https://github.com/fontra/fontra/pull/2357)
- [fontra-glyphs] Maintain glyph order when re-adding a previously deleted glyph. [fontra-glyphs PR 115](https://github.com/fontra/fontra-glyphs/pull/115)
- [fontra-glyphs] Fix kerning group behavior when deleting a glyph and re-adding it. [fontra-glyphs PR 116](https://github.com/fontra/fontra-glyphs/pull/116)
- [editor] Moved the menu items that are also part of the context menu from the Edit menu to the Glyph menu, where they make more sense. This also fixes a menu redundancy. [Issue 1833](https://github.com/fontra/fontra/issues/1833), [PR 2371](https://github.com/fontra/fontra/pull/2371)

## 2025-12-30 [version 2025.12.6]

- [fontra pak] Fix update detection mechanism on MacOS.

## 2025-12-30 [version 2025.12.5]

- [font overview] Implement dragging in the glyph cell view to quickly select ranges. [PR 2350](https://github.com/fontra/fontra/pull/2350)
- [font overview] Fix arrow key up/down behavior to not skip lines that are shorter than the current position. [PR 2351](https://github.com/fontra/fontra/pull/2351)
- [opentype feature editor] Fix scrolling behavior in the OpenType feature editor. [Issue 2345](https://github.com/fontra/fontra/issues/2345)
- [designspace] Write OpenType features only to the default source, write empty features to the other sources. When applicable, add a warning to the feature text to inform about Fontra's current destructive behavior when editing features. [PR 2346](https://github.com/fontra/fontra/pull/2346)

## 2025-12-19 [version 2025.12.4]

- Accept differently ordered anchor lists when interpolating. This matches fontmake's behavior. [PR 2344](https://github.com/fontra/fontra/pull/2344)
- Fix buggy behavior when trying to add an axis to a UFO. [Issue 1142](https://github.com/fontra/fontra/issues/1142), [PR 2343](https://github.com/fontra/fontra/pull/2343)
- Fix bad shortcut key repeat behavior [Issue 1930](https://github.com/fontra/fontra/issues/1930), [PR 2342](https://github.com/fontra/fontra/pull/2342)
- [font overview] Fix odd selection behavior when using both shift-click and command-click. [Issue 2034](https://github.com/fontra/fontra/issues/2034), [PR 2341](https://github.com/fontra/fontra/pull/2341)
- [fontra pak] When quitting, prompt the user if there are still open fonts. [fontra-pak Issue 195](https://github.com/fontra/fontra-pak/issues/195), [fontra-pak PR 206](https://github.com/fontra/fontra-pak/pull/206)

## 2025-12-13 [version 2025.12.3]

- [fontra-pak ubuntu] Make sure the binary for Ubuntu is executable. [fontra-pak PR 205](https://github.com/fontra/fontra-pak/pull/205)
- [shape tool] Fix the stroke color when dragging a new shape in dark mode. [commit](https://github.com/fontra/fontra/commit/a7d58f8437b7da8540541f11964841ffcba8b470)

## 2025-12-05 [version 2025.12.2]

- [fontra-pak] Add a binary for Linux to the release. Contributed by Dr Anirban Mitra. [fontra-pak PR 203](https://github.com/fontra/fontra-pak/pull/203)
- [designspace] Fixed a bug where Fontra would create an invalid UFO when opening a .designspace file that refers to a non-existent UFO. [Issue 2335](https://github.com/fontra/fontra/issues/2335), [PR 2336](https://github.com/fontra/fontra/pull/2336)

## 2025-12-03 [version 2025.12.1]

- Fixed two regressions with the font sources panel and designspace files that were introduced with version `2025.12.0` ([PR 2333](https://github.com/fontra/fontra/pull/2333)):
  - Fix "unknown kerning identifier" error when creating a new font source
  - Fix warning when a sparse (designspace) source cannot be made not sparse

## 2025-12-02 [version 2025.12.0]

- [editor] Fix UI glitch where "select all" could unexpectedly cause all UI text to be selected instead of doing "select all" in the editor. [PR 2332](https://github.com/fontra/fontra/pull/2332)
- [font sources] Prompt the user with a warning when toggling the "Is sparse" source checkbox. Part of [PR 2331](https://github.com/fontra/fontra/pull/2331).
- [kerning] Various kerning improvements ([PR 2324](https://github.com/fontra/fontra/pull/2324)):
  - Bring Fontra's kerning behavior in line with how fontmake treats designspace/ufo: every non-sparse source participates, falling back to zeros when values are missing
  - Fix a bug that allowed adding kerning to sparse sources
  - Improve "insert interpolated kerning source" so it will keep sparse kerning exceptions as sparse as possible
- [font overview] Distinguish more clearly between glyphs that exist and glyphs that do not exist in the font. Additionally, display the fallback glyph in _existing_ but _empty_ glyphs, both in the font overview and in the editor view. [Issue 2311](https://github.com/fontra/fontra/issues/2311), [PR 2313](https://github.com/fontra/fontra/pull/2313)
- Prevent deletion or deactivation of last active glyph source. This prevents confusing behavior. [Issue 2321](https://github.com/fontra/fontra/issues/2321), [PR 2322](https://github.com/fontra/fontra/pull/2322)
- Improve the "just start editing and the glyph source will come into existence" behavior for these cases ([PR 2319](https://github.com/fontra/fontra/pull/2319)):
  - Dragging the selection bounds handles to scale or rotate
  - Using various items in the Selection Transformation panel
- [font sources panel] Make source name list and source info panel scroll independently. [Issue 2318](https://github.com/fontra/fontra/issues/2318)
- Add "Is Sparse" checkbox to the font source UI. A "sparse" font source does not participate in kerning and in line metrics. (Part of the designspace PR mentioned below)
- In the sources panel, the default source name is now highlighted in bold. (Part of the designspace PR mentioned below)
- [designspace] Synchronize "sparse master" behavior with fontmake's behavior: if a `<source>` element has a `layer` attribute, consider the source "sparse". (Fontra's old behavior only considered sources sparse when the layer attribute was present _and_ differed from the default layer name.) [Issue 2314](https://github.com/fontra/fontra/issues/2314), [PR 2315](https://github.com/fontra/fontra/pull/2315)

## 2025-11-15 [version 2025.11.3]

- Improve pasting vector data from other applications. This is done by recognizing SVG data on the clipboard with type `image/svg+xml`. Previously Fontra only recognized SVG when it was on the `text/plain` clipboard, but not all applications provide that. [Issue 2032](https://github.com/fontra/fontra/issues/2032), [PR 2312](https://github.com/fontra/fontra/pull/2312)

## 2025-11-14 [version 2025.11.2]

[PR 2310](https://github.com/fontra/fontra/pull/2310):

- Fix some edge cases related to creating kerning exceptions
- Fix kerning pair deletion (there were some stale cache issues)
- Add explicit "Delete kerning pair" context menus for "all sources" and "this source"

## 2025-11-13 [version 2025.11.1]

- [fontra-pak] Issue releases instead of nightly builds. Fontra Pak releases use a [Calender Versioning](https://calver.org/) scheme: "YYYY.MM.PATCH" and can be [found here](https://github.com/fontra/fontra-pak/releases). So, with a GitHub account, you can now subscribe to release notifications by watching releases on the [fontra-pak repository](https://github.com/fontra/fontra-pak).
- Add support for sparse kerning exceptions. These are kerning exceptions that only exist in some locations and not all. [Issue 2305](https://github.com/fontra/fontra/issues/2305), [PR 2306](https://github.com/fontra/fontra/pull/2306)
- Improve support for global axes in variable components, by allowing the designer to override or fine-tune global axis values. The component sections in selection info panel now have a "hamburger" menu with some options: 1. Show global axes (as part of the component location) (default off), 2. Sort glyph axes (default on). Co-authored with NightFurySL2001. [Issue 2155](https://github.com/fontra/fontra/issues/2155), [PR 2276](https://github.com/fontra/fontra/pull/2276)

## 2025-10-18 [version 2025.11.0]

- Add "Font overview" menu item to "Font" menu, so users can go to the Font overview from other views. [PR 2293](https://github.com/fontra/fontra/pull/2293)
- Fixed the Reference Font panel for Safari. [Issue 2156](https://github.com/fontra/fontra/issues/2156), [PR 2165](https://github.com/fontra/fontra/pull/2165)

## 2025-10-16

- Display the project name in the top bar, next to the menu bar. [Issue 2089](https://github.com/fontra/fontra/issues/2089), [PR 2289](https://github.com/fontra/fontra/pull/2289)
- [fontra-workflow] Add `drop-cross-axis-mappings` filter that drops all cross-axis (avar-2) mappings. [PR 2290](https://github.com/fontra/fontra/pull/2290)

## 2025-10-13

- Fixed bug with project identifiers (file system paths in Fontra Pak) containing `%` characters. [PR 2287](https://github.com/fontra/fontra/pull/2287)

## 2025-10-09

- Report a better error message when failing to open a font file. [PR 2286](https://github.com/fontra/fontra/pull/2286)

## 2025-09-17

- [designspace/ufo] Keep UFO's public.glyphOrder up-to-date when adding or removing glyphs. This is a general improvement, but also specifically improves how RoboFont responds to Fontra adding or deleting glyphs, improving RoboFont/Fontra interoperability. [PR 2278](https://github.com/fontra/fontra/pull/2278)

## 2025-09-11

- Improved behavior of "inactive" glyph sources. [PR 2277](https://github.com/fontra/fontra/pull/2277)

## 2025-08-28

- [Select next/previous source] Fix bad behavior when doing "select next source" or "select previous source" when no glyph is selected and there are no font sources. [PR 2269](https://github.com/fontra/fontra/pull/2269)
- [Clean view] Fix edge case where Fontra wouldn't exit "clean mode", despite the space key being released. [PR 2270](https://github.com/fontra/fontra/pull/2270)
- [Transformations panel] Fixed Flip buttons (regression) [PR 2267](https://github.com/fontra/fontra/pull/2267)
- [Transformations panel] Add editable "Dimensions" fields to the Transformation panel. These show the width and height of the selection, and allow the selection to be scaled to the entered dimensions. [Issue 2265](https://github.com/fontra/fontra/issues/2265), [PR 2266](https://github.com/fontra/fontra/pull/2266)
- [Transformations panel] Add "Type Enter to apply transformation" behavior to all numeric transformation fields. Typing Enter is often much more convenient than clicking the icon button. [PR 2266](https://github.com/fontra/fontra/pull/2266)

## 2025-08-26

- [designspace] Fixed a bug where adding a font source caused an error when writing kerning. [Issue 2263](https://github.com/fontra/fontra/issues/2263), [PR 2264](https://github.com/fontra/fontra/pull/2264)
- Fixed a bug where the glyph cells in the font overview would not respond to changes made in the editor. [Issue 2253](https://github.com/fontra/fontra/issues/2253), [PR 2262](https://github.com/fontra/fontra/pull/2262)

## 2025-08-19

- When adding a new font source, instantiate the kerning for the new location. [Issue 2252](https://github.com/fontra/fontra/issues/2252), [PR 2254](https://github.com/fontra/fontra/pull/2254)
- When deleting a font source, also delete associated kerning sources. [Issue 2255](https://github.com/fontra/fontra/issues/2255), [PR 2256](https://github.com/fontra/fontra/pull/2256)

## 2025-08-13

- Fixed a bug with pasting into a new glyph source (where the glyph source is created implicitly as part of the edit): the pasted item was added twice. [Issue 2241](https://github.com/fontra/fontra/issues/2241), [PR 2245](https://github.com/fontra/fontra/pull/2245)
- New "Add guideline between two points" functionality. It is an Edit menu and context menu item. Contributed by Dec/752986. [PR 2226](https://github.com/fontra/fontra/pull/2226)

## 2025-07-25

- Fixed a serious bug with writing kerning to UFO: group references did not use the correct prefix. [Issue 2238](https://github.com/fontra/fontra/issues/2238), [PR 2239](https://github.com/fontra/fontra/pull/2239)
- [Selection info panel] Added "inline calculator" functionality to the metrics fields. Expressions evaluate to a concrete value once you type enter or leave the field. [Issue 2236](https://github.com/fontra/fontra/issues/2236), [PR 2237](https://github.com/fontra/fontra/pull/2237) Quick rundown:
  - It supports most common operators and parentheses, for example `10 * (5 + 3) / 2`.
  - It allows to use glyph names as variable names, to refer to the metric value for that glyph. For example, if you type `E` in the advance width field, it will take the advance width of the `E` glyph and put that in the field. Likewise, if you type `E` in the left sidebearing field, it will put the left sidebearing value from the `E` glyph in the field.
  - Glyph names can also be used as part of an expression, for example `E + 10`.
  - There is a special notation for the _opposite_ sidebearing, by adding a `!` to the glyph name: if in the _left_ sidebearing field you use `E!` in the expression, it will take the _right_ sidebearing from `E`.

## 2025-07-24

- Read/write guideline.locked flags from/to UFO. [Issue 1390](https://github.com/fontra/fontra/issues/1390), [PR 2235](https://github.com/fontra/fontra/pull/2235)
- Allow glyph guidelines to be selected anywhere along the line, instead of just at their anchor point. [PR 2234](https://github.com/fontra/fontra/pull/2234)

## 2025-07-23

- [Selection info panel] Improved the sidebearing fields (advance, left sidebearing, right sidebearing) to alternatively accept a glyph name, to copy the value from. For example, if you enter `A` in the left sidebearing field, the left sidebearing from glyph `A` is copied into the field, once you type enter or leave the field otherwise. [Issue 2230](https://github.com/fontra/fontra/issues/2230), [PR 2231](https://github.com/fontra/fontra/pull/2231)
- [fontra-pak] New contributor sintfar fixed an issue that in some cases caused an error dialog to appear when exiting Fontra Pak on Windows. [fontra-pak PR 178](https://github.com/fontra/fontra-pak/pull/178)

## 2025-07-16

- [Kerning tool] Changed delete vs. alt-delete behavior: plain delete will now delete the selected kerning pairs across the entire designspace. Alt-delete will only delete the selected kerning pairs for the currently selected source location. [PR 2224](https://github.com/fontra/fontra/pull/2224)

## 2025-07-15

- Implemented a special placeholder notation `/?` for the text entry field, which will be substituted by the "current glyph". This is handy when spacing, kerning, or just looking at the current glyph in different context. Largely contributed by Gaëtan Baehr. [Issue 2198](https://github.com/fontra/fontra/issues/2198), [PR 2206](https://github.com/fontra/fontra/pull/2206) Some notes:
  - When deselecting the current glyph (by clicking elsewhere), the "current glyph" is not reset, but kept.
  - The glyph search panel can be used to change the "current glyph", even if there's no glyph selected in the canvas.
  - The "select next/previous glyph" shortcuts work on the "current glyph", even if there's no glyph selected in the canvas.

## 2025-07-14

- Added a new Sidebearing tool, as a companion to the Kerning tool. Both tools occupy the same slot in the toolbar, with the Sidebearing tool being the default. [Issue 2213](https://github.com/fontra/fontra/issues/2213), [PR 2216](https://github.com/fontra/fontra/pull/2216) Quick intro:
  - Hover over a glyph to see the sidebearing and advance values.
  - Click-drag near a sidebearing to move it
  - Click-drag on the glyph shape to move the glyph within its "advance area".
  - Use shift-click to select multiple sidebearings.
  - Clicking on the glyph shape is equivalent to selecting the left sidebearing and the right sidebearing together.
  - When dragging multiple sidebearings across multiple glyphs, the sidebearings all move with the pointer.
  - Use the alt key to make opposite sidebearings move in opposite directions. For example, if you drag a right sidebearing to the right while holding the alt key, selected left side bearings move to the left, and vice versa.
  - Using the alt key while dragging the glyph shape will increase or decrease both sidebearings.
  - Arrow keys can use used to nudge selected sidebearings.
  - Shift-arrow key will increment/decrement sidebearing values in steps of 10.
  - The tab key can be used to navigate to the next sidebearing. Shift-tab will navigate to the previous sidebearing.
- Some minor changes to the Kerning tool that we done in [PR 2216](https://github.com/fontra/fontra/pull/2216):
  - The cursor used for dragging is now a left-right arrow, to be more in line with the Sidebearing tool.
  - The tab key can now be used to navigate to the next kerning pair. Shift-tab will navigate to the previous kerning pair.

## 2025-07-08

- Herlan/navv-1 contributed several improvements and additions for the OpenType Features panel:
  - added syntax coloring
  - added comment toggle (command/control /)
  - fixed undo/redo
  - fixed a cosmetic issue on Windows
  - and more

  [Issue 2101](https://github.com/fontra/fontra/issues/2101), [Issue 2186](https://github.com/fontra/fontra/issues/2186), [PR 2212](https://github.com/fontra/fontra/pull/2212)

## 2025-07-04

- Gaëtan Baehr and Jérémie Hornus redesigned several of the edit tools: the knife tool, the shape/rectangle/oval tool, the kerning tool and the (soon-to-be-used) sidebearings tool. [PR 2210](https://github.com/fontra/fontra/pull/2210)
- [Kerning] The kerning tool now has a context menu, allowing users to make kerning exceptions for group kerning. [Issue 2204](https://github.com/fontra/fontra/issues/2204) [PR 2209](https://github.com/fontra/fontra/pull/2209)
- Added a Bengali glyph set, kindly contributed by Dr Anirban Mitra. [Issue 2189](https://github.com/fontra/fontra/issues/2189) [PR 2190](https://github.com/fontra/fontra/pull/2190)

## 2025-07-03

- [Glyphs backend] Implemented "Find glyphs that use _this glyph_". [fontra-glyphs issue 103](https://github.com/fontra/fontra-glyphs/issues/103) [fontra-glyphs PR 104](https://github.com/fontra/fontra-glyphs/pull/104)
- [Kerning] Allow kerning edits to be constrained to 5, 10 or 50 units, by using alt, shift or als-shift while dragging. Make arrow key kerning editing behave the same with respect to these modifier keys. Contributed by Gaëtan Baehr. [PR 2205](https://github.com/fontra/fontra/pull/2205)

## 2025-07-01

- Fixed a bug that caused interpolated kerning to show the wrong value after editing a kerning pair. [PR 2194](https://github.com/fontra/fontra/pull/2194)
- Fixed a problem with the placeholder string for undefined glyphs in the edit canvas. [Issue 2192](https://github.com/fontra/fontra/issues/2192) [PR 2195](https://github.com/fontra/fontra/pull/2195)
- Fix writing of the units-per-em value when copying/exporting to .designspace/.ufo. [Issue 2196](https://github.com/fontra/fontra/issues/2196) [PR 2197](https://github.com/fontra/fontra/pull/2197)

## 2025-06-30

- Fixed a bug that broke interpolation when adding kerning to a new source. [PR 2191](https://github.com/fontra/fontra/pull/2191)

## 2025-06-27

- [Glyphs backend] Improve editing experience with larger .glyphs files. [fontra-glyphs PR 101](https://github.com/fontra/fontra-glyphs/pull/101)

## 2025-06-25

- [Glyphs backend] Added support for writing kerning [fontra-glyphs PR 99](https://github.com/fontra/fontra-glyphs/pull/99)
- [Glyphs backend] Added support for deleting glyphs [fontra-glyphs PR 100](https://github.com/fontra/fontra-glyphs/pull/100)

## 2025-06-21

- Initial support for editing kerning has landed. There is a new Kerning tool among the edit tools: ove the pointer to a combination and the pair will highlight and you can drag it to change the value. Or use arrow left or right. Tou can select multiple pairs using shift-click. A kern group can be assigned for either side of the glyph in the selection info panel, when a glyph is selected. [Tracking issue 1501](https://github.com/fontra/fontra/issues/1501).
- The relatively new sorting behavior in the Glyph sources panel is not loved by everyone. There is now a little hamburger menu where you can turn off sorting. [Issue 2126](https://github.com/fontra/fontra/issues/2126) [PR 2182](https://github.com/fontra/fontra/pull/2182)
- [Glyphs backend] Olli Meier implemented OpenType feature reading and writing for the Glyphs backend. [fontra-glyphs PR 95](https://github.com/fontra/fontra-glyphs/pull/95)
- [Windows] Fixed a bug on Windows where Fontra Pak would refuse to launch if another application was listening to the default port (8000). [Issue 2180](https://github.com/fontra/fontra/issues/2180) [PR 2181](https://github.com/fontra/fontra/pull/2181) [fontra-pak PR 172](https://github.com/fontra/fontra-pak/pull/172)

## 2025-06-04

- Fix warning caused by HTML Canvas API misuse. [Issue 2171](https://github.com/fontra/fontra/issues/2171) [PR 2174](https://github.com/fontra/fontra/pull/2174)
- Added Georgian glyph sets. [PR 2167](https://github.com/fontra/fontra/pull/2167)
- Update glyph-data.csv. [PR 2172](https://github.com/fontra/fontra/pull/2172)

## 2025-05-08

- Fix miscellaneous bugs with the glyph source UI [PR 2161](https://github.com/fontra/fontra/pull/2161)
  - Don't misbehave when creating a new glyph source from a font source immediately after font axis/sources were edited
  - Don't misbehave when trying to edit a glyph off-source, when a glyph axis is involved
  - Fix default source/layer name fields in Add Source and Edit Source Properties dialog for variable glyphs (glyphs that have local axes)
- Fix "disconnect" between two windows/tabs after network disconnect / computer sleep. [PR 2152](https://github.com/fontra/fontra/pull/2152)

## 2025-04-11

- Create better placeholder strings for "undefined" glyphs, in the font overview and in the editor. This is especially effective for Arabic contextual alternates, and ligatures. Contributed by Khaled Hosny. [Issue 2005](https://github.com/fontra/fontra/issues/2005) [PR 2010](https://github.com/fontra/fontra/pull/2010)
- Fix glitch where the source layers (background layers) UI list does not immediately show when putting a glyph in edit mode. [Issue 2143](https://github.com/fontra/fontra/issues/2143) [PR 2144](https://github.com/fontra/fontra/pull/2144)

## 2025-04-07

- Fixed Fontra application settings: due to a regression this view gave a 403 error. [PR 2138](https://github.com/fontra/fontra/pull/2138)

## 2025-04-06

- Implement applying kerning in the editor canvas. [Issue 2135](https://github.com/fontra/fontra/issues/2135) [PR 2136](https://github.com/fontra/fontra/pull/2136)

## 2025-03-30

- [fontra-glyphs] The Glyphs backend now supports background layers, for reading and writing. [fontra-glyphs issue 88](https://github.com/fontra/fontra-glyphs/issues/88) [fontra-glyphs PR 92](https://github.com/fontra/fontra-glyphs/pull/92)

## 2025-03-26

- Fixed bug with undo and source (background) layers: undo wouldn't switch to the correct source layer, with a visual glitch because the correct layer would be in edit mode. [Issue 2119](https://github.com/fontra/fontra/issues/2119) [PR 2120](https://github.com/fontra/fontra/pull/2120)
- Fixed various problems with the font sources panel (in the font info view), when there were no sources at all. [Issue 2117](https://github.com/fontra/fontra/issues/2117) [PR 2118](https://github.com/fontra/fontra/pull/2118)

## 2025-03-25

- New features in the glyph sources list:
  - The glyph sources are now sorted according to the axes (they used to be in creation order)
  - The _default_ source's name is now rendered in bold, so it's easier to find
  - For each _font source_ location ("global location") for which the glyph does _not_ have a source, there is now a "virtual source" in the list, rendered in gray. To create an _actual_ source at that location, either double-click the virtual source, or, while the virtual source is selected, start modifying the glyph.
  - [Issue 1572](https://github.com/fontra/fontra/issues/1572), [Issue 1639](https://github.com/fontra/fontra/issues/1639), [Issue 1640](https://github.com/fontra/fontra/issues/1640), [Issue 2114](https://github.com/fontra/fontra/issues/2114)
  - [PR 2102](https://github.com/fontra/fontra/pull/2102), [PR 2098](https://github.com/fontra/fontra/pull/2098)
- Fixed subtle key handling bug with popup menus inside a dialog [Issue 2113](https://github.com/fontra/fontra/issues/2113) [PR 2115](https://github.com/fontra/fontra/pull/2115)

## 2025-03-22

- [designspace/ufo] Fixed background layers for sparse masters. [Issue 2111](https://github.com/fontra/fontra/issues/2111) [PR 2112](https://github.com/fontra/fontra/pull/2112)

## 2025-03-20

- New feature: we added a Font Info panel for editing OpenType features. [Issue 2080](https://github.com/fontra/fontra/issues/2080) [PR 2104](https://github.com/fontra/fontra/pull/2104)

## 2025-03-19

- New feature: we added UI for lower level OpenType settings, as part of the Font Info panel and the Font Sources panel. [Issue 2023](https://github.com/fontra/fontra/issues/2023) [PR 2039](https://github.com/fontra/fontra/pull/2039)
- Vastly improved keyboard navigation of the menu bar and (contextual) menus. [Issue 2061](https://github.com/fontra/fontra/issues/2061) [PR 2062](https://github.com/fontra/fontra/pull/2062)
- Fixed bug where components appeared incompatible. [Issue 2092](https://github.com/fontra/fontra/issues/2092) [PR 2093](https://github.com/fontra/fontra/pull/2093)
- [fontra-rcjk] Fixed bug where the list of projects was duplicated. [Issue 2094](https://github.com/fontra/fontra/issues/2094) [PR 2095](https://github.com/fontra/fontra/pull/2095)

## 2025-03-16

- Fixed several bugs in the designspace backend related to editing font sources. [Issue 2040](https://github.com/fontra/fontra/issues/2040) [PR 2091](https://github.com/fontra/fontra/pull/2091)

## 2025-03-14

New features:

- Background layers are here! [Issue 50](https://github.com/fontra/fontra/issues/50), many PR's, see issue.
- Beginnings of writing .glyphs and .glyphspackage files. First step: glyph data. [fontra-glyphs issue 75](https://github.com/fontra/fontra-glyphs/issues/75) [fontra-glyphs PR 76](https://github.com/fontra/fontra-glyphs/pull/76) [Issue for future work](https://github.com/fontra/fontra-glyphs/issues/87)

Bugfixes:

- Units Per Em is now exported properly (This affected "Export as", `fontra-workflow` and `fontra-copy`). [Issue 2044](https://github.com/fontra/fontra/issues/2044) [PR 2046](https://github.com/fontra/fontra/pull/2046)
- Fixed bug where the context menu wouldn't go away [Issue 2068](https://github.com/fontra/fontra/issues/2068) [PR 2069](https://github.com/fontra/fontra/pull/2069)
- Fixed false positive with the interpolation compatibility checker. [Issue 2081](https://github.com/fontra/fontra/issues/2081) [PR 2083](https://github.com/fontra/fontra/pull/2083)

Enhancements:

- Don't write empty kern data to .fontra project. [Issue 2045](https://github.com/fontra/fontra/issues/2045) [PR 2047](https://github.com/fontra/fontra/pull/2047)
- Show a warning when deleting a font source. [Issue 2048](https://github.com/fontra/fontra/issues/2048) [PR 2055](https://github.com/fontra/fontra/pull/2055)
- Allow menus to be opened with click-drag, not just click. [Issue 2049](https://github.com/fontra/fontra/issues/2049) [PR 2060](https://github.com/fontra/fontra/pull/2060)

## 2025-03-05

There have been some major changes in the front end, in order to have a clearer separation between the Python server code and the front end. This makes the front-end usable independently from the server.

- All front end code and assets moved to a new folder, `src-js`
- A bundler (webpack) is now used to package assets and code
  - To run the bundler once: `npm run bundle`
  - To run the bundler in "watch" mode (updates bundle on changes): `npm run bundle-watch`
  - Or start the server with the new `--dev` option, which runs `npm run bundle-watch` in the background. For example:
    - `fontra --dev filesystem path/to/fonts/`
  - `pip install path/to/fontra/` will run the bundler implicitly
- Similar changes were made in the `fontra-rcjk` repository
- Fontra Pak was adjusted to these changes as well
- [Issue 1952](https://github.com/fontra/fontra/issues/1952) [PR 2053](https://github.com/fontra/fontra/pull/2053) [fontra-rcjk PR 224](https://github.com/fontra/fontra-rcjk/pull/224)

## 2025-02-28

Many smaller bugs were fixed:

- Allow menus from the menubar to be opened with click-drag [Issue 2049](https://github.com/fontra/fontra/issues/2049) [PR 2060](https://github.com/fontra/fontra/pull/2060)
- Paste only plain text in editable list cells [Issue 2043](https://github.com/fontra/fontra/issues/2043) [PR 2057](https://github.com/fontra/fontra/pull/2057)
- Fix tooltips layout issues [Issue 2050](https://github.com/fontra/fontra/issues/2050) [PR 2056](https://github.com/fontra/fontra/pull/2056)
- Show warning befor deleting a font source, as this can have deeper consequences than one might think [Issue 2048](https://github.com/fontra/fontra/issues/2048) [PR 2055](https://github.com/fontra/fontra/pull/2055)
- Improve point deletion if a point is overlapping another, or is a tangent [Issue 2033](https://github.com/fontra/fontra/issues/2033) [PR 2035](https://github.com/fontra/fontra/pull/2035) [PR 2038](https://github.com/fontra/fontra/pull/2038)
- Fix bug where the Italic Angle font source parameter was written as the wrong type [Issue 2036](https://github.com/fontra/fontra/issues/2036) [PR 2037](https://github.com/fontra/fontra/pull/2037)

## 2025-02-16

- Do not display the "selection bounds" handles if the selection is only a single point [Issue 2022](https://github.com/fontra/fontra/issues/2022) [PR 2024](https://github.com/fontra/fontra/pull/2024)
- Fix bug in reference font panel [Issue 2011](https://github.com/fontra/fontra/issues/2011) [PR 2012](https://github.com/fontra/fontra/pull/2012)
- Redesigned the Font Source panel [Issue 1997](https://github.com/fontra/fontra/issues/1997) [PR 2007](https://github.com/fontra/fontra/pull/2007)
- Added initial support for global guidelines. For now they need to be set in the Font Sources panel. Adding or editing global guidelines in the glyph editor will be implemented later. [Issue 909](https://github.com/fontra/fontra/issues/909) [Issue 1963](https://github.com/fontra/fontra/issues/1963) [PR 2021](https://github.com/fontra/fontra/pull/2021)

## 2025-01-30

- Added support for reading .woff and .woff2 [PR 1999](https://github.com/fontra/fontra/pull/1999)

## 2025-01-27

- Misc improvements to the Font Overview
- Added preset glyph sets from Google Fonts, Black Foundry, Adobe and Christoph Koeberlin
- Fixed a bug with point deletion [Issue 1980](https://github.com/fontra/fontra/issues/1980), [PR 1981](https://github.com/fontra/fontra/pull/1981)

## 2025-01-21

The Font Overview is ready to be used everywhere, including in Fontra Pak. Documentation will follow soon.

It has support for "template glyphsets", that can be chosen from collections of presets, or made from any publically hosted text, .tsv or .csv data. This includes files on GitHub and publically readable Google Docs or Sheets.

There will be further improvements and additions. Ongoing work: [Issue 1886](https://github.com/fontra/fontra/issues/1886)

## 2025-01-17

- A change in the URL format: the project identifier is now in the URL query, instead of part of the URL path [Issue 1960](https://github.com/fontra/fontra/issues/1960), [PR 1959](https://github.com/fontra/fontra/pull/1959)
- Editor tools: right-clicking or control-clicking on a tool with sub-tools will now show the subtools instead of the browser's context menu [Issue 1953](https://github.com/fontra/fontra/issues/1953), [PR 1956](https://github.com/fontra/fontra/pull/1956)

## 2025-01-14

- Fixed a regression with the Font menu [Issue 1941](https://github.com/fontra/fontra/issues/1941), [PR 1942](https://github.com/fontra/fontra/pull/1942)
- Fixed a regression with messages from server [PR 1939](https://github.com/fontra/fontra/pull/1939)

## 2025-01-06

- Fixed bug related to deleting points [Issue 1910](https://github.com/fontra/fontra/issues/1910), [PR 1916](https://github.com/fontra/fontra/pull/1916)
- Added robots.txt to HTTP root folder [PR 1905](https://github.com/fontra/fontra/pull/1905)
- Small improvements to Related Glyphs & Characters panel (selecting multiple glyphs, keyboard navigation) [PR 1906](https://github.com/fontra/fontra/pull/1906)
- Accordion view: alt-click on a header folds/unfolds all items [PR 1901](https://github.com/fontra/fontra/pull/1901)
- Implement finding glyph names for code points and code points for glyph names in JS, via a CSV version of GlyphData.xml. This is a performance improvement, and needed for the upcoming Font Overview [PR 1900](https://github.com/fontra/fontra/pull/1900)
- Fixed a regression witb CJK Design Frame settings [PR 1883](https://github.com/fontra/fontra/pull/1883)
- Fixed a regression with the Knife Tool [PR 1870](https://github.com/fontra/fontra/pull/1870)

## 2024-12-19

- Making the interface between server and client more explicit [PR 1863](https://github.com/fontra/fontra/pull/1863)
- Fixed editing bug with multiple edit views [PR 1870](https://github.com/fontra/fontra/pull/1870)
- Prevent `fontra-copy` and Fontra Pak's "Export as..." to write on top of the source data (as this destroyed the data)
  - `fontra-copy`: [PR 1860](https://github.com/fontra/fontra/pull/1860)
  - Fontra Pak: [PR 148](https://github.com/fontra/fontra-pak/pull/148)
- Fontra Pak: add button with link to documentation [PR 143](https://github.com/fontra/fontra-pak/pull/143)

## 2024-12-04

- Fixes "clean view" (space bar) on Safari [PR 1835](https://github.com/fontra/fontra/pull/1835)

## 2024-11-29

- Japanese UI translation (thanks Masaki Ando!)

## 2024-11-28

- Keep the focus on the canvas when clicking icon buttons and (some) list cell buttons [PR 1829](https://github.com/fontra/fontra/pull/1829)

## 2024-11-27

- Add 'Add background image' menu to context menu [PR 1827](https://github.com/fontra/fontra/pull/1827)
- Fixed bug with colorizing the background image on Safari [PR 1825](https://github.com/fontra/fontra/pull/1825)
- Reorganize context menu: put "Edit" items under a sub menu [PR 1824](https://github.com/fontra/fontra/pull/1824)
- Fix the Knife tool [PR 1823](https://github.com/fontra/fontra/pull/1823)

## 2024-11-20

- Add support for background image colorization [PR 1815](https://github.com/fontra/fontra/pull/1815)

## 2024-11-18

New feature: background images.

A background image can be added to a glyph in three ways:

- Paste image data
- Drop an image file onto the canvas
- Choose an image file from the user's hard drive, with the "Glyph" -> "Add background image..." menu.

The image file or data can be in PNG or JPEG format.

The glyph needs to be in edit mode, and at a selected source (not at an interpolation).

Fontra's background image feature is mostly compatible with UFO background images, although it doesn't implement UFO's colorization feature yet. Fontra does allow the opacity of the image to be set.

Background images are locked by default, and can be unlocked with the "Unlock background images" context menu item.

Selected background images can be moved around by dragging, and they participate in the Selection Transformation panel's operations.

The Selection Info panel shows the settings for a selected background image: the Opacity can be edited there and the Transformation settings can be edited numerically there.

Caveat: support for background images is limited to the `.designspace`/`.ufo` and `.fontra` backends. It is currently not supported in the `rcjk` backend.

[Issue 1660](https://github.com/fontra/fontra/issues/1660), [Issue 1777](https://github.com/fontra/fontra/issues/1777) (There were too many PRs to mention individually here.)

## 2024-11-13

- Improved UI translations [PR 1764](https://github.com/fontra/fontra/pull/1764)
- Added "Select previous/next glyph" menu items [PR 1706](https://github.com/fontra/fontra/pull/1706)
- Partial support for background images (more to come) [PR 1775](https://github.com/fontra/fontra/pull/1775)
- Add support for many UFO font info fields, so they won't get lost during round-tripping [PR 1770](https://github.com/fontra/fontra/pull/1770)
- Fixed cosmetic issue with scrollbars on Windows [PR 1767](https://github.com/fontra/fontra/pull/1767)
- Fixed bug with Copy/Paste menu items [PR 1756](https://github.com/fontra/fontra/pull/1756)

## 2024-10-24

- Various improvements to the font sources panel [PR 1739](https://github.com/fontra/fontra/pull/1739)
- Add changelog file [PR 1749](https://github.com/fontra/fontra/pull/1749)

## 2024-10-23

- New cross-axis mapping page for avar2 mappings [PR 1729](https://github.com/fontra/fontra/pull/1729)
- Allow custom shortcuts for selecting previous/next reference font [PR 1742](https://github.com/fontra/fontra/pull/1742)

## 2024-10-16

- New pen tool icon [PR 1726](https://github.com/fontra/fontra/pull/1726)

## 2024-10-14

- New languages: French, Dutch, German

## 2024-10-13

- Fontra Pak: build macOS application as "Universal2" binary, so it runs natively on all processor types [Fontra Pak PR 108](https://github.com/fontra/fontra-pak/pull/108)

## 2024-10-12

- Delete gear panel (move to difference locations, for example: View -> Glyph editor apperance) [PR 1701](https://github.com/fontra/fontra/pull/1701)

## 2024-10-10

- Fontra Pak: added "Export as..." functionality [Fontra Pak PR 133](https://github.com/fontra/fontra-pak/pull/133)

## 2024-09-27

- Shape tool (rectangle, ellipse)
- Knife tool

### New editor features

- Interactive transformation (scale, rotate)
- Glyph level guidelines
- Close/Join contours
- Anchors
- Glyph locking

### New panels

- Development status definitions panel (colors)
- Sources panel (Global sources editor)
- Shortcuts panel

### New sidebars

- Selection Transformation
  - transform objects (move, scale, rotate, skew)
  - Align and distribute objects
  - Path operations like remove overlaps
- Glyph Notes
- Related Glyphs & Characters

### New visualizations

- Line metrics
- Development status color
- Transform selection
- Guidelines
- Component nodes and handles
- Anchor names
- Contour indices
- Component names and indices
- Coordinates
- Point indices
- Glyph lock icon for non-editing glyphs

### Misc

- UI Translation (Chinese and English)

## 2024-03-01

- Fontra Pak: Create new font
- Menu bar
- Axis editor
  - Mapping (graph + list)
  - Axis value labels
  - Discrete axis
  - Axis reordering
- side bearings
- shift click

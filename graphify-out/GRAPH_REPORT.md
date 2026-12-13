# Graph Report - Barefeed  (2026-12-10)

## Corpus Check
- 12 files · ~44,543 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: .css 2, (none) 1, .woff2 1)

## Summary
- 335 nodes · 755 edges · 22 communities (20 shown, 2 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 79 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d1757579`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- zoom.js
- manifest.json
- schema.js
- createWakeSlider
- saveSetting
- [Unreleased]
- setupListeners
- renderGlobalSearch
- syncUI
- content.js
- background.js
- renderActiveTab
- popup.js
- onDomTick
- applySubviewStack
- scheduleNaturalBlink
- scanAndSyncNavItems
- applySettingsUpdate
- cleanupFeatureArtifacts
- Barefeed Design Rules
- initAboutFooter

## God Nodes (most connected - your core abstractions)
1. `setupListeners()` - 29 edges
2. `onDomTick()` - 23 edges
3. `saveSetting()` - 22 edges
4. `syncZoomListeners()` - 18 edges
5. `initStaticControls()` - 18 edges
6. `renderGlobalSearch()` - 15 edges
7. `resetViewportZoom()` - 13 edges
8. `zoomAt()` - 13 edges
9. `applySettingsToRoot()` - 13 edges
10. `renderItemRow()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `4. X.com Performance & Zero-Jank Engineering` --references--> `onDomTick()`  [INFERRED]
  AGENTS.md → content.js
- `0. Project File Map (Read Only What You Need)` --references--> `parseMessage()`  [INFERRED]
  AGENTS.md → schema.js
- `0. Project File Map (Read Only What You Need)` --references--> `onDomTick()`  [INFERRED]
  AGENTS.md → content.js
- `5. Instant Live Updates (Zero Page Reloads)` --references--> `clearHiddenByType()`  [INFERRED]
  AGENTS.md → content.js
- `6. Language-Agnostic & Future-Resilient Engine` --references--> `runSafe()`  [INFERRED]
  AGENTS.md → content.js

## Import Cycles
- None detected.

## Communities (22 total, 2 thin omitted)

### Community 0 - "zoom.js"
Cohesion: 0.14
Nodes (37): applyUpgradedMediaUrl(), cacheUpgradedUrl(), clampPan(), collectMediaEls(), endMouseDrag(), endTouchGesture(), getCoverRatio(), getViewportRect() (+29 more)

### Community 1 - "manifest.json"
Cohesion: 0.06
Nodes (31): action, default_icon, default_popup, default_title, background, service_worker, commands, toggle-barefeed (+23 more)

### Community 2 - "schema.js"
Cohesion: 0.14
Nodes (16): getLocalKey(), getSessionState(), getSettings(), migrateModeName(), onSessionStateChanged(), onSettingsChanged(), parseMessage(), sanitizeBoolMap() (+8 more)

### Community 3 - "createWakeSlider"
Cohesion: 0.09
Nodes (30): 0. Project File Map (Read Only What You Need), 10. Hard Prohibitions (Never Do), 1. How to Communicate With the User, 2. Token Efficiency (Smart Context, Zero Quality Loss), 3. Tech-Stack Decision Ladder (CSS First, JS Second), 4. X.com Performance & Zero-Jank Engineering, 6. Language-Agnostic & Future-Resilient Engine, 7. Safari & Cross-Browser MV3 Compatibility (+22 more)

### Community 4 - "saveSetting"
Cohesion: 0.16
Nodes (19): attachNavDragReorder(), buildPresetSummary(), clearModePreview(), createDropdownControl(), detectActivePreset(), extractPresetSlice(), getQuickStateLabel(), hasTempPresetTweak() (+11 more)

### Community 5 - "[Unreleased]"
Cohesion: 0.40
Nodes (4): Added, Changed, Changelog, [Unreleased]

### Community 6 - "setupListeners"
Cohesion: 0.22
Nodes (18): clearAllTipDismissals(), clearPresetSnapshot(), clearSubviews(), getActiveNavKeySet(), openExternalLink(), openShareOnX(), persistPopupSettings(), setupListeners() (+10 more)

### Community 7 - "renderGlobalSearch"
Cohesion: 0.32
Nodes (13): createDrillRow(), createSectionTitle(), formatNavLabel(), getActiveNavItems(), getHiddenNavCount(), pushSubview(), renderCustomizedView(), renderGlobalSearch() (+5 more)

### Community 8 - "syncUI"
Cohesion: 0.21
Nodes (12): detectCurrentTab(), getEffectiveSessionMode(), renderQuickEditView(), renderSpotlightCard(), renderUI(), syncActiveTabControls(), syncControlBindings(), syncCustomizedView() (+4 more)

### Community 9 - "content.js"
Cohesion: 0.16
Nodes (19): classifyNonTweetCell(), classifyTimelineCells(), computeIsPromotedCell(), computeIsRepostTweet(), getCellTranslateY(), getTcoSignature(), hasAdLabelText(), isPromotedCell() (+11 more)

### Community 10 - "background.js"
Cohesion: 0.67
Nodes (5): extendSession(), finalizeSession(), startSession(), syncInitialBadge(), updateToolbarState()

### Community 12 - "renderActiveTab"
Cohesion: 0.43
Nodes (7): applyTheme(), clearActiveTabBindings(), clearDynamicPillGroups(), notifyToolbarOsDark(), renderActiveTab(), setMainViewMode(), snapAllPills()

### Community 13 - "popup.js"
Cohesion: 0.18
Nodes (19): clearBindingList(), clearCustomizedBindings(), computeOrderedSpotlights(), createChevronSvg(), createDisclosureRow(), createInlineSuggestion(), createSvg(), dismissTip() (+11 more)

### Community 14 - "onDomTick"
Cohesion: 0.15
Nodes (20): 5. Instant Live Updates (Zero Page Reloads), applySettingsToRoot(), buildDiagnostics(), detectUiVersion(), expandSelectorList(), getRouteName(), isBarefeedNode(), markAllDirty() (+12 more)

### Community 15 - "applySubviewStack"
Cohesion: 0.40
Nodes (5): applySubviewStack(), cancelShortcutRecording(), popSubview(), closeSearch(), updateScrolledHeaderTitle()

### Community 17 - "scanAndSyncNavItems"
Cohesion: 0.15
Nodes (17): 8. Code Simplicity, Conciseness & Pre-Finish Self-Check, applyNavOrder(), checkNewNavItems(), classifySidebarModules(), cleanNavLabel(), extractNativeMenuFont(), findMoreMenu(), getPrimaryNav() (+9 more)

### Community 18 - "applySettingsUpdate"
Cohesion: 0.17
Nodes (17): applySettingsUpdate(), dismissSessionCurtain(), ensureExitZenButton(), enterPaperMode(), exitPaperMode(), extractPresetSlice(), flushDailySeconds(), formatTodayDuration() (+9 more)

### Community 19 - "cleanupFeatureArtifacts"
Cohesion: 0.25
Nodes (8): Fixed, attachTitleObserver(), cleanupFeatureArtifacts(), clearAttrs(), clearHiddenByType(), detachTitleObserver(), extractSafeSvg(), syncDocumentTitle()

### Community 20 - "Barefeed Design Rules"
Cohesion: 0.29
Nodes (6): Barefeed Design Rules, Interaction, Motion, Spacing & layout, Surfaces, Typography

### Community 23 - "initAboutFooter"
Cohesion: 0.67
Nodes (3): initAboutFooter(), rebuildCells(), syncWakeCanvasSize()

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `0. Project File Map (Read Only What You Need)` connect `createWakeSlider` to `schema.js`, `onDomTick`?**
  _High betweenness centrality (0.167) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `onDomTick()` (e.g. with `0. Project File Map (Read Only What You Need)` and `4. X.com Performance & Zero-Jank Engineering`) actually correct?**
  _`onDomTick()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **Should `zoom.js` be split into smaller, more focused modules?**
  _Cohesion score 0.1417004048582996 - nodes in this community are weakly interconnected._
- **Why does `8. Code Simplicity, Conciseness & Pre-Finish Self-Check` connect `scanAndSyncNavItems` to `createWakeSlider`, `saveSetting`?**
  _High betweenness centrality (0.161) - this node is a cross-community bridge._
- **Are the 18 inferred relationships involving `syncZoomListeners()` (e.g. with `zoom.js` and `endMouseDrag()`) actually correct?**
  _`syncZoomListeners()` has 18 INFERRED edges - model-reasoned connections that need verification._
- **Should `manifest.json` be split into smaller, more focused modules?**
  _Cohesion score 0.0625 - nodes in this community are weakly interconnected._
- **Why does `replaceSvgContent()` connect `saveSetting` to `syncUI`, `scanAndSyncNavItems`, `popup.js`, `renderGlobalSearch`?**
  _High betweenness centrality (0.160) - this node is a cross-community bridge._
# Graph Report - jerusalem  (2026-12-14)

## Corpus Check
- 17 files · ~56,717 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 2, .woff2 1)

## Summary
- 359 nodes · 777 edges · 20 communities (19 shown, 1 thin omitted)
- Extraction: 86% EXTRACTED · 14% INFERRED · 0% AMBIGUOUS · INFERRED: 107 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `efa43868`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- zoom.js
- manifest.json
- schema.js
- createWakeSlider
- x-landmarks.js
- session.js
- setupListeners
- x-timeline.js
- saveSetting
- content.js
- background.js
- renderGlobalSearch
- popup.js
- makeRowIcon
- renderActiveTab
- applySubviewStack
- renderSwitchGroupRow
- Barefeed Design Rules
- initAboutFooter

## God Nodes (most connected - your core abstractions)
1. `setupListeners()` - 29 edges
2. `saveSetting()` - 22 edges
3. `onDomTick()` - 18 edges
4. `syncZoomListeners()` - 18 edges
5. `initStaticControls()` - 18 edges
6. `renderGlobalSearch()` - 15 edges
7. `resetViewportZoom()` - 13 edges
8. `zoomAt()` - 13 edges
9. `renderItemRow()` - 13 edges
10. `classifyTimelineCells()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `0. Project File Map (Read Only What You Need)` --references--> `onDomTick()`  [INFERRED]
  AGENTS.md → content.js
- `4. X.com Performance & Zero-Jank Engineering` --references--> `onDomTick()`  [INFERRED]
  AGENTS.md → content.js
- `Fixed` --references--> `cleanTrackingUrl()`  [INFERRED]
  CHANGELOG.md → url-cleaner.js
- `0. Project File Map (Read Only What You Need)` --references--> `parseMessage()`  [INFERRED]
  AGENTS.md → schema.js
- `8. Code Simplicity, Conciseness & Pre-Finish Self-Check` --references--> `replaceSvgContent()`  [INFERRED]
  AGENTS.md → popup.js

## Import Cycles
- None detected.

## Communities (20 total, 1 thin omitted)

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
Cohesion: 0.14
Nodes (21): 0. Project File Map (Read Only What You Need), createBeuiTabs(), animateIndicator(), applyIndicatorRect(), setValue(), syncIndicator(), createNumberFlow(), createToggle() (+13 more)

### Community 4 - "x-landmarks.js"
Cohesion: 0.21
Nodes (13): getPrimaryNav(), getRouteName(), getSvgIconName(), hashString32(), identifyNavKey(), identifySidebarCard(), isDarkBackgroundColor(), isFooterNav() (+5 more)

### Community 5 - "session.js"
Cohesion: 0.44
Nodes (8): dismissSessionCurtain(), flushDailySeconds(), formatTodayDuration(), handleSessionExpired(), init(), isComposerFocused(), showSessionCurtain(), syncSessionWatcher()

### Community 6 - "setupListeners"
Cohesion: 0.22
Nodes (18): clearAllTipDismissals(), clearPresetSnapshot(), clearSubviews(), getActiveNavKeySet(), openExternalLink(), openShareOnX(), persistPopupSettings(), setupListeners() (+10 more)

### Community 7 - "x-timeline.js"
Cohesion: 0.13
Nodes (20): blurKindOf(), classifyNonTweetCell(), classifyTimelineCells(), computeIsPromotedCell(), computeIsRepostTweet(), getSocialContextSvg(), getSvgIconName(), hasAdLabelText() (+12 more)

### Community 8 - "saveSetting"
Cohesion: 0.18
Nodes (17): buildPresetSummary(), clearModePreview(), createDropdownControl(), detectActivePreset(), extractPresetSlice(), hasTempPresetTweak(), initStaticControls(), scheduleNaturalBlink() (+9 more)

### Community 9 - "content.js"
Cohesion: 0.06
Nodes (63): 10. Hard Prohibitions (Never Do), 1. How to Communicate With the User, 2. Token Efficiency (Smart Context, Zero Quality Loss), 3. Tech-Stack Decision Ladder (CSS First, JS Second), 4. X.com Performance & Zero-Jank Engineering, 5. Instant Live Updates (Zero Page Reloads), 6. Language-Agnostic & Future-Resilient Engine, 7. Safari & Cross-Browser MV3 Compatibility (+55 more)

### Community 10 - "background.js"
Cohesion: 0.67
Nodes (5): extendSession(), finalizeSession(), startSession(), syncInitialBadge(), updateToolbarState()

### Community 12 - "renderGlobalSearch"
Cohesion: 0.29
Nodes (14): attachNavDragReorder(), createDrillRow(), createSectionTitle(), formatNavLabel(), getActiveNavItems(), getHiddenNavCount(), pushSubview(), renderCustomizedView() (+6 more)

### Community 13 - "popup.js"
Cohesion: 0.16
Nodes (22): applyTheme(), computeOrderedSpotlights(), createInlineSuggestion(), detectCurrentTab(), dismissTip(), formatCountdown(), formatTodayBrief(), getEffectiveSessionMode() (+14 more)

### Community 14 - "makeRowIcon"
Cohesion: 0.38
Nodes (7): createSvg(), getQuickStateLabel(), makeRowIcon(), renderQuickEditView(), renderQuickToggles(), renderUI(), replaceSvgContent()

### Community 15 - "renderActiveTab"
Cohesion: 0.43
Nodes (7): clearActiveTabBindings(), clearBindingList(), clearCustomizedBindings(), clearDynamicPillGroups(), renderActiveTab(), setMainViewMode(), snapAllPills()

### Community 16 - "applySubviewStack"
Cohesion: 0.40
Nodes (5): applySubviewStack(), cancelShortcutRecording(), popSubview(), closeSearch(), updateScrolledHeaderTitle()

### Community 17 - "renderSwitchGroupRow"
Cohesion: 0.40
Nodes (5): createChevronSvg(), createDisclosureRow(), getActiveSidebarCards(), renderSidebarGroupRow(), renderSwitchGroupRow()

### Community 20 - "Barefeed Design Rules"
Cohesion: 0.29
Nodes (6): Barefeed Design Rules, Interaction, Motion, Spacing & layout, Surfaces, Typography

### Community 23 - "initAboutFooter"
Cohesion: 0.67
Nodes (3): initAboutFooter(), rebuildCells(), syncWakeCanvasSize()

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `0. Project File Map (Read Only What You Need)` connect `createWakeSlider` to `content.js`, `schema.js`?**
  _High betweenness centrality (0.140) - this node is a cross-community bridge._
- **Are the 10 inferred relationships involving `onDomTick()` (e.g. with `0. Project File Map (Read Only What You Need)` and `4. X.com Performance & Zero-Jank Engineering`) actually correct?**
  _`onDomTick()` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Should `zoom.js` be split into smaller, more focused modules?**
  _Cohesion score 0.1417004048582996 - nodes in this community are weakly interconnected._
- **Why does `8. Code Simplicity, Conciseness & Pre-Finish Self-Check` connect `content.js` to `makeRowIcon`?**
  _High betweenness centrality (0.140) - this node is a cross-community bridge._
- **Are the 18 inferred relationships involving `syncZoomListeners()` (e.g. with `zoom.js` and `endMouseDrag()`) actually correct?**
  _`syncZoomListeners()` has 18 INFERRED edges - model-reasoned connections that need verification._
- **Should `manifest.json` be split into smaller, more focused modules?**
  _Cohesion score 0.0625 - nodes in this community are weakly interconnected._
- **Why does `replaceSvgContent()` connect `makeRowIcon` to `saveSetting`, `content.js`, `renderGlobalSearch`, `popup.js`?**
  _High betweenness centrality (0.139) - this node is a cross-community bridge._
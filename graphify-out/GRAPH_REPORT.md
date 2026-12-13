# Graph Report - san-jose  (2026-12-14)

## Corpus Check
- 18 files · ~59,631 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 2, .woff2 1)

## Summary
- 376 nodes · 810 edges · 21 communities (18 shown, 3 thin omitted)
- Extraction: 86% EXTRACTED · 14% INFERRED · 0% AMBIGUOUS · INFERRED: 110 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b6611bcd`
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
- syncUI
- renderActiveTab
- applySubviewStack
- scheduleNaturalBlink
- PRIVACY.md
- Barefeed Design Rules
- initAboutFooter

## God Nodes (most connected - your core abstractions)
1. `setupListeners()` - 29 edges
2. `saveSetting()` - 22 edges
3. `onDomTick()` - 18 edges
4. `initStaticControls()` - 18 edges
5. `syncZoomListeners()` - 18 edges
6. `renderGlobalSearch()` - 15 edges
7. `createWakeSlider()` - 14 edges
8. `renderItemRow()` - 13 edges
9. `classifyTimelineCells()` - 13 edges
10. `resetViewportZoom()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `4. X.com Performance & Zero-Jank Engineering` --references--> `onDomTick()`  [INFERRED]
  AGENTS.md → content.js
- `6. Language-Agnostic & Future-Resilient Engine` --references--> `runSafe()`  [INFERRED]
  AGENTS.md → content.js
- `8. Code Simplicity, Conciseness & Pre-Finish Self-Check` --references--> `applyNavOrder()`  [INFERRED]
  AGENTS.md → content.js
- `0. Project File Map (Read Only What You Need)` --references--> `onDomTick()`  [INFERRED]
  AGENTS.md → content.js
- `8. Code Simplicity, Conciseness & Pre-Finish Self-Check` --references--> `replaceSvgContent()`  [INFERRED]
  AGENTS.md → popup.js

## Import Cycles
- None detected.

## Communities (21 total, 3 thin omitted)

### Community 0 - "zoom.js"
Cohesion: 0.12
Nodes (44): applyUpgradedMediaUrl(), cacheUpgradedUrl(), canonicalMediaUrl(), clampPan(), climbToSlideViewport(), collectMediaEls(), endMouseDrag(), endTouchGesture() (+36 more)

### Community 1 - "manifest.json"
Cohesion: 0.06
Nodes (31): action, default_icon, default_popup, default_title, background, service_worker, commands, toggle-barefeed (+23 more)

### Community 2 - "schema.js"
Cohesion: 0.13
Nodes (15): getSessionState(), getSettings(), migrateModeName(), onSessionStateChanged(), onSettingsChanged(), parseMessage(), sanitizeBoolMap(), sanitizeQuickToggles() (+7 more)

### Community 3 - "createWakeSlider"
Cohesion: 0.08
Nodes (34): 0. Project File Map (Read Only What You Need), 10. Hard Prohibitions (Never Do), 1. How to Communicate With the User, 2. Token Efficiency (Smart Context, Zero Quality Loss), 3. Tech-Stack Decision Ladder (CSS First, JS Second), 4. X.com Performance & Zero-Jank Engineering, 6. Language-Agnostic & Future-Resilient Engine, 7. Safari & Cross-Browser MV3 Compatibility (+26 more)

### Community 4 - "x-landmarks.js"
Cohesion: 0.19
Nodes (13): getPrimaryNav(), getRouteName(), getSvgIconName(), hashString32(), identifyNavKey(), identifySidebarCard(), isDarkBackgroundColor(), isFooterNav() (+5 more)

### Community 5 - "session.js"
Cohesion: 0.44
Nodes (8): dismissSessionCurtain(), flushDailySeconds(), formatTodayDuration(), handleSessionExpired(), init(), isComposerFocused(), showSessionCurtain(), syncSessionWatcher()

### Community 6 - "setupListeners"
Cohesion: 0.24
Nodes (17): clearAllTipDismissals(), clearSubviews(), getActiveNavKeySet(), openExternalLink(), openShareOnX(), persistPopupSettings(), setupListeners(), buildOfflineDiagnostics() (+9 more)

### Community 7 - "x-timeline.js"
Cohesion: 0.13
Nodes (20): blurKindOf(), classifyNonTweetCell(), classifyTimelineCells(), computeIsPromotedCell(), computeIsRepostTweet(), getSocialContextSvg(), getSvgIconName(), hasAdLabelText() (+12 more)

### Community 8 - "saveSetting"
Cohesion: 0.16
Nodes (18): attachNavDragReorder(), buildPresetSummary(), clearModePreview(), clearPresetSnapshot(), detectActivePreset(), extractPresetSlice(), getEffectiveSessionMode(), hasTempPresetTweak() (+10 more)

### Community 9 - "content.js"
Cohesion: 0.08
Nodes (53): 5. Instant Live Updates (Zero Page Reloads), Added, Changed, Changelog, Fixed, [Unreleased], applyNavOrder(), applySettingsToRoot() (+45 more)

### Community 10 - "background.js"
Cohesion: 0.38
Nodes (9): coveredSeconds(), extendSession(), finalizeSession(), queueSessionUpdate(), recordActiveTime(), refreshToolbarState(), startSession(), syncInitialBadge() (+1 more)

### Community 12 - "renderGlobalSearch"
Cohesion: 0.32
Nodes (13): createDrillRow(), createSectionTitle(), formatNavLabel(), getActiveNavItems(), getHiddenNavCount(), pushSubview(), renderCustomizedView(), renderGlobalSearch() (+5 more)

### Community 13 - "popup.js"
Cohesion: 0.16
Nodes (21): clearBindingList(), clearCustomizedBindings(), computeOrderedSpotlights(), createChevronSvg(), createDisclosureRow(), createDropdownControl(), createInlineSuggestion(), createSvg() (+13 more)

### Community 14 - "syncUI"
Cohesion: 0.23
Nodes (12): detectCurrentTab(), getQuickStateLabel(), renderQuickEditView(), renderQuickToggles(), renderSpotlightCard(), renderUI(), replaceSvgContent(), syncActiveTabControls() (+4 more)

### Community 15 - "renderActiveTab"
Cohesion: 0.43
Nodes (7): applyTheme(), clearActiveTabBindings(), clearDynamicPillGroups(), notifyToolbarOsDark(), renderActiveTab(), setMainViewMode(), snapAllPills()

### Community 16 - "applySubviewStack"
Cohesion: 0.40
Nodes (5): applySubviewStack(), cancelShortcutRecording(), popSubview(), closeSearch(), updateScrolledHeaderTitle()

### Community 20 - "Barefeed Design Rules"
Cohesion: 0.29
Nodes (6): Barefeed Design Rules, Interaction, Motion, Spacing & layout, Surfaces, Typography

### Community 23 - "initAboutFooter"
Cohesion: 0.67
Nodes (3): initAboutFooter(), rebuildCells(), syncWakeCanvasSize()

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `0. Project File Map (Read Only What You Need)` connect `createWakeSlider` to `content.js`, `schema.js`?**
  _High betweenness centrality (0.137) - this node is a cross-community bridge._
- **Are the 10 inferred relationships involving `onDomTick()` (e.g. with `0. Project File Map (Read Only What You Need)` and `4. X.com Performance & Zero-Jank Engineering`) actually correct?**
  _`onDomTick()` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Should `zoom.js` be split into smaller, more focused modules?**
  _Cohesion score 0.11884057971014493 - nodes in this community are weakly interconnected._
- **Why does `8. Code Simplicity, Conciseness & Pre-Finish Self-Check` connect `createWakeSlider` to `content.js`, `syncUI`?**
  _High betweenness centrality (0.127) - this node is a cross-community bridge._
- **Are the 18 inferred relationships involving `syncZoomListeners()` (e.g. with `zoom.js` and `endMouseDrag()`) actually correct?**
  _`syncZoomListeners()` has 18 INFERRED edges - model-reasoned connections that need verification._
- **Should `manifest.json` be split into smaller, more focused modules?**
  _Cohesion score 0.0625 - nodes in this community are weakly interconnected._
- **Why does `replaceSvgContent()` connect `syncUI` to `saveSetting`, `createWakeSlider`, `renderGlobalSearch`, `popup.js`?**
  _High betweenness centrality (0.126) - this node is a cross-community bridge._
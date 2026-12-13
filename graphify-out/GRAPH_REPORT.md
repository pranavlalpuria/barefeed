# Graph Report - san-jose  (2026-12-14)

## Corpus Check
- 18 files · ~61,667 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 2, .woff2 1)

## Summary
- 384 nodes · 832 edges · 20 communities (18 shown, 2 thin omitted)
- Extraction: 86% EXTRACTED · 14% INFERRED · 0% AMBIGUOUS · INFERRED: 114 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1ab3a36c`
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
- syncUI
- popup.js
- renderCustomizedView
- syncHeaderAndChrome
- renderActiveTab
- PRIVACY.md
- Barefeed Design Rules
- initAboutFooter

## God Nodes (most connected - your core abstractions)
1. `setupListeners()` - 29 edges
2. `saveSetting()` - 22 edges
3. `onDomTick()` - 19 edges
4. `syncZoomListeners()` - 19 edges
5. `initStaticControls()` - 18 edges
6. `renderGlobalSearch()` - 15 edges
7. `createWakeSlider()` - 14 edges
8. `classifyTimelineCells()` - 14 edges
9. `resetViewportZoom()` - 13 edges
10. `zoomAt()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `4. X.com Performance & Zero-Jank Engineering` --references--> `onDomTick()`  [INFERRED]
  AGENTS.md → content.js
- `6. Language-Agnostic & Future-Resilient Engine` --references--> `runSafe()`  [INFERRED]
  AGENTS.md → content.js
- `8. Code Simplicity, Conciseness & Pre-Finish Self-Check` --references--> `applyNavOrder()`  [INFERRED]
  AGENTS.md → content.js
- `0. Project File Map (Read Only What You Need)` --references--> `onDomTick()`  [INFERRED]
  AGENTS.md → content.js
- `Fixed` --references--> `cleanTrackingUrl()`  [INFERRED]
  CHANGELOG.md → url-cleaner.js

## Import Cycles
- None detected.

## Communities (20 total, 2 thin omitted)

### Community 0 - "zoom.js"
Cohesion: 0.12
Nodes (46): applyUpgradedMediaUrl(), cacheUpgradedUrl(), canonicalMediaUrl(), clampPan(), climbToSlideViewport(), collectMediaEls(), endMouseDrag(), endTouchGesture() (+38 more)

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
Cohesion: 0.40
Nodes (9): dismissSessionCurtain(), flushDailySeconds(), formatTodayDuration(), handleSessionExpired(), init(), isComposerFocused(), sendCurtainAction(), showSessionCurtain() (+1 more)

### Community 6 - "setupListeners"
Cohesion: 0.18
Nodes (22): applySubviewStack(), cancelShortcutRecording(), clearAllTipDismissals(), clearSubviews(), openExternalLink(), openShareOnX(), persistPopupSettings(), popSubview() (+14 more)

### Community 7 - "x-timeline.js"
Cohesion: 0.12
Nodes (21): blurKindOf(), classifyNonTweetCell(), classifyTimelineCells(), computeIsPromotedCell(), computeIsRepostTweet(), getSocialContextSvg(), getSvgIconName(), hasAdLabelText() (+13 more)

### Community 8 - "saveSetting"
Cohesion: 0.18
Nodes (16): buildPresetSummary(), clearModePreview(), clearPresetSnapshot(), detectActivePreset(), extractPresetSlice(), hasTempPresetTweak(), initStaticControls(), scheduleNaturalBlink() (+8 more)

### Community 9 - "content.js"
Cohesion: 0.08
Nodes (54): 5. Instant Live Updates (Zero Page Reloads), Added, Changed, Changelog, Fixed, [Unreleased], applyNavOrder(), applySettingsToRoot() (+46 more)

### Community 10 - "background.js"
Cohesion: 0.32
Nodes (12): coveredSeconds(), ensureSessionAlarm(), extendSession(), finalizeSession(), handleSessionExpiryTick(), hasNoOpenXTab(), queueSessionUpdate(), recordActiveTime() (+4 more)

### Community 12 - "syncUI"
Cohesion: 0.21
Nodes (13): createSectionTitle(), detectCurrentTab(), getQuickStateLabel(), renderQuickEditView(), renderQuickToggles(), renderSpotlightCard(), renderUI(), replaceSvgContent() (+5 more)

### Community 13 - "popup.js"
Cohesion: 0.18
Nodes (22): computeOrderedSpotlights(), createChevronSvg(), createDisclosureRow(), createDrillRow(), createDropdownControl(), createInlineSuggestion(), createSvg(), dismissTip() (+14 more)

### Community 14 - "renderCustomizedView"
Cohesion: 0.39
Nodes (8): attachNavDragReorder(), formatNavLabel(), getActiveNavItems(), renderCustomizedView(), renderNavItemRow(), renderNavItemsDrilldown(), renderSidebarItemRow(), syncNavItemsDrilldown()

### Community 15 - "syncHeaderAndChrome"
Cohesion: 0.29
Nodes (7): applyTheme(), getActiveNavKeySet(), getEffectiveSessionMode(), notifyToolbarOsDark(), buildOfflineDiagnostics(), syncHeaderAndChrome(), updateTweakBadge()

### Community 16 - "renderActiveTab"
Cohesion: 0.43
Nodes (7): clearActiveTabBindings(), clearBindingList(), clearCustomizedBindings(), clearDynamicPillGroups(), renderActiveTab(), setMainViewMode(), snapAllPills()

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

- **Why does `0. Project File Map (Read Only What You Need)` connect `createWakeSlider` to `content.js`, `schema.js`?**
  _High betweenness centrality (0.134) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `onDomTick()` (e.g. with `0. Project File Map (Read Only What You Need)` and `4. X.com Performance & Zero-Jank Engineering`) actually correct?**
  _`onDomTick()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **Should `zoom.js` be split into smaller, more focused modules?**
  _Cohesion score 0.11524822695035461 - nodes in this community are weakly interconnected._
- **Why does `8. Code Simplicity, Conciseness & Pre-Finish Self-Check` connect `createWakeSlider` to `content.js`, `syncUI`?**
  _High betweenness centrality (0.124) - this node is a cross-community bridge._
- **Are the 18 inferred relationships involving `syncZoomListeners()` (e.g. with `zoom.js` and `endMouseDrag()`) actually correct?**
  _`syncZoomListeners()` has 18 INFERRED edges - model-reasoned connections that need verification._
- **Should `manifest.json` be split into smaller, more focused modules?**
  _Cohesion score 0.0625 - nodes in this community are weakly interconnected._
- **Why does `replaceSvgContent()` connect `syncUI` to `saveSetting`, `createWakeSlider`, `popup.js`, `renderCustomizedView`?**
  _High betweenness centrality (0.123) - this node is a cross-community bridge._
# Graph Report - khartoum  (2026-12-14)

## Corpus Check
- 18 files · ~64,258 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 2, .woff2 1)

## Summary
- 397 nodes · 866 edges · 21 communities (19 shown, 2 thin omitted)
- Extraction: 87% EXTRACTED · 13% INFERRED · 0% AMBIGUOUS · INFERRED: 116 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `64ab8d52`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- popup.js
- content.js
- zoom.js
- manifest.json
- x-timeline.js
- createWakeSlider
- schema.js
- setupListeners
- x-landmarks.js
- background.js
- session.js
- Barefeed Design Rules
- initAboutFooter
- PRIVACY.md
- saveSetting
- renderGlobalSearch
- renderCustomizedView
- createRollingCounter
- syncUI
- syncHeaderAndChrome

## God Nodes (most connected - your core abstractions)
1. `setupListeners()` - 33 edges
2. `saveSetting()` - 22 edges
3. `syncZoomListeners()` - 19 edges
4. `initStaticControls()` - 18 edges
5. `onDomTick()` - 18 edges
6. `renderGlobalSearch()` - 15 edges
7. `classifyTimelineCells()` - 14 edges
8. `createWakeSlider()` - 13 edges
9. `renderItemRow()` - 13 edges
10. `resetViewportZoom()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `8. Code Simplicity, Conciseness & Pre-Finish Self-Check` --references--> `replaceSvgContent()`  [INFERRED]
  AGENTS.md → popup.js
- `Fixed` --references--> `cleanTrackingUrl()`  [INFERRED]
  CHANGELOG.md → url-cleaner.js
- `0. Project File Map (Read Only What You Need)` --references--> `onDomTick()`  [INFERRED]
  AGENTS.md → content.js
- `4. X.com Performance & Zero-Jank Engineering` --references--> `onDomTick()`  [INFERRED]
  AGENTS.md → content.js
- `0. Project File Map (Read Only What You Need)` --references--> `parseMessage()`  [INFERRED]
  AGENTS.md → schema.js

## Import Cycles
- None detected.

## Communities (21 total, 2 thin omitted)

### Community 0 - "popup.js"
Cohesion: 0.20
Nodes (20): createChevronSvg(), createDisclosureRow(), createDrillRow(), createDropdownControl(), createInlineSuggestion(), createSvg(), dismissTip(), formatCountdown() (+12 more)

### Community 1 - "content.js"
Cohesion: 0.06
Nodes (62): 10. Hard Prohibitions (Never Do), 1. How to Communicate With the User, 2. Token Efficiency (Smart Context, Zero Quality Loss), 3. Tech-Stack Decision Ladder (CSS First, JS Second), 4. X.com Performance & Zero-Jank Engineering, 5. Instant Live Updates (Zero Page Reloads), 6. Language-Agnostic & Future-Resilient Engine, 7. Safari & Cross-Browser MV3 Compatibility (+54 more)

### Community 2 - "zoom.js"
Cohesion: 0.12
Nodes (46): applyUpgradedMediaUrl(), cacheUpgradedUrl(), canonicalMediaUrl(), clampPan(), climbToSlideViewport(), collectMediaEls(), endMouseDrag(), endTouchGesture() (+38 more)

### Community 3 - "manifest.json"
Cohesion: 0.06
Nodes (31): action, default_icon, default_popup, default_title, background, service_worker, commands, toggle-barefeed (+23 more)

### Community 4 - "x-timeline.js"
Cohesion: 0.12
Nodes (21): blurKindOf(), classifyNonTweetCell(), classifyTimelineCells(), computeIsPromotedCell(), computeIsRepostTweet(), getSocialContextSvg(), getSvgIconName(), hasAdLabelText() (+13 more)

### Community 5 - "createWakeSlider"
Cohesion: 0.13
Nodes (23): 0. Project File Map (Read Only What You Need), createBeuiTabs(), animateIndicator(), applyIndicatorRect(), setValue(), syncIndicator(), createNumberFlow(), createToggle() (+15 more)

### Community 6 - "schema.js"
Cohesion: 0.13
Nodes (16): getSessionState(), getSettings(), migrateModeName(), onSessionStateChanged(), onSettingsChanged(), parseMessage(), parseSessionMinutes(), sanitizeBoolMap() (+8 more)

### Community 7 - "setupListeners"
Cohesion: 0.21
Nodes (21): clearAllTipDismissals(), clearPresetSnapshot(), closeCustomSessionEditor(), getActiveNavKeySet(), getCustomSessionEls(), openCustomSessionEditor(), openExternalLink(), openShareOnX() (+13 more)

### Community 8 - "x-landmarks.js"
Cohesion: 0.19
Nodes (13): getPrimaryNav(), getRouteName(), getSvgIconName(), hashString32(), identifyNavKey(), identifySidebarCard(), isDarkBackgroundColor(), isFooterNav() (+5 more)

### Community 9 - "background.js"
Cohesion: 0.32
Nodes (12): coveredSeconds(), ensureSessionAlarm(), extendSession(), finalizeSession(), handleSessionExpiryTick(), hasNoOpenXTab(), queueSessionUpdate(), recordActiveTime() (+4 more)

### Community 10 - "session.js"
Cohesion: 0.40
Nodes (9): dismissSessionCurtain(), flushDailySeconds(), formatTodayDuration(), handleSessionExpired(), init(), isComposerFocused(), sendCurtainAction(), showSessionCurtain() (+1 more)

### Community 11 - "Barefeed Design Rules"
Cohesion: 0.29
Nodes (6): Barefeed Design Rules, Interaction, Motion, Spacing & layout, Surfaces, Typography

### Community 12 - "initAboutFooter"
Cohesion: 0.67
Nodes (3): initAboutFooter(), rebuildCells(), syncWakeCanvasSize()

### Community 15 - "saveSetting"
Cohesion: 0.17
Nodes (18): buildPresetSummary(), clearModePreview(), detectActivePreset(), extractPresetSlice(), getQuickStateLabel(), hasTempPresetTweak(), initStaticControls(), scheduleNaturalBlink() (+10 more)

### Community 16 - "renderGlobalSearch"
Cohesion: 0.20
Nodes (17): applySubviewStack(), cancelShortcutRecording(), clearActiveTabBindings(), clearDynamicPillGroups(), clearSubviews(), createSectionTitle(), popSubview(), pushSubview() (+9 more)

### Community 17 - "renderCustomizedView"
Cohesion: 0.29
Nodes (10): attachNavDragReorder(), clearBindingList(), clearCustomizedBindings(), formatNavLabel(), getActiveNavItems(), renderCustomizedView(), renderNavItemRow(), renderNavItemsDrilldown() (+2 more)

### Community 18 - "createRollingCounter"
Cohesion: 0.40
Nodes (10): createRollingCounter(), armHold(), endDrag(), parseTyped(), setValue(), stepBy(), steppedBase(), stopHold() (+2 more)

### Community 19 - "syncUI"
Cohesion: 0.25
Nodes (9): computeOrderedSpotlights(), detectCurrentTab(), getSpotlightRouteBucket(), renderSpotlightCard(), syncActiveTabControls(), syncControlBindings(), syncCustomizedView(), syncQuickEditView() (+1 more)

### Community 20 - "syncHeaderAndChrome"
Cohesion: 0.40
Nodes (5): applyTheme(), getEffectiveSessionMode(), notifyToolbarOsDark(), syncHeaderAndChrome(), updateTweakBadge()

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `0. Project File Map (Read Only What You Need)` connect `createWakeSlider` to `content.js`, `schema.js`?**
  _High betweenness centrality (0.154) - this node is a cross-community bridge._
- **Are the 18 inferred relationships involving `syncZoomListeners()` (e.g. with `zoom.js` and `endMouseDrag()`) actually correct?**
  _`syncZoomListeners()` has 18 INFERRED edges - model-reasoned connections that need verification._
- **Should `content.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06196291270918137 - nodes in this community are weakly interconnected._
- **Why does `8. Code Simplicity, Conciseness & Pre-Finish Self-Check` connect `content.js` to `saveSetting`?**
  _High betweenness centrality (0.120) - this node is a cross-community bridge._
- **Are the 12 inferred relationships involving `onDomTick()` (e.g. with `0. Project File Map (Read Only What You Need)` and `4. X.com Performance & Zero-Jank Engineering`) actually correct?**
  _`onDomTick()` has 12 INFERRED edges - model-reasoned connections that need verification._
- **Should `zoom.js` be split into smaller, more focused modules?**
  _Cohesion score 0.11524822695035461 - nodes in this community are weakly interconnected._
- **Why does `replaceSvgContent()` connect `saveSetting` to `popup.js`, `content.js`, `renderCustomizedView`, `renderGlobalSearch`?**
  _High betweenness centrality (0.119) - this node is a cross-community bridge._
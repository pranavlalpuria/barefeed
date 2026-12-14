# Graph Report - porto  (2026-12-14)

## Corpus Check
- 17 files · ~61,356 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 2, .woff2 1)

## Summary
- 369 nodes · 811 edges · 19 communities (17 shown, 2 thin omitted)
- Extraction: 87% EXTRACTED · 13% INFERRED · 0% AMBIGUOUS · INFERRED: 107 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `efc860fb`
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
- saveSetting
- x-landmarks.js
- background.js
- setupListeners
- Barefeed Design Rules
- createEyeWatcher
- PRIVACY.md
- renderGlobalSearch
- createInlineSuggestion
- renderActiveTab
- applySubviewStack

## God Nodes (most connected - your core abstractions)
1. `setupListeners()` - 28 edges
2. `saveSetting()` - 22 edges
3. `syncZoomListeners()` - 19 edges
4. `onDomTick()` - 18 edges
5. `initStaticControls()` - 17 edges
6. `renderGlobalSearch()` - 15 edges
7. `classifyTimelineCells()` - 15 edges
8. `zoomAt()` - 14 edges
9. `createWakeSlider()` - 13 edges
10. `renderItemRow()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `8. Code Simplicity, Conciseness & Pre-Finish Self-Check` --references--> `replaceSvgContent()`  [INFERRED]
  AGENTS.md → popup.js
- `Fixed` --references--> `cleanTrackingUrl()`  [INFERRED]
  CHANGELOG.md → url-cleaner.js
- `0. Project File Map (Read Only What You Need)` --references--> `onDomTick()`  [INFERRED]
  AGENTS.md → content.js
- `4. X.com Performance & Zero-Jank Engineering` --references--> `onDomTick()`  [INFERRED]
  AGENTS.md → content.js
- `6. Language-Agnostic & Future-Resilient Engine` --references--> `runSafe()`  [INFERRED]
  AGENTS.md → content.js

## Import Cycles
- None detected.

## Communities (19 total, 2 thin omitted)

### Community 0 - "popup.js"
Cohesion: 0.20
Nodes (18): applyTheme(), computeOrderedSpotlights(), createDropdownControl(), detectCurrentTab(), getQuickStateLabel(), getSpotlightRouteBucket(), notifyToolbarOsDark(), renderDropdownRow() (+10 more)

### Community 1 - "content.js"
Cohesion: 0.06
Nodes (62): 10. Hard Prohibitions (Never Do), 1. How to Communicate With the User, 2. Token Efficiency (Smart Context, Zero Quality Loss), 3. Tech-Stack Decision Ladder (CSS First, JS Second), 4. X.com Performance & Zero-Jank Engineering, 5. Instant Live Updates (Zero Page Reloads), 6. Language-Agnostic & Future-Resilient Engine, 7. Safari & Cross-Browser MV3 Compatibility (+54 more)

### Community 2 - "zoom.js"
Cohesion: 0.11
Nodes (49): applyUpgradedMediaUrl(), cacheUpgradedUrl(), canonicalMediaUrl(), clampPan(), climbToSlideViewport(), collectMediaEls(), countOutletMedia(), endMouseDrag() (+41 more)

### Community 3 - "manifest.json"
Cohesion: 0.06
Nodes (31): action, default_icon, default_popup, default_title, background, service_worker, commands, toggle-barefeed (+23 more)

### Community 4 - "x-timeline.js"
Cohesion: 0.11
Nodes (26): blurKindOf(), classifyNonTweetCell(), classifyTimelineCells(), clickFeedTab(), computeIsPromotedCell(), computeIsRepostTweet(), findFeedTabs(), getSocialContextSvg() (+18 more)

### Community 5 - "createWakeSlider"
Cohesion: 0.13
Nodes (23): 0. Project File Map (Read Only What You Need), createBeuiTabs(), animateIndicator(), applyIndicatorRect(), setValue(), syncIndicator(), createNumberFlow(), createToggle() (+15 more)

### Community 6 - "schema.js"
Cohesion: 0.16
Nodes (10): getSettings(), migrateModeName(), onSettingsChanged(), parseMessage(), sanitizeBoolMap(), sanitizeQuickToggles(), sanitizeSettings(), sanitizeShortcut() (+2 more)

### Community 7 - "saveSetting"
Cohesion: 0.19
Nodes (17): buildPresetSummary(), clearModePreview(), clearPresetSnapshot(), detectActivePreset(), extractPresetSlice(), hasTempPresetTweak(), initStaticControls(), readCustomModeSnapshot() (+9 more)

### Community 8 - "x-landmarks.js"
Cohesion: 0.19
Nodes (13): getPrimaryNav(), getRouteName(), getSvgIconName(), hashString32(), identifyNavKey(), identifySidebarCard(), isDarkBackgroundColor(), isFooterNav() (+5 more)

### Community 9 - "background.js"
Cohesion: 0.83
Nodes (3): refreshToolbarState(), syncInitialBadge(), updateToolbarState()

### Community 10 - "setupListeners"
Cohesion: 0.24
Nodes (17): clearAllTipDismissals(), clearSubviews(), getActiveNavKeySet(), openExternalLink(), openShareOnX(), persistPopupSettings(), setupListeners(), buildOfflineDiagnostics() (+9 more)

### Community 11 - "Barefeed Design Rules"
Cohesion: 0.29
Nodes (6): Barefeed Design Rules, Interaction, Motion, Spacing & layout, Surfaces, Typography

### Community 12 - "createEyeWatcher"
Cohesion: 0.24
Nodes (11): createEyeWatcher(), aim(), draw(), refreshRects(), rest(), scheduleBlink(), start(), tick() (+3 more)

### Community 15 - "renderGlobalSearch"
Cohesion: 0.27
Nodes (16): createDrillRow(), createSectionTitle(), createSvg(), formatNavLabel(), getActiveNavItems(), getHiddenNavCount(), makeRowIcon(), pushSubview() (+8 more)

### Community 16 - "createInlineSuggestion"
Cohesion: 0.22
Nodes (9): createChevronSvg(), createDisclosureRow(), createInlineSuggestion(), dismissTip(), getActiveSidebarCards(), isTipDismissed(), renderSegmentedRow(), renderSidebarGroupRow() (+1 more)

### Community 17 - "renderActiveTab"
Cohesion: 0.43
Nodes (7): clearActiveTabBindings(), clearBindingList(), clearCustomizedBindings(), clearDynamicPillGroups(), renderActiveTab(), setMainViewMode(), snapAllPills()

### Community 18 - "applySubviewStack"
Cohesion: 0.25
Nodes (8): applySubviewStack(), attachNavDragReorder(), cancelShortcutRecording(), popSubview(), renderNavItemsDrilldown(), closeSearch(), syncNavItemsDrilldown(), updateScrolledHeaderTitle()

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `8. Code Simplicity, Conciseness & Pre-Finish Self-Check` connect `content.js` to `renderGlobalSearch`?**
  _High betweenness centrality (0.146) - this node is a cross-community bridge._
- **Are the 18 inferred relationships involving `syncZoomListeners()` (e.g. with `zoom.js` and `endMouseDrag()`) actually correct?**
  _`syncZoomListeners()` has 18 INFERRED edges - model-reasoned connections that need verification._
- **Should `content.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06241519674355495 - nodes in this community are weakly interconnected._
- **Why does `replaceSvgContent()` connect `renderGlobalSearch` to `popup.js`, `content.js`, `saveSetting`?**
  _High betweenness centrality (0.144) - this node is a cross-community bridge._
- **Are the 12 inferred relationships involving `onDomTick()` (e.g. with `0. Project File Map (Read Only What You Need)` and `4. X.com Performance & Zero-Jank Engineering`) actually correct?**
  _`onDomTick()` has 12 INFERRED edges - model-reasoned connections that need verification._
- **Should `zoom.js` be split into smaller, more focused modules?**
  _Cohesion score 0.11294117647058824 - nodes in this community are weakly interconnected._
- **Why does `0. Project File Map (Read Only What You Need)` connect `createWakeSlider` to `content.js`, `schema.js`?**
  _High betweenness centrality (0.136) - this node is a cross-community bridge._
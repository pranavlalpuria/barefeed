# Graph Report - Barefeed_Conductor  (2026-12-17)

## Corpus Check
- 24 files · ~67,065 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 2 file(s) not represented in the graph (top: (none) 1, .woff2 1)

## Summary
- 428 nodes · 899 edges · 16 communities (13 shown, 3 thin omitted)
- Extraction: 87% EXTRACTED · 13% INFERRED · 0% AMBIGUOUS · INFERRED: 114 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3fdc33df`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Backup & Settings Subview
- content.js
- zoom.js
- manifest.json
- x-timeline.js
- createWakeSlider
- schema.js
- popup.js
- x-landmarks.js
- background.js
- Barefeed Design Rules
- createEyeWatcher
- PRIVACY.md
- Verify Barefeed

## God Nodes (most connected - your core abstractions)
1. `setupListeners()` - 29 edges
2. `saveSetting()` - 21 edges
3. `onDomTick()` - 19 edges
4. `syncZoomListeners()` - 19 edges
5. `initStaticControls()` - 18 edges
6. `classifyTimelineCells()` - 18 edges
7. `renderGlobalSearch()` - 15 edges
8. `zoomAt()` - 14 edges
9. `renderItemRow()` - 13 edges
10. `resetViewportZoom()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `6. Language-Agnostic & Future-Resilient Engine` --references--> `runSafe()`  [INFERRED]
  AGENTS.md → content.js
- `0. Project File Map (Read Only What You Need)` --references--> `onDomTick()`  [INFERRED]
  AGENTS.md → content.js
- `4. X.com Performance & Zero-Jank Engineering` --references--> `onDomTick()`  [INFERRED]
  AGENTS.md → content.js
- `8. Code Simplicity, Conciseness & Pre-Finish Self-Check` --references--> `replaceSvgContent()`  [INFERRED]
  AGENTS.md → popup.js
- `0. Project File Map (Read Only What You Need)` --references--> `parseMessage()`  [INFERRED]
  AGENTS.md → schema.js

## Import Cycles
- None detected.

## Communities (16 total, 3 thin omitted)

### Community 0 - "Backup & Settings Subview"
Cohesion: 0.08
Nodes (21): Backup & Settings Subview, Driving it with CDP, Gotchas, How to get to it (user POV), Sub-features, Driving it with CDP, Gotchas, How to get to it (user POV) (+13 more)

### Community 1 - "content.js"
Cohesion: 0.06
Nodes (66): 10. Hard Prohibitions (Never Do), 1. How to Communicate With the User, 2. Token Efficiency (Smart Context, Zero Quality Loss), 3. Tech-Stack Decision Ladder (CSS First, JS Second), 4. X.com Performance & Zero-Jank Engineering, 5. Instant Live Updates (Zero Page Reloads), 6. Language-Agnostic & Future-Resilient Engine, 7. Safari & Cross-Browser MV3 Compatibility (+58 more)

### Community 2 - "zoom.js"
Cohesion: 0.11
Nodes (49): applyUpgradedMediaUrl(), cacheUpgradedUrl(), canonicalMediaUrl(), clampPan(), climbToSlideViewport(), collectMediaEls(), countOutletMedia(), endMouseDrag() (+41 more)

### Community 3 - "manifest.json"
Cohesion: 0.06
Nodes (31): action, default_icon, default_popup, default_title, background, service_worker, commands, toggle-barefeed (+23 more)

### Community 4 - "x-timeline.js"
Cohesion: 0.10
Nodes (32): blurKindOf(), classifyNonTweetCell(), classifyTimelineCells(), clickFeedTab(), computeIsPromotedCell(), computeIsRepostTweet(), extractCellStatusId(), findFeedTabs() (+24 more)

### Community 5 - "createWakeSlider"
Cohesion: 0.10
Nodes (30): 0. Project File Map (Read Only What You Need), createBeuiTabs(), animateIndicator(), applyIndicatorRect(), setValue(), syncIndicator(), createNumberFlow(), createRollingCounter() (+22 more)

### Community 6 - "schema.js"
Cohesion: 0.15
Nodes (11): getSettings(), migrateModeName(), migrateSettings(), onSettingsChanged(), parseMessage(), sanitizeBoolMap(), sanitizeQuickToggles(), sanitizeSettings() (+3 more)

### Community 7 - "popup.js"
Cohesion: 0.07
Nodes (91): applySubviewStack(), applyTheme(), attachDragReorder(), buildPresetSummary(), cancelShortcutRecording(), clearActiveTabBindings(), clearAllTipDismissals(), clearBindingList() (+83 more)

### Community 8 - "x-landmarks.js"
Cohesion: 0.15
Nodes (17): collectCellsInRoot(), findCellAncestor(), getOutermostArticle(), getPrimaryNav(), getRouteName(), getSvgIconName(), hashString32(), identifyNavKey() (+9 more)

### Community 9 - "background.js"
Cohesion: 0.83
Nodes (3): refreshToolbarState(), syncInitialBadge(), updateToolbarState()

### Community 11 - "Barefeed Design Rules"
Cohesion: 0.25
Nodes (7): Barefeed Design Rules, Interaction, Motion, Spacing & layout, Submenu Action & Placement Grammar, Surfaces, Typography

### Community 12 - "createEyeWatcher"
Cohesion: 0.24
Nodes (11): createEyeWatcher(), aim(), draw(), refreshRects(), rest(), scheduleBlink(), start(), tick() (+3 more)

### Community 15 - "Verify Barefeed"
Cohesion: 0.29
Nodes (6): Cleanup, Doctor, Drive, Evidence, Launch, Verify Barefeed

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `0. Project File Map (Read Only What You Need)` connect `createWakeSlider` to `content.js`, `schema.js`?**
  _High betweenness centrality (0.129) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `onDomTick()` (e.g. with `0. Project File Map (Read Only What You Need)` and `4. X.com Performance & Zero-Jank Engineering`) actually correct?**
  _`onDomTick()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **Should `Backup & Settings Subview` be split into smaller, more focused modules?**
  _Cohesion score 0.07692307692307693 - nodes in this community are weakly interconnected._
- **Why does `8. Code Simplicity, Conciseness & Pre-Finish Self-Check` connect `content.js` to `popup.js`?**
  _High betweenness centrality (0.119) - this node is a cross-community bridge._
- **Are the 18 inferred relationships involving `syncZoomListeners()` (e.g. with `zoom.js` and `endMouseDrag()`) actually correct?**
  _`syncZoomListeners()` has 18 INFERRED edges - model-reasoned connections that need verification._
- **Should `content.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06116700201207243 - nodes in this community are weakly interconnected._
- **Why does `replaceSvgContent()` connect `popup.js` to `content.js`?**
  _High betweenness centrality (0.118) - this node is a cross-community bridge._
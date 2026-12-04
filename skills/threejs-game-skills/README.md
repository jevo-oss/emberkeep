# Vendored: threejs-game-skills (MIT)

Source: https://github.com/majidmanzarpour/threejs-game-skills (commit 8cbda8bbfeb9b47b4c683bc32edb9bf04e3e16e2), Copyright (c) 2026 Majid Manzarpour, MIT License (see LICENSE).
Only the three skills relevant to Emberkeep's visual/UI overhaul are vendored, unmodified. They are guidance for agents and are not loaded by the game. The upstream scorecard reference images (threejs-aaa-graphics-builder/assets) were left out so the repo ships no third-party images beyond the CC0 models in CREDITS.md.

| Skill | Applied in Emberkeep v12 |
|---|---|
| threejs-aaa-graphics-builder | Light stack (cool sky fill, warm low key, fresnel rim, ember "practical" light pool following the player), ground macro tonal variation, HalfFloat HDR target with selective bloom, ACES tone map, split-tone grade, subtle vignette and grain (js/post.js, js/look.js), mobile DPR cap 1.75 + existing dynamic resolution |
| threejs-aaa-vfx-builder | Shape-first hits (hot white core + directional impact streaks + ring on big hits), HDR boost only on hot additive cores and slash edges so bloom stays selective, event-driven optical punch (brief chromatic split on boss arrival and big blasts) and hurt edge pulse, drifting embers (js/vfx.js, js/post.js) |
| threejs-game-ui-designer | One cohesive "ember glass" UI system: hierarchy survival > objective > feedback > flavour, 44px touch targets, safe areas, tabular numbers, pressed/disabled states, segmented tabs, rarity-striped level-up cards, cleaner floating damage numbers (style.css v12 block, js/game.js drawHits) |

# AGENTS.md

## Shared development toolkit
Use https://github.com/mindoblivion/game-dev-toolkit as the shared playbook, especially profiles/SCRAP-YARD-SIMULATOR.md and profiles/BASELINE.md.

## Project boundaries
- The game is in `web/`; Android shell is in `app/`; Play materials are in `play/`.
- Read README and MASTER-RELEASE-BOARD.md before release-related edits.
- Follow the documented Node/JDK/Android build prerequisites. Do not assume a root package.json exists.

## Tool selection
- Graphify for tracing the React/Three.js game architecture and Android bridge dependencies.
- Impeccable or Hallmark for focused UI audits; choose one primary reviewer per pass.
- Taste for visual direction; Humanizer for player-facing text; Diagram Design for machine/process/economy flows.
- Last30Days for targeted market research only. REA and Scrapling are optional research tools, not app dependencies.

## Simulation and release rules
- Preserve the buy, inspect, sort, process, weigh, sell and reinvest loop.
- Protect save compatibility, machine states, economy calculations and Android bridge contracts.
- Validate mobile HUD clipping, safe areas, WebGL/WebView performance and renderer recovery.
- Keep Play Billing and Android permission changes narrowly scoped and documented.
- Run the web tests/build and relevant Android checks; do not claim device or Play Console checks passed unless actually run.

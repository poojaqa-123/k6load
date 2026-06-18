# k6load Skill

This repository contains k6 scripts for load testing the `https://quickpizza.grafana.com` demo API plus a browser-based end-to-end scenario.

## Purpose

- Provide a reusable k6 testing workspace for smoke, load, stress, spike, and soak scenarios.
- Demonstrate both API-based and browser-based test flows.
- Use `test-configs.json` to centralize environment-independent stage and threshold settings.

## Key files

- `e2e_1_opt.js`
  - Main test script.
  - Dynamically loads scenario definitions from `test-configs.json`.
  - Reads `users.json` for credentials and runs registration, login, order creation, and retrieval logic.
  - Supports local and k6 Cloud execution.

- `test-configs.json`
  - Defines named profiles: `smoke`, `load`, `stress`, `spike`, `soak`.
  - Includes both `stages` and `thresholds` for each profile.

- `browserTest.js`
  - Uses k6 browser extensions to automate UI interactions against a demo website.
  - Includes a backend stress scenario with a separate `backendStress` function.

- `e2e_1.js`, `e2e.js`
  - Script variants for local execution and different performance flows.

- `users.json`
  - Stores password data consumed by `e2e_1_opt.js`.

## Usage

- `k6 run e2e_1_opt.js -e TEST_TYPE=smoke`
- `k6 cloud run e2e_1_opt.js -e TEST_TYPE=smoke`
- `k6 run browserTest.js`

## Notes for maintainers

- Keep `test-configs.json` updated when new performance profiles are needed.
- Use `e2e_1_opt.js` as the canonical workflow; other scripts are helpful for comparisons or experiments.
- Confirm the target host is accessible before running any long-duration tests.

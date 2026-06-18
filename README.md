# k6 Load Testing

This repository contains k6 load and functional test scripts targeting the `https://quickpizza.grafana.com` demo API, plus a browser-driven end-to-end example.

## Files

- `e2e_1_opt.js` - Primary k6 cloud-ready test script with dynamic test config selection from `test-configs.json` and user data from `users.json`.
- `e2e_1.js` - Alternative k6 script with local stages and basic authentication flow.
- `e2e.js` - Another k6 script variant with user registration and login flows.
- `browserTest.js` - Browser scenario using k6 browser APIs plus a backend stress scenario.
- `test-configs.json` - Test stage definitions and thresholds for `smoke`, `load`, `stress`, `spike`, and `soak` modes.
- `users.json` - User credentials data used by the k6 scripts.
- `package.json` - Node package metadata with k6 type definitions.

## Prerequisites

- Install `k6`:
  - macOS: `brew install k6`
  - Linux: follow `https://k6.io/docs/getting-started/installation`
- Optional: `npm install` to restore JavaScript type definitions if editing the scripts in an editor.

## Usage

### Run locally

- Smoke test:
  `k6 run e2e_1_opt.js -e TEST_TYPE=smoke`

- Load test:
  `k6 run e2e_1_opt.js -e TEST_TYPE=load`

- Stress test:
  `k6 run e2e_1_opt.js -e TEST_TYPE=stress`

- Spike test:
  `k6 run e2e_1_opt.js -e TEST_TYPE=spike`

- Soak test:
  `k6 run e2e_1_opt.js -e TEST_TYPE=soak`

### Run in k6 Cloud

- Example cloud run:
  `k6 cloud run e2e_1_opt.js -e TEST_TYPE=smoke`

### Browser script

- Run the browser scenario locally:
  `k6 run browserTest.js`

## Configuration

- `TEST_TYPE` selects the test profile in `test-configs.json`.
- `e2e_1_opt.js` reads the selected profile at runtime and applies matching stages and thresholds.
- `users.json` supplies the password used for login/registration flows.

## Notes

- `e2e_1_opt.js` is the most complete script and is recommended for controlled cloud or local runs.
- Ensure the target API is reachable before running long-duration tests.

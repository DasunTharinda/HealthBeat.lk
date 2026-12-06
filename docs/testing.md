# Phase 1 testing log

Unit tests executed locally using Node's built-in test runner (see `test-results.txt`). The health tests inject a mock pool, not a live database. Language tests check keys and script labels, not translation accuracy or rendering. No production performance, security or clinical validation claims are made.

## Manual tests to execute on your computer
| ID | Test | Expected result | Actual result |
|---|---|---|---|
| M01 | Import schema into fresh local MySQL database | Eight tables present | Not run |
| M02 | Start backend with correct credentials | `/api/health` returns 200 and connected | Not run |
| M03 | Stop database service and check API | HTTP 503; no credentials or stack trace | Not run |
| M04 | Start Vite frontend | Landing page renders | Not run |
| M05 | Select Sinhala and Tamil | All landing labels change; correct scripts shown | Not run |
| M06 | Refresh browser | Chosen language remains | Not run |
| M07 | Resize viewport to 360, 390, 1440, 1920px | All language buttons visible, no horizontal overflow | Not run |
| M08 | Click Get Started or Log In | Development notice; no information collected | Not run |
| M09 | Keyboard Tab and Enter | Visible focus; controls usable | Not run |
| M10 | Click backend check | Correct localized online/offline status | Not run |

Record your actual observations, screenshots, date, browser and test result. For final usability evaluation, recruit willing participants and use synthetic reports only. Record task completion, errors, time and feedback with consent; do not fabricate results.

Dependency installation could not be verified in the container (offline npm cache is incomplete). Run npm install, npm run build and the manual tests on your own computer.

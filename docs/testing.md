# HealthBeat.lk — Testing Log

## Project Information

- Project: HealthBeat.lk
- Module: TICT3153 Software Engineering
- Event: ICT Expo 5.0
- Testing environment: Windows, VS Code, Google Chrome, MySQL Workbench
- Testing period: 8–16 December 2026
- Current stage: Phase 3.2 — Medical Report Upload

PASS indicates an observed successful functional test.
Not verified indicates insufficient test evidence.
These results do not constitute a production security audit.

---

## Phase 1 — Foundation Testing

### Automated Tests

Unit tests were executed locally during Phase 1 using
Node's built-in test runner. See `test-results.txt`.

The health tests inject a mock database pool rather
than using a live database.

Language tests check translation keys and script labels,
not translation accuracy or rendering.

### Manual Test Results

| ID | Test | Expected result | Actual result |
|---|---|---|---|
| M01 | Import database schema | Eight tables present | Exact table count not verified |
| M02 | Start backend | Database connected | PASS |
| M03 | Stop database service | Sanitized HTTP 503 response | Not verified |
| M04 | Start Vite frontend | Landing page renders | PASS |
| M05 | Change interface language | Selected language displayed | Sinhala and English observed; full Tamil coverage not verified |
| M06 | Refresh browser | Selected language retained | Not fully verified |
| M07 | Responsive layout | No horizontal overflow | Partially verified using mobile and tablet previews |
| M08 | Click original development buttons | Development notice displayed | Superseded by Phase 2 authentication |
| M09 | Keyboard navigation | Visible focus and usable controls | Not verified |
| M10 | Backend connection check | Correct connection status | Backend connected; localized offline state not verified |

---

## Phase 2 — Authentication and User Management

### Backend and Database Tests

| ID | Test | Expected result | Actual result |
|---|---|---|---|
| A01 | Connect backend to MySQL | Database connection successful | PASS |
| A02 | Register a new user | User record created | PASS |
| A03 | Password storage | Password stored as a hash | PASS — hash length 60 |
| A04 | Generate registration OTP | OTP digest stored | PASS — digest length 64 |
| A05 | Connect SMTP server | Email connection successful | PASS |
| A06 | Send test email | Email sending succeeds | PASS |
| A07 | Enter incorrect registration OTP | Verification rejected | PASS |
| A08 | Enter valid registration OTP | Email verified | PASS |
| A09 | Resend registration OTP | New code can be verified | PASS |
| A10 | Check OTP after verification | OTP cleared from database | PASS |
| A11 | Reset OTP attempt counter | Counter returns to zero | PASS |
| A12 | Duplicate email registration | No duplicate user record | Not verified |
| A13 | Expired OTP rejection | Expired code rejected | Not verified |
| A14 | Maximum OTP attempts | Verification blocked at limit | Not verified |
| A15 | API rate limiting | Excess requests rejected | Not verified |

### Login and Authentication Tests

| ID | Test | Expected result | Actual result |
|---|---|---|---|
| L01 | Login with incorrect password | Login rejected | PASS |
| L02 | Login with valid credentials | Authentication succeeds | PASS |
| L03 | Login with 2FA disabled | Dashboard opens without login OTP | PASS |
| L04 | Login with 2FA enabled | OTP verification page opens | PASS |
| L05 | Enter incorrect login OTP | Authentication rejected | PASS |
| L06 | Enter correct login OTP | Dashboard opens | PASS |
| L07 | Reuse a previously consumed OTP | Authentication rejected | Not verified |
| L08 | Check used login OTP in database | OTP cleared and attempts reset | PASS |
| L09 | Access authenticated user API | Current user details returned | PASS |
| L10 | Access protected API without authentication | Authentication required | PASS |
| L11 | Access protected API before completing 2FA | Authentication required | PASS |
| L12 | Login with unverified email | Login rejected | Not verified |

### Profile Management Tests

| ID | Test | Expected result | Actual result |
|---|---|---|---|
| P01 | Open My Profile | Current user information displayed | PASS |
| P02 | Update personal information | Updated information saved | PASS |
| P03 | Change date of birth | New value stored in MySQL | PASS |
| P04 | Change preferred language | Language preference saved | PASS |
| P05 | Reload profile | Saved information displayed | PASS |
| P06 | View email address | Email field is read-only | PASS — UI observation |
| P07 | Modify another user's profile | Unauthorized request rejected | Not verified |
| P08 | Attempt to modify account role | Unauthorized modification rejected | Not verified |

### Two-Factor Authentication Settings Tests

| ID | Test | Expected result | Actual result |
|---|---|---|---|
| T01 | Request 2FA settings change | Password and email OTP required | PASS |
| T02 | Disable 2FA with valid OTP | 2FA becomes disabled | PASS |
| T03 | Enable 2FA with valid OTP | 2FA becomes enabled | PASS |
| T04 | Complete security settings change | Previous session becomes invalid | PASS |
| T05 | Check settings OTP after confirmation | OTP hash, expiry and target cleared | PASS |
| T06 | Check settings OTP attempts | Counter returns to zero | PASS |
| T07 | Check authentication version | Version increases after security changes | PASS |
| T08 | Reuse consumed settings OTP | Request rejected | Not verified |

### Session and Logout Tests

| ID | Test | Expected result | Actual result |
|---|---|---|---|
| S01 | Refresh while authenticated | Dashboard remains accessible | PASS |
| S02 | Navigate from dashboard to home | Active session retained | PASS |
| S03 | Return to dashboard | Current user information displayed | PASS |
| S04 | Click Logout | Login page displayed | PASS |
| S05 | Refresh after logout | Dashboard remains inaccessible | PASS |
| S06 | Access `/api/auth/me` after logout | Authentication required | PASS |
| S07 | Allow session to expire | User redirected to login | PASS |
| S08 | Access API after session expiry | Authentication required | PASS |
| S09 | Inspect production cookie settings | Secure and HttpOnly cookies enforced | Not verified in production |
| S10 | Check session invalidation across multiple devices | Old sessions rejected | Not verified |

### Frontend and Responsive Tests

| ID | Test | Expected result | Actual result |
|---|---|---|---|
| F01 | Registration page | Registration form accessible | PASS |
| F02 | Email verification page | OTP form displayed | PASS |
| F03 | Login page | Email and password fields displayed | PASS |
| F04 | 2FA page | Login OTP form displayed | PASS |
| F05 | Dashboard | User name and account status displayed | PASS |
| F06 | Profile page | Personal information and security settings displayed | PASS |
| F07 | Sinhala profile interface | Sinhala labels displayed | PASS |
| F08 | English interface | English labels displayed | PASS |
| F09 | Tamil interface | Complete Tamil translation displayed | Not fully verified |
| F10 | Mobile email verification preview | Form adapts to mobile viewport | PASS — iPhone SE preview |
| F11 | Tablet email verification preview | Form adapts to tablet viewport | PASS — iPad Mini preview |
| F12 | Full accessibility testing | Keyboard and assistive technology support | Not verified |

---

## Database Verification Evidence

Observed test results include:

- Password hash length: 60 characters
- Registration OTP digest length: 64 characters
- Email verification status: true
- Two-factor authentication status: true
- Used OTP cleared: true
- OTP expiry after successful verification: NULL
- OTP attempts after successful verification: 0
- Authentication version increment observed
- Updated preferred language stored in MySQL

These observations relate to development test accounts.

The final observed authentication version for the
main test account was 8 on 11 December 2026.

---

## Security Controls Implemented

- Password hashing
- JWT-based authentication
- HttpOnly authentication cookies
- JWT issuer and audience validation
- JWT expiration configured for 15 minutes
- Email verification using OTP
- Optional email-based login verification
- OTP digest storage
- Separate OTP purposes
- OTP expiration
- Single-use OTP cleanup
- OTP attempt limits
- Request rate limiting
- Authentication middleware
- Authentication version checking
- Parameterized database queries
- Session invalidation after security changes
- Logout and protected API access control

Implementation of these controls does not establish
that all possible security vulnerabilities are absent.

---

## Automated Regression Testing

The existing backend and frontend tests were rerun on
16 December 2026 after the report upload implementation.
Both suites passed (2 tests each), and the frontend build
completed successfully. See Phase 3.2 below and test-results.txt
for recorded evidence. The commands for future regression runs are:

Backend:

    cd backend
    npm test

Frontend:

    cd frontend
    node --test src/messages.test.js
    npm run build

Execute these commands from the appropriate
project directories.

For future runs, record the actual output and test date.
Do not claim that new automated authentication
tests have passed unless they were executed.

Additional automated authentication, authorization,
OTP and session tests are recommended.

---

## Testing Limitations

- Testing was conducted in a local development environment.
- A full penetration test has not been completed.
- Production HTTPS and deployment have not been validated.
- Full accessibility and usability testing remain pending.
- Complete native-language translation review is pending.
- No clinical accuracy or medical safety validation has been completed.
- Medical report upload has been tested locally using synthetic reports.
- OCR, laboratory value extraction, report verification and meal recommendations remain outside the current testing scope.

Use synthetic data only during development.

Do not publish test passwords, OTPs, JWT tokens,
SMTP credentials, real patient information or
unredacted screenshots.

For final usability evaluation, recruit willing
participants and record task completion, errors,
time and feedback with consent.

---

## Phase 2 Testing Summary

The main registration, email verification, login,
two-factor authentication, profile management,
session expiration and logout workflows have been
demonstrated through local manual testing.

Remaining automated, negative-case, accessibility
and security tests must be completed before
production deployment.

Subsequent development phase:

Phase 3 — Medical Report Upload and OCR.

---

## Phase 3.2 — Medical Report Upload

### Testing Information

- Testing period: 14–16 December 2026
- Feature branch: feature/report-upload-ocr
- Environment: Local development
- Frontend: React and Vite
- Backend: Node.js and Express
- Database: MySQL
- Test data: Synthetic medical reports only

### Backend API Tests

| ID | Test | Expected result | Actual result |
|---|---|---|---|
| R01 | Backend health endpoint | Database connected | PASS |
| R02 | Upload without allowed origin | HTTP 403 | PASS |
| R03 | Upload without authentication | HTTP 401 | PASS |
| R04 | Upload without multipart form data | HTTP 415 | PASS |
| R05 | Upload without a report file | HTTP 400 | PASS |
| R06 | Upload unsupported TXT file | HTTP 415 | PASS |
| R07 | Upload file larger than 10 MB | HTTP 413 | PASS |
| R08 | Upload text disguised as PDF | HTTP 415 | PASS |
| R09 | Upload valid synthetic PNG | HTTP 201 | PASS |

### Frontend Functional Tests

| ID | Test | Expected result | Actual result |
|---|---|---|---|
| R10 | Open upload page from dashboard | Upload page displayed | PASS |
| R11 | Upload PNG report | Upload successful | PASS |
| R12 | Upload JPG report | Upload successful | PASS |
| R13 | Upload PDF report | Upload successful | PASS |
| R14 | Submit without report type | Submission prevented | PASS |
| R15 | Submit without selecting file | Submission prevented | PASS |
| R16 | Select and submit unsupported file | Validation error displayed | PASS |
| R17 | Select FBC report type | FBC record created | PASS |
| R18 | Select FBS report type | FBS record created | PASS |
| R19 | Successful upload notification | Success message displayed | PASS |
| R20 | Reset form after upload | File and type fields cleared | PASS |
| R21 | Return to dashboard | Dashboard displayed | PASS |
| R22 | Reopen upload page | Upload form displayed | PASS |

### Multilingual and Responsive Tests

| ID | Test | Expected result | Actual result |
|---|---|---|---|
| R23 | English upload interface | English labels displayed | PASS |
| R24 | Sinhala upload interface | Sinhala labels displayed | PASS |
| R25 | Tamil upload interface | Tamil labels displayed | PASS |
| R26 | Sinhala success message | Localized message displayed | PASS |
| R27 | Tamil success message | Localized message displayed | PASS |
| R28 | Sinhala invalid file message | Localized error displayed | PASS |
| R29 | Tamil invalid file message | Localized error displayed | PASS |
| R30 | Mobile viewport | Upload form fits mobile layout | PASS — Samsung Galaxy A55 preview |

Native browser file selection controls may display text
according to the browser or operating system language.

Full translation accuracy and accessibility remain unverified.

### Database and Storage Verification

| Verification | Observed result |
|---|---:|
| Total report records | 6 |
| FBC records | 5 |
| FBS records | 1 |
| Pending verification records | 6 |
| Extracted report values | 0 |
| Laboratory parameter records | 0 |
| Stored report files | 6 |
| PNG files | 4 |
| JPG files | 1 |
| PDF files | 1 |

- Report records were created in the lab_reports table.
- Uploaded files were stored in backend/storage/reports.
- Stored filenames use UUID-based names.
- Observed database file paths matched stored filenames.
- Uploaded reports remain pending verification.
- Report dates and verification timestamps were NULL in the inspected records showing those columns (IDs 1–5); ID 6 was not checked for those columns.
- No OCR-derived laboratory values have been generated.

### Git Privacy Verification

| ID | Test | Actual result |
|---|---|---|
| R31 | Confirm feature branch | PASS |
| R32 | Check tracked report storage files | PASS — no files listed |
| R33 | Check storage ignore rule | PASS |
| R34 | Check tracked working-tree whitespace | No whitespace errors shown; LF/CRLF warnings observed |

Commands executed:

    git branch --show-current
    git status
    git ls-files backend/storage
    git check-ignore -v backend/storage/reports/test.pdf
    git diff --check

The backend/storage directory is excluded by .gitignore.

This confirms the current Git tracking and ignore status.
It does not establish that sensitive files have never
appeared in repository history. The staged changes, including
new files, still require a separate review and whitespace check.

### Automated Regression Tests

Testing date: 16 December 2026

| Test suite | Passed | Failed |
|---|---:|---:|
| Backend health tests | 2 | 0 |
| Frontend language tests | 2 | 0 |
| Total | 4 | 0 |

Frontend production build: PASS (Vite 7.3.8; 47 modules transformed).

The existing automated tests cover database health logic
and landing-page translation consistency.

Dedicated automated report upload tests have not yet
been demonstrated.

### Known Issues and Limitations

- A possible report content/type mismatch for report ID 5 was noted during the prior review; this requires confirmation against the synthetic source file.
- Report content and the selected report type are not yet automatically compared.
- OCR extraction is not implemented.
- Laboratory parameter extraction is not implemented.
- Clinical interpretation and report verification are not implemented.
- The My Reports interface remains unavailable.
- Meal recommendations remain unavailable.
- Cross-account report access tests remain pending.
- Complete security and accessibility testing remains pending.
- Full production deployment has not been validated.

Only synthetic reports should be used during development.

### Phase 3.2 Testing Summary

The medical report upload workflow has been demonstrated
through local backend and frontend functional testing.

FBC and FBS selections, PDF/JPG/PNG uploads, file
validation, multilingual messages, database persistence
and file storage have been observed.

The existing automated regression tests and frontend
production build completed successfully.

The report upload functionality is ready for final code
review before proceeding to OCR integration.

Next development stage:

OCR Engine Integration and Laboratory Value Extraction.

---

## Phase 3.2.1 - Report Upload Size Validation Update

Testing Date: 18 December 2026
Environment: Local Development
Browser: Google Chrome
Requirement: FR-3.1

### Configuration Update

Maximum report upload size updated from
10 MB to 5 MB (5,242,880 bytes).

Backend and frontend validation updated.
English, Sinhala and Tamil messages updated.

### Boundary Value Testing

| ID | File Size | Observed Result |
|---|---:|---|
| R35 | 5242879 bytes | Success observed in test sequence |
| R36 | 5242880 bytes | Success observed in test sequence |
| R37 | 5242881 bytes | Rejected successfully |

Successful upload forms reset selected filenames.
Individual successful file sizes require independent confirmation.

### Database Verification

- New report ID: 7, FBC, Pending
- New report ID: 8, FBC, Pending
- Two new records observed.

### File Storage Verification

| File Type | Count |
|---|---:|
| PNG | 6 |
| JPG | 1 |
| PDF | 1 |
| Total | 8 |

### Regression Testing

- Backend syntax checks: PASS
- Backend health tests: 2 passed, 0 failed
- Frontend production build: PASS
- Modules transformed: 47
- Build duration: 533 ms

### Git Privacy Verification

- Environment file ignored: PASS
- Report storage ignored: PASS
- No tracked environment or storage files observed.

### Pending Testing

- Dedicated API boundary testing
- Cross-account authorization testing
- OCR integration
- Laboratory parameter extraction
- Manual verification
- Production security validation

### Next Development Stage

Phase 3.3 - OCR Engine Integration

## Phase 3 | OCR, confirmation and report history

Use two dedicated local test accounts in separate browser sessions. Keep all fixtures synthetic. Never commit uploaded copies, database exports, credentials, cookies or screenshots containing private information. The bundled backend/ocr-demo/sample.png is required by the automated tests.

### Repeatable commands from the repository root in PowerShell

```powershell
npm --prefix backend test
Push-Location frontend
node --test src/review/model.test.mjs src/review/history.test.mjs
npm run build
Pop-Location
```

The backend tests include real OCR on synthetic inputs. Verification service tests use a database double and report history tests use in-memory SQLite. The application uses MySQL. The frontend command runs two specific model and history test files. Test totals do not measure clinical accuracy or prove production readiness.

### Manual acceptance checks

| ID | Action | Expected observation |
| --- | --- | --- |
| HB3-01 | Upload synthetic files of 5,242,879, 5,242,880 and 5,242,881 bytes through the UI and independently check the upload API in a controlled test environment | Accept the first two valid files. Reject the last with no new report. |
| HB3-02 | Upload a synthetic FBS PDF as FBC | Mismatch warning, no rows available for confirmation and no save action. |
| HB3-03 | Upload the matching FBC text PDF | WBC 7.50 10^9/L, RBC 4.80 10^12/L, HGB 14.20 g/dL, PLT 250 10^9/L. |
| HB3-04 | Upload the matching FBS text PDF | One reading, 98.50 mg/dL. Preserve the final zero. |
| HB3-05 | Review a synthetic image with damaged exponents | Expose uncertain units, retain readable digits and block confirmation until units are selected. |
| HB3-06 | Change a checked value, restore it and recheck against the original | Reset the row confirmation and invalidate the previous preview. |
| HB3-07 | Preview, save, reopen results and compare with MySQL using database/check_006.sql with the test ID | Owner-confirmed status, timestamp, separate raw and confirmed fields, source order, NULL clinical status. |
| HB3-08 | Open a pending test report in two tabs and confirm it once | The second save cannot overwrite the first. Verify row counts and no duplicate parameters. |
| HB3-09 | Review history with 11 uploads | Ten newest rows, then one older row. Returning restores the first ten without overlap. |
| HB3-10 | Compare both accounts before and after a second account uploads | Each sees only its own history. |
| HB3-11 | Run authorization regression tests for OCR, results and verification | Non-owner, expired and revoked sessions must not receive private data or modify a report. Record live API evidence separately from mock tests. |
| HB3-12 | Check English, Sinhala and Tamil on desktop and narrow screens | Readable labels, navigation and warnings without clipped controls. |

Keep discrepancies visible in the test log. Check the original file, not just OCR text. Do not infer a missing unit or change a historical row to make a test pass.

## Phase 4 report analysis checks

From the repository root in PowerShell, with project dependencies installed, run each command and check its exit status.

```powershell
npm --prefix backend test
node --test frontend/src/review/history.test.mjs frontend/src/review/model.test.mjs frontend/src/review/analysis.test.mjs frontend/src/review/badgeModel.test.mjs frontend/src/review/testGuide.test.mjs
node --test tests/reportAnalysis.integration.test.mjs
npm --prefix frontend run build
git diff --check HEAD
```

The integration suite connects the frontend request functions to the route handlers using simulated fetch, session middleware and in-memory SQLite. It covers owner changes, pending reports, expired and revoked sessions, stale readings, decimal precision, unit mismatch, unreviewed bounds and guide selection. It does not exercise a browser, real login or a live MySQL connection.

For an optional local catalogue check, run `node --env-file=.env check-analysis.mjs` from the backend directory with the development database configured. The check reads parameter metadata. The SQL inventory in `database/check_007_reference_ranges.sql` is read-only.

### Manual regression checklist

- Use synthetic reports only. Open confirmed FBC and FBS reports in all three languages. Verify four FBC guide entries and one FBS entry. Confirm that changing language leaves readings and units unchanged.
- With empty bounds, expect missing-range labels. For a PLT entry saved in /µL against 10^9/L, expect a unit mismatch and the original saved text.
- Expand the colour demo. Verify that only invented examples receive Low, Normal and High labels.
- At a narrow viewport, check wrapping and keyboard access to each disclosure. After logout, verify that a fresh request cannot retrieve the saved report.
- Inspect untracked paths separately. After staging, run `git diff --cached --check` and review the full staged diff before committing.

## Phase 5 — Meal plan verification

Run these commands in PowerShell from the repository root with project dependencies installed. Leave HB_MEAL_TEST_DB unset for SQLite.

```powershell
node --test backend/test/mealPlans.test.js backend/test/mealPlanRoutes.test.js backend/test/mealBookmarks.test.js frontend/src/meals/demoMeals.test.mjs frontend/src/meals/explorer.test.mjs frontend/src/meals/mealView.test.mjs frontend/src/meals/bookmarks.test.mjs tests/mealPlans.integration.test.mjs tests/mealAccess.test.mjs
Push-Location backend
try { node --test } finally { Pop-Location }
node --test "frontend/src/review/*.test.mjs" tests/reportAnalysis.integration.test.mjs
npm --prefix frontend run build
git diff --check HEAD
```

The backend suite repeats the backend meal tests. Check each command's exit status. Inspect untracked paths with git status --short --untracked-files=all and run git diff --cached --check after staging.

### Optional local MySQL check

Use a local development configuration with permission to create temporary tables. Keep credentials out of source control. The test creates randomly prefixed temporary tables on one connection, uses synthetic accounts and closes the connection at teardown. Never use production credentials. If a temporary grant was needed, have it removed after the run.

```powershell
Push-Location backend
try {
    $env:HB_MEAL_TEST_DB = 'temporary-mysql'
    node --env-file=.env --test ../tests/mealPlans.integration.test.mjs
} finally {
    Remove-Item Env:HB_MEAL_TEST_DB -ErrorAction SilentlyContinue
    Pop-Location
}
```

The integration suite dispatches frontend requests to registered handlers with simulated authentication. It checks repeated saves and removals, fresh reads, localisation, ownership, revoked sessions and withdrawn plans. It does not exercise browser cookies or a deployed server.

### Manual checks in development

1. Open /meal-check.html before and after sign-in. Use Check API and expect 401 then 200.
2. Open Meal plans from the dashboard. Verify the all-plans empty state and the three category empty states.
3. Switch languages and open the three examples. Verify five slots per example, expandable details and no save controls.
4. Toggle Saved plans. Verify the count, empty message and hidden examples. Toggle again to return.
5. When reviewed content is available, save a plan, reload, verify account isolation and remove it. Record the browser result separately.

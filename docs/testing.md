
# HealthBeat.lk — Testing Log

## Project Information

- Project: HealthBeat.lk
- Module: TICT3153 Software Engineering
- Event: ICT Expo 5.0
- Testing environment: Windows, VS Code, Google Chrome, MySQL Workbench
- Testing period: 8–11 December 2026
- Current stage: Phase 2 — Authentication and User Management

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

## Pending Automated Testing

Run the existing backend and frontend tests again
after completing Phase 2.

Backend:

    cd backend
    npm test

Frontend:

    cd frontend
    node --test src/messages.test.js
    npm run build

Execute these commands from the appropriate
project directories.

Record the actual output and test date.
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
- Medical report upload, OCR and meal recommendations are outside the current testing scope.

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

Next development phase:

Phase 3 — Medical Report Upload and OCR.

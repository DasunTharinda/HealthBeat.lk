
# HealthBeat.lk

### Your Health, Simplified

TICT3153 — Software Engineering
ICT Expo 5.0

HealthBeat.lk is a multilingual educational healthcare
web application designed to help users understand
routine laboratory reports in English, Sinhala and Tamil.

The project focuses on Full Blood Count (FBC) and
Fasting Blood Sugar (FBS) reports, secure user accounts,
report verification and clinically reviewed Sri Lankan
meal guidance.

The application is currently under development.

---

## Medical Disclaimer

HealthBeat.lk is intended for educational support only.

It is not a medical diagnosis system, treatment service
or emergency medical service.

Users should consult qualified medical practitioners
for medical decisions.

Do not upload real patient information to the current
development build.

---

## Current Development Status

| Phase | Description | Status |
|---|---|---|
| Phase 1 | Project Foundation | Implemented |
| Phase 2 | Authentication and User Management | Implemented; main manual workflows tested |
| Phase 3 | Medical Report Upload and OCR | Pending |
| Phase 4 | Report Verification and Analysis | Pending |
| Phase 5 | Report History and Management | Pending |
| Phase 6 | Meal Recommendation System | Pending |
| Phase 7 | Clinical Reviewer and Admin Panel | Pending |
| Phase 8 | Final Testing and Deployment | Pending |

---

## Implemented Features

### Phase 1 — Project Foundation

- Responsive React and Vite frontend
- Navy and teal healthcare interface
- English, Sinhala and Tamil language support
- Persistent interface language preference
- Responsive desktop, tablet and mobile layouts
- Express backend
- MySQL database integration
- Initial eight-table database schema based on SRS v1.1
- Backend health check API
- Initial automated health and language tests

### Phase 2 — Authentication and User Management

#### User Registration

- Full name validation
- Email address validation
- Password validation
- Optional date of birth
- Gender selection
- Preferred language selection
- Secure password hashing
- Patient role assigned during registration
- Email OTP generation and delivery

#### Email Verification

- Six-digit email verification code
- OTP digest storage
- OTP expiration
- OTP attempt limits
- Resend OTP functionality
- Single-use OTP verification
- Automatic OTP cleanup

#### User Login

- Email and password authentication
- Email verification requirement
- JWT-based authentication
- HttpOnly authentication cookies
- Protected authenticated user API
- Session expiration configured for 15 minutes

#### Two-Factor Authentication

- Optional email-based login verification
- Six-digit login verification code
- Login OTP validation
- Incorrect OTP rejection
- OTP expiration and attempt limits
- Login OTP resend functionality
- Separate login and registration OTP purposes
- Authentication required before accessing protected data

#### User Dashboard

- Personalized welcome message
- Account information
- Email verification status
- Two-factor authentication status
- Preferred language
- Profile navigation
- Logout functionality
- Placeholders for future report and meal features

#### User Profile Management

- View personal information
- Update full name
- Update date of birth
- Update gender
- Update preferred language
- Read-only email field in the interface
- Enable or disable two-factor authentication
- Password confirmation for 2FA settings changes
- Email OTP confirmation for security changes

#### Session Management

- Restore valid authentication sessions
- Maintain authentication after page refresh
- Redirect to login after session expiration
- Logout functionality
- Clear authentication cookies
- Authentication version checking
- Invalidate previous sessions after security changes
- Reject unauthorized protected API requests

---

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React |
| Frontend Development | Vite |
| Styling | CSS |
| Backend | Node.js and Express.js |
| Database | MySQL |
| Database Driver | mysql2 |
| Authentication | JSON Web Token (JWT) |
| Password Hashing | bcrypt |
| Email Service | Nodemailer and Gmail SMTP |
| Input Validation | Validator.js |
| Rate Limiting | express-rate-limit |
| Cookie Handling | cookie-parser |
| Automated Testing | Node.js built-in test runner |
| UI/UX Design | Figma |
| Version Control | Git and GitHub |
| Development Environment | Visual Studio Code |

---

## System Architecture

    User / Web Browser
            |
            v
    React Frontend (Vite)
            |
            v
    Express REST API
        |         |
        v         v
    MySQL      Gmail SMTP
    Database   Email Service

The frontend communicates with the backend using REST
API requests.

The backend validates requests, manages authentication,
communicates with MySQL and sends verification emails.

During local development, Vite forwards `/api`
requests to the Express backend.

---

## Project Structure

    healthbeat/
    |
    |-- backend/
    |   |-- src/
    |   |   |-- config/
    |   |   |   `-- database.js
    |   |   |-- controllers/
    |   |   |   |-- authController.js
    |   |   |   |-- emailVerificationController.js
    |   |   |   |-- loginController.js
    |   |   |   |-- twoFactorController.js
    |   |   |   |-- profileController.js
    |   |   |   |-- userProfileController.js
    |   |   |   `-- sessionController.js
    |   |   |-- middleware/
    |   |   |   `-- authMiddleware.js
    |   |   |-- routes/
    |   |   |   `-- authRoutes.js
    |   |   |-- utils/
    |   |   |   |-- jwt.js
    |   |   |   |-- mailer.js
    |   |   |   |-- otp.js
    |   |   |   `-- password.js
    |   |   |-- health.js
    |   |   `-- server.js
    |   |-- test/
    |   |   `-- health.test.js
    |   |-- .env.example
    |   |-- package.json
    |   `-- package-lock.json
    |
    |-- database/
    |   |-- migrations/
    |   |   |-- 002_otp_attempts.sql
    |   |   |-- 003_auth_version.sql
    |   |   `-- 004_2fa_settings.sql
    |   `-- schema.sql
    |
    |-- frontend/
    |   |-- src/
    |   |   |-- api/
    |   |   |   `-- authApi.js
    |   |   |-- components/
    |   |   |-- pages/
    |   |   |-- main.jsx
    |   |   |-- messages.js
    |   |   |-- messages.test.js
    |   |   |-- loginMessages.js
    |   |   |-- sessionMessages.js
    |   |   |-- session.css
    |   |   `-- styles.css
    |   |-- index.html
    |   |-- vite.config.js
    |   |-- package.json
    |   `-- package-lock.json
    |
    |-- docs/
    |   `-- testing.md
    |
    |-- .gitignore
    `-- README.md

This is a summary of the main project files.
Additional frontend components, stylesheets and
documentation files may exist.

---

## Installation Requirements

Install the following software:

- Node.js 22.12 or later; prefer a supported LTS release
- npm
- MySQL Community Server
- Visual Studio Code
- Git
- MySQL Workbench (optional)
- Google Chrome or another modern browser

Recommended local fonts:

- Inter
- Noto Sans Sinhala
- Noto Sans Tamil

No font files are bundled with the project.

Check the installed versions:

    node -v
    npm -v
    git --version

---

## Database Setup

### Fresh Installation

Open MySQL Workbench using a local administrator account.

Execute:

    database/schema.sql

Verify the database:

    USE healthbeat;
    SHOW TABLES;

Review the schema and apply the Phase 2 migrations
in numerical order if their changes are not already
included in the database.

    002_otp_attempts.sql
    003_auth_version.sql
    004_2fa_settings.sql

Do not execute the same migration twice unless it
was specifically designed to be safely repeatable.

### Existing Installation

Back up the database before applying schema changes.

Do not drop or recreate an existing database.

Apply only migrations that have not already been applied.

Verify the users table:

    USE healthbeat;
    DESCRIBE users;

### Database Application Account

Create a least-privilege local application account.

    CREATE USER 'healthbeat_app'@'127.0.0.1'
    IDENTIFIED BY 'REPLACE_WITH_A_STRONG_LOCAL_PASSWORD';

    GRANT SELECT, INSERT, UPDATE, DELETE
    ON healthbeat.*
    TO 'healthbeat_app'@'127.0.0.1';

Do not use the MySQL root account in the application.

If the application account already exists, review its
password and permissions instead of recreating it.

---

## Backend Configuration

Open a terminal from the project root.

    cd backend
    npm install

For a new installation, create the environment file.

    Copy-Item .env.example .env

Do not overwrite an existing configured `.env` file.

Configure the database credentials and other
environment variables using `.env.example` as the
reference.

### Email Configuration

The development email service uses Gmail SMTP.

    SMTP_HOST=smtp.gmail.com
    SMTP_PORT=465
    SMTP_SECURE=true
    SMTP_USER=
    SMTP_PASS=
    MAIL_FROM_NAME=HealthBeat.lk

SMTP_USER must contain the authorized sender address.

SMTP_PASS must contain the sender account's Google
App Password, not the normal Google account password.

Never commit actual email credentials.

### Authentication Secrets

Generate a random secret using Node.js:

    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

Use a separate generated secret for each setting:

    JWT_SECRET=
    OTP_SECRET=

Do not reuse the same secret for both settings.

Keep all secrets private and outside Git.

### Start Backend

    npm run dev

Backend URL:

    http://127.0.0.1:5000

Health check:

    http://127.0.0.1:5000/api/health

Expected successful response:

    {
        "service": "HealthBeat.lk",
        "database": "connected"
    }

---

## Frontend Setup

Open a second terminal from the project root.

    cd frontend
    npm install
    npm run dev

Frontend URL:

    http://127.0.0.1:5173

The frontend and backend must both be running
during local development.

The MySQL database service must also be available.

---

## Main API Endpoints

### Public and Authentication APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/health | Check database connection |
| POST | /api/auth/register | Register a user |
| POST | /api/auth/verify-email | Verify registration OTP |
| POST | /api/auth/resend-otp | Resend registration OTP |
| POST | /api/auth/login | Authenticate user credentials |
| POST | /api/auth/verify-2fa | Verify login OTP |
| GET | /api/auth/me | Retrieve authenticated user |
| POST | /api/auth/2fa/settings/request | Request 2FA settings change |
| POST | /api/auth/2fa/settings/confirm | Confirm 2FA settings change |

Profile update and logout functionality are also
implemented.

See `backend/src/routes/authRoutes.js` for their
current endpoint paths and HTTP methods.

The authenticated user and security settings APIs
require a valid authentication session.

---

## Authentication Workflow

### Registration

    Create Account
          |
          v
    Validate Registration Details
          |
          v
    Hash Password
          |
          v
    Save User in MySQL
          |
          v
    Send Email OTP
          |
          v
    Verify Email
          |
          v
    Login Page

### Login

    Enter Email and Password
          |
          v
    Verify Credentials
          |
          v
    Check Email Verification
          |
          v
    Is 2FA Enabled?
       |         |
       No       Yes
       |         |
       |     Send OTP
       |         |
       |     Verify OTP
       |         |
       +----+----+
            |
            v
    Create Authentication Session
            |
            v
    Dashboard

### Security Settings

    Open My Profile
          |
          v
    Enable / Disable 2FA
          |
          v
    Confirm Current Password
          |
          v
    Send Settings OTP
          |
          v
    Verify Settings OTP
          |
          v
    Update Security Settings
          |
          v
    Invalidate Previous Session
          |
          v
    Log In Again

---

## Security Features

The development authentication system includes:

- Password hashing
- Parameterized SQL queries
- Server-side input validation
- JWT signature validation
- JWT issuer and audience verification
- Authentication expiration
- HttpOnly cookies
- SameSite cookie restrictions
- Secure cookies in production configuration
- Email OTP verification
- OTP digests instead of plaintext OTP storage
- Separate OTP purposes
- OTP expiration and attempt limits
- API rate limiting
- Protected routes
- Authentication version checking
- Session invalidation
- Sanitized server error responses

These are implemented security controls, not a
guarantee of production security.

A full security review is required before handling
real medical information.

Email-based 2FA provides additional protection but
depends on the security of the user's email account.

---

## Testing

### Backend Tests

From the project root:

    cd backend
    npm test

### Frontend Tests

From the project root:

    cd frontend
    node --test src/messages.test.js

### Frontend Production Build

From the frontend directory:

    npm run build

### Manual Testing

The following main workflows have been demonstrated
through local manual testing:

- User registration
- Email OTP verification
- Incorrect OTP rejection
- Normal login
- Two-factor authentication login
- User dashboard
- Profile updates
- Language preference updates
- Enable and disable 2FA
- Authentication session recovery
- Session expiration
- Logout
- Protected API access rejection
- OTP database cleanup

Refer to:

    docs/testing.md

The testing log distinguishes observed results from
tests that remain unverified.

Do not claim that automated tests have passed until
the actual commands have been executed and their
results recorded.

---

## Decisions to Review with Lecturer

- SRS uses `otp_code VARCHAR(10)`. The implementation
  uses VARCHAR(64) for a keyed OTP digest.

- OTP expiry, separate purposes, attempt limits,
  resend restrictions and cleanup are implemented
  during Phase 2.

- SRS has non-null `report_values.verified_value`
  and `status_level`. The foundation allows NULL
  while Pending. The report verification phase must
  enforce verification atomically on the server.

- Unique constraints prevent duplicate bookmarks
  and duplicate report/parameter records.

- Clinical approval requires reviewer information
  and an approval date.

- Database constraints do not replace application
  access control and clinical review.

- Male/female reference ranges do not cover every
  gender, age or laboratory context.

- Do not infer missing reference ranges or publish
  unreviewed clinical content.

- Native-language review remains necessary for
  English, Sinhala and Tamil translations.

- Vite and plain CSS are implementation choices.

- Compare the implemented interface with the
  original Figma prototype.

---

## GitHub Workflow

The repository should initially remain private.

Provide access to group members and authorized
evaluators as required by the course.

### Existing Repository

Check the current branch:

    git branch --show-current

Check modified and untracked files:

    git status

Review changes:

    git diff

Stage only reviewed project files after confirming
that secrets and private information are excluded.

Use meaningful commit messages.

Example:

    feat: implement authentication and user management

Do not fabricate earlier commits or test evidence.

### Files That Must Not Be Committed

- .env
- node_modules/
- Real medical reports
- Real patient information
- SMTP credentials
- Database passwords
- JWT secrets
- OTP secrets
- Authentication tokens
- Test screenshots containing private credentials

The `.env.example` file must contain placeholders,
not actual secrets.

---

## Next Development Phase

### Phase 3 — Medical Report Upload and OCR

Planned features:

- Medical report upload interface
- FBC and FBS report selection
- JPG and PNG image support
- PDF document support
- File size and type validation
- Protected upload API
- Private report storage
- Optical Character Recognition (OCR)
- Laboratory parameter extraction
- Extraction confidence indicators
- Manual verification of extracted values

Extracted laboratory values must be checked against
the original report before they are used.

Use synthetic reports during development.

No medical diagnosis or unreviewed clinical
recommendations will be generated.

---

## Future Development

- Manual report verification
- Validated laboratory report explanations
- Report history and deletion
- Educational Sri Lankan meal guidance
- Meal bookmarks
- Clinical reviewer dashboard
- Admin management
- Integration testing
- Security testing
- Accessibility and usability evaluation
- Deployment
- ICT Expo 5.0 poster and demonstration

---

## Project Status

Phase 1: Foundation implemented.

Phase 2: Authentication and user management
implemented, with the main workflows manually tested.

Phase 3: Medical report upload and OCR pending.

HealthBeat.lk remains a student development project.
It is not ready for clinical or production use.


## Phase 3 | Laboratory reports in local development

Use synthetic data only. The signed-in owner can upload a PNG, JPEG or PDF up to 5 MiB (5,242,880 bytes). PDF processing accepts at most five pages. In Dashboard, choose Upload report and select the matching FBC or FBS type. My reports shows the newest ten uploads first, with Older and Newer controls.

The server preprocesses images with Sharp and reads English text with Tesseract.js. It reads embedded PDF text with PDF.js and uses OCR for pages without extractable text. A partial text layer can omit image content. Compare each reading and unit with the original file. The preview panel shows extracted text and may contain errors.

The supported FBC set consists of WBC, RBC, HGB and PLT. FBS uses a single fasting blood sugar row. Resolve missing or uncertain units from the original. Changing a unit does not convert a value. Check each row, preview, then explicitly save. Edits clear the affected confirmation. Saving is final in this UI. Confirmed by you records a transcription check by the account owner. There is no clinical interpretation.

### Local setup

1. Follow the existing database and authentication setup through migration 005. Back up the database before applying database/migrations/006_verified_values.sql. For a database already migrated through 006, skip this step.
2. Use the project Node environment with node:sqlite for history tests. Run npm ci in backend and frontend separately. Configure local secrets outside Git. Keep backend/storage private.
3. Run npm run dev in each directory, in separate terminals. Open http://127.0.0.1:5173/ and sign in. The API listens on 127.0.0.1 port 5000 by default.
4. Use My reports to reopen a pending review or read saved values. Reopen a stale preview after signing in again if necessary.

The dashboard integration uses Vite DEV. The backend mounts OCR, verification and history routes outside production. A successful frontend build alone does not enable these features in production. See docs/testing.md and docs/test-results.txt for checks and limits.

## Phase 4 report analysis preview

In local development, open **My reports → View results** for a confirmed synthetic FBC or FBS report. Expand a test name to read its educational description in English, Sinhala or Tamil. The colour demo uses invented values independently of the saved report.

The development API checks ownership and session validity. The UI matches the analysis response against the saved report ID, type, test codes, decimal strings and units. Missing ranges and incompatible units have separate labels. The app keeps the saved units and performs no conversion.

**Clinical classification remains disabled.** Adding database bounds alone cannot activate it. The [reference review](docs/reference-review.md) and translations are drafts. Use synthetic data only. See [testing instructions](docs/testing.md) for checks and limitations.

## Phase 5 — Meal plans (development preview)

Sign in to the local Vite app and open **Dashboard → Meal plans**. Browse in English, Sinhala or Tamil without uploading a report. The category buttons select exact matches. “Both conditions” selects combined plans. Toggle **Saved plans** to view your bookmarks or return to the catalogue.

The preview uses the existing meal_plans, meal_items and user_saved_meal_plans tables. No migration or seed is included. The API checks validation metadata and translation completeness before showing a plan. Draft, unavailable and incomplete plans stay hidden. An empty catalogue is expected until eligible content exists. Layout examples cannot be saved and are independent of category filters.

The interface and API are gated to development on the frontend and non-production on the backend. The feature does not infer a diagnosis or prescribe a diet from lab results. Clinical and translation review remain pending. See [testing instructions](docs/testing.md).

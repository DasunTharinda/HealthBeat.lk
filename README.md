# HealthBeat.lk — Phase 1: Foundation

TICT3153 Software Engineering / ICT Expo 5.0. This is a development starter, not a completed medical application. The purpose is to make routine FBC/FBS reports easier to understand in English, Sinhala and Tamil and provide clinically reviewed Sri Lankan meal guidance.

## Implemented
- React/Vite responsive landing page following the supplied navy/teal palette and typography sizes.
- English, Sinhala and Tamil landing text with persistent language preference and a dedicated mobile language row.
- Express GET `/api/health`, which checks the MySQL connection.
- SQL schema with eight tables based on SRS v1.1.
- Unit tests for language coverage and health logic.

Registration and login controls open an explicit development notice; authentication, OTP, OCR, verification, report history, clinical approval and meal plans are not implemented in Phase 1. No real patient data or clinical seed data are included. Never enter real medical information in this build.

## Windows setup (VS Code)
1. Install Node.js 22.12+ (prefer a supported LTS release), Git, VS Code and MySQL Community Server 8.x. MySQL Workbench is optional. Install Inter, Noto Sans Sinhala and Noto Sans Tamil locally if missing. No fonts are bundled. Check `node -v` and `npm -v`.
2. Open the extracted `healthbeat-phase1` folder in VS Code.
3. In MySQL Workbench connect as your local database administrator; open and execute `database/schema.sql`. Run `USE healthbeat; SHOW TABLES;` to verify eight tables. Create a least-privilege development database account as shown below, substituting your own strong local password (do not commit it):
   ```sql
   CREATE USER 'healthbeat_app'@'127.0.0.1' IDENTIFIED BY 'REPLACE_WITH_A_STRONG_LOCAL_PASSWORD';
   GRANT SELECT, INSERT, UPDATE, DELETE ON healthbeat.* TO 'healthbeat_app'@'127.0.0.1';
   ```
   If using a server configured to resolve localhost differently, create the matching local-only account instead. Do not use root as your app user. If a user exists, update its password/privileges using your database administrator account.
4. First terminal (PowerShell):
   ```powershell
   cd backend
   Copy-Item .env.example .env
   npm install
   ```
   Edit `.env`: enter your local MySQL credentials. Keep it out of Git. Then run `npm run dev`. Check http://127.0.0.1:5000/api/health — HTTP 200 with `database: connected` when successful; HTTP 503 otherwise.
5. Second terminal (from project root):
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
   Open http://127.0.0.1:5173. Click English, සිංහල and தமிழ்; refresh to confirm language retention. Click the backend connection check button.
6. Tests: from backend run `npm test`; from frontend run `node --test src/messages.test.js` and `npm run build`.

## Code walkthrough
- `frontend/src/main.jsx`: React component, language state, modal and API call.
- `frontend/src/messages.js`: language dictionary. A language change selects another dictionary; `localStorage` saves only language preference.
- `frontend/src/styles.css`: design tokens and mobile-first layout. No remote fonts or image requests.
- `frontend/vite.config.js`: forwards `/api` calls to local Express server in development.
- `backend/src/server.js`: HTTP API and MySQL connection pool, bound to loopback only.
- `backend/src/health.js`: database health logic; errors are sanitized.
- `database/schema.sql`: tables and relationships. This is initialization SQL, not a migration for an existing database.

## Decisions to review with lecturer
- SRS uses `otp_code VARCHAR(10)`; this starter uses VARCHAR(64) for a future keyed digest. Phase 2 must implement expiry, single-use, separate OTP purposes, attempt limits and resend limits. Do not store plaintext codes.
- SRS has non-null `report_values.verified_value` and `status_level`; starter allows NULL while Pending. Phase 3 must enforce verification atomically on the server.
- Unique constraints prevent duplicate bookmarks and duplicate report/parameter records. Validation approval requires reviewer and date, but these SQL checks are not substitutes for application access control and clinical review.
- Male/female reference ranges do not cover Other or all age/lab contexts. Do not infer a range; obtain an approved clinical policy before enabling results. Never seed invented medical ranges or publish unreviewed content.
- Translations are draft UI translations; native-language review is still required.
- Vite and plain CSS are implementation choices. All design work should be compared against the actual Figma prototype on your machine.

## GitHub workflow
Create a new private repository initially (make it accessible to evaluators as required by the course). From the root, after verifying `.env` and sensitive files are ignored:
```powershell
git init
git add .
git status
git commit -m "feat: initialize HealthBeat trilingual foundation and database schema"
git branch -M main
git remote add origin YOUR_REPOSITORY_URL
git push -u origin main
```
Replace YOUR_REPOSITORY_URL with your actual GitHub repository URL. Never commit patient reports, passwords, `.env` or OTPs. Do not fabricate earlier commits or test evidence.

## Next development phases
Authentication (bcrypt, JWT, sign-up email OTP, optional login OTP) → FBC/FBS upload and OCR → manual verification → validated explanations, history and deletion → meal plans and bookmarks → clinical review and admin → integration/security/usability testing → Expo poster and demo.

See `docs/testing.md` for actual test status and a manual test checklist. Full application is not implemented yet.

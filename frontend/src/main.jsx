import ClinicalPanel from './ClinicalPanel.jsx';
import MealExplorer from './meals/MealExplorer.jsx';
import { mealText } from './meals/explorer.mjs';
import React, {
    useEffect,
    useRef,
    useState
} from 'react';

import { createRoot } from 'react-dom/client';

import { languages, messages } from './messages.js';

import { getCurrentUser, logoutUser } from './api/authApi.js';
import { sessionMessages } from './sessionMessages.js';

import LanguageSwitcher from './components/LanguageSwitcher.jsx';

import Register from './pages/Register.jsx';
import VerifyEmail from './pages/VerifyEmail.jsx';
import Login from './pages/Login.jsx';
import Verify2FA from './pages/Verify2FA.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Profile from './pages/Profile.jsx';
import Reports from './pages/Reports.jsx';
import { target } from './review/history.mjs';
import UploadReport from './pages/UploadReport.jsx';

import './styles.css';
import './auth.css';
import './session.css';
import './report.css';


// HealthBeat Icons

function Icon({ kind = 'pulse', size = 28 }) {

    const paths = {

        pulse: 'M2 13h5l3-9 5 17 3-8h4',

        scan: 'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M3 12h18',

        check: 'M4 12l5 5L20 6',

        food: 'M5 3v7m4-7v7M3 3v5a4 4 0 0 0 8 0V3M7 12v9M20 3c-4 3-5 8-2 10h2m0-10v18',

        shield: 'M12 2l9 4v6c0 5-4 8-9 10-5-2-9-5-9-10V6z M8 12l3 3 5-6'

    };

    return (

        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d={paths[kind]} />
        </svg>

    );
}


// Read saved interface language

function readLanguage() {

    try {

        const value = localStorage.getItem(
            'healthbeat-language'
        );

        return Object.hasOwn(languages, value)
            ? value
            : 'en';

    } catch {

        return 'en';

    }
}


// Main Application

function App() {

    const [lang, setLang] = useState(readLanguage);

    const [status, setStatus] = useState('idle');

    const [reportStart,setReportStart] = useState(null);
    const [page, setPage] = useState('home');

    const [registration, setRegistration] = useState(null);

    const [loginCredentials, setLoginCredentials] = useState(null);

    const [user, setUser] = useState(null);
    const [expiresAt, setExpiresAt] = useState(null);
    const [restoring, setRestoring] = useState(true);
    const [sessionNotice, setSessionNotice] = useState('');
    const [logoutBusy, setLogoutBusy] = useState(false);
    const sessionEpoch = useRef(0);
    const logoutRef = useRef(false);

    const navigationRef = useRef({
        page: 'home',
        version: 0
    });

    const navigationVersion = navigationRef.current.version;

    const t = messages[lang];
    const st = sessionMessages[lang] || sessionMessages.en;


    // Save language preference

    useEffect(() => {

        document.documentElement.lang = lang;

        try {

            localStorage.setItem(
                'healthbeat-language',
                lang
            );

        } catch {}

    }, [lang]);


    // Scroll to top when changing pages

    useEffect(() => {

        window.scrollTo(0, 0);

    }, [page]);


    // Navigation helper

    function navigate(nextPage) {

        navigationRef.current = {
            page: nextPage,
            version: navigationRef.current.version + 1
        };

        setPage(nextPage);
    }


    // Prevent outdated requests from changing pages

    function isCurrentPage(expectedPage) {

        return (
            navigationRef.current.page === expectedPage &&
            navigationRef.current.version === navigationVersion
        );
    }


    // Clear local state; this does not by itself revoke a server session.
    function clearSession(notice = '') {
        setReportStart(null);
        sessionEpoch.current += 1;
        setUser(null);
        setExpiresAt(null);
        setRegistration(null);
        setLoginCredentials(null);
        setSessionNotice(notice);
        navigate('login');
    }

    function validSession(response) {
        return response?.user?.user_id &&
            Number.isFinite(response.expiresAt) &&
            response.expiresAt > Date.now();
    }

    // Restore only a server-validated session on refresh.
    useEffect(() => {
        let active = true;
        const epoch = sessionEpoch.current;
        async function restore() {
            try {
                const response = await getCurrentUser();
                if (!active || epoch !== sessionEpoch.current) return;
                if (!validSession(response)) {
                    clearSession('expired');
                    return;
                }
                setUser(response.user);
                setExpiresAt(response.expiresAt);
                navigate('dashboard');
            } catch (error) {
                if (active && epoch === sessionEpoch.current && error.status !== 401) {
                    setSessionNotice('unavailable');
                }
            } finally {
                if (active) setRestoring(false);
            }
        }
        restore();
        return () => { active = false; };
    }, []);

    // The server remains authoritative; no token is stored in JavaScript.
    const activeUserId = user?.user_id;
    useEffect(() => {
        if (!activeUserId || !expiresAt || logoutBusy) return;
        let active = true;
        let checking = false;
        const epoch = sessionEpoch.current;
        const current = () => active && epoch === sessionEpoch.current;
        const expire = () => { if (current()) clearSession('expired'); };
        async function validate() {
            if (!current() || checking) return;
            if (Date.now() >= expiresAt) { expire(); return; }
            checking = true;
            try {
                const response = await getCurrentUser();
                if (!current()) return;
                if (!validSession(response)) { expire(); return; }
                if (String(response.user.user_id) !== String(activeUserId)) {
                    clearSession('changed');
                    return;
                }
                setExpiresAt(response.expiresAt);
                setSessionNotice(previous => previous === 'unavailable' ? '' : previous);
            } catch (error) {
                if (!current()) return;
                if (error.status === 401) expire();
                else setSessionNotice('unavailable');
            } finally { checking = false; }
        }
        const timer = window.setTimeout(expire, Math.max(0, expiresAt - Date.now()));
        const interval = window.setInterval(validate, 30000);
        const onVisible = () => { if (!document.hidden) validate(); };
        window.addEventListener('focus', validate);
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            active = false;
            window.clearTimeout(timer);
            window.clearInterval(interval);
            window.removeEventListener('focus', validate);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [activeUserId, expiresAt, logoutBusy]);

    async function handleLogout() {
        if (logoutRef.current || !user) return;
        logoutRef.current = true;
        sessionEpoch.current += 1;
        setLogoutBusy(true);
        setSessionNotice('');
        try {
            await logoutUser();
            clearSession('loggedOut');
        } catch (error) {
            if (error.status === 401) clearSession('expired');
            else setSessionNotice('logoutFailed');
        } finally {
            logoutRef.current = false;
            setLogoutBusy(false);
        }
    }

    // Home navigation

    function goHome() {
        if (restoring || logoutRef.current) return;
        setRegistration(null);
        setLoginCredentials(null);
        setSessionNotice('');
        navigate('home');
    }


    // Registration navigation

    function goRegister() {
        if (user || restoring || logoutRef.current) return;
        setSessionNotice('');
        setRegistration(null);

        setLoginCredentials(null);

        setUser(null);

        navigate('register');
    }


    // Login navigation

    function goLogin() {
        if (logoutRef.current || restoring) return;
        clearSession();
    }


    // Open user profile

    function goProfile() {
        if (logoutRef.current) return;

        if (!user) {
            goLogin();
            return;
        }

        navigate('profile');
    }

    // Open medical report upload page

function goUploadReport() {

    if (restoring || logoutRef.current) return;

    if (!user) {
        goLogin();
        return;
    }

    if (sessionNotice === 'unavailable') return;

    navigate('upload-report');
}


    function openReports(report = null) {
        if (!user || restoring || logoutRef.current || sessionNotice === 'unavailable') return;
        if (report && !isCurrentPage('upload-report')) return;
        setReportStart(target(report));
        navigate('reports');
    }

    // Update frontend user information

    function profileSaved(updatedUser) {

        if (!isCurrentPage('profile')) return;

        setUser(previous => {

            if (!previous) return previous;

            return {
                ...previous,
                full_name: updatedUser.full_name,
                preferred_lang: updatedUser.preferred_lang
            };

        });

        setLang(updatedUser.preferred_lang);
    }


    // Registration completed

    function registrationSuccess(data) {

        if (!isCurrentPage('register')) return;

        setRegistration(data);

        navigate('verify-email');
    }


    // Email verification completed

    function emailVerified() {

        if (!isCurrentPage('verify-email')) return;

        setRegistration(previous => (

            previous
                ? { ...previous, password: '' }
                : null

        ));
    }


    // Open 2FA verification page

    function openTwoFactor(data) {

        if (!isCurrentPage('login')) return;

        setLoginCredentials(data);

        navigate('verify-2fa');
    }


    // Confirm authenticated user

    async function finishLogin(expectedPage) {

        if (!isCurrentPage(expectedPage)) return;

        // Verify session using the HttpOnly cookie

        const response = await getCurrentUser();

        if (!isCurrentPage(expectedPage)) return;

        if (!validSession(response)) {

            throw new Error('Authentication required');

        }

        // Save authenticated user in React state

        sessionEpoch.current += 1;
        setUser(response.user);
        setExpiresAt(response.expiresAt);
        setSessionNotice('');

        // Clear temporary credentials

        setLoginCredentials(null);

        setRegistration(null);

        // Open dashboard

        navigate('dashboard');
    }


    // Backend health check

    async function check() {

        setStatus('checking');

        try {

            const response = await fetch(
                '/api/health',
                {
                    signal: AbortSignal.timeout(5000)
                }
            );

            const data = await response.json();

            setStatus(

                response.ok &&
                data.database === 'connected'
                    ? 'online'
                    : 'offline'

            );

        } catch {

            setStatus('offline');

        }
    }


    return (

        <>

            {/* Shared Header */}

            <header className="header">

                <div className="header-inner">

                    <a
                        className="brand"
                        href="#top"
                        onClick={event => {

                            event.preventDefault();

                            goHome();

                            window.scrollTo(0, 0);

                        }}
                    >

                        <Icon />

                        HealthBeat.lk

                    </a>

                    <div className="session-header-actions">
                        <LanguageSwitcher lang={lang} setLang={setLang} />
                        {import.meta.env.DEV && user && ['home','dashboard'].includes(page) && sessionNotice !== 'unavailable' && (
                            <button type="button" className="session-logout session-logout-header hb-meal-link"
                                onClick={() => navigate('meals')} disabled={logoutBusy}>{mealText(lang).title}</button>
                        )}
                        {user && page !== 'profile' && (
                            <button type="button" className="session-logout session-logout-header"
                                onClick={handleLogout} disabled={logoutBusy}>
                                {logoutBusy ? st.loggingOut : st.logout}
                            </button>
                        )}
                    </div>

                </div>

            </header>


            <main id="top" className="container">

                {/* Medical Disclaimer */}

                <aside className="disclaimer">

                    <Icon kind="shield" size={24} />

                    <span>{t.disclaimer}</span>

                </aside>


                {restoring && <p role="status" className="session-notice">{st.checking}</p>}
                {sessionNotice && (
                    <div className="session-notice" role="status">
                        <p>{st[sessionNotice]}</p>
                        {sessionNotice === 'unavailable' && (
                            <button className="secondary" type="button"
                                onClick={() => window.location.reload()}>
                                {st.retry}
                            </button>
                        )}
                    </div>
                )}

                {/* Home Page */}

                {page === 'home' && !restoring && (

                    <>

                        <section className="hero">

                            <div>

                                <p className="eyebrow">
                                    {t.eyebrow}
                                </p>

                                <h1>{t.title}</h1>

                                <p className="intro">
                                    {t.intro}
                                </p>

                                <div className="actions">

                                    {user ? (
                                        <button className="primary" disabled={logoutBusy}
                                            onClick={() => navigate('dashboard')}>
                                            {st.dashboard}
                                        </button>
                                    ) : (
                                        <>
                                            <button className="primary" onClick={goRegister}>{t.start}</button>
                                            <button className="secondary" onClick={goLogin}>{t.login}</button>
                                        </>
                                    )}

                                </div>

                            </div>


                            {/* Existing Home Illustration */}

                            <div
                                className="illustration"
                                aria-hidden="true"
                            >

                                <svg viewBox="0 0 260 220">

                                    <circle
                                        cx="130"
                                        cy="110"
                                        r="104"
                                        fill="#cce8eb"
                                    />

                                    <rect
                                        x="68"
                                        y="20"
                                        width="124"
                                        height="180"
                                        rx="12"
                                        fill="white"
                                        stroke="#147D8C"
                                        strokeWidth="2"
                                    />

                                    <rect
                                        x="101"
                                        y="10"
                                        width="58"
                                        height="24"
                                        rx="6"
                                        fill="#0F3D5E"
                                    />

                                    <path
                                        d="M85 91h20l12-23 14 45 14-22h30"
                                        fill="none"
                                        stroke="#147D8C"
                                        strokeWidth="4"
                                        strokeLinejoin="round"
                                    />

                                    <path
                                        d="M88 136h82m-82 18h82m-82 18h48"
                                        stroke="#CBD5E1"
                                        strokeWidth="5"
                                        strokeLinecap="round"
                                    />

                                    <circle
                                        cx="190"
                                        cy="180"
                                        r="27"
                                        fill="#10B981"
                                    />

                                    <path
                                        d="M177 180l9 9 17-19"
                                        fill="none"
                                        stroke="#0F172A"
                                        strokeWidth="4"
                                        strokeLinecap="round"
                                    />

                                </svg>

                            </div>

                        </section>


                        {/* Existing Features Section */}

                        <section aria-labelledby="feature-heading">

                            <h2 id="feature-heading">
                                {t.features}
                            </h2>

                            <div className="features">

                                {[
                                    ['scan', 'scan', 'scanText'],
                                    ['check', 'verify', 'verifyText'],
                                    ['food', 'meals', 'mealsText']
                                ].map(([icon, title, body]) => (

                                    <article
                                        className="card"
                                        key={title}
                                    >

                                        <Icon kind={icon} />

                                        <h3>{t[title]}</h3>

                                        <p>{t[body]}</p>

                                    </article>

                                ))}

                            </div>

                        </section>


                        {/* Development Status */}

                        <section className="card dev">

                            <h2>{t.stage}</h2>

                            <p>{t.report}</p>

                            <button
                                className="secondary"
                                onClick={check}
                                disabled={status === 'checking'}
                            >
                                {t.check}
                            </button>

                            <p role="status">
                                {t[status]}
                            </p>

                        </section>

                    </>

                )}


                {/* Registration Page */}

                {page === 'register' && (

                    <Register
                        lang={lang}
                        onSuccess={registrationSuccess}
                        onHome={goHome}
                        onLogin={goLogin}
                    />

                )}


                {/* Email Verification Page */}

                {page === 'verify-email' && registration && (

                    <VerifyEmail
                        lang={lang}
                        registration={registration}
                        onVerified={emailVerified}
                        onHome={goHome}
                        onLogin={goLogin}
                    />

                )}


                {/* Login Page */}

                {page === 'login' && (

                    <Login
                        lang={lang}
                        onHome={goHome}
                        onRegister={goRegister}
                        onRequires2FA={openTwoFactor}
                        onAuthenticated={() => finishLogin('login')}
                    />

                )}


                {/* Login 2FA Verification Page */}

                {page === 'verify-2fa' && loginCredentials && (

                    <Verify2FA
                        lang={lang}
                        credentials={loginCredentials}
                        onLogin={goLogin}
                        onAuthenticated={() => finishLogin('verify-2fa')}
                    />

                )}


                {/* Authenticated Dashboard */}

                {page === 'dashboard' && user && sessionNotice !== 'unavailable' && (

                   <Dashboard
                    lang={lang}
                    user={user}
                    onHome={goHome}
                    onProfile={goProfile}
                    onLogout={handleLogout}
                    onUploadReport={goUploadReport}
                    onReports={import.meta.env.DEV ? () => openReports() : undefined}
                    onMeals={import.meta.env.DEV ? () => navigate('meals') : undefined}
                    logoutBusy={logoutBusy}
                />

                )}

                {/* User Profile Page */}

                {import.meta.env.DEV && page === 'dashboard' && user && sessionNotice !== 'unavailable' && (
                    <ClinicalPanel key={user.user_id} lang={lang} logoutBusy={logoutBusy} />
                )}

                {import.meta.env.DEV && page === 'meals' && user && sessionNotice !== 'unavailable' && (
                    <MealExplorer key={user.user_id} lang={lang} logoutBusy={logoutBusy}
                        onBack={() => navigate('dashboard')}
                        onExpired={() => {
                            if (isCurrentPage('meals') && !logoutRef.current) clearSession('expired');
                        }}
                    />
                )}

                {page === 'reports' && user && sessionNotice !== 'unavailable' && (
                    <Reports key={user.user_id} lang={lang} start={reportStart}
                        logoutBusy={logoutBusy} onBack={() => navigate('dashboard')}
                        onUpload={goUploadReport}
                        onExpired={() => {
                            if (isCurrentPage('reports') && !logoutRef.current) clearSession('expired');
                        }}
                    />
                )}

                {/* Medical Report Upload Page */}

                {page === 'upload-report' &&
                    user &&
                    sessionNotice !== 'unavailable' && (

                        <UploadReport
                            onUploaded={import.meta.env.DEV ? openReports : undefined}
                            key={user.user_id}
                            lang={lang}
                            logoutBusy={logoutBusy}
                            onBack={() => {
                                if (!logoutRef.current) {
                                    navigate('dashboard');
                                }
                            }}
                            onLogin={() => {
                                if (
                                    isCurrentPage('upload-report') &&
                                    !logoutRef.current
                                ) {
                                    clearSession('expired');
                                }
                            }}
                        />

                )}

                {page === 'profile' && user && sessionNotice !== 'unavailable' && (

                    <Profile
                        lang={lang}
                        onBack={() => navigate('dashboard')}
                        onSaved={profileSaved}
                        onLogin={() => {
                            if (isCurrentPage('profile')) {
                                goLogin();
                            }
                        }}
                    />

                )}

            </main>


            {/* Shared Footer */}

            <footer className="container">

                {t.footer}

            </footer>

        </>

    );
}


createRoot(
    document.getElementById('root')
).render(<App />);

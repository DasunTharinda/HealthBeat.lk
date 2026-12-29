import { mealText } from '../meals/explorer.mjs';
import { words } from '../review/history.mjs';
import React from 'react';
import { loginMessages } from '../loginMessages.js';
import { languages } from '../messages.js';
import { sessionMessages } from '../sessionMessages.js';
import { reportMessages } from '../reportMessages.js';

function DashboardIcon({ kind }) {
    const paths = {
        scan: 'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M3 12h18',
        reports: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6M8 13h8M8 17h8',
        food: 'M5 3v7m4-7v7M3 3v5a4 4 0 0 0 8 0V3M7 12v9M20 3c-4 3-5 8-2 10h2m0-10v18',
        profile: 'M20 21v-2a7 7 0 0 0-7-7h-2a7 7 0 0 0-7 7v2M16 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
        shield: 'M12 2l9 4v6c0 5-4 8-9 10-5-2-9-5-9-10V6z M8 12l3 3 5-6'
    };
    return (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"
            strokeLinejoin="round" aria-hidden="true">
            <path d={paths[kind]} />
        </svg>
    );
}

export default function Dashboard({
    lang,
    user,
    onHome,
    onProfile,
    onLogout,
    onUploadReport,
    onReports,
    onMeals,
    logoutBusy
}) {
    const t = loginMessages[lang];
    const st = sessionMessages[lang] || sessionMessages.en;
    if (!user) return null;
    const emailVerified = Number(user.is_email_verified) === 1;
    const twoFactorEnabled = Number(user.is_2fa_enabled) === 1;
    const features = [
        { icon: 'scan', title: t.scanReport, description: t.scanDescription },
        { icon: 'reports', title: t.myReports, description: onReports ? words(lang).note : t.reportsDescription },
        { icon: 'food', title: t.mealPlans, description: onMeals ? mealText(lang).intro : t.mealsDescription }
    ];
    return (
        <section className="hb-dashboard">
            <div className="dashboard-heading">
                <p className="eyebrow">{t.dashboard}</p>
                <h1>{t.welcome}, {user.full_name}!</h1>
                <p>{t.dashboardSubtitle}</p>
            </div>
            <div className="dashboard-grid">
                {features.map(feature => (
                    <article className="dashboard-card" key={feature.icon}>
                        <div className="dashboard-icon"><DashboardIcon kind={feature.icon} /></div>
                        <h2>{feature.title}</h2>
                        <p>{feature.description}</p>
                        {feature.icon === 'scan' ? (
    <button
        type="button"
        className="primary"
        onClick={onUploadReport}
        disabled={logoutBusy}
    >
        {(reportMessages[lang] || reportMessages.en).upload}
    </button>
) : feature.icon === 'food' && onMeals ? (
    <button type="button" className="primary" onClick={onMeals} disabled={logoutBusy}>
        {mealText(lang).open}
    </button>
) : feature.icon === 'reports' && onReports ? (
    <button type="button" className="primary" onClick={onReports} disabled={logoutBusy}>
        {words(lang).open}
    </button>
) : (
    <span className="dashboard-pending">
        {t.comingSoon}
    </span>
)}
                    </article>
                ))}
            </div>
            <div className="dashboard-info-grid">
                <article className="dashboard-card">
                    <div className="dashboard-card-title">
                        <DashboardIcon kind="profile" /><h2>{t.accountDetails}</h2>
                    </div>
                    <dl className="dashboard-details">
                        <div><dt>{t.fullName}</dt><dd>{user.full_name}</dd></div>
                        <div><dt>{t.accountType}</dt><dd>{t[user.role] || user.role}</dd></div>
                        <div><dt>{t.preferredLanguage}</dt><dd>{languages[user.preferred_lang] || '—'}</dd></div>
                    </dl>
                </article>
                <article className="dashboard-card">
                    <div className="dashboard-card-title">
                        <DashboardIcon kind="shield" /><h2>{t.security}</h2>
                    </div>
                    <dl className="dashboard-details">
                        <div><dt>{t.emailStatus}</dt>
                            <dd className={emailVerified ? 'dashboard-good' : 'dashboard-warning'}>
                                {emailVerified ? t.verifiedStatus : t.unverifiedStatus}
                            </dd>
                        </div>
                        <div><dt>{t.twoFactorStatus}</dt>
                            <dd className={twoFactorEnabled ? 'dashboard-good' : 'dashboard-warning'}>
                                {twoFactorEnabled ? t.enabled : t.disabled}
                            </dd>
                        </div>
                    </dl>
                </article>
            </div>
            <div className="actions">
                <button type="button" className="primary" onClick={onProfile} disabled={logoutBusy}>{t.profile}</button>
                <button type="button" className="secondary" onClick={onHome} disabled={logoutBusy}>← {t.backHome}</button>
                <button type="button" className="session-logout" onClick={onLogout} disabled={logoutBusy}>
                    {logoutBusy ? st.loggingOut : st.logout}
                </button>
            </div>
        </section>
    );
}

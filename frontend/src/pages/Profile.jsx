import React, { useEffect, useState } from 'react';

import {
    getProfile,
    updateProfile,
    request2FAChange,
    confirm2FAChange
} from '../api/authApi.js';

import {
    profileMessages,
    getProfileError
} from '../profileMessages.js';

import { loginMessages } from '../loginMessages.js';


export default function Profile({
    lang,
    onBack,
    onSaved,
    onLogin
}) {

    const t = profileMessages[lang];

    const [user, setUser] = useState(null);

    const [loading, setLoading] = useState(true);
    const [reload, setReload] = useState(0);
    const [busy, setBusy] = useState(false);

    const [profileError, setProfileError] = useState('');
    const [securityError, setSecurityError] = useState('');
    const [notice, setNotice] = useState('');

    const [form, setForm] = useState({
        full_name: '',
        dob: '',
        gender: 'Other',
        preferred_lang: 'en'
    });

    const [stage, setStage] = useState('idle');
    const [password, setPassword] = useState('');
    const [otp, setOtp] = useState('');

    const twoFactorEnabled =
        Number(user?.is_2fa_enabled) === 1;


    // Load current user profile

    useEffect(() => {

        let active = true;

        async function load() {

            setLoading(true);
            setProfileError('');

            try {

                const data = await getProfile();

                if (!data.user) {
                    throw new Error('Invalid profile response');
                }

                if (!active) return;

                setUser(data.user);

                setForm({
                    full_name: data.user.full_name || '',
                    dob: data.user.dob || '',
                    gender: data.user.gender,
                    preferred_lang: data.user.preferred_lang
                });

            } catch (error) {

                if (!active) return;

                if (error.status === 401) {
                    onLogin();
                    return;
                }

                setProfileError(getProfileError(error));

            } finally {

                if (active) setLoading(false);

            }

        }

        load();

        return () => {
            active = false;
        };

    }, [reload]);


    // Update form inputs

    function changeField(event) {

        const { name, value } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: value
        }));

        setNotice('');
        setProfileError('');
    }


    // Update personal information

    async function handleSave(event) {

        event.preventDefault();

        if (busy || stage !== 'idle') return;

        setBusy(true);
        setProfileError('');
        setNotice('');

        try {

            const data = await updateProfile({
                ...form,
                full_name: form.full_name.trim(),
                dob: form.dob || null
            });

            if (!data.user) {
                throw new Error('Invalid profile response');
            }

            setUser(data.user);

            setForm({
                full_name: data.user.full_name,
                dob: data.user.dob || '',
                gender: data.user.gender,
                preferred_lang: data.user.preferred_lang
            });

            onSaved(data.user);

            setNotice('saved');

        } catch (error) {

            if (error.status === 401) {
                onLogin();
                return;
            }

            setProfileError(getProfileError(error));

        } finally {

            setBusy(false);

        }
    }


    // Handle security errors

    function handleSecurityError(error) {

        if (
            error.status === 401 &&
            error.message !== 'Incorrect password'
        ) {

            setPassword('');
            setOtp('');

            onLogin();

            return;
        }

        setSecurityError(getProfileError(error));
    }


    // Request settings OTP

    async function handleRequest(event) {

        event?.preventDefault();

        if (busy) return;

        setSecurityError('');

        if (
            password.length < 15 ||
            new TextEncoder().encode(password).length > 72
        ) {

            setSecurityError('invalid');
            return;

        }

        setBusy(true);

        try {

            const data = await request2FAChange({

                enabled: !twoFactorEnabled,

                password

            });

            if (data.requiresOTP !== true) {
                throw new Error('Invalid settings response');
            }

            setOtp('');

            setStage('verify');

        } catch (error) {

            handleSecurityError(error);

        } finally {

            setBusy(false);

        }
    }


    // Confirm settings OTP

    async function handleConfirm(event) {

        event.preventDefault();

        if (busy) return;

        setSecurityError('');

        if (!/^[0-9]{6}$/.test(otp)) {

            setSecurityError('invalid');
            return;

        }

        setBusy(true);

        try {

            const data = await confirm2FAChange({

                enabled: !twoFactorEnabled,

                password,

                otp

            });

            if (data.requiresLogin !== true) {
                throw new Error('Invalid confirmation response');
            }

            setPassword('');
            setOtp('');
            setStage('idle');

            // Backend has invalidated previous sessions.
            // Return to Login Page.

            onLogin();

        } catch (error) {

            handleSecurityError(error);

        } finally {

            setBusy(false);

        }
    }


    // Cancel security operation

    function cancelSecurity() {

        setStage('idle');
        setPassword('');
        setOtp('');
        setSecurityError('');
    }


    // Loading state

    if (loading) {

        return (
            <section className="auth-shell">
                <p role="status">{t.loading}</p>
            </section>
        );
    }


    // Profile loading failure

    if (!user) {

        return (
            <section className="auth-shell">

                <div className="auth-card">

                    <p className="auth-error" role="alert">
                        {t[profileError] || t.error}
                    </p>

                    <button
                        type="button"
                        className="auth-primary"
                        onClick={() => setReload(v => v + 1)}
                    >
                        {t.retry}
                    </button>

                    <button
                        type="button"
                        className="auth-link"
                        onClick={onBack}
                    >
                        {t.back}
                    </button>

                </div>

            </section>
        );
    }


    return (

        <section className="hb-profile">

            <button
                type="button"
                className="auth-link auth-back"
                onClick={onBack}
                disabled={busy}
            >
                ← {t.back}
            </button>

            <h1>{t.title}</h1>


            <div className="profile-layout">


                {/* Personal information */}

                <article className="dashboard-card">

                    <div className="profile-avatar" aria-hidden="true">

                        <svg
                            width="36"
                            height="36"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                        >
                            <circle cx="12" cy="7" r="4" />
                            <path d="M4 22v-3a8 8 0 0 1 16 0v3" />
                        </svg>

                    </div>

                    <h2>{user.full_name}</h2>

                    <p>
                        {loginMessages[lang][user.role] || user.role}
                    </p>

                    <h2 className="profile-section-title">
                        {t.personal}
                    </h2>


                    <form
                        className="auth-form"
                        onSubmit={handleSave}
                    >

                        <fieldset disabled={busy || stage !== 'idle'}>

                            <label className="auth-field">

                                <span>{t.name}</span>

                                <input
                                    name="full_name"
                                    value={form.full_name}
                                    onChange={changeField}
                                    minLength={2}
                                    maxLength={100}
                                    autoComplete="name"
                                    required
                                />

                            </label>


                            <label className="auth-field">

                                <span>{t.email}</span>

                                <input
                                    type="email"
                                    value={user.email}
                                    readOnly
                                />

                            </label>


                            <label className="auth-field">

                                <span>{t.dob}</span>

                                <input
                                    type="date"
                                    name="dob"
                                    value={form.dob}
                                    onChange={changeField}
                                    max={new Date().toISOString().slice(0, 10)}
                                />

                            </label>


                            <label className="auth-field">

                                <span>{t.gender}</span>

                                <select
                                    name="gender"
                                    value={form.gender}
                                    onChange={changeField}
                                    required
                                >

                                    <option value="Male">
                                        {t.male}
                                    </option>

                                    <option value="Female">
                                        {t.female}
                                    </option>

                                    <option value="Other">
                                        {t.other}
                                    </option>

                                </select>

                            </label>


                            <label className="auth-field">

                                <span>{t.language}</span>

                                <select
                                    name="preferred_lang"
                                    value={form.preferred_lang}
                                    onChange={changeField}
                                    required
                                >

                                    <option value="en">English</option>

                                    <option value="si">සිංහල</option>

                                    <option value="ta">தமிழ்</option>

                                </select>

                            </label>


                            {notice && (
                                <div className="auth-notice" role="status">
                                    {t[notice]}
                                </div>
                            )}


                            {profileError && (
                                <div className="auth-error" role="alert">
                                    {t[profileError]}
                                </div>
                            )}


                            <button
                                className="auth-primary"
                                type="submit"
                            >
                                {busy ? t.saving : t.save}
                            </button>

                        </fieldset>

                    </form>

                </article>


                {/* Account security */}

                <article className="dashboard-card">

                    <h2>{t.security}</h2>

                    <h3>{t.twoFactor}</h3>

                    <span className={
                        twoFactorEnabled
                            ? 'profile-enabled'
                            : 'profile-disabled'
                    }>
                        {twoFactorEnabled
                            ? t.enabled
                            : t.disabled}
                    </span>

                    <p>{t.securityInfo}</p>


                    {stage === 'idle' && (

                        <button
                            type="button"
                            className="auth-secondary"
                            disabled={busy}
                            onClick={() => {
                                setSecurityError('');
                                setStage('password');
                            }}
                        >
                            {twoFactorEnabled
                                ? t.disable
                                : t.enable}
                        </button>

                    )}


                    {stage !== 'idle' && (

                        <form
                            className="auth-form profile-security-form"
                            onSubmit={
                                stage === 'verify'
                                    ? handleConfirm
                                    : handleRequest
                            }
                        >

                            <label className="auth-field">

                                <span>{t.password}</span>

                                <input
                                    type="password"
                                    value={password}
                                    onChange={event => {
                                        setPassword(event.target.value);
                                        setSecurityError('');
                                    }}
                                    autoComplete="current-password"
                                    disabled={busy || stage === 'verify'}
                                    required
                                />

                            </label>


                            {stage === 'verify' && (

                                <>

                                    <div
                                        className="auth-notice"
                                        role="status"
                                    >
                                        {t.sent}
                                    </div>

                                    <label className="auth-field">

                                        <span>{t.otp}</span>

                                        <input
                                            className="auth-otp"
                                            type="text"
                                            inputMode="numeric"
                                            autoComplete="one-time-code"
                                            maxLength={6}
                                            value={otp}
                                            placeholder="000000"
                                            disabled={busy}
                                            onChange={event => {
                                                setOtp(
                                                    event.target.value
                                                        .replace(/[^0-9]/g, '')
                                                        .slice(0, 6)
                                                );
                                                setSecurityError('');
                                            }}
                                            required
                                        />

                                        <small>{t.hint}</small>

                                    </label>

                                </>

                            )}


                            <p className="profile-warning">
                                {t.reLogin}
                            </p>


                            {securityError && (

                                <div
                                    className="auth-error"
                                    role="alert"
                                >
                                    {t[securityError]}
                                </div>

                            )}


                            <button
                                className="auth-primary"
                                type="submit"
                                disabled={
                                    busy ||
                                    !password ||
                                    (stage === 'verify' && otp.length !== 6)
                                }
                            >
                                {busy
                                    ? t.loading
                                    : stage === 'verify'
                                        ? t.confirm
                                        : t.send}
                            </button>


                            {stage === 'verify' && (

                                <button
                                    type="button"
                                    className="auth-secondary"
                                    disabled={busy}
                                    onClick={handleRequest}
                                >
                                    {t.resend}
                                </button>

                            )}


                            <button
                                type="button"
                                className="auth-link"
                                disabled={busy}
                                onClick={cancelSecurity}
                            >
                                {t.cancel}
                            </button>

                        </form>

                    )}

                </article>

            </div>

        </section>
    );
}
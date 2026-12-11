import React, { useState } from 'react';

import { loginUser } from '../api/authApi.js';

import {
    loginMessages,
    getLoginError
} from '../loginMessages.js';

export default function Login({
    lang,
    onHome,
    onRegister,
    onRequires2FA,
    onAuthenticated
}) {

    const t = loginMessages[lang];

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    async function handleSubmit(event) {

        event.preventDefault();

        if (loading) return;

        setError('');

        const cleanEmail = email.trim().toLowerCase();

        // Validate email

        if (
            cleanEmail.length > 100 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
        ) {
            setError('invalidEmail');
            return;
        }

        // Validate password

        if (
            password.length < 15 ||
            new TextEncoder().encode(password).length > 72
        ) {
            setError('invalidLogin');
            return;
        }

        setLoading(true);

        try {

            const data = await loginUser({
                email: cleanEmail,
                password
            });

            // Account with 2FA enabled

            if (data.requires2FA === true) {

                onRequires2FA({
                    email: cleanEmail,
                    password
                });

                setPassword('');

                return;
            }

            // Normal login

            if (!data.user) {
                throw new Error('Invalid login response');
            }

            await onAuthenticated();

            setPassword('');

        } catch (err) {

            setError(getLoginError(err));

        } finally {

            setLoading(false);

        }
    }

    return (

        <section className="auth-shell">

            <div className="auth-card auth-verify">

                <button
                    type="button"
                    className="auth-link auth-back"
                    onClick={onHome}
                    disabled={loading}
                >
                    ← {t.backHome}
                </button>

                <div className="auth-heading">

                    <div className="auth-symbol" aria-hidden="true">

                        <svg
                            width="30"
                            height="30"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M10 17l5-5-5-5M15 12H3" />
                            <path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" />
                        </svg>

                    </div>

                    <h1>{t.loginTitle}</h1>

                    <p>{t.loginSubtitle}</p>

                </div>

                <form
                    className="auth-form"
                    onSubmit={handleSubmit}
                    noValidate
                >

                    <fieldset disabled={loading}>

                        <label className="auth-field">

                            <span>{t.email}</span>

                            <input
                                type="email"
                                value={email}
                                onChange={event => {
                                    setEmail(event.target.value);
                                    setError('');
                                }}
                                placeholder="name@example.com"
                                autoComplete="username"
                                maxLength={100}
                                required
                            />

                        </label>

                        <div className="auth-field">

                            <label htmlFor="login-password">
                                {t.password}
                            </label>

                            <div className="auth-password">

                                <input
                                    id="login-password"
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={event => {
                                        setPassword(event.target.value);
                                        setError('');
                                    }}
                                    autoComplete="current-password"
                                    required
                                />

                                <button
                                    type="button"
                                    className="auth-toggle"
                                    aria-controls="login-password"
                                    aria-pressed={showPassword}
                                    onClick={() => {
                                        setShowPassword(previous => !previous);
                                    }}
                                >
                                    {showPassword ? t.hide : t.show}
                                </button>

                            </div>

                        </div>

                        {error && (

                            <div
                                className="auth-error"
                                role="alert"
                            >
                                {t[error] || t.error}
                            </div>

                        )}

                        <button
                            type="submit"
                            className="auth-primary"
                            disabled={loading}
                        >
                            {loading ? t.loggingIn : t.login}
                        </button>

                    </fieldset>

                </form>

                <div className="auth-bottom">

                    <span>{t.noAccount}</span>

                    <button
                        type="button"
                        className="auth-link"
                        onClick={onRegister}
                        disabled={loading}
                    >
                        {t.createAccount}
                    </button>

                </div>

            </div>

        </section>
    );
}
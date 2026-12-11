import React, { useState } from 'react';

import { registerUser } from '../api/authApi.js';

import {
    authMessages,
    getAuthError
} from '../authMessages.js';

import { languages } from '../messages.js';

export default function Register({
    lang,
    onSuccess,
    onHome,
    onLogin
}) {
    const t = authMessages[lang];

    const [form, setForm] = useState({
        full_name: '',
        email: '',
        dob: '',
        gender: '',
        password: '',
        confirmPassword: '',
        preferred_lang: lang
    });

    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const today = new Date().toISOString().slice(0, 10);

    function handleChange(event) {
        const { name, value } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: value
        }));

        setError('');
    }

    function validate() {
        const name = form.full_name.trim();
        const email = form.email.trim();

        if (name.length < 2 || name.length > 100) {
            return 'invalidName';
        }

        if (
            email.length > 100 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ) {
            return 'invalidEmail';
        }

        if (!['Male', 'Female', 'Other'].includes(form.gender)) {
            return 'invalidGender';
        }

        if (form.dob && form.dob > today) {
            return 'invalidDob';
        }

        if (
            form.password.length < 15 ||
            new TextEncoder().encode(form.password).length > 72
        ) {
            return 'invalidPassword';
        }

        if (form.password !== form.confirmPassword) {
            return 'passwordMismatch';
        }

        if (!['en', 'si', 'ta'].includes(form.preferred_lang)) {
            return 'invalidLanguage';
        }

        return '';
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (loading) return;

        const validationError = validate();

        if (validationError) {
            setError(validationError);
            return;
        }

        setLoading(true);
        setError('');

        const data = {
            full_name: form.full_name.trim(),
            email: form.email.trim().toLowerCase(),
            dob: form.dob || null,
            gender: form.gender,
            password: form.password,
            preferred_lang: form.preferred_lang
        };

        try {
            await registerUser(data);

            onSuccess({
                email: data.email,
                password: data.password,
                mailIssue: false
            });

        } catch (err) {

            if (err.status === 503) {
                onSuccess({
                    email: data.email,
                    password: data.password,
                    mailIssue: true
                });
            } else {
                setError(getAuthError(err));
            }

        } finally {
            setLoading(false);
        }
    }

    return (
        <section className="auth-shell">

            <div className="auth-card">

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
                        >
                            <circle cx="9" cy="7" r="4" />
                            <path d="M2 21v-2a7 7 0 0 1 14 0v2" />
                            <path d="M19 8v8M15 12h8" />
                        </svg>
                    </div>

                    <h1>{t.registerTitle}</h1>
                    <p>{t.registerSubtitle}</p>

                </div>

                <form
                    className="auth-form"
                    onSubmit={handleSubmit}
                    noValidate
                >

                    <fieldset disabled={loading}>

                        <label className="auth-field">
                            <span>{t.fullName}</span>

                            <input
                                type="text"
                                name="full_name"
                                value={form.full_name}
                                onChange={handleChange}
                                autoComplete="name"
                                maxLength={100}
                                required
                            />
                        </label>

                        <label className="auth-field">
                            <span>{t.email}</span>

                            <input
                                type="email"
                                name="email"
                                value={form.email}
                                onChange={handleChange}
                                autoComplete="email"
                                placeholder="name@example.com"
                                maxLength={100}
                                required
                            />
                        </label>

                        <div className="auth-grid">

                            <label className="auth-field">
                                <span>
                                    {t.dob} ({t.optional})
                                </span>

                                <input
                                    type="date"
                                    name="dob"
                                    value={form.dob}
                                    onChange={handleChange}
                                    autoComplete="bday"
                                    max={today}
                                />
                            </label>

                            <label className="auth-field">
                                <span>{t.gender}</span>

                                <select
                                    name="gender"
                                    value={form.gender}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="">
                                        {t.selectGender}
                                    </option>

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

                        </div>

                        <div className="auth-field">

                            <label htmlFor="register-password">
                                {t.password}
                            </label>

                            <div className="auth-password">

                                <input
                                    id="register-password"
                                    type={showPassword ? 'text' : 'password'}
                                    name="password"
                                    value={form.password}
                                    onChange={handleChange}
                                    autoComplete="new-password"
                                    minLength={15}
                                    aria-describedby="password-hint"
                                    required
                                />

                                <button
                                    type="button"
                                    className="auth-toggle"
                                    aria-controls="register-password confirm-password"
                                    aria-pressed={showPassword}
                                    onClick={() => setShowPassword(!showPassword)}
                                >
                                    {showPassword ? t.hide : t.show}
                                </button>

                            </div>

                            <small id="password-hint">
                                {t.passwordHint}
                            </small>

                        </div>

                        <label className="auth-field">
                            <span>{t.confirmPassword}</span>

                            <input
                                id="confirm-password"
                                type={showPassword ? 'text' : 'password'}
                                name="confirmPassword"
                                value={form.confirmPassword}
                                onChange={handleChange}
                                autoComplete="new-password"
                                required
                            />
                        </label>

                        <label className="auth-field">
                            <span>{t.preferredLanguage}</span>

                            <select
                                name="preferred_lang"
                                value={form.preferred_lang}
                                onChange={handleChange}
                                required
                            >
                                {Object.entries(languages).map(
                                    ([code, name]) => (
                                        <option key={code} value={code}>
                                            {name}
                                        </option>
                                    )
                                )}
                            </select>
                        </label>

                        {error && (
                            <div className="auth-error" role="alert">
                                {t[error]}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="auth-primary"
                            disabled={loading}
                        >
                            {loading ? t.creating : t.createAccount}
                        </button>

                    </fieldset>

                </form>

                <div className="auth-bottom">

                    <span>{t.alreadyAccount}</span>

                    <button
                        type="button"
                        className="auth-link"
                        disabled={loading}
                        onClick={onLogin}
                    >
                        {t.login}
                    </button>

                </div>

            </div>

        </section>
    );
}
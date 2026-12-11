import React, { useState } from 'react';

import {
    verifyEmail,
    resendOTP
} from '../api/authApi.js';

import {
    authMessages,
    getAuthError
} from '../authMessages.js';

export default function VerifyEmail({
    lang,
    registration,
    onVerified,
    onHome,
    onLogin
}) {
    const t = authMessages[lang];

    const [otp, setOtp] = useState('');
    const [error, setError] = useState('');
    const [notice, setNotice] = useState(
        registration.mailIssue ? 'mailIssue' : ''
    );

    const [busy, setBusy] = useState('');
    const [success, setSuccess] = useState(false);

    async function handleVerify(event) {
        event.preventDefault();

        if (busy || success) return;

        setError('');
        setNotice('');

        if (!/^[0-9]{6}$/.test(otp)) {
            setError('invalidOTP');
            return;
        }

        setBusy('verify');

        try {
            await verifyEmail({
                email: registration.email,
                password: registration.password,
                otp
            });

            setOtp('');
            setSuccess(true);
            onVerified();

        } catch (err) {
            setError(getAuthError(err));

        } finally {
            setBusy('');
        }
    }

    async function handleResend() {
        if (busy || success) return;

        setBusy('resend');
        setError('');
        setNotice('');
        setOtp('');

        try {
            await resendOTP({
                email: registration.email,
                password: registration.password
            });

            setNotice('resent');

        } catch (err) {
            setError(getAuthError(err));

        } finally {
            setBusy('');
        }
    }

    return (
        <section className="auth-shell">

            <div className="auth-card auth-verify">

                <button
                    type="button"
                    className="auth-link auth-back"
                    onClick={onHome}
                    disabled={Boolean(busy)}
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
                            <rect
                                x="3"
                                y="5"
                                width="18"
                                height="14"
                                rx="2"
                            />
                            <path d="m3 6 9 7 9-7" />
                        </svg>

                    </div>

                    <h1>{t.verifyTitle}</h1>

                    {!success && (
                        <>
                            <p>{t.verifySubtitle}</p>

                            <strong className="auth-email">
                                {registration.email}
                            </strong>
                        </>
                    )}

                </div>

                {success ? (

                    <>
                        <div className="auth-success" role="status">
                            {t.verified}
                        </div>

                        <button
                            type="button"
                            className="auth-primary"
                            onClick={onLogin}
                        >
                            {t.continueLogin}
                        </button>
                    </>

                ) : (

                    <form
                        className="auth-form"
                        onSubmit={handleVerify}
                        noValidate
                    >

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
                                disabled={Boolean(busy)}
                                onChange={event => {
                                    setOtp(
                                        event.target.value
                                            .replace(/[^0-9]/g, '')
                                            .slice(0, 6)
                                    );

                                    setError('');
                                }}
                                aria-describedby="otp-hint"
                                required
                            />

                            <small id="otp-hint">
                                {t.otpHint}
                            </small>

                        </label>

                        {notice && (
                            <div className="auth-notice" role="status">
                                {t[notice]}
                            </div>
                        )}

                        {error && (
                            <div className="auth-error" role="alert">
                                {t[error]}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="auth-primary"
                            disabled={Boolean(busy) || otp.length !== 6}
                        >
                            {busy === 'verify'
                                ? t.verifying
                                : t.verify}
                        </button>

                        <button
                            type="button"
                            className="auth-secondary"
                            disabled={Boolean(busy)}
                            onClick={handleResend}
                        >
                            {busy === 'resend'
                                ? t.resending
                                : t.resend}
                        </button>

                    </form>

                )}

            </div>

        </section>
    );
}

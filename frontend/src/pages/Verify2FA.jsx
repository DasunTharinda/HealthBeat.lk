import React, { useState } from 'react';

import {
    loginUser,
    verifyTwoFactor
} from '../api/authApi.js';

import {
    loginMessages,
    getLoginError
} from '../loginMessages.js';

export default function Verify2FA({
    lang,
    credentials,
    onAuthenticated,
    onLogin
}) {

    const t = loginMessages[lang];

    const [otp, setOtp] = useState('');
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [busy, setBusy] = useState('');

    // Verify Login OTP

    async function handleVerify(event) {

        event.preventDefault();

        if (busy) return;

        setError('');
        setNotice('');

        if (!/^[0-9]{6}$/.test(otp)) {

            setError('invalidOTP');

            return;
        }

        setBusy('verify');

        try {

            const data = await verifyTwoFactor({

                email: credentials.email,

                password: credentials.password,

                otp

            });

            if (!data.user) {
                throw new Error('Invalid verification response');
            }

            setOtp('');

            await onAuthenticated();

        } catch (err) {

            setError(getLoginError(err));

        } finally {

            setBusy('');

        }
    }

    // Request a new Login OTP

    async function handleResend() {

        if (busy) return;

        setBusy('resend');

        setError('');
        setNotice('');

        try {

            const data = await loginUser({

                email: credentials.email,

                password: credentials.password

            });

            if (data.requires2FA === true) {

                setOtp('');

                setNotice('loginOTPResent');

            } else if (data.user) {

                await onAuthenticated();

            } else {

                throw new Error('Invalid login response');

            }

        } catch (err) {

            setError(getLoginError(err));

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
                    onClick={onLogin}
                    disabled={Boolean(busy)}
                >
                    ← {t.backLogin}
                </button>

                <div className="auth-heading">

                    <div className="auth-symbol" aria-hidden="true">

                        <svg
                            width="32"
                            height="32"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M12 2l9 4v6c0 5-4 8-9 10-5-2-9-5-9-10V6z" />
                            <path d="m8 12 3 3 5-6" />
                        </svg>

                    </div>

                    <h1>{t.twoFactorTitle}</h1>

                    <p>{t.twoFactorSubtitle}</p>

                    <strong className="auth-email">
                        {credentials.email}
                    </strong>

                </div>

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
                            placeholder="000000"
                            value={otp}
                            maxLength={6}
                            disabled={Boolean(busy)}
                            onChange={event => {

                                setOtp(
                                    event.target.value
                                        .replace(/[^0-9]/g, '')
                                        .slice(0, 6)
                                );

                                setError('');

                            }}
                            aria-describedby="login-otp-hint"
                            required
                        />

                        <small id="login-otp-hint">
                            {t.otpHint}
                        </small>

                    </label>

                    {notice && (

                        <div
                            className="auth-notice"
                            role="status"
                        >
                            {t[notice]}
                        </div>

                    )}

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
                        disabled={Boolean(busy) || otp.length !== 6}
                    >
                        {busy === 'verify'
                            ? t.verifying
                            : t.verifyLogin}
                    </button>

                    <button
                        type="button"
                        className="auth-secondary"
                        onClick={handleResend}
                        disabled={Boolean(busy)}
                    >
                        {busy === 'resend'
                            ? t.resending
                            : t.resend}
                    </button>

                </form>

            </div>

        </section>
    );
}
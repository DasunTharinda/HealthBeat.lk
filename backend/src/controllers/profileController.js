import pool from '../config/database.js';

import { verifyPassword } from '../utils/password.js';

import { verifyToken } from '../utils/jwt.js';

import {
    generateOTP,
    hashOTP,
    getOTPExpiry,
    verifyOTP
} from '../utils/otp.js';

import {
    sendSettingsOTPEmail
} from '../utils/mailer.js';

const MAX_ATTEMPTS = 5;

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/'
};

// Database transaction helper

async function transaction(callback) {

    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const result = await callback(connection);

        await connection.commit();

        return result;

    } catch (error) {

        await connection.rollback();

        throw error;

    } finally {

        connection.release();
    }
}

// Validate settings request

function validDetails(enabled, password) {

    return (
        typeof enabled === 'boolean' &&
        typeof password === 'string' &&
        password.length >= 15 &&
        Buffer.byteLength(password, 'utf8') <= 72
    );
}

// Verify the current session

function getSession(req) {

    try {
        return verifyToken(
            req.cookies?.healthbeat_token
        );
    } catch {
        return null;
    }
}

// Lock and retrieve current user

async function getUser(connection, userId) {

    const [rows] = await connection.execute(
        `SELECT user_id, email, password_hash,
                preferred_lang, is_email_verified,
                is_2fa_enabled, auth_version,
                settings_otp_hash,
                settings_otp_expires_at,
                settings_otp_attempts,
                settings_otp_target
         FROM users
         WHERE user_id = ?
         FOR UPDATE`,
        [userId]
    );

    return rows[0];
}

// Check current session against database

function validSession(user, session) {

    return (
        user &&
        session &&
        user.is_email_verified &&
        session.sub === String(user.user_id) &&
        session.ver === user.auth_version &&
        session.twoFactor ===
            Boolean(user.is_2fa_enabled)
    );
}

// Request a 2FA settings change

export async function request2FAChange(req, res) {

    res.set('Cache-Control', 'no-store');

    try {

        const { enabled, password } = req.body || {};

        if (!validDetails(enabled, password)) {
            return res.status(400).json({
                message: 'Invalid settings details'
            });
        }

        const session = getSession(req);

        const result = await transaction(
            async (connection) => {

                const user = await getUser(
                    connection,
                    req.user.user_id
                );

                if (!validSession(user, session)) {
                    return {
                        status: 401,
                        message: 'Please log in again'
                    };
                }

                if (!(await verifyPassword(
                    password,
                    user.password_hash
                ))) {
                    return {
                        status: 401,
                        message: 'Incorrect password'
                    };
                }

                if (Boolean(user.is_2fa_enabled) === enabled) {
                    return {
                        status: 400,
                        message: '2FA setting is already in this state'
                    };
                }

                if (user.settings_otp_expires_at) {

                    const expiry = new Date(
                        user.settings_otp_expires_at
                    ).getTime();

                    if (Date.now() < expiry - 240000) {
                        return {
                            status: 429,
                            message: 'Wait before requesting another OTP'
                        };
                    }
                }

                const otp = generateOTP();

                const target = Number(enabled);

                const purpose =
                    `settings:${user.auth_version}:${target}`;

                const otpHash = hashOTP(
                    otp,
                    user.email,
                    purpose
                );

                await connection.execute(
                    `UPDATE users
                     SET settings_otp_hash = ?,
                         settings_otp_expires_at = ?,
                         settings_otp_attempts = 0,
                         settings_otp_target = ?
                     WHERE user_id = ?`,
                    [
                        otpHash,
                        getOTPExpiry(),
                        target,
                        user.user_id
                    ]
                );

                return {
                    status: 202,
                    otp,
                    email: user.email,
                    lang: user.preferred_lang
                };
            }
        );

        if (result.status !== 202) {
            return res.status(result.status).json({
                message: result.message
            });
        }

        try {

            await sendSettingsOTPEmail(
                result.email,
                result.otp,
                enabled,
                result.lang
            );

        } catch (error) {

            console.error(
                'Settings email error:',
                error.code || 'MAIL_ERROR'
            );

            return res.status(503).json({
                message: 'Unable to send settings OTP'
            });
        }

        return res.status(202).json({
            message: 'Settings OTP sent successfully',
            requiresOTP: true
        });

    } catch (error) {

        console.error(
            'Settings request error:',
            error.code || 'INTERNAL_ERROR'
        );

        return res.status(500).json({
            message: 'Unable to request settings change'
        });
    }
}

// Confirm a 2FA settings change

export async function confirm2FAChange(req, res) {

    res.set('Cache-Control', 'no-store');

    try {

        const {
            enabled,
            password,
            otp
        } = req.body || {};

        if (
            !validDetails(enabled, password) ||
            typeof otp !== 'string' ||
            !/^\d{6}$/.test(otp)
        ) {
            return res.status(400).json({
                message: 'Invalid verification details'
            });
        }

        const session = getSession(req);

        const result = await transaction(
            async (connection) => {

                const user = await getUser(
                    connection,
                    req.user.user_id
                );

                if (!validSession(user, session)) {
                    return {
                        status: 401,
                        message: 'Please log in again'
                    };
                }

                if (!(await verifyPassword(
                    password,
                    user.password_hash
                ))) {
                    return {
                        status: 401,
                        message: 'Incorrect password'
                    };
                }

                if (
                    !user.settings_otp_hash ||
                    !user.settings_otp_expires_at ||
                    Date.now() >= new Date(
                        user.settings_otp_expires_at
                    ).getTime()
                ) {
                    return {
                        status: 400,
                        message: 'Settings OTP expired or unavailable'
                    };
                }

                if (
                    user.settings_otp_attempts >= MAX_ATTEMPTS
                ) {
                    return {
                        status: 429,
                        message: 'OTP attempt limit reached'
                    };
                }

                const target = Number(enabled);

                const purpose =
                    `settings:${user.auth_version}:${target}`;

                const valid =
                    user.settings_otp_target === target &&
                    verifyOTP(
                        otp,
                        user.settings_otp_hash,
                        user.settings_otp_expires_at,
                        user.email,
                        purpose
                    );

                if (!valid) {

                    await connection.execute(
                        `UPDATE users
                         SET settings_otp_attempts =
                             settings_otp_attempts + 1
                         WHERE user_id = ?`,
                        [user.user_id]
                    );

                    return {
                        status: 400,
                        message: 'Incorrect settings OTP'
                    };
                }

                // Update security settings
                // Invalidate previous sessions
                // Clear all pending OTPs

                await connection.execute(
                    `UPDATE users
                     SET is_2fa_enabled = ?,
                         auth_version = auth_version + 1,
                         settings_otp_hash = NULL,
                         settings_otp_expires_at = NULL,
                         settings_otp_attempts = 0,
                         settings_otp_target = NULL,
                         otp_code = NULL,
                         otp_expires_at = NULL,
                         otp_attempts = 0
                     WHERE user_id = ?`,
                    [
                        target,
                        user.user_id
                    ]
                );

                return {
                    status: 200,
                    message: enabled
                        ? '2FA enabled successfully'
                        : '2FA disabled successfully'
                };
            }
        );

        if (result.status !== 200) {
            return res.status(result.status).json({
                message: result.message
            });
        }

        res.clearCookie(
            'healthbeat_token',
            cookieOptions
        );

        return res.status(200).json({
            message: result.message,
            is_2fa_enabled: enabled,
            requiresLogin: true
        });

    } catch (error) {

        console.error(
            'Settings confirmation error:',
            error.code || 'INTERNAL_ERROR'
        );

        return res.status(500).json({
            message: 'Unable to update 2FA settings'
        });
    }
}
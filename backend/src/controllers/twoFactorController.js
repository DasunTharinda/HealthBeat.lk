import validator from 'validator';

import pool from '../config/database.js';

import { verifyPassword } from '../utils/password.js';

import {
    generateOTP,
    hashOTP,
    getOTPExpiry,
    verifyOTP
} from '../utils/otp.js';

import { sendOTPEmail } from '../utils/mailer.js';

import { generateToken } from '../utils/jwt.js';

const MAX_ATTEMPTS = 5;

// Cookie configuration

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

// Generate and send login OTP

export async function beginTwoFactorLogin(user, res) {

    res.set('Cache-Control', 'no-store');

    res.clearCookie('healthbeat_token', cookieOptions);

    const result = await transaction(
        async (connection) => {

            const [rows] = await connection.execute(
                `SELECT user_id, email, password_hash,
                        preferred_lang, is_email_verified,
                        is_2fa_enabled, auth_version,
                        otp_expires_at
                 FROM users
                 WHERE user_id = ?
                 FOR UPDATE`,
                [user.user_id]
            );

            const current = rows[0];

            if (
                !current ||
                !current.is_email_verified ||
                !current.is_2fa_enabled ||
                current.auth_version !== user.auth_version ||
                current.password_hash !== user.password_hash
            ) {
                return {
                    status: 401,
                    message: 'Please log in again'
                };
            }

            // Resend cooldown: 60 seconds

            if (current.otp_expires_at) {

                const expiry =
                    new Date(current.otp_expires_at).getTime();

                if (Date.now() < expiry - 240000) {

                    return {
                        status: 429,
                        message: 'Wait before requesting another OTP'
                    };
                }
            }

            const otp = generateOTP();

            const purpose =
                `login:${current.auth_version}`;

            const otpHash = hashOTP(
                otp,
                current.email,
                purpose
            );

            await connection.execute(
                `UPDATE users
                 SET otp_code = ?,
                     otp_expires_at = ?,
                     otp_attempts = 0
                 WHERE user_id = ?`,
                [
                    otpHash,
                    getOTPExpiry(),
                    current.user_id
                ]
            );

            return {
                status: 202,
                otp,
                email: current.email,
                lang: current.preferred_lang
            };
        }
    );

    if (result.status !== 202) {

        return res.status(result.status).json({
            message: result.message
        });
    }

    try {

        await sendOTPEmail(
            result.email,
            result.otp,
            'login',
            result.lang
        );

    } catch (error) {

        console.error(
            '2FA email error:',
            error.code || 'MAIL_ERROR'
        );

        return res.status(503).json({
            message: 'Unable to send login OTP'
        });
    }

    return res.status(202).json({
        message: 'Login OTP sent successfully',
        requires2FA: true
    });
}

// Verify login OTP

export async function verifyTwoFactor(req, res) {

    res.set('Cache-Control', 'no-store');

    try {

        const {
            email,
            password,
            otp
        } = req.body || {};

        // Validate request

        if (
            typeof email !== 'string' ||
            email.trim().length > 100 ||
            !validator.isEmail(email.trim()) ||
            typeof password !== 'string' ||
            password.length < 15 ||
            Buffer.byteLength(password, 'utf8') > 72 ||
            typeof otp !== 'string' ||
            !/^\d{6}$/.test(otp)
        ) {

            return res.status(400).json({
                message: 'Invalid verification details'
            });
        }

        const cleanEmail =
            email.trim().toLowerCase();

        const result = await transaction(
            async (connection) => {

                const [rows] = await connection.execute(
                    `SELECT user_id, full_name, email,
                            password_hash, role,
                            preferred_lang, is_email_verified,
                            is_2fa_enabled, auth_version,
                            otp_code, otp_expires_at,
                            otp_attempts
                     FROM users
                     WHERE email = ?
                     FOR UPDATE`,
                    [cleanEmail]
                );

                const user = rows[0];

                if (
                    !user ||
                    !user.is_email_verified ||
                    !user.is_2fa_enabled ||
                    !(await verifyPassword(
                        password,
                        user.password_hash
                    ))
                ) {

                    return {
                        status: 401,
                        message: 'Verification unavailable'
                    };
                }

                // Check OTP expiration

                if (
                    !user.otp_expires_at ||
                    Date.now() >=
                    new Date(user.otp_expires_at).getTime()
                ) {

                    return {
                        status: 400,
                        message: 'OTP expired or unavailable'
                    };
                }

                // Check maximum attempts

                if (user.otp_attempts >= MAX_ATTEMPTS) {

                    return {
                        status: 429,
                        message: 'OTP attempt limit reached'
                    };
                }

                const purpose =
                    `login:${user.auth_version}`;

                const valid = verifyOTP(
                    otp,
                    user.otp_code,
                    user.otp_expires_at,
                    user.email,
                    purpose
                );

                if (!valid) {

                    await connection.execute(
                        `UPDATE users
                         SET otp_attempts = otp_attempts + 1
                         WHERE user_id = ?`,
                        [user.user_id]
                    );

                    return {
                        status: 400,
                        message: 'Incorrect login OTP'
                    };
                }

                // Remove used OTP

                await connection.execute(
                    `UPDATE users
                     SET otp_code = NULL,
                         otp_expires_at = NULL,
                         otp_attempts = 0
                     WHERE user_id = ?`,
                    [user.user_id]
                );

                return {
                    status: 200,
                    user
                };
            }
        );

        if (result.status !== 200) {

            return res.status(result.status).json({
                message: result.message
            });
        }

        const user = result.user;

        // Generate JWT after successful 2FA

        const token = generateToken(user, true);

        res.cookie('healthbeat_token', token, {
            ...cookieOptions,
            maxAge: 15 * 60 * 1000
        });

        return res.status(200).json({

            message: '2FA login successful',

            user: {
                user_id: user.user_id,
                full_name: user.full_name,
                email: user.email,
                role: user.role,
                preferred_lang: user.preferred_lang,
                is_2fa_enabled: true
            }

        });

    } catch (error) {

        console.error(
            '2FA verification error:',
            error.code || 'INTERNAL_ERROR'
        );

        return res.status(500).json({
            message: '2FA verification failed'
        });
    }
}
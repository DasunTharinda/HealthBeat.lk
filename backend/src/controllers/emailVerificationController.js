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

const MAX_ATTEMPTS = 5;

// Validate email and password

function getCredentials(body = {}) {

    const { email, password } = body || {};

    if (
        typeof email !== 'string' ||
        email.trim().length > 100 ||
        !validator.isEmail(email.trim()) ||
        typeof password !== 'string' ||
        password.length < 15 ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        return null;
    }

    return {
        email: email.trim().toLowerCase(),
        password
    };
}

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

// Verify email OTP

export async function verifyEmail(req, res) {

    try {

        const credentials = getCredentials(req.body);

        const otp = req.body?.otp;

        if (
            !credentials ||
            typeof otp !== 'string' ||
            !/^\d{6}$/.test(otp)
        ) {
            return res.status(400).json({
                message: 'Invalid verification details'
            });
        }

        const result = await transaction(
            async (connection) => {

                const [rows] = await connection.execute(
                    `SELECT user_id, email, password_hash,
                            is_email_verified, otp_code,
                            otp_expires_at, otp_attempts
                     FROM users
                     WHERE email = ?
                     FOR UPDATE`,
                    [credentials.email]
                );

                const user = rows[0];

                if (
                    !user ||
                    user.is_email_verified ||
                    !(await verifyPassword(
                        credentials.password,
                        user.password_hash
                    ))
                ) {
                    return {
                        status: 400,
                        message: 'Verification unavailable'
                    };
                }

                if (
                    !user.otp_expires_at ||
                    Date.now() >=
                    new Date(user.otp_expires_at).getTime()
                ) {
                    return {
                        status: 400,
                        message: 'OTP expired. Request a new code.'
                    };
                }

                if (user.otp_attempts >= MAX_ATTEMPTS) {

                    return {
                        status: 429,
                        message: 'Attempt limit reached. Request a new code.'
                    };
                }

                const valid = verifyOTP(
                    otp,
                    user.otp_code,
                    user.otp_expires_at,
                    user.email,
                    'registration'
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
                        message: 'Incorrect verification code'
                    };
                }

                await connection.execute(
                    `UPDATE users
                     SET is_email_verified = 1,
                         otp_code = NULL,
                         otp_expires_at = NULL,
                         otp_attempts = 0
                     WHERE user_id = ?`,
                    [user.user_id]
                );

                return {
                    status: 200,
                    message: 'Email verified successfully'
                };

            }
        );

        return res.status(result.status).json({
            message: result.message
        });

    } catch (error) {

        console.error(
            'Email verification error:',
            error.code || 'INTERNAL_ERROR'
        );

        return res.status(500).json({
            message: 'Email verification failed'
        });
    }
}

// Resend registration OTP

export async function resendOTP(req, res) {

    try {

        const credentials = getCredentials(req.body);

        if (!credentials) {

            return res.status(400).json({
                message: 'Invalid verification details'
            });
        }

        const result = await transaction(
            async (connection) => {

                const [rows] = await connection.execute(
                    `SELECT user_id, email, password_hash,
                            preferred_lang, is_email_verified,
                            otp_expires_at
                     FROM users
                     WHERE email = ?
                     FOR UPDATE`,
                    [credentials.email]
                );

                const user = rows[0];

                if (
                    !user ||
                    user.is_email_verified ||
                    !(await verifyPassword(
                        credentials.password,
                        user.password_hash
                    ))
                ) {
                    return {
                        status: 400,
                        message: 'Verification unavailable'
                    };
                }

                // Allow resend after 60 seconds

                if (user.otp_expires_at) {

                    const expiry =
                        new Date(user.otp_expires_at).getTime();

                    const nextAllowedTime =
                        expiry - (4 * 60 * 1000);

                    if (Date.now() < nextAllowedTime) {

                        return {
                            status: 429,
                            message: 'Wait before requesting another OTP'
                        };
                    }
                }

                const otp = generateOTP();

                const otpHash = hashOTP(
                    otp,
                    user.email,
                    'registration'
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
                        user.user_id
                    ]
                );

                return {
                    status: 200,
                    message: 'New OTP sent successfully',
                    otp,
                    email: user.email,
                    lang: user.preferred_lang
                };

            }
        );

        if (result.status !== 200) {

            return res.status(result.status).json({
                message: result.message
            });
        }

        try {

            await sendOTPEmail(
                result.email,
                result.otp,
                'registration',
                result.lang
            );

        } catch (error) {

            console.error(
                'Resend email failed:',
                error.code || 'MAIL_ERROR'
            );

            return res.status(503).json({
                message: 'Email delivery failed. Try again later.'
            });
        }

        return res.status(200).json({
            message: result.message
        });

    } catch (error) {

        console.error(
            'Resend OTP error:',
            error.code || 'INTERNAL_ERROR'
        );

        return res.status(500).json({
            message: 'Unable to resend OTP'
        });
    }
}
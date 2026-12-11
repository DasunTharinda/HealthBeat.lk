import validator from 'validator';

import pool from '../config/database.js';

import { hashPassword } from '../utils/password.js';

import {
    generateOTP,
    hashOTP,
    getOTPExpiry
} from '../utils/otp.js';

import { sendOTPEmail } from '../utils/mailer.js';

export async function registerUser(req, res) {

    try {

        const {
            full_name,
            email,
            password,
            dob = null,
            gender,
            preferred_lang = 'en'
        } = req.body || {};

        // 1. Validate full name

        if (
            typeof full_name !== 'string' ||
            full_name.trim().length < 2 ||
            full_name.trim().length > 100
        ) {
            return res.status(400).json({
                message: 'Invalid full name'
            });
        }

        // 2. Validate email

        if (
            typeof email !== 'string' ||
            email.trim().length > 100 ||
            !validator.isEmail(email.trim())
        ) {
            return res.status(400).json({
                message: 'Invalid email address'
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        // 3. Validate password

        if (
            typeof password !== 'string' ||
            password.length < 15 ||
            Buffer.byteLength(password, 'utf8') > 72
        ) {
            return res.status(400).json({
                message: 'Invalid password length'
            });
        }

        // 4. Validate gender

        if (!['Male', 'Female', 'Other'].includes(gender)) {
            return res.status(400).json({
                message: 'Invalid gender'
            });
        }

        // 5. Validate preferred language

        if (!['en', 'si', 'ta'].includes(preferred_lang)) {
            return res.status(400).json({
                message: 'Invalid preferred language'
            });
        }

        // 6. Validate date of birth

        if (dob !== null) {

            if (
                typeof dob !== 'string' ||
                !validator.isDate(dob, {
                    format: 'YYYY-MM-DD',
                    strictMode: true
                }) ||
                dob > new Date().toISOString().slice(0, 10)
            ) {
                return res.status(400).json({
                    message: 'Invalid date of birth'
                });
            }
        }

        // 7. Hash password

        const passwordHash = await hashPassword(password);

        // 8. Generate OTP

        const otp = generateOTP();

        const otpHash = hashOTP(
            otp,
            cleanEmail,
            'registration'
        );

        const otpExpiry = getOTPExpiry();

        // 9. Save new user

        const sql = `
            INSERT INTO users (
                full_name,
                email,
                password_hash,
                dob,
                gender,
                preferred_lang,
                role,
                is_email_verified,
                is_2fa_enabled,
                otp_code,
                otp_expires_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const response = {
            message: 'If registration is available, a verification code will be sent.'
        };

        try {

            await pool.execute(sql, [
                full_name.trim(),
                cleanEmail,
                passwordHash,
                dob,
                gender,
                preferred_lang,
                'patient',
                0,
                0,
                otpHash,
                otpExpiry
            ]);

        } catch (error) {

            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(202).json(response);
            }

            throw error;
        }

        // 10. Send OTP email

        try {

            await sendOTPEmail(
                cleanEmail,
                otp,
                'registration',
                preferred_lang
            );

        } catch (error) {

            console.error(
                'Registration email failed:',
                error.code || 'MAIL_ERROR'
            );

            return res.status(503).json({
                message: 'Email service temporarily unavailable'
            });
        }

        // 11. Return response

        return res.status(202).json(response);

    } catch (error) {

        console.error(
            'Registration error:',
            error.code || 'INTERNAL_ERROR'
        );

        return res.status(500).json({
            message: 'Registration failed'
        });
    }
}
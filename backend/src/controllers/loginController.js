import validator from 'validator';
import { randomBytes } from 'node:crypto';
import { beginTwoFactorLogin } from './twoFactorController.js';

import pool from '../config/database.js';

import {
    hashPassword,
    verifyPassword
} from '../utils/password.js';

import { generateToken } from '../utils/jwt.js';

const dummyHash = await hashPassword(
    randomBytes(24).toString('hex')
);

export async function loginUser(req, res) {

    res.set('Cache-Control', 'no-store');

    try {

        const { email, password } = req.body || {};

        // 1. Validate login details

        if (
            typeof email !== 'string' ||
            email.trim().length > 100 ||
            !validator.isEmail(email.trim()) ||
            typeof password !== 'string' ||
            password.length < 15 ||
            Buffer.byteLength(password, 'utf8') > 72
        ) {
            return res.status(400).json({
                message: 'Invalid login details'
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        // 2. Find user

            const [rows] = await pool.execute(
        `SELECT user_id, full_name, email,
                password_hash, role, preferred_lang,
                is_email_verified, is_2fa_enabled,
                auth_version
        FROM users
        WHERE email = ?
        LIMIT 1`,
        [cleanEmail]
    );

        const user = rows[0];

        // 3. Verify password

        const validPassword = await verifyPassword(
            password,
            user ? user.password_hash : dummyHash
        );

        if (!user || !validPassword) {

            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        // 4. Check email verification

        if (!user.is_email_verified) {

            return res.status(403).json({
                message: 'Please verify your email first'
            });
        }

        // 5. Check 2FA status

            if (user.is_2fa_enabled) {

        return await beginTwoFactorLogin(user, res);

       }
        // 6. Generate JWT token

        const token = generateToken(user);

        // 7. Store token in HttpOnly cookie

        res.cookie('healthbeat_token', token, {

            httpOnly: true,

            secure:
                process.env.NODE_ENV === 'production',

            sameSite: 'strict',

            maxAge: 15 * 60 * 1000,

            path: '/'

        });

        // 8. Login response

        return res.status(200).json({

            message: 'Login successful',

            user: {
                user_id: user.user_id,
                full_name: user.full_name,
                email: user.email,
                role: user.role,
                preferred_lang: user.preferred_lang
            }

        });

    } catch (error) {

        console.error(
            'Login error:',
            error.code || 'INTERNAL_ERROR'
        );

        return res.status(500).json({
            message: 'Login failed'
        });

    }
}

export function getCurrentUser(req, res) {

    res.set('Cache-Control', 'no-store');

    return res.status(200).json({
        user: req.user
    });
}
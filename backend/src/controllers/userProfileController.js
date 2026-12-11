import validator from 'validator';

import pool from '../config/database.js';

// Retrieve safe profile information

async function findProfile(userId) {

    const [rows] = await pool.execute(
        `SELECT
            user_id,
            full_name,
            email,
            DATE_FORMAT(dob, '%Y-%m-%d') AS dob,
            gender,
            preferred_lang,
            role,
            is_email_verified,
            is_2fa_enabled
         FROM users
         WHERE user_id = ?
         LIMIT 1`,
        [userId]
    );

    return rows[0];
}


// GET: Retrieve current user's profile

export async function getProfile(req, res) {

    res.set('Cache-Control', 'no-store');

    try {

        const user = await findProfile(
            req.user.user_id
        );

        if (!user) {

            return res.status(404).json({
                message: 'Profile not found'
            });

        }

        return res.status(200).json({
            user
        });

    } catch (error) {

        console.error(
            'Get profile error:',
            error.code || 'INTERNAL_ERROR'
        );

        return res.status(500).json({
            message: 'Unable to load profile'
        });

    }
}


// PATCH: Update current user's profile

export async function updateProfile(req, res) {

    res.set('Cache-Control', 'no-store');

    try {

        const {
            full_name,
            dob = null,
            gender,
            preferred_lang
        } = req.body || {};


        // Validate full name

        if (
            typeof full_name !== 'string' ||
            full_name.trim().length < 2 ||
            full_name.trim().length > 100
        ) {

            return res.status(400).json({
                message: 'Invalid full name'
            });

        }


        // Validate gender

        if (
            !['Male', 'Female', 'Other'].includes(gender)
        ) {

            return res.status(400).json({
                message: 'Invalid gender'
            });

        }


        // Validate preferred language

        if (
            !['en', 'si', 'ta'].includes(preferred_lang)
        ) {

            return res.status(400).json({
                message: 'Invalid preferred language'
            });

        }


        // Validate date of birth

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


        // Update only permitted profile fields

        await pool.execute(
            `UPDATE users
             SET full_name = ?,
                 dob = ?,
                 gender = ?,
                 preferred_lang = ?
             WHERE user_id = ?`,
            [
                full_name.trim(),
                dob,
                gender,
                preferred_lang,
                req.user.user_id
            ]
        );


        // Retrieve updated profile

        const user = await findProfile(
            req.user.user_id
        );

        if (!user) {

            return res.status(404).json({
                message: 'Profile not found'
            });

        }

        return res.status(200).json({
            message: 'Profile updated successfully',
            user
        });

    } catch (error) {

        console.error(
            'Update profile error:',
            error.code || 'INTERNAL_ERROR'
        );

        return res.status(500).json({
            message: 'Unable to update profile'
        });

    }
}
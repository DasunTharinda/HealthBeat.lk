import pool from '../config/database.js';

// Revoke all sessions for the authenticated account.
export async function logoutUser(req, res) {
    res.set('Cache-Control', 'no-store');
    try {
        await pool.execute(
            `UPDATE users
             SET auth_version = auth_version + 1
             WHERE user_id = ? AND auth_version = ?`,
            [req.user.user_id, req.authVersion]
        );
        res.clearCookie('healthbeat_token', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            path: '/'
        });
        return res.status(200).json({ message: 'Logout successful' });
    } catch (error) {
        console.error('Logout error:', error.code || 'INTERNAL_ERROR');
        return res.status(500).json({ message: 'Logout failed' });
    }
}

// Expose expiry (not the JWT) so the UI can enforce its deadline.
export function getSession(req, res) {
    res.set('Cache-Control', 'no-store');
    return res.status(200).json({
        user: req.user,
        expiresAt: req.authExpiresAt
    });
}

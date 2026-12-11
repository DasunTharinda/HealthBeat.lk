import pool from '../config/database.js';
import { verifyToken } from '../utils/jwt.js';

export async function requireAuth(req, res, next) {
    res.set('Cache-Control', 'no-store');
    const token = req.cookies?.healthbeat_token;
    if (!token) {
        return res.status(401).json({ message: 'Authentication required' });
    }
    let decoded;
    try {
        decoded = verifyToken(token);
        if (
            typeof decoded.sub !== 'string' ||
            !/^[1-9]\d*$/.test(decoded.sub) ||
            !Number.isInteger(decoded.ver) ||
            !Number.isInteger(decoded.exp) ||
            typeof decoded.twoFactor !== 'boolean'
        ) {
            throw new Error('Invalid token');
        }
    } catch {
        return res.status(401).json({ message: 'Invalid or expired session' });
    }
    try {
        const [rows] = await pool.execute(
            `SELECT user_id, full_name, email, role, preferred_lang,
                    is_email_verified, is_2fa_enabled, auth_version
             FROM users WHERE user_id = ? LIMIT 1`,
            [decoded.sub]
        );
        const user = rows[0];
        if (!user || !user.is_email_verified ||
            decoded.ver !== user.auth_version ||
            decoded.twoFactor !== Boolean(user.is_2fa_enabled) ||
            Date.now() >= decoded.exp * 1000) {
            return res.status(401).json({ message: 'Authentication required' });
        }
        const { auth_version, ...safeUser } = user;
        req.user = safeUser;
        req.authVersion = decoded.ver;
        req.authExpiresAt = decoded.exp * 1000;
        next();
    } catch (error) {
        console.error('Authentication error:', error.code || 'INTERNAL_ERROR');
        return res.status(500).json({ message: 'Authentication failed' });
    }
}

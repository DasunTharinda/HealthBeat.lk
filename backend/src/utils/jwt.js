import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET;

if (!SECRET || !/^[a-f0-9]{64}$/i.test(SECRET)) {
    throw new Error('JWT_SECRET is missing or invalid');
}

const ISSUER = 'HealthBeat.lk';
const AUDIENCE = 'HealthBeat-users';

export function generateToken(
    user,
    twoFactorVerified = false
) {

    return jwt.sign(
        {
            ver: user.auth_version,
            twoFactor: twoFactorVerified
        },
        SECRET,
        {
            algorithm: 'HS256',
            subject: String(user.user_id),
            issuer: ISSUER,
            audience: AUDIENCE,
            expiresIn: '15m'
        }
    );
}

export function verifyToken(token) {

    return jwt.verify(
        token,
        SECRET,
        {
            algorithms: ['HS256'],
            issuer: ISSUER,
            audience: AUDIENCE,
            maxAge: '15m'
        }
    );
}
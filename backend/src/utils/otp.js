import crypto from 'node:crypto';

const OTP_EXPIRY_MINUTES = 5;

export function generateOTP() {
    return crypto.randomInt(0, 1000000)
        .toString()
        .padStart(6, '0');
}

export function hashOTP(otp, email, purpose) {
    const secret = process.env.OTP_SECRET;

    if (!secret || secret.length < 64) {
        throw new Error('OTP_SECRET is missing or invalid');
    }

    return crypto
        .createHmac('sha256', secret)
        .update(JSON.stringify([email, purpose, otp]))
        .digest('hex');
}

export function getOTPExpiry() {
    return new Date(
        Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000
    );
}

export function verifyOTP(
    otp, storedHash, expiresAt, email, purpose
) {
    if (typeof otp !== 'string' ||
        !/^\d{6}$/.test(otp)) {
        return false;
    }

    if (!expiresAt ||
        !Number.isFinite(new Date(expiresAt).getTime()) ||
        Date.now() >= new Date(expiresAt).getTime()) {
        return false;
    }

    if (typeof storedHash !== 'string' ||
        !/^[a-f0-9]{64}$/.test(storedHash)) {
        return false;
    }

    const receivedHash = hashOTP(otp, email, purpose);

    return crypto.timingSafeEqual(
        Buffer.from(receivedHash, 'hex'),
        Buffer.from(storedHash, 'hex')
    );
}
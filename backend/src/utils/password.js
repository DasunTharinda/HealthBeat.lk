import bcrypt from 'bcrypt';

const SALT_ROUNDS = 12;

export async function hashPassword(password) {

    if (
        typeof password !== 'string' ||
        password.length < 15 ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        throw new Error('Invalid password length');
    }

    return await bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password, hashedPassword) {

    if (
        typeof password !== 'string' ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        return false;
    }

    return await bcrypt.compare(password, hashedPassword);
}
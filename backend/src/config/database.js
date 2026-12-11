import mysql from 'mysql2/promise';

const {
    DB_HOST = '127.0.0.1',
    DB_PORT = '3306',
    DB_USER,
    DB_PASSWORD,
    DB_NAME = 'healthbeat'
} = process.env;

if (!DB_USER || !DB_PASSWORD) {
    throw new Error(
        'Database credentials are missing in .env'
    );
}

const pool = mysql.createPool({
    host: DB_HOST,
    port: Number(DB_PORT),
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,

    waitForConnections: true,
    connectionLimit: 5,
    connectTimeout: 4000,

    charset: 'utf8mb4',
    timezone: 'Z',

    allowPublicKeyRetrieval:
        process.env.NODE_ENV !== 'production' &&
        DB_HOST === '127.0.0.1' &&
        process.env.DB_ALLOW_LOCAL_PUBLIC_KEY_RETRIEVAL === 'true'
});

export default pool;
import nodemailer from 'nodemailer';

const {
    SMTP_HOST,
    SMTP_PORT = '465',
    SMTP_SECURE = 'true',
    SMTP_USER,
    SMTP_PASS,
    MAIL_FROM_NAME = 'HealthBeat.lk'
} = process.env;

if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    throw new Error(
        'Email configuration is missing in .env'
    );
}

const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: SMTP_SECURE === 'true',
    requireTLS: true,

    auth: {
        user: SMTP_USER,
        pass: SMTP_PASS
    },

    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000
});

export async function verifyEmailConnection() {
    return await transporter.verify();
}

export async function sendOTPEmail(
    email,
    otp,
    purpose = 'registration',
    lang = 'en'
) {
    if (
        typeof otp !== 'string' ||
        !/^\d{6}$/.test(otp)
    ) {
        throw new Error('Invalid OTP format');
    }

    if (!['registration', 'login'].includes(purpose)) {
        throw new Error('Invalid OTP purpose');
    }

    const messages = {
        en: {
            subject: 'HealthBeat.lk Verification Code',
            heading: 'Your verification code',
            expiry: 'This code is valid for 5 minutes.',
            warning: 'Do not share this code with anyone.',
            ignore: 'If you did not request this code, ignore this email.'
        },

        si: {
            subject: 'HealthBeat.lk තහවුරු කිරීමේ කේතය',
            heading: 'ඔබගේ තහවුරු කිරීමේ කේතය',
            expiry: 'මෙම කේතය මිනිත්තු 5ක් සඳහා වලංගු වේ.',
            warning: 'මෙම කේතය කිසිවෙකු සමඟ බෙදා නොගන්න.',
            ignore: 'ඔබ මෙම කේතය ඉල්ලා නොසිටියේ නම් මෙම විද්‍යුත් තැපෑල නොසලකා හරින්න.'
        },

        ta: {
            subject: 'HealthBeat.lk சரிபார்ப்புக் குறியீடு',
            heading: 'உங்கள் சரிபார்ப்புக் குறியீடு',
            expiry: 'இந்தக் குறியீடு 5 நிமிடங்களுக்கு செல்லுபடியாகும்.',
            warning: 'இந்தக் குறியீட்டை யாருடனும் பகிர வேண்டாம்.',
            ignore: 'இந்தக் குறியீட்டை நீங்கள் கோரவில்லை என்றால் இந்த மின்னஞ்சலைப் புறக்கணிக்கவும்.'
        }
    };

    const t = messages[lang] || messages.en;

    const html = `
        <div style="
            max-width:480px;
            margin:auto;
            font-family:Arial,sans-serif;
            background:#F8FAFC;
            border-radius:12px;
            overflow:hidden;
        ">

            <div style="
                background:#0F3D5E;
                color:white;
                padding:24px;
                text-align:center;
            ">
                <h2>HealthBeat.lk</h2>
            </div>

            <div style="
                background:white;
                padding:30px;
                text-align:center;
            ">

                <h2 style="color:#0F3D5E;">
                    ${t.heading}
                </h2>

                <div style="
                    background:#E6F4F6;
                    color:#147D8C;
                    font-size:32px;
                    font-weight:bold;
                    letter-spacing:8px;
                    padding:20px;
                    border-radius:8px;
                ">
                    ${otp}
                </div>

                <p>${t.expiry}</p>

                <p style="color:#92400E;">
                    ${t.warning}
                </p>

                <p style="color:#64748B;font-size:13px;">
                    ${t.ignore}
                </p>

            </div>

        </div>
    `;

    return await transporter.sendMail({
        from: {
            name: MAIL_FROM_NAME,
            address: SMTP_USER
        },
        to: email,
        subject: t.subject,
        text: `${t.heading}: ${otp}\n${t.expiry}\n${t.warning}\n${t.ignore}`,
        html: html    });

}
export async function sendSettingsOTPEmail(
    email,
    otp,
    enabled,
    lang = 'en'
) {

    const messages = {
        en: {
            subject: 'HealthBeat.lk Security Confirmation',
            action: enabled ? 'Enable 2FA' : 'Disable 2FA',
            code: 'Your verification code',
            expiry: 'This code is valid for 5 minutes.',
            warning: 'Do not share this code with anyone.',
            ignore: 'If you did not request this change, ignore this email.'
        },

        si: {
            subject: 'HealthBeat.lk ආරක්ෂක තහවුරු කිරීම',
            action: enabled
                ? '2FA සක්‍රීය කිරීම'
                : '2FA අක්‍රීය කිරීම',
            code: 'ඔබගේ තහවුරු කිරීමේ කේතය',
            expiry: 'මෙම කේතය මිනිත්තු 5ක් සඳහා වලංගු වේ.',
            warning: 'මෙම කේතය කිසිවෙකු සමඟ බෙදා නොගන්න.',
            ignore: 'ඔබ මෙම වෙනස ඉල්ලා නොමැති නම් මෙම ඊමේල් පණිවිඩය නොසලකා හරින්න.'
        },

        ta: {
            subject: 'HealthBeat.lk பாதுகாப்பு உறுதிப்படுத்தல்',
            action: enabled
                ? '2FA ஐ இயக்குதல்'
                : '2FA ஐ முடக்குதல்',
            code: 'உங்கள் சரிபார்ப்புக் குறியீடு',
            expiry: 'இந்தக் குறியீடு 5 நிமிடங்களுக்கு செல்லுபடியாகும்.',
            warning: 'இந்தக் குறியீட்டை யாருடனும் பகிர வேண்டாம்.',
            ignore: 'இந்த மாற்றத்தை நீங்கள் கோரவில்லை என்றால் இந்த மின்னஞ்சலைப் புறக்கணிக்கவும்.'
        }
    };

    const t = messages[lang] || messages.en;

    return await transporter.sendMail({

        from: {
            name: MAIL_FROM_NAME,
            address: SMTP_USER
        },

        to: email,

        subject: t.subject,

        text: [
            t.action,
            `${t.code}: ${otp}`,
            t.expiry,
            t.warning,
            t.ignore
        ].join('\n\n')

    });
}
import { authMessages } from './authMessages.js';

export const loginMessages = {

    en: {
        ...authMessages.en,

        loginTitle: 'Welcome back',
        loginSubtitle: 'Log in to your HealthBeat.lk account',
        loggingIn: 'Logging in...',
        noAccount: "Don't have an account?",
        invalidLogin: 'Invalid email or password.',
        unverifiedEmail: 'Please verify your email first.',
        loginFailed: 'Unable to log in. Please try again.',

        twoFactorTitle: 'Two-factor authentication',
        twoFactorSubtitle: 'Enter the login verification code sent to your email.',
        verifyLogin: 'Verify and log in',
        backLogin: 'Back to login',
        incorrectLoginOTP: 'Incorrect login verification code.',
        loginOTPExpired: 'Your code has expired or is unavailable.',
        loginOTPResent: 'A new login verification code has been sent.',
        otpLimit: 'Attempt limit reached. Request a new code when allowed.',
        waitOTP: 'Please wait before requesting another code.',
        emailUnavailable: 'Unable to send OTP. Please try again later.',
        sessionExpired: 'Your session has expired. Please log in again.',

        dashboard: 'Dashboard',
        welcome: 'Welcome',
        dashboardSubtitle: 'Manage your health information in one place.',
        scanReport: 'Scan a report',
        scanDescription: 'Upload an FBC or FBS medical report.',
        myReports: 'My reports',
        reportsDescription: 'View your saved laboratory reports.',
        mealPlans: 'Meal plans',
        mealsDescription: 'Explore educational meal guidance.',
        profile: 'My profile',
        accountDetails: 'Account details',
        emailStatus: 'Email verification',
        twoFactorStatus: 'Two-factor authentication',
        enabled: 'Enabled',
        disabled: 'Disabled',
        verifiedStatus: 'Verified',
        unverifiedStatus: 'Not verified',
        comingSoon: 'Coming soon',
        security: 'Account security',
        accountType: 'Account type',
        patient: 'Patient',
        clinical_reviewer: 'Clinical reviewer',
        admin: 'Administrator'
    },

    si: {
        ...authMessages.si,

        loginTitle: 'නැවත සාදරයෙන් පිළිගනිමු',
        loginSubtitle: 'ඔබගේ HealthBeat.lk ගිණුමට පිවිසෙන්න',
        loggingIn: 'පිවිසෙමින්...',
        noAccount: 'ඔබට ගිණුමක් නොමැතිද?',
        invalidLogin: 'විද්‍යුත් තැපෑල හෝ මුරපදය වැරදියි.',
        unverifiedEmail: 'පළමුව ඔබගේ විද්‍යුත් තැපෑල තහවුරු කරන්න.',
        loginFailed: 'පිවිසීමට නොහැකි විය. නැවත උත්සාහ කරන්න.',

        twoFactorTitle: 'ද්වි-සාධක සත්‍යාපනය',
        twoFactorSubtitle: 'ඔබගේ විද්‍යුත් තැපෑලට එවූ පිවිසීමේ කේතය ඇතුළත් කරන්න.',
        verifyLogin: 'තහවුරු කර පිවිසෙන්න',
        backLogin: 'පිවිසුම් පිටුවට යන්න',
        incorrectLoginOTP: 'පිවිසීමේ තහවුරු කිරීමේ කේතය වැරදියි.',
        loginOTPExpired: 'කේතය කල් ඉකුත් වී ඇත හෝ ලබාගත නොහැක.',
        loginOTPResent: 'අලුත් පිවිසීමේ කේතයක් එවා ඇත.',
        otpLimit: 'උත්සාහ සීමාව අවසන්. හැකි විට අලුත් කේතයක් ඉල්ලන්න.',
        waitOTP: 'අලුත් කේතයක් ඉල්ලීමට පෙර රැඳී සිටින්න.',
        emailUnavailable: 'කේතය යැවීමට නොහැකි විය. පසුව උත්සාහ කරන්න.',
        sessionExpired: 'ඔබගේ පිවිසුම් සැසිය අවසන් වී ඇත. නැවත පිවිසෙන්න.',

        dashboard: 'ප්‍රධාන පුවරුව',
        welcome: 'සාදරයෙන් පිළිගනිමු',
        dashboardSubtitle: 'ඔබගේ සෞඛ්‍ය තොරතුරු එකම ස්ථානයක කළමනාකරණය කරන්න.',
        scanReport: 'වාර්තාවක් ස්කෑන් කරන්න',
        scanDescription: 'FBC හෝ FBS වෛද්‍ය වාර්තාවක් උඩුගත කරන්න.',
        myReports: 'මගේ වාර්තා',
        reportsDescription: 'සුරකින ලද පරීක්ෂණ වාර්තා බලන්න.',
        mealPlans: 'ආහාර සැලසුම්',
        mealsDescription: 'අධ්‍යාපනික ආහාර මාර්ගෝපදේශ බලන්න.',
        profile: 'මගේ පැතිකඩ',
        accountDetails: 'ගිණුම් විස්තර',
        emailStatus: 'විද්‍යුත් තැපෑල තහවුරු කිරීම',
        twoFactorStatus: 'ද්වි-සාධක සත්‍යාපනය',
        enabled: 'සක්‍රියයි',
        disabled: 'අක්‍රියයි',
        verifiedStatus: 'තහවුරු කර ඇත',
        unverifiedStatus: 'තහවුරු කර නැත',
        comingSoon: 'ඉදිරියේදී ලබාදේ',
        security: 'ගිණුමේ ආරක්ෂාව',
        accountType: 'ගිණුම් වර්ගය',
        patient: 'රෝගියා',
        clinical_reviewer: 'සායනික සමාලෝචක',
        admin: 'පරිපාලක'
    },

    ta: {
        ...authMessages.ta,

        loginTitle: 'மீண்டும் வரவேற்கிறோம்',
        loginSubtitle: 'உங்கள் HealthBeat.lk கணக்கில் உள்நுழையவும்',
        loggingIn: 'உள்நுழைகிறது...',
        noAccount: 'உங்களிடம் கணக்கு இல்லையா?',
        invalidLogin: 'மின்னஞ்சல் அல்லது கடவுச்சொல் தவறானது.',
        unverifiedEmail: 'முதலில் உங்கள் மின்னஞ்சலை உறுதிப்படுத்தவும்.',
        loginFailed: 'உள்நுழைய முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',

        twoFactorTitle: 'இரு காரணி அங்கீகாரம்',
        twoFactorSubtitle: 'உங்கள் மின்னஞ்சலுக்கு அனுப்பப்பட்ட உள்நுழைவுக் குறியீட்டை உள்ளிடவும்.',
        verifyLogin: 'சரிபார்த்து உள்நுழையவும்',
        backLogin: 'உள்நுழைவு பக்கத்திற்குத் திரும்பவும்',
        incorrectLoginOTP: 'உள்நுழைவுக் குறியீடு தவறானது.',
        loginOTPExpired: 'குறியீடு காலாவதியாகிவிட்டது அல்லது கிடைக்கவில்லை.',
        loginOTPResent: 'புதிய உள்நுழைவுக் குறியீடு அனுப்பப்பட்டுள்ளது.',
        otpLimit: 'முயற்சி வரம்பு முடிந்தது. அனுமதிக்கப்படும்போது புதிய குறியீட்டைக் கோரவும்.',
        waitOTP: 'புதிய குறியீட்டைக் கோருவதற்கு முன் காத்திருக்கவும்.',
        emailUnavailable: 'குறியீட்டை அனுப்ப முடியவில்லை. பின்னர் முயற்சிக்கவும்.',
        sessionExpired: 'உங்கள் அமர்வு காலாவதியாகிவிட்டது. மீண்டும் உள்நுழையவும்.',

        dashboard: 'கட்டுப்பாட்டுப் பலகை',
        welcome: 'வரவேற்கிறோம்',
        dashboardSubtitle: 'உங்கள் சுகாதாரத் தகவல்களை ஒரே இடத்தில் நிர்வகிக்கவும்.',
        scanReport: 'அறிக்கையை ஸ்கேன் செய்யவும்',
        scanDescription: 'FBC அல்லது FBS மருத்துவ அறிக்கையைப் பதிவேற்றவும்.',
        myReports: 'எனது அறிக்கைகள்',
        reportsDescription: 'சேமிக்கப்பட்ட ஆய்வக அறிக்கைகளைப் பார்க்கவும்.',
        mealPlans: 'உணவுத் திட்டங்கள்',
        mealsDescription: 'கல்வி சார்ந்த உணவு வழிகாட்டுதல்களைப் பார்க்கவும்.',
        profile: 'எனது சுயவிவரம்',
        accountDetails: 'கணக்கு விவரங்கள்',
        emailStatus: 'மின்னஞ்சல் சரிபார்ப்பு',
        twoFactorStatus: 'இரு காரணி அங்கீகாரம்',
        enabled: 'இயக்கப்பட்டுள்ளது',
        disabled: 'முடக்கப்பட்டுள்ளது',
        verifiedStatus: 'உறுதிப்படுத்தப்பட்டது',
        unverifiedStatus: 'உறுதிப்படுத்தப்படவில்லை',
        comingSoon: 'விரைவில் கிடைக்கும்',
        security: 'கணக்குப் பாதுகாப்பு',
        accountType: 'கணக்கு வகை',
        patient: 'நோயாளர்',
        clinical_reviewer: 'மருத்துவ மதிப்பாய்வாளர்',
        admin: 'நிர்வாகி'
    }
};

export function getLoginError(error) {

    const message = String(
        error.message || ''
    ).toLowerCase();

    const errors = {
        'invalid login details': 'invalidLogin',
        'invalid email or password': 'invalidLogin',
        'please verify your email first': 'unverifiedEmail',
        'login failed': 'loginFailed',
        'invalid verification details': 'invalidOTP',
        'incorrect login otp': 'incorrectLoginOTP',
        'otp expired or unavailable': 'loginOTPExpired',
        'otp attempt limit reached': 'otpLimit',
        'wait before requesting another otp': 'waitOTP',
        'unable to send login otp': 'emailUnavailable',
        'verification unavailable': 'sessionExpired',
        'please log in again': 'sessionExpired',
        'authentication required': 'sessionExpired'
    };

    if (errors[message]) {
        return errors[message];
    }

    if (error.status === 429) {
        return 'tooMany';
    }

    if (error.status === 503) {
        return 'emailUnavailable';
    }

    return 'error';
}
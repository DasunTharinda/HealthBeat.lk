import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { registerUser } from '../controllers/authController.js';
import { verifyEmail, resendOTP } from '../controllers/emailVerificationController.js';
import { loginUser } from '../controllers/loginController.js';
import { verifyTwoFactor } from '../controllers/twoFactorController.js';
import { request2FAChange, confirm2FAChange } from '../controllers/profileController.js';
import { getProfile, updateProfile } from '../controllers/userProfileController.js';
import { getSession, logoutUser } from '../controllers/sessionController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = express.Router();
function createLimiter(limit, message) {
    return rateLimit({
        windowMs: 15 * 60 * 1000,
        limit,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
        message: { message }
    });
}
const registerLimiter = createLimiter(5, 'Too many registration requests');
const verifyLimiter = createLimiter(10, 'Too many verification requests');
const resendLimiter = createLimiter(5, 'Too many OTP requests');
const loginLimiter = createLimiter(10, 'Too many login attempts. Try again later.');
const twoFactorLimiter = createLimiter(10, 'Too many 2FA verification requests');
const settingsRequestLimiter = createLimiter(5, 'Too many settings requests');
const settingsConfirmLimiter = createLimiter(10, 'Too many settings verification attempts');
const profileUpdateLimiter = createLimiter(20, 'Too many profile update requests');
const logoutLimiter = createLimiter(20, 'Too many logout requests');

router.post('/register', registerLimiter, registerUser);
router.post('/verify-email', verifyLimiter, verifyEmail);
router.post('/resend-otp', resendLimiter, resendOTP);
router.post('/login', loginLimiter, loginUser);
router.get('/me', requireAuth, getSession);
router.post('/verify-2fa', twoFactorLimiter, verifyTwoFactor);
router.get('/profile', requireAuth, getProfile);
router.patch('/profile', profileUpdateLimiter, requireAuth, updateProfile);
router.post('/2fa/settings/request', settingsRequestLimiter, requireAuth, request2FAChange);
router.post('/2fa/settings/confirm', settingsConfirmLimiter, requireAuth, confirm2FAChange);
router.post('/logout', logoutLimiter, requireAuth, logoutUser);
export default router;

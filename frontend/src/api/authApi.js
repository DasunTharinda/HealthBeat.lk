const API_BASE = '/api/auth';

async function request(endpoint, method = 'GET', body, signal) {
    const response = await fetch(`${API_BASE}${endpoint}`, {
        method,
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        ...(signal && { signal }),
        ...(body !== undefined && { body: JSON.stringify(body) })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        const error = new Error(data.message || 'Something went wrong');
        error.status = response.status;
        throw error;
    }
    return data;
}
export function registerUser(data) { return request('/register', 'POST', data); }
export function verifyEmail(data) { return request('/verify-email', 'POST', data); }
export function resendOTP(data) { return request('/resend-otp', 'POST', data); }
export function loginUser(data) { return request('/login', 'POST', data); }
export function verifyTwoFactor(data) { return request('/verify-2fa', 'POST', data); }
export function getCurrentUser() { return request('/me', 'GET', undefined, AbortSignal.timeout(10000)); }
export function request2FAChange(data) { return request('/2fa/settings/request', 'POST', data); }
export function confirm2FAChange(data) { return request('/2fa/settings/confirm', 'POST', data); }
export function getProfile() { return request('/profile'); }
export function updateProfile(data) { return request('/profile', 'PATCH', data); }
export function logoutUser() { return request('/logout', 'POST', undefined, AbortSignal.timeout(15000)); }

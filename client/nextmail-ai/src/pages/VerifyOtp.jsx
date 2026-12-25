import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api, { errorMessage } from '../utils/api';
import { useAuth } from '../context/AuthContext.jsx';
import AuthShell from '../components/AuthShell';
import Alert from '../components/Alert';

const STORAGE_KEY = 'pendingVerificationEmail';

// Keeps the address across a page refresh (only the email, never a secret)
const rememberedEmail = (email) => {
    try {
        if (email) sessionStorage.setItem(STORAGE_KEY, email);
        return email || sessionStorage.getItem(STORAGE_KEY);
    } catch {
        return email;
    }
};

const VerifyOtp = () => {
    const location = useLocation();
    const [email] = useState(() => rememberedEmail(location.state?.email));
    const [otp, setOtp] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [cooldown, setCooldown] = useState(0);
    const { setUser } = useAuth();

    useEffect(() => {
        if (!cooldown) return undefined;
        const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
        return () => clearTimeout(timer);
    }, [cooldown]);

    if (!email) return <Navigate to="/signup" replace />;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const { data } = await api.post('/auth/verify-otp', { email, otp });
            toast.success('Email verified successfully!');
            try {
                sessionStorage.removeItem(STORAGE_KEY);
            } catch {
                // storage blocked
            }
            setUser(data.user); // PublicOnlyRoute then redirects
        } catch (err) {
            setError(errorMessage(err, 'Verification failed. Please try again.'));
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        setError('');
        setCooldown(60);
        try {
            const { data } = await api.post('/auth/resend-otp', { email });
            toast.success(data.message);
        } catch (err) {
            setError(errorMessage(err, 'Could not send a new code.'));
        }
    };

    return (
        <AuthShell
            title="Verify your email"
            subtitle={
                <>
                    Enter the code sent to <span className="font-medium text-gray-900">{email}</span>
                </>
            }
            footer={
                <Link to="/login" className="font-medium text-primary-600 hover:text-primary-500">
                    Back to sign in
                </Link>
            }
        >
            <form className="space-y-5" onSubmit={handleSubmit}>
                <Alert>{error}</Alert>
                <div>
                    <label htmlFor="otp" className="block text-sm font-medium text-gray-700 text-center mb-2">
                        Enter 6-digit code
                    </label>
                    <input
                        id="otp"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        required
                        maxLength={6}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                        className="input border-gray-300 py-3 text-center text-2xl tracking-widest font-mono"
                        placeholder="000000"
                    />
                </div>
                <button type="submit" disabled={loading || otp.length !== 6} className="btn-primary w-full">
                    {loading ? 'Verifying...' : 'Verify email'}
                </button>
                <button
                    type="button"
                    onClick={handleResend}
                    disabled={cooldown > 0}
                    className="w-full text-sm font-medium text-primary-600 disabled:text-gray-400"
                >
                    {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
                </button>
            </form>
        </AuthShell>
    );
};

export default VerifyOtp;

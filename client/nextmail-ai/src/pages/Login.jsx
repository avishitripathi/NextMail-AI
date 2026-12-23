import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api, { errorMessage } from '../utils/api';
import { useAuth } from '../context/AuthContext.jsx';
import AuthShell from '../components/AuthShell';
import FormField from '../components/FormField';
import Alert from '../components/Alert';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const { setUser } = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const { data } = await api.post('/auth/login', { email, password });
            toast.success('Logged in successfully!');
            setUser(data.user); // PublicOnlyRoute then redirects
        } catch (err) {
            if (err.response?.data?.code === 'EMAIL_NOT_VERIFIED') {
                navigate('/verify-otp', { state: { email: email.trim().toLowerCase() } });
                return;
            }
            setError(errorMessage(err, 'Login failed. Please try again.'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthShell
            title="Sign in to your account"
            footer={
                <>
                    Don&apos;t have an account?{' '}
                    <Link to="/signup" className="font-medium text-primary-600 hover:text-primary-500">
                        Sign up
                    </Link>
                </>
            }
        >
            <form className="space-y-5" onSubmit={handleSubmit}>
                <Alert>{error}</Alert>
                <FormField
                    label="Email address"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />
                <FormField
                    label="Password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
                <button type="submit" disabled={loading} className="btn-primary w-full">
                    {loading ? 'Signing in...' : 'Sign in'}
                </button>
            </form>
        </AuthShell>
    );
};

export default Login;

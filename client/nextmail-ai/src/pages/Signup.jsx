import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api, { errorMessage } from '../utils/api';
import AuthShell from '../components/AuthShell';
import FormField from '../components/FormField';
import Alert from '../components/Alert';

// The backend repeats these checks; doing them here gives instant feedback.
const validate = ({ name, email, password, confirmPassword }) => {
    const errors = {};
    if (name.trim().length < 2) errors.name = 'Enter your full name';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) errors.email = 'Enter a valid email address';
    if (password.length < 8) errors.password = 'Use at least 8 characters';
    if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match';
    return errors;
};

const Signup = () => {
    const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const field = (name) => ({
        value: form[name],
        error: errors[name],
        onChange: (e) => setForm((current) => ({ ...current, [name]: e.target.value })),
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setServerError('');
        const found = validate(form);
        setErrors(found);
        if (Object.keys(found).length) return;

        setLoading(true);
        try {
            const { data } = await api.post('/auth/register', {
                username: form.name,
                email: form.email,
                password: form.password,
            });
            toast.success(data.message);
            navigate('/verify-otp', { state: { email: data.email } });
        } catch (error) {
            setServerError(errorMessage(error, 'Registration failed. Please try again.'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthShell
            title="Create your account"
            footer={
                <>
                    Already have an account?{' '}
                    <Link to="/login" className="font-medium text-primary-600 hover:text-primary-500">
                        Sign in
                    </Link>
                </>
            }
        >
            <form className="space-y-5" onSubmit={handleSubmit} noValidate>
                <Alert>{serverError}</Alert>
                <FormField label="Full name" type="text" autoComplete="name" {...field('name')} />
                <FormField label="Email address" type="email" autoComplete="email" {...field('email')} />
                <FormField label="Password" type="password" autoComplete="new-password" {...field('password')} />
                <FormField
                    label="Confirm password"
                    type="password"
                    autoComplete="new-password"
                    {...field('confirmPassword')}
                />
                <button type="submit" disabled={loading} className="btn-primary w-full">
                    {loading ? 'Creating account...' : 'Sign up'}
                </button>
            </form>
        </AuthShell>
    );
};

export default Signup;

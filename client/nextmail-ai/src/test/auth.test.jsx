import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import api, { SESSION_EXPIRED_EVENT } from '../utils/api';
import { AuthProvider } from '../context/AuthContext.jsx';
import { AppRoutes } from '../App.jsx';

const user = { id: '1', username: 'Test User', email: 'test@example.com' };
const unauthorized = { response: { status: 401 } };
let session;

beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    session = null;
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
        if (url === '/auth/me') {
            if (!session) throw unauthorized;
            return { data: { user: session } };
        }
        return { data: { data: [] } };
    });
    vi.spyOn(api, 'post').mockResolvedValue({ data: {} });
});

const renderAt = (path) =>
    render(
        <AuthProvider>
            <MemoryRouter initialEntries={[path]}>
                <AppRoutes />
            </MemoryRouter>
        </AuthProvider>
    );

const type = (label, value) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('public access', () => {
    it('opens the dashboard for a visitor without redirecting or calling private APIs', async () => {
        renderAt('/');
        expect(await screen.findByText('Sample preview')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Log In' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Sign Up' })).toBeTruthy();
        expect(screen.queryByRole('heading', { name: /sign in to your account/i })).toBeNull();
        expect(api.get).not.toHaveBeenCalledWith('/ai/history');
    });

    it('asks a visitor to sign up instead of calling the generator, and keeps the prompt', async () => {
        renderAt('/dashboard');
        await screen.findByText('Sample preview');
        type('Context / Prompt', 'My own prompt');
        fireEvent.click(screen.getByRole('button', { name: 'Generate Email' }));
        expect(screen.getByRole('dialog')).toBeTruthy();
        expect(api.post).not.toHaveBeenCalled();
        expect(sessionStorage.getItem('nextmail_prompt_draft')).toBe('My own prompt');
    });

    it('opens the login and signup pages from the header', async () => {
        renderAt('/');
        fireEvent.click(await screen.findByRole('link', { name: 'Log In' }));
        expect(screen.getByRole('heading', { name: /sign in to your account/i })).toBeTruthy();
    });

    it('still shows the app when the server cannot be reached', async () => {
        api.get.mockRejectedValue({ response: { status: 503 } });
        renderAt('/');
        expect(await screen.findByText(/can't reach the server/i)).toBeTruthy();
        expect(screen.getByText('Sample preview')).toBeTruthy();
    });
});

describe('signed-in users', () => {
    it('restores the session on load and keeps a logged-in user off /login', async () => {
        session = user;
        renderAt('/login');
        expect(await screen.findByText(user.email)).toBeTruthy();
        expect(screen.queryByText('Sample preview')).toBeNull();
        expect(screen.queryByRole('link', { name: 'Sign Up' })).toBeNull();
    });

    it('clears private data when the session expires, without leaving the dashboard', async () => {
        session = user;
        api.get.mockImplementation(async (url) =>
            url === '/auth/me'
                ? { data: { user } }
                : { data: { data: [{ _id: 'h1', subject: 'Private subject', prompt: 'p', createdAt: new Date() }] } }
        );
        renderAt('/');
        await screen.findByText('Private subject');
        act(() => {
            window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
        });
        expect(await screen.findByText('Sample preview')).toBeTruthy();
        expect(screen.queryByText('Private subject')).toBeNull();
    });

    it('logs out through the server and returns to the guest view', async () => {
        session = user;
        renderAt('/');
        fireEvent.click(await screen.findByRole('button', { name: /logout/i }));
        expect(await screen.findByRole('link', { name: 'Sign Up' })).toBeTruthy();
        expect(screen.queryByText(user.email)).toBeNull();
        expect(api.post).toHaveBeenCalledWith('/auth/logout');
    });
});

describe('signup form', () => {
    it('blocks mismatched passwords without calling the server', async () => {
        renderAt('/signup');
        await screen.findByRole('heading', { name: /create your account/i });
        type('Full name', 'Test User');
        type('Email address', 'test@example.com');
        type('Password', 'password123');
        type('Confirm password', 'password124');
        fireEvent.click(screen.getByRole('button', { name: /sign up/i }));
        expect(screen.getByText('Passwords do not match')).toBeTruthy();
        expect(api.post).not.toHaveBeenCalled();
    });
});

describe('dashboard', () => {
    it('shows the generated email from the response', async () => {
        session = user;
        api.post.mockResolvedValue({
            data: { data: { id: '9', subject: 'Hello there', emailBody: 'Body', linkedInDM: 'DM', followUpEmail: 'Later' } },
        });
        renderAt('/');
        await screen.findByText(user.email);
        type('Context / Prompt', 'SDE role');
        fireEvent.click(screen.getByRole('button', { name: /generate email/i }));
        await waitFor(() => expect(screen.getByText('Hello there')).toBeTruthy());
    });
});

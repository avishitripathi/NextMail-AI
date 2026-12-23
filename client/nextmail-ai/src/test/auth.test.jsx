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

describe('route protection', () => {
    it('sends a visitor from the dashboard to login', async () => {
        renderAt('/dashboard');
        expect(await screen.findByRole('heading', { name: /sign in/i })).toBeTruthy();
    });

    it('restores the session on load and keeps a logged-in user off /login', async () => {
        session = user;
        renderAt('/login');
        expect(await screen.findByText('New Campaign')).toBeTruthy();
        expect(screen.getByText(user.email)).toBeTruthy();
    });

    it('returns to login when the session expires', async () => {
        session = user;
        renderAt('/dashboard');
        await screen.findByText('New Campaign');
        act(() => {
            window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
        });
        expect(await screen.findByRole('heading', { name: /sign in/i })).toBeTruthy();
    });

    it('logs out through the server', async () => {
        session = user;
        renderAt('/dashboard');
        fireEvent.click(await screen.findByRole('button', { name: /logout/i }));
        await screen.findByRole('heading', { name: /sign in/i });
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
        renderAt('/dashboard');
        await screen.findByText('New Campaign');
        type('Context / Prompt', 'SDE role');
        fireEvent.click(screen.getByRole('button', { name: /generate output/i }));
        await waitFor(() => expect(screen.getByText('Hello there')).toBeTruthy());
    });
});

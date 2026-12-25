import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import api, { SESSION_EXPIRED_EVENT } from '../utils/api';
import { clearDraft, readSignedInHint, setSignedInHint } from '../utils/storage';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUserState] = useState(null);
    const [loading, setLoading] = useState(true);
    const [unreachable, setUnreachable] = useState(false);
    const [expectSignedIn] = useState(readSignedInHint);
    // Bumped on every login/logout so a slow /auth/me reply cannot overwrite it
    const version = useRef(0);

    const setUser = useCallback((nextUser) => {
        version.current += 1;
        setUserState(nextUser);
        setSignedInHint(Boolean(nextUser));
        setUnreachable(false);
        setLoading(false);
    }, []);

    // The cookie cannot be read by JavaScript, so ask the server who is logged in.
    const loadSession = useCallback(async () => {
        const startedAt = version.current;
        try {
            const { data } = await api.get('/auth/me');
            if (startedAt === version.current) setUser(data.user);
        } catch (error) {
            if (startedAt !== version.current) return;
            // 401 just means "not logged in". Anything else is a server problem.
            if (error.response?.status === 401) {
                setUser(null);
            } else {
                setUnreachable(true);
                setLoading(false);
            }
        }
    }, [setUser]);

    useEffect(() => {
        // Remove tokens stored by the previous version of the app
        try {
            localStorage.removeItem('token');
            localStorage.removeItem('userInfo');
        } catch {
            // storage can be blocked; nothing to clean up then
        }
        // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request
        loadSession();

        const handleExpired = () => {
            clearDraft();
            setUser(null);
            toast.error('Your session expired. Please log in again.', { id: 'session-expired' });
        };
        window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired);
        return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    }, [loadSession, setUser]);

    const retry = () => {
        setUnreachable(false);
        setLoading(true);
        loadSession();
    };

    // Throws if the server could not be told, so the UI never shows a false logout
    const logout = async () => {
        await api.post('/auth/logout');
        clearDraft();
        setUser(null);
    };

    // True while a returning user is being recognised
    const restoring = loading && expectSignedIn;

    return (
        <AuthContext.Provider value={{ user, setUser, logout, restoring, unreachable, retry }}>
            {children}
        </AuthContext.Provider>
    );
};

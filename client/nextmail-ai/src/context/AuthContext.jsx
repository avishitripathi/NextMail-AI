import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { SESSION_EXPIRED_EVENT } from '../utils/api';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [unreachable, setUnreachable] = useState(false);

    // The cookie cannot be read by JavaScript, so ask the server who is logged in.
    const loadSession = useCallback(async () => {
        try {
            const { data } = await api.get('/auth/me');
            setUser(data.user);
            setUnreachable(false);
        } catch (error) {
            setUser(null);
            // 401 just means "not logged in". Anything else is a server problem.
            setUnreachable(error.response?.status !== 401);
        } finally {
            setLoading(false);
        }
    }, []);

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

        const handleExpired = () => setUser(null);
        window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired);
        return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    }, [loadSession]);

    const retry = () => {
        setLoading(true);
        loadSession();
    };

    // Throws if the server could not be told, so the UI never shows a false logout
    const logout = async () => {
        await api.post('/auth/logout');
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, setUser, logout, loading, unreachable, retry }}>
            {children}
        </AuthContext.Provider>
    );
};

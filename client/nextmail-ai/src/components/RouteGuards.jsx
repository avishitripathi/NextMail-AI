import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Spinner from './Spinner';

// Shown while the session is being checked, or if the server cannot be reached.
const SessionStatus = () => {
    const { loading, retry } = useAuth();

    return (
        <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 text-center text-gray-500">
            {loading ? (
                <>
                    <Spinner className="h-8 w-8 text-primary-600" />
                    <p>Loading...</p>
                </>
            ) : (
                <>
                    <p role="alert">We can&apos;t reach the server right now.</p>
                    <button onClick={retry} className="btn-primary">
                        Try again
                    </button>
                </>
            )}
        </div>
    );
};

// These guards are for user experience. The real protection is on the backend.
export const ProtectedRoute = () => {
    const { user, loading, unreachable } = useAuth();
    const location = useLocation();

    if (loading || unreachable) return <SessionStatus />;
    if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    return <Outlet />;
};

export const PublicOnlyRoute = () => {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (loading) return <SessionStatus />;
    if (user) return <Navigate to={location.state?.from || '/dashboard'} replace />;
    return <Outlet />;
};

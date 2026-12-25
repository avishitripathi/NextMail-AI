import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// Keeps signed-in users away from login/signup. The forms are shown straight away,
// without waiting for a sleeping server to answer.
// There is no guard on the dashboard: it is public, and the backend protects the data.
export const PublicOnlyRoute = () => {
    const { user } = useAuth();
    const location = useLocation();

    if (user) return <Navigate to={location.state?.from || '/'} replace />;
    return <Outlet />;
};

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Layout from './components/Layout';
import { PublicOnlyRoute } from './components/RouteGuards';
import { useAuth } from './context/AuthContext.jsx';
import Login from './pages/Login';
import Signup from './pages/Signup';
import VerifyOtp from './pages/VerifyOtp';
import Dashboard from './pages/Dashboard';
import About from './pages/About';

// A new key per user throws away the previous user's prompt, results and history
const DashboardPage = () => {
    const { user } = useAuth();
    return <Dashboard key={user?.id || 'guest'} />;
};

export const AppRoutes = () => (
    <Routes>
        {/* Public: anyone can open the app. The API still protects all user data. */}
        <Route element={<Layout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/about" element={<About />} />
        </Route>

        <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/verify-otp" element={<VerifyOtp />} />
        </Route>

        {/* Old bookmarks and unknown paths */}
        <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
);

function App() {
    return (
        <Router>
            <Toaster position="top-right" />
            <AppRoutes />
        </Router>
    );
}

export default App;

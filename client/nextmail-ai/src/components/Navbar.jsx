import { useState } from 'react';
import { toast } from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { ArrowLeftOnRectangleIcon } from '@heroicons/react/24/outline';

const Navbar = () => {
    const { user, logout } = useAuth();
    const [loggingOut, setLoggingOut] = useState(false);

    const handleLogout = async () => {
        setLoggingOut(true);
        try {
            await logout();
        } catch {
            toast.error('Could not log out. Please try again.');
            setLoggingOut(false);
        }
    };

    return (
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between gap-3 px-4 sm:px-6 shrink-0">
            <div className="text-lg font-medium text-gray-800 hidden md:block truncate">
                Welcome back, {user.username}
            </div>
            {/* Mobile Title */}
            <div className="text-lg font-bold text-primary-600 md:hidden whitespace-nowrap">NextMail AI</div>

            <div className="flex items-center gap-3 min-w-0">
                <div
                    className="h-9 w-9 shrink-0 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-semibold"
                    aria-hidden="true"
                >
                    {user.username.charAt(0).toUpperCase()}
                </div>
                <div className="hidden sm:block min-w-0 text-sm leading-tight">
                    <div className="font-medium text-gray-800 truncate">{user.username}</div>
                    <div className="text-gray-500 truncate">{user.email}</div>
                </div>
                <button
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="flex items-center text-gray-600 hover:text-red-500 transition-colors disabled:opacity-50"
                >
                    <ArrowLeftOnRectangleIcon className="w-5 h-5 mr-1" aria-hidden="true" />
                    <span className="text-sm font-medium">Logout</span>
                </button>
            </div>
        </header>
    );
};

export default Navbar;

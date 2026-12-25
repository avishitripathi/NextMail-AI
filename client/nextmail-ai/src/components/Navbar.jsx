import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { ArrowLeftOnRectangleIcon } from '@heroicons/react/24/outline';
import { NAV_ITEMS } from '../data/navigation';

const AccountMenu = ({ user, onLogout, busy }) => (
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
            onClick={onLogout}
            disabled={busy}
            className="flex items-center text-gray-600 hover:text-red-500 transition-colors disabled:opacity-50"
        >
            <ArrowLeftOnRectangleIcon className="w-5 h-5 mr-1" aria-hidden="true" />
            <span className="text-sm font-medium">Logout</span>
        </button>
    </div>
);

const Navbar = () => {
    const { user, restoring, logout } = useAuth();
    const [loggingOut, setLoggingOut] = useState(false);

    const handleLogout = async () => {
        setLoggingOut(true);
        try {
            await logout();
        } catch {
            toast.error('Could not log out. Please try again.');
        } finally {
            setLoggingOut(false);
        }
    };

    let account;
    if (user) {
        account = <AccountMenu user={user} onLogout={handleLogout} busy={loggingOut} />;
    } else if (restoring) {
        account = <div className="h-9 w-32 rounded-lg bg-gray-100 animate-pulse" aria-label="Checking sign-in" />;
    } else {
        account = (
            <div className="flex items-center gap-1 sm:gap-3">
                <Link to="/login" className="whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100">
                    Log In
                </Link>
                <Link to="/signup" className="btn-primary whitespace-nowrap">
                    Sign Up
                </Link>
            </div>
        );
    }

    return (
        <header className="bg-white border-b border-gray-200 shrink-0">
            <div className="h-16 flex items-center justify-between gap-3 px-4 sm:px-6">
                <Link to="/" className="md:hidden text-lg font-bold text-primary-600 whitespace-nowrap">
                    NextMail AI
                </Link>
                <div className="hidden md:block text-lg font-medium text-gray-800 truncate">
                    {user ? `Welcome back, ${user.username}` : 'AI outreach writer'}
                </div>
                {account}
            </div>

            {/* The sidebar is hidden on phones, so the links move here */}
            <nav aria-label="Main" className="md:hidden flex gap-1 px-2 pb-2">
                {NAV_ITEMS.map((item) => (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        end
                        className={({ isActive }) =>
                            `rounded-lg px-3 py-1.5 text-sm font-medium ${isActive ? 'bg-primary-50 text-primary-700' : 'text-gray-600'}`
                        }
                    >
                        {item.label}
                    </NavLink>
                ))}
            </nav>
        </header>
    );
};

export default Navbar;

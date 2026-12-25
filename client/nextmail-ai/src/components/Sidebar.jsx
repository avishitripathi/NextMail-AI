import { Link, NavLink } from 'react-router-dom';
import { NAV_ITEMS } from '../data/navigation';

const Sidebar = () => (
    <div className="w-60 shrink-0 bg-white border-r border-gray-200 flex-col hidden md:flex">
        <div className="h-16 flex items-center px-6 border-b border-gray-200">
            <Link to="/" className="text-xl font-bold text-primary-600">
                NextMail AI
            </Link>
        </div>
        <nav aria-label="Main" className="flex-1 px-4 py-6 space-y-2">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                    key={to}
                    to={to}
                    end
                    className={({ isActive }) =>
                        `flex items-center px-4 py-3 rounded-lg transition-colors ${isActive ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'}`
                    }
                >
                    <Icon className="w-5 h-5 mr-3" aria-hidden="true" />
                    {label}
                </NavLink>
            ))}
        </nav>
        <div className="p-4 border-t border-gray-200 text-xs text-center text-gray-500">
            Drafts are AI-generated. Review before sending.
        </div>
    </div>
);

export default Sidebar;

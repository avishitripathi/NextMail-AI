import { Link } from 'react-router-dom';

// Shared frame so that login, signup and verification look like one product.
const AuthShell = ({ title, subtitle, children, footer }) => (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center px-4 py-10 sm:px-6">
        <div className="mx-auto w-full max-w-md">
            <div className="text-center">
                <Link
                    to="/"
                    className="text-2xl font-black bg-gradient-to-r from-primary-600 to-indigo-600 bg-clip-text text-transparent"
                >
                    NextMail AI
                </Link>
                <h1 className="mt-6 text-2xl sm:text-3xl font-extrabold text-gray-900">{title}</h1>
                {subtitle && <p className="mt-2 text-sm text-gray-600 break-words">{subtitle}</p>}
            </div>

            <div className="mt-8 bg-white py-8 px-5 sm:px-10 shadow-sm border border-gray-100 rounded-xl">
                {children}
                {footer && <div className="mt-6 text-center text-sm text-gray-600">{footer}</div>}
            </div>
        </div>
    </div>
);

export default AuthShell;

import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

// Shown when a visitor tries to generate. <dialog> handles focus and the Escape key.
const AuthPrompt = ({ onClose }) => {
    const ref = useRef(null);

    useEffect(() => {
        const dialog = ref.current;
        if (dialog.showModal) dialog.showModal();
        else dialog.setAttribute('open', '');
    }, []);

    return (
        <dialog
            ref={ref}
            onClose={onClose}
            aria-labelledby="auth-prompt-title"
            className="w-[calc(100%-2rem)] max-w-sm rounded-xl border border-gray-200 p-6 text-center shadow-xl backdrop:bg-gray-900/50"
        >
            <h2 id="auth-prompt-title" className="text-lg font-semibold text-gray-900">
                Create a free account to generate
            </h2>
            <p className="mt-2 text-sm text-gray-600">
                Sign up or log in to write your own drafts and keep them in your private history. Your prompt
                stays in this tab.
            </p>
            <div className="mt-5 flex flex-col gap-2">
                <Link to="/signup" className="btn-primary">
                    Sign up
                </Link>
                <Link to="/login" className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50">
                    Log in
                </Link>
                <button type="button" onClick={onClose} className="py-1 text-sm text-gray-500 hover:text-gray-700">
                    Keep exploring
                </button>
            </div>
        </dialog>
    );
};

export default AuthPrompt;

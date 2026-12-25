import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const STEPS = [
    ['Describe your goal', 'A role you want, a company you like, or someone you would like to learn from.'],
    ['Get four drafts', 'A subject line, a cold email, a LinkedIn message and a follow-up email.'],
    ['Review and send', 'Check every fact, add your own details, then copy into your mail app or LinkedIn.'],
];

const About = () => {
    const { user, restoring } = useAuth();

    return (
        <div className="max-w-3xl mx-auto py-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900">How NextMail AI works</h1>
            <p className="mt-3 text-gray-600">
                NextMail AI is an AI writing assistant for job outreach and professional networking. It writes
                drafts for you; it does not send anything on your behalf.
            </p>

            <ol className="mt-6 space-y-4">
                {STEPS.map(([title, text], index) => (
                    <li key={title} className="flex gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-50 font-semibold text-primary-700">
                            {index + 1}
                        </span>
                        <div>
                            <h2 className="font-semibold text-gray-900">{title}</h2>
                            <p className="mt-1 text-sm text-gray-600">{text}</p>
                        </div>
                    </li>
                ))}
            </ol>

            <h2 className="mt-8 font-semibold text-gray-900">Accounts and privacy</h2>
            <p className="mt-2 text-sm text-gray-600">
                You can explore without an account. Generating needs a free account with a verified email. Your
                history is visible only when you are signed in to your account. Prompts are sent to Groq, the AI
                provider, to produce drafts, so leave out anything confidential.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/" className="btn-primary">
                    Open the generator
                </Link>
                {!user && !restoring && (
                    <Link to="/signup" className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700">
                        Create a free account
                    </Link>
                )}
            </div>
        </div>
    );
};

export default About;

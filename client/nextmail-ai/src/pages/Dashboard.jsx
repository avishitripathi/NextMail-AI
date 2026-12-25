import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api, { errorMessage } from '../utils/api';
import { ClipboardDocumentIcon } from '@heroicons/react/24/outline';
import ResultCard from '../components/ResultCard';
import Spinner from '../components/Spinner';
import Alert from '../components/Alert';
import AuthPrompt from '../components/AuthPrompt';
import { useAuth } from '../context/AuthContext.jsx';
import { SAMPLES } from '../data/samples';
import { readDraft, saveDraft } from '../utils/storage';

// Public page: visitors see samples; only signed-in users call the protected API.
// App.jsx remounts it when the user changes, so no private data stays on screen.
const Dashboard = () => {
    const { user, restoring, unreachable, retry } = useAuth();
    const isGuest = !user && !restoring;
    const [prompt, setPrompt] = useState(readDraft);
    const [sample, setSample] = useState(SAMPLES[0]);
    const [askToSignIn, setAskToSignIn] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [result, setResult] = useState(null);
    const [history, setHistory] = useState(null); // null = still loading
    const [historyError, setHistoryError] = useState(false);

    const outputRef = useRef(null);

    // On narrow screens the output sits below the form, so bring it into view
    const revealOutput = () => {
        if (window.matchMedia?.('(max-width: 1023px)').matches) {
            setTimeout(() => outputRef.current?.scrollIntoView({ behavior: 'smooth' }), 0);
        }
    };

    // The server only returns records that belong to the logged-in user
    const loadHistory = useCallback(async () => {
        try {
            const { data } = await api.get('/ai/history');
            setHistory(data.data);
            setHistoryError(false);
        } catch {
            setHistory((current) => current ?? []);
            setHistoryError(true);
        }
    }, []);

    const signedIn = Boolean(user);
    useEffect(() => {
        if (!signedIn) return; // visitors have no history to request
        // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request
        loadHistory();
    }, [signedIn, loadHistory]);

    const changePrompt = (text) => {
        setPrompt(text);
        saveDraft(text);
    };

    const showSample = (next) => {
        setSample(next);
        changePrompt(next.prompt);
        revealOutput();
    };

    const handleGenerate = async (e) => {
        e.preventDefault();
        if (!user) {
            setAskToSignIn(true);
            return;
        }
        if (!prompt.trim()) return;

        setError('');
        setLoading(true);
        try {
            const { data } = await api.post('/ai/generate-email', { prompt });
            setResult(data.data);
            revealOutput();
            toast.success('Successfully generated!');
            loadHistory();
        } catch (err) {
            setError(errorMessage(err, 'Failed to generate. Please try again.'));
        } finally {
            setLoading(false);
        }
    };

    const shown = result || (isGuest ? sample : null);

    return (
        <div className="max-w-6xl mx-auto">
            {askToSignIn && <AuthPrompt onClose={() => setAskToSignIn(false)} />}

            {unreachable && !user && (
                <div role="alert" className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                    We can&apos;t reach the server right now, so signing in may not work.{' '}
                    <button onClick={retry} className="font-medium underline">
                        Try again
                    </button>
                </div>
            )}

            {isGuest && (
                <section className="mb-6">
                    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900">
                        Turn one prompt into a cold email, LinkedIn message and follow-up
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm sm:text-base text-gray-600">
                        NextMail AI drafts job outreach and professional networking messages. Try a sample below,
                        then sign up to write your own.{' '}
                        <Link to="/about" className="font-medium text-primary-600 hover:underline">
                            How it works
                        </Link>
                    </p>
                </section>
            )}

            <div className="flex flex-col lg:flex-row lg:items-start gap-6">
                {/* Input and history */}
                <div className="w-full lg:w-1/3 flex flex-col gap-6">
                    <div className="bg-white p-5 sm:p-6 rounded-xl border border-gray-200 shadow-sm">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4">New Campaign</h2>
                        {isGuest && (
                            <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Sample prompts">
                                {SAMPLES.map((item) => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => showSample(item)}
                                        aria-pressed={sample.id === item.id}
                                        className={`rounded-full border px-3 py-1.5 text-xs font-medium ${sample.id === item.id ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-gray-300 text-gray-600'}`}
                                    >
                                        {item.label}
                                    </button>
                                ))}
                            </div>
                        )}
                        <form onSubmit={handleGenerate} className="flex flex-col">
                            <label htmlFor="prompt" className="text-sm font-medium text-gray-700 mb-2">
                                Context / Prompt
                            </label>
                            <textarea
                                id="prompt"
                                value={prompt}
                                onChange={(e) => changePrompt(e.target.value)}
                                maxLength={2000}
                                rows={8}
                                className="input border-gray-300 resize-y"
                                placeholder="e.g. Backend engineer role at a fintech startup; I have built payment APIs in Node.js..."
                            />
                            <div className="mt-1 text-right text-xs text-gray-400">{prompt.length}/2000</div>
                            <button type="submit" disabled={restoring || loading || (signedIn && !prompt.trim())} className="btn-primary mt-3 w-full">
                                {loading ? (
                                    <>
                                                <Spinner className="h-5 w-5 mr-2" />
                                                Generating...
                                    </>
                                ) : (
                                    'Generate Email'
                                )}
                            </button>
                        </form>
                    </div>

                    <section className="bg-white p-5 sm:p-6 rounded-xl border border-gray-200 shadow-sm">
                        <h2 className="text-lg font-semibold text-gray-800 mb-3">History</h2>
                        {isGuest ? (
                            <p className="text-sm text-gray-500">
                                Your history is private.{' '}
                                <Link to="/login" className="font-medium text-primary-600 hover:underline">
                                    Log in
                                </Link>{' '}
                                to save and revisit your drafts.
                            </p>
                        ) : (
                            <>
                        {historyError && (
                            <p className="mb-2 text-sm text-red-600">
                                Couldn&apos;t load your history.{' '}
                                <button onClick={loadHistory} className="font-medium underline">
                                    Retry
                                </button>
                            </p>
                        )}
                        {history === null ? (
                            <p className="text-sm text-gray-500">Loading history...</p>
                        ) : history.length === 0 ? (
                            !historyError && <p className="text-sm text-gray-500">Your generated emails will appear here.</p>
                        ) : (
                            <ul className="max-h-72 overflow-y-auto divide-y divide-gray-100">
                                {history.map((item) => (
                                    <li key={item._id}>
                                        <button
                                            onClick={() => {
                                                setResult(item);
                                                revealOutput();
                                            }}
                                            className="w-full text-left py-2.5 px-2 rounded-md hover:bg-primary-50"
                                        >
                                            <span className="block text-sm font-medium text-gray-800 truncate">{item.subject}</span>
                                            <span className="block text-xs text-gray-500 truncate">
                                                {new Date(item.createdAt).toLocaleDateString()} · {item.prompt}
                                            </span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                            </>
                        )}
                    </section>
                </div>

                {/* Output */}
                <div ref={outputRef} className="w-full lg:w-2/3">
                    <Alert>{error}</Alert>
                    {shown ? (
                        <div key={shown.id || shown._id} className={error ? 'mt-4' : ''}>
                            <div className="mb-4 flex items-center gap-2">
                                <h2 className="text-lg font-semibold text-gray-800">
                                    {result ? 'AI Results' : 'Sample preview'}
                                </h2>
                                {!result && (
                                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                                        Example, not live AI output
                                    </span>
                                )}
                            </div>
                            <ResultCard title="Subject Line" content={shown.subject} />
                            <ResultCard title="Cold Email" content={shown.emailBody} />
                            <ResultCard title="LinkedIn DM" content={shown.linkedInDM} />
                            <ResultCard title="Follow-up Email" content={shown.followUpEmail} />
                        </div>
                    ) : (
                        <div className={`min-h-[18rem] flex flex-col items-center justify-center text-gray-400 bg-white border border-gray-200 rounded-xl p-6 text-center ${error ? 'mt-4' : ''}`}>
                            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                                <ClipboardDocumentIcon className="w-8 h-8 text-gray-400" />
                            </div>
                            <p className="text-sm">Submit a prompt to generate AI outputs.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Dashboard;

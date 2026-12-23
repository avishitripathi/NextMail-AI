import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import api, { errorMessage } from '../utils/api';
import { ClipboardDocumentIcon } from '@heroicons/react/24/outline';
import ResultCard from '../components/ResultCard';
import Spinner from '../components/Spinner';
import Alert from '../components/Alert';

const Dashboard = () => {
    const [prompt, setPrompt] = useState('');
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

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request
        loadHistory();
    }, [loadHistory]);

    const handleGenerate = async (e) => {
        e.preventDefault();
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

    return (
        <div className="max-w-6xl mx-auto flex flex-col lg:flex-row lg:items-start gap-6">
            {/* Input and history */}
            <div className="w-full lg:w-1/3 flex flex-col gap-6">
                <div className="bg-white p-5 sm:p-6 rounded-xl border border-gray-200 shadow-sm">
                    <h2 className="text-lg font-semibold text-gray-800 mb-4">New Campaign</h2>
                    <form onSubmit={handleGenerate} className="flex flex-col">
                        <label htmlFor="prompt" className="text-sm font-medium text-gray-700 mb-2">
                            Context / Prompt
                        </label>
                        <textarea
                            id="prompt"
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            maxLength={2000}
                            rows={8}
                            className="input border-gray-300 resize-y"
                            placeholder="e.g. Backend engineer role at a fintech startup; I have built payment APIs in Node.js..."
                        />
                        <div className="mt-1 text-right text-xs text-gray-400">{prompt.length}/2000</div>
                        <button type="submit" disabled={loading || !prompt.trim()} className="btn-primary mt-3 w-full">
                            {loading ? (
                                <>
                                    <Spinner className="h-5 w-5 mr-2" />
                                    Generating...
                                </>
                            ) : (
                                'Generate Output'
                            )}
                        </button>
                    </form>
                </div>

                <section className="bg-white p-5 sm:p-6 rounded-xl border border-gray-200 shadow-sm">
                    <h2 className="text-lg font-semibold text-gray-800 mb-3">History</h2>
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
                </section>
            </div>

            {/* Output */}
            <div ref={outputRef} className="w-full lg:w-2/3">
                <Alert>{error}</Alert>
                {result ? (
                    <div key={result.id || result._id} className={error ? 'mt-4' : ''}>
                        <h2 className="text-lg font-semibold text-gray-800 mb-4">AI Results</h2>
                        <ResultCard title="Subject Line" content={result.subject} />
                        <ResultCard title="Cold Email" content={result.emailBody} />
                        <ResultCard title="LinkedIn DM" content={result.linkedInDM} />
                        <ResultCard title="Follow-up Email" content={result.followUpEmail} />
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
    );
};

export default Dashboard;

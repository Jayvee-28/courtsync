import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CalendarDays, MapPin, Users } from 'lucide-react';
import { apiFetch } from '../lib/api';

export default function SquadLobby() {
    const [lobbies, setLobbies] = useState([]);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        let isCurrent = true;
        apiFetch('get_lobbies')
            .then(async response => {
                const data = await response.json();
                if (!response.ok || !Array.isArray(data)) {
                    throw new Error(data.message || `Request failed (${response.status}).`);
                }
                if (isCurrent) setLobbies(data);
            })
            .catch(fetchError => {
                console.error('Error fetching squad lobbies:', fetchError);
                if (isCurrent) setError(fetchError.message || 'Could not load squad lobbies.');
            })
            .finally(() => {
                if (isCurrent) setIsLoading(false);
            });

        return () => {
            isCurrent = false;
        };
    }, []);

    return (
        <main className="max-w-7xl mx-auto p-6 md:p-8">
            <button
                onClick={() => navigate(-1)}
                className="flex items-center gap-2 text-slate-500 hover:text-slate-900 font-bold mb-8 transition"
            >
                <ArrowLeft className="w-5 h-5" /> Back to Courts
            </button>

            <div className="mb-8">
                <h1 className="text-3xl font-black text-slate-900">Open Squad Lobbies</h1>
                <p className="text-sm text-slate-500 mt-2">
                    These games have a confirmed, manually verified host booking. Coordinate any player cost directly with the host; CourtSync does not collect split payments.
                </p>
            </div>

            {isLoading ? (
                <p className="py-16 text-center text-slate-500" aria-live="polite">Loading open lobbies...</p>
            ) : error ? (
                <div className="py-16 text-center text-red-600" role="alert">{error}</div>
            ) : lobbies.length ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {lobbies.map(lobby => (
                        <article key={lobby.lobby_id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col">
                            <div className="flex justify-between items-start mb-6 gap-3">
                                <div>
                                    <p className="text-xs font-bold text-gray-400 uppercase">Hosted by</p>
                                    <p className="font-bold text-gray-900">{lobby.host_name}</p>
                                </div>
                                <span className="bg-blue-50 text-blue-700 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                                    {lobby.sport_type}
                                </span>
                            </div>

                            <h2 className="font-black text-lg text-slate-900 mb-1">{lobby.court_name}</h2>
                            <div className="space-y-3 my-4 text-sm font-medium text-gray-600">
                                <p className="flex items-center gap-3"><MapPin className="w-4 h-4 text-blue-500" />{lobby.location}</p>
                                <p className="flex items-center gap-3"><CalendarDays className="w-4 h-4 text-blue-500" />{new Date(lobby.schedule_time).toLocaleString()}</p>
                            </div>

                            <div className="flex justify-between items-center p-4 bg-gray-50 rounded-xl mb-6">
                                <div>
                                    <p className="text-xs font-bold text-gray-400 uppercase mb-1">Players</p>
                                    <p className="font-black text-gray-900 flex items-center gap-2">
                                        <Users className="w-4 h-4 text-blue-500" />
                                        {lobby.current_players} / {lobby.max_players}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs font-bold text-gray-400 uppercase mb-1">Estimated split</p>
                                    <p className="font-black text-emerald-600 text-lg">₱{Number(lobby.split_price).toFixed(2)}</p>
                                </div>
                            </div>

                            <button
                                onClick={() => navigate(`/lobby/${lobby.lobby_id}`)}
                                className="mt-auto w-full bg-[#0f172a] hover:bg-slate-800 text-white font-bold py-3 rounded-xl transition"
                            >
                                View &amp; join lobby
                            </button>
                        </article>
                    ))}
                </div>
            ) : (
                <div className="py-16 text-center bg-white rounded-2xl border border-slate-100">
                    <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                    <h2 className="font-black text-xl text-slate-800">No open lobbies yet</h2>
                    <p className="text-sm text-slate-500 mt-2">Public games appear here after the host’s court booking and payment are confirmed.</p>
                    <button
                        onClick={() => navigate('/')}
                        className="mt-6 px-5 py-3 rounded-xl bg-blue-600 text-white font-bold"
                    >
                        Book a court and host a game
                    </button>
                </div>
            )}
        </main>
    );
}

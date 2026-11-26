import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, MapPin, Users } from 'lucide-react';
import { apiFetch } from '../lib/api';

function getCurrentUserId() {
    try {
        return Number(JSON.parse(localStorage.getItem('courtsync_user') || '{}').id) || null;
    } catch (error) {
        console.error('Could not read the current user:', error);
        return null;
    }
}

export default function LobbyDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [lobby, setLobby] = useState(null);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const currentUserId = getCurrentUserId();

    const loadLobby = useCallback(async () => {
        const response = await apiFetch(`get_lobby?lobby_id=${encodeURIComponent(id)}`);
        const data = await response.json();
        if (!response.ok || data.status !== 'success') {
            throw new Error(data.message || `Request failed (${response.status}).`);
        }
        setLobby(data.lobby);
        setError('');
    }, [id]);

    useEffect(() => {
        let isCurrent = true;
        apiFetch(`get_lobby?lobby_id=${encodeURIComponent(id)}`)
            .then(async response => {
                const data = await response.json();
                if (!response.ok || data.status !== 'success') {
                    throw new Error(data.message || `Request failed (${response.status}).`);
                }
                if (isCurrent) setLobby(data.lobby);
            })
            .catch(fetchError => {
                console.error('Could not load lobby details:', fetchError);
                if (isCurrent) setError(fetchError.message || 'Could not load this lobby.');
            })
            .finally(() => {
                if (isCurrent) setIsLoading(false);
            });

        return () => {
            isCurrent = false;
        };
    }, [id]);

    const handleMembership = async () => {
        if (!localStorage.getItem('courtsync_token')) {
            alert('Please log in to join a squad lobby.');
            navigate('/login');
            return;
        }

        if (!lobby?.is_joined && !window.confirm(
            `Join this lobby? The estimated split is ₱${Number(lobby.split_price).toFixed(2)} per player. Coordinate any payment directly with the host; CourtSync does not collect it.`
        )) return;

        setIsSubmitting(true);
        try {
            const response = await apiFetch(lobby.is_joined ? 'leave_game' : 'join_game', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ game_id: lobby.game_id }),
            });
            const data = await response.json();
            if (!response.ok || data.status !== 'success') {
                throw new Error(data.message || `Request failed (${response.status}).`);
            }
            await loadLobby();
            alert(data.message);
        } catch (actionError) {
            console.error('Could not update lobby membership:', actionError);
            alert(actionError.message || 'Could not update your lobby membership.');
            try {
                await loadLobby();
            } catch (refreshError) {
                console.error('Could not refresh lobby details:', refreshError);
                setError(refreshError.message || 'Could not refresh lobby details.');
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="min-h-screen bg-slate-50 p-6 md:p-8">
            <div className="max-w-4xl mx-auto">
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center gap-2 text-gray-500 hover:text-gray-900 font-bold mb-8 transition"
                >
                    <ArrowLeft className="w-5 h-5" /> Back to Squad Lobbies
                </button>

                <section className="bg-white rounded-3xl p-8 md:p-10 shadow-sm border border-gray-100">
                    {isLoading ? (
                        <p className="text-gray-500 text-center" aria-live="polite">Loading lobby details...</p>
                    ) : error ? (
                        <div role="alert">
                            <h1 className="text-3xl font-black text-gray-900 mb-4">Lobby unavailable</h1>
                            <p className="text-gray-500">{error}</p>
                        </div>
                    ) : (
                        <>
                            <div className="flex flex-wrap justify-between items-start gap-4 mb-8">
                                <div>
                                    <p className="text-sm font-black text-blue-600 uppercase tracking-widest">{lobby.sport_type}</p>
                                    <h1 className="text-3xl md:text-4xl font-black text-gray-900 mt-2">{lobby.court_name}</h1>
                                    <p className="text-gray-500 mt-2">Hosted by {lobby.host_name}</p>
                                </div>
                                <span className={`px-4 py-2 rounded-full font-bold ${lobby.status === 'Open' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}>
                                    {lobby.status}
                                </span>
                            </div>

                            <div className="grid gap-5 text-gray-700">
                                <p className="flex items-center gap-3"><MapPin className="w-5 h-5 text-blue-600" />{lobby.location}</p>
                                <p className="flex items-center gap-3"><CalendarDays className="w-5 h-5 text-blue-600" />{new Date(lobby.schedule_time).toLocaleString()}</p>
                                <p className="flex items-center gap-3"><Users className="w-5 h-5 text-blue-600" />{lobby.current_players} / {lobby.max_players} players</p>
                            </div>

                            <div className="mt-8 border-t pt-6">
                                <p className="text-sm font-bold text-gray-500">Estimated split per player</p>
                                <p className="text-3xl font-black text-blue-600">₱{Number(lobby.split_price).toFixed(2)}</p>
                                <p className="text-xs text-gray-500 mt-2">Estimate only. Coordinate payment directly with the host. CourtSync does not collect or verify player split payments.</p>
                            </div>

                            {lobby.is_joined && (
                                <p className="mt-6 p-4 rounded-xl bg-emerald-50 text-emerald-800 font-bold" role="status">
                                    You are in this lobby.
                                </p>
                            )}

                            <button
                                type="button"
                                disabled={isSubmitting || (!lobby.is_joined && !lobby.is_joinable) || lobby.host_id === currentUserId}
                                onClick={handleMembership}
                                className={`w-full mt-6 py-3 rounded-xl font-black text-white transition disabled:cursor-not-allowed disabled:bg-gray-300 ${
                                    lobby.is_joined ? 'bg-rose-600 hover:bg-rose-700' : 'bg-blue-600 hover:bg-blue-700'
                                }`}
                            >
                                {isSubmitting ? 'Updating...' : lobby.is_joined ? 'Leave lobby' :
                                    lobby.host_id === currentUserId ? 'You are the host' :
                                        lobby.is_joinable ? 'Join lobby' : 'Lobby is not accepting players'}
                            </button>
                        </>
                    )}
                </section>
            </div>
        </main>
    );
}

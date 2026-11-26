import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Heart, MapPin, Shield } from 'lucide-react';
import { apiFetch } from '../lib/api';

function parseList(value) {
    if (Array.isArray(value)) return value.filter(Boolean).map(String);
    if (typeof value !== 'string' || !value.trim()) return [];

    try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) return parsed.filter(Boolean).map(String);
    } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
    }

    return value.split(/\r?\n/).map(item => item.trim()).filter(Boolean);
}

export default function CourtDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [court, setCourt] = useState(null);
    const [error, setError] = useState('');
    const [isFavorite, setIsFavorite] = useState(false);

    useEffect(() => {
        window.scrollTo(0, 0);
        let isCurrent = true;

        apiFetch(`get_court?court_id=${encodeURIComponent(id)}`)
            .then(async response => {
                const data = await response.json();
                if (!response.ok || data.status !== 'success') {
                    throw new Error(data.message || `Request failed (${response.status}).`);
                }
                if (isCurrent) setCourt(data.court);
            })
            .catch(fetchError => {
                console.error('Could not load court details:', fetchError);
                if (isCurrent) setError(fetchError.message || 'Could not load this court.');
            });

        return () => {
            isCurrent = false;
        };
    }, [id]);

    const amenities = parseList(court?.amenities);
    const rules = parseList(court?.house_rules);

    return (
        <div className="min-h-screen bg-gray-50 text-gray-900 font-sans pb-24">
            <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
                <div className="container mx-auto px-6 py-4 flex items-center justify-between">
                    <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-500 hover:text-blue-600 transition font-bold">
                        <ArrowLeft className="w-5 h-5" /> Back to Search
                    </button>
                    <span className="text-xl font-black tracking-tight text-blue-600">CourtSync</span>
                    <button
                        onClick={() => setIsFavorite(!isFavorite)}
                        aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                        className={`p-2 rounded-full transition ${isFavorite ? 'bg-red-50 text-red-500' : 'bg-gray-100 text-gray-400 hover:text-red-500'}`}
                    >
                        <Heart className={`w-5 h-5 ${isFavorite ? 'fill-current' : ''}`} />
                    </button>
                </div>
            </nav>

            {error ? (
                <main className="container mx-auto px-6 py-16 max-w-3xl text-center">
                    <h1 className="text-2xl font-black mb-3">Court unavailable</h1>
                    <p className="text-gray-600 mb-6">{error}</p>
                    <button onClick={() => navigate('/map')} className="bg-blue-600 text-white font-bold px-6 py-3 rounded-xl">
                        Back to courts
                    </button>
                </main>
            ) : !court ? (
                <main className="container mx-auto px-6 py-16 max-w-3xl text-center text-gray-500" aria-live="polite">
                    Loading court details...
                </main>
            ) : (
                <main className="container mx-auto px-6 pt-8 max-w-6xl">
                    <div className="mb-10 h-[40vh] min-h-64 rounded-3xl overflow-hidden relative bg-slate-200">
                        {court.image_url && (
                            <img src={court.image_url} alt={court.name} className="w-full h-full object-cover" />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-gray-900/80 to-transparent"></div>
                        <div className="absolute bottom-6 left-8 right-8">
                            <span className="px-3 py-1 bg-blue-600 text-white font-black text-[10px] uppercase tracking-widest rounded-md mb-3 inline-block">
                                {court.sport_type}
                            </span>
                            <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight mb-2">{court.name}</h1>
                            <p className="text-gray-200 font-medium flex items-center gap-2">
                                <MapPin className="w-5 h-5 text-blue-400" /> {court.address || court.location}
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
                        <div className="lg:col-span-2 space-y-8">
                            <section className="flex flex-wrap gap-6 pb-6 border-b border-gray-200">
                                <p><span className="font-bold text-gray-500">Sport:</span> {court.sport_type}</p>
                                <p><span className="font-bold text-gray-500">Status:</span> {court.status}</p>
                                {court.phone && <p><span className="font-bold text-gray-500">Contact:</span> {court.phone}</p>}
                            </section>

                            <section>
                                <h2 className="text-2xl font-black mb-4">About the Facility</h2>
                                <p className="text-gray-600 leading-relaxed font-medium">{court.description || 'No description provided.'}</p>
                            </section>

                            {amenities.length > 0 && (
                                <section>
                                    <h2 className="text-2xl font-black mb-6">Amenities</h2>
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                        {amenities.map((amenity, index) => (
                                            <div key={`${amenity}-${index}`} className="flex items-center gap-3 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
                                                <CheckCircle2 className="w-5 h-5 text-blue-600" />
                                                <span className="font-bold text-gray-700">{amenity}</span>
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            )}

                            {rules.length > 0 && (
                                <section className="bg-orange-50 border border-orange-100 rounded-[2rem] p-8">
                                    <h2 className="text-xl font-black text-orange-900 mb-4 flex items-center gap-2">
                                        <Shield className="w-5 h-5 text-orange-500" /> Facility Rules
                                    </h2>
                                    <ul className="space-y-3">
                                        {rules.map((rule, index) => (
                                            <li key={`${rule}-${index}`} className="flex items-start gap-3 text-orange-800 font-medium">
                                                <CheckCircle2 className="w-5 h-5 text-orange-500 shrink-0 mt-0.5" />
                                                <span>{rule}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            )}
                        </div>

                        <aside className="lg:col-span-1">
                            <div className="sticky top-28 bg-white p-6 md:p-8 rounded-[2rem] border border-gray-200 shadow-2xl">
                                <p className="text-gray-500 font-bold text-xs uppercase tracking-widest mb-1">Base Rate</p>
                                <p className="text-4xl font-black text-blue-600 tracking-tight mb-6">
                                    ₱{Number(court.base_price).toLocaleString()} <span className="text-base text-gray-500">/ hour</span>
                                </p>
                                {court.cancellation_policy && (
                                    <p className="text-sm text-gray-600 border-t pt-4">
                                        Cancellation policy: <strong>{court.cancellation_policy}</strong>
                                    </p>
                                )}
                                <button
                                    onClick={() => navigate('/')}
                                    className="w-full mt-6 bg-blue-600 text-white font-black py-4 rounded-xl hover:bg-blue-700 transition"
                                >
                                    Browse booking times
                                </button>
                            </div>
                        </aside>
                    </div>
                </main>
            )}
        </div>
    );
}

import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { 
    Search, Navigation, ArrowLeft, Map as MapIcon, Calendar, Users
} from 'lucide-react';
import { apiFetch } from '../lib/api';

import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

L.Marker.prototype.options.icon = L.icon({
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

function CourtMapFocus({ court }) {
    const map = useMap();

    useEffect(() => {
        if (court && Number.isFinite(court.lat) && Number.isFinite(court.lng)) {
            map.flyTo([court.lat, court.lng], 15, { duration: 2 });
        }
    }, [court, map]);

    return null;
}

export default function CourtMap() {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    
    const [courts, setCourts] = useState([]);
    const [lobbies, setLobbies] = useState([]);
    const [lobbiesError, setLobbiesError] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCourt, setSelectedCourt] = useState(null);
    const activeTab = searchParams.get('view') === 'lobbies' ? 'lobbies' : 'courts';

    // 1. Fetch data from PHP backend
    useEffect(() => {
        apiFetch('get_courts')
            .then(res => res.json())
            .then(data => {
                const rows = Array.isArray(data) ? data : data.data || [];
                const processedData = rows.map(court => {
                    const lat = Number(court.latitude);
                    const lng = Number(court.longitude);
                    const hasCoordinates =
                        court.latitude !== null &&
                        court.latitude !== '' &&
                        court.longitude !== null &&
                        court.longitude !== '' &&
                        Number.isFinite(lat) &&
                        lat >= -90 &&
                        lat <= 90 &&
                        Number.isFinite(lng) &&
                        lng >= -180 &&
                        lng <= 180;

                    return {
                        ...court,
                        lat: hasCoordinates ? lat : null,
                        lng: hasCoordinates ? lng : null
                    };
                });
                setCourts(processedData);
            })
            .catch(err => console.error('Error fetching courts:', err));
    }, []);

    useEffect(() => {
        apiFetch('get_lobbies')
            .then(res => {
                if (!res.ok) throw new Error(`Request failed (${res.status})`);
                return res.json();
            })
            .then(data => {
                if (!Array.isArray(data)) throw new Error('Unexpected lobby response');
                setLobbies(data);
                setLobbiesError('');
            })
            .catch(err => {
                console.error('Error fetching lobbies:', err);
                setLobbiesError('Could not load open lobbies. Please try again later.');
            });
    }, []);

    // 2. Fly to a court when selected in the directory.
    const handleCourtClick = (court) => {
        setSelectedCourt(court.court_id);
    };

    const filteredCourts = courts.filter(court => 
        (court.name && court.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (court.sport_type && court.sport_type.toLowerCase().includes(searchQuery.toLowerCase()))
    );
    const filteredLobbies = lobbies.filter(lobby =>
        [lobby.host_name, lobby.sport_type, lobby.location]
            .some(value => value && value.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    const handleLobbyClick = (lobby) => {
        const court = courts.find(item => String(item.court_id) === String(lobby.court_id));
        if (court) handleCourtClick(court);
    };

    return (
        <div className="h-screen flex flex-col bg-white overflow-hidden font-sans">
            
            {/* Top Navigation */}
            <nav className="bg-white border-b border-gray-200 z-20 shrink-0">
                <div className="px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-6">
                        <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-full hover:bg-gray-100 transition text-gray-500">
                            <ArrowLeft className="w-5 h-5" />
                        </button>
                        <h1 className="text-xl font-black tracking-tight flex items-center gap-2">
                            <MapIcon className="w-6 h-6 text-blue-600" /> Court &amp; Squad Explorer
                        </h1>
                    </div>
                </div>
            </nav>

            <div className="flex-1 flex overflow-hidden relative">
                
                {/* LEFT SIDEBAR: Court Directory */}
                <div className="w-full md:w-96 bg-white flex flex-col border-r border-gray-200 z-10 shrink-0 shadow-[10px_0_30px_rgba(0,0,0,0.03)] h-full">
                    
                    {/* Search & Filters */}
                    <div className="p-6 border-b border-gray-200 space-y-4 shrink-0">
                        <div className="grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1">
                            <button
                                type="button"
                                onClick={() => setSearchParams({ view: 'courts' })}
                                className={`rounded-lg px-3 py-2 text-sm font-bold transition ${activeTab === 'courts' ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
                            >
                                Courts
                            </button>
                            <button
                                type="button"
                                onClick={() => setSearchParams({ view: 'lobbies' })}
                                className={`rounded-lg px-3 py-2 text-sm font-bold transition ${activeTab === 'lobbies' ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
                            >
                                Squad Lobbies
                            </button>
                        </div>
                        <div className="relative">
                            <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                            <input 
                                type="text" 
                                placeholder={activeTab === 'courts' ? 'Search courts by name or sport...' : 'Search lobbies by host, sport, or location...'}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 transition font-medium text-sm"
                            />
                        </div>
                    </div>

                    {/* Selected directory */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-3">
                        {activeTab === 'courts' && (filteredCourts.length > 0 ? filteredCourts.map(court => (
                            <div 
                                key={court.court_id}
                                onClick={() => handleCourtClick(court)}
                                className={`p-4 rounded-2xl cursor-pointer transition-all border ${selectedCourt === court.court_id ? 'bg-blue-50 border-blue-500 shadow-md shadow-blue-500/10' : 'bg-white border-gray-100 hover:border-gray-300 hover:shadow-sm'}`}
                            >
                                <div className="flex gap-4">
                                    <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-gray-200">
                                        <img src={court.image_url || "https://images.unsplash.com/photo-1504450758481-7338eba7524a?auto=format&fit=crop&q=80&w=300"} alt={court.name} className="w-full h-full object-cover" />
                                    </div>
                                    <div className="flex flex-col justify-center w-full">
                                        <div className="flex justify-between items-start mb-1">
                                            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">{court.sport_type}</p>
                                        </div>
                                        <h3 className={`font-black leading-tight mb-2 truncate ${selectedCourt === court.court_id ? 'text-blue-700' : 'text-gray-900'}`}>{court.name}</h3>
                                        <div className="flex justify-between items-center text-sm font-medium text-gray-500">
                                            <span className="flex items-center gap-1"><Navigation className="w-3 h-3" /> Map Pin</span>
                                            <span className="font-black text-gray-900">₱{court.base_price}<span className="text-xs text-gray-400 font-bold">/hr</span></span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                navigate(`/?book=${encodeURIComponent(court.court_id)}`);
                                            }}
                                            disabled={court.status === 'maintenance' || court.status === 'in-session'}
                                            className={`mt-3 w-full rounded-lg px-3 py-2 text-sm font-bold transition ${
                                                court.status === 'maintenance' || court.status === 'in-session'
                                                    ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                                                    : 'bg-blue-600 text-white hover:bg-blue-700'
                                            }`}
                                        >
                                            {court.status === 'maintenance' || court.status === 'in-session' ? 'Unavailable' : 'Book Now'}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )) : (
                            <div className="text-center p-8 text-gray-500 font-medium">No facilities found.</div>
                        ))}

                        {activeTab === 'lobbies' && (
                            lobbiesError ? (
                                <div className="p-6 text-center text-sm font-medium text-red-600">{lobbiesError}</div>
                            ) : filteredLobbies.length > 0 ? filteredLobbies.map(lobby => (
                                <div
                                    key={lobby.lobby_id}
                                    onClick={() => handleLobbyClick(lobby)}
                                    className="rounded-2xl border border-gray-100 bg-white p-4 transition hover:border-blue-300 hover:shadow-sm"
                                >
                                    <div className="mb-3 flex items-start justify-between gap-2">
                                        <div>
                                            <p className="font-black text-gray-900">{lobby.host_name || 'Open Squad'}</p>
                                            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">{lobby.sport_type}</p>
                                        </div>
                                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">{lobby.status}</span>
                                    </div>
                                    <p className="mb-2 text-sm text-gray-600">{lobby.location}</p>
                                    <div className="mb-4 flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium text-gray-500">
                                        <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{new Date(lobby.schedule_time).toLocaleString()}</span>
                                        <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{lobby.current_players} / {lobby.max_players} players</span>
                                    </div>
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="font-black text-emerald-600">₱{lobby.split_price} split</span>
                                        <button
                                            type="button"
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                navigate(`/lobby/${lobby.lobby_id}`);
                                            }}
                                            className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-700"
                                        >
                                            View Lobby
                                        </button>
                                    </div>
                                </div>
                            )) : (
                                <div className="p-8 text-center text-sm font-medium text-gray-500">
                                    No open squad lobbies found.
                                </div>
                            )
                        )}
                    </div>
                </div>

                {/* RIGHT AREA: Court map */}
                <div className="flex-1 relative h-full bg-gray-100">
                    <MapContainer
                        center={[10.3157, 123.9593]}
                        zoom={12.5}
                        className="absolute inset-0 h-full w-full"
                    >
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        <CourtMapFocus court={courts.find(court => String(court.court_id) === String(selectedCourt))} />
                        {courts.filter(court => Number.isFinite(court.lat) && Number.isFinite(court.lng)).map(court => (
                            <Marker
                                key={court.court_id}
                                position={[court.lat, court.lng]}
                                eventHandlers={{ click: () => setSelectedCourt(court.court_id) }}
                            >
                                <Popup>
                                    <div className="text-center">
                                        <h3 className="mb-1 font-black text-gray-900">{court.name}</h3>
                                        <p className="mb-2 text-xs text-gray-500">{court.location}</p>
                                        <p className="font-extrabold text-blue-600">₱{Number(court.base_price || 0).toFixed(2)} / hr</p>
                                        <button
                                            type="button"
                                            onClick={() => navigate(`/?book=${encodeURIComponent(court.court_id)}`)}
                                            disabled={court.status === 'maintenance' || court.status === 'in-session'}
                                            className={`mt-3 rounded-lg px-4 py-2 text-sm font-bold transition ${
                                                court.status === 'maintenance' || court.status === 'in-session'
                                                    ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                                                    : 'bg-blue-600 text-white hover:bg-blue-700'
                                            }`}
                                        >
                                            {court.status === 'maintenance' || court.status === 'in-session' ? 'Unavailable' : 'Book Now'}
                                        </button>
                                    </div>
                                </Popup>
                            </Marker>
                        ))}
                    </MapContainer>
                    {courts.length > 0 && !courts.some(court => Number.isFinite(court.lat) && Number.isFinite(court.lng)) && (
                        <div className="absolute bottom-5 left-1/2 z-[1000] -translate-x-1/2 rounded-xl bg-white/95 px-4 py-3 text-center text-sm font-medium text-gray-600 shadow-lg">
                            Court locations are not available yet. Add valid coordinates to show map pins.
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}
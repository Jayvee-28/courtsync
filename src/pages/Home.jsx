import { useCallback, useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import {
    Search, Map as MapIcon, LayoutGrid, Heart, Star,
    MapPin, Car, Lock, ShoppingBag, Moon, Sun, LogOut, User, Trash2,
    X, Calendar, Clock, Users, Globe,
    MessageSquare, CheckCircle2, Trophy, ArrowRight,
    Activity, BarChart3
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import PlayerNotifications from '../components/PlayerNotifications';

function getManilaDateTime() {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Manila',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
    return {
        date: `${values.year}-${values.month}-${values.day}`,
        minutes: Number(values.hour) * 60 + Number(values.minute),
    };
}

async function fetchCourtOccupancy(courtId) {
    const response = await apiFetch(`check_occupancy?court_id=${encodeURIComponent(courtId)}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`Request failed (${response.status})`);

    const data = await response.json();
    if (typeof data.is_occupied !== 'boolean') {
        throw new Error('Unexpected occupancy response');
    }

    return data.is_occupied;
}

// Fix for default Leaflet icons not showing up in React
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

function Home() {
    // 1. STATE DECLARATIONS

    const [reviews, setReviews] = useState([]);
    const [avgRating, setAvgRating] = useState(5.0);
    const [showReviewForm, setShowReviewForm] = useState(false);
    const [newReview, setNewReview] = useState({ user_name: '', rating: 5, comment: '' });

    const [courts, setCourts] = useState([]);
    const [isCourtsLoading, setIsCourtsLoading] = useState(true);
    const [courtsError, setCourtsError] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [activeCategory, setActiveCategory] = useState('All');
    const [user, setUser] = useState(() => {
        const loggedInUser = localStorage.getItem('courtsync_user');
        return loggedInUser ? JSON.parse(loggedInUser) : null;
    });
    const [playerBookings, setPlayerBookings] = useState([]);
    const [isPlayerBookingsLoading, setIsPlayerBookingsLoading] = useState(true);
    const [playerBookingsError, setPlayerBookingsError] = useState('');
    const [showAuthPrompt, setShowAuthPrompt] = useState(false);
    const [guestBookingCourtId, setGuestBookingCourtId] = useState(null);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [favorites, setFavorites] = useState(() => {
        const savedFavorites = localStorage.getItem('courtsync_favorites');
        return savedFavorites ? JSON.parse(savedFavorites) : [];
    });
    const [sortOption, setSortOption] = useState('recommended');
    const [viewMode, setViewMode] = useState('grid');
    const [isPublic, setIsPublic] = useState(false);
    const [openSpots, setOpenSpots] = useState(5);
    const [publicGames, setPublicGames] = useState([]);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedDate, setSelectedDate] = useState(() => getManilaDateTime().date);
    const [bookedSlots, setBookedSlots] = useState([]);
    const [isAvailabilityLoading, setIsAvailabilityLoading] = useState(false);
    const [availabilityError, setAvailabilityError] = useState('');
    const [availabilityRefreshKey, setAvailabilityRefreshKey] = useState(0);
    const [selectedSlot, setSelectedSlot] = useState(null);

    // Generate time slots from 6 AM to 10 PM
    const timeSlots = [
        "06:00 AM", "07:00 AM", "08:00 AM", "09:00 AM", "10:00 AM", "11:00 AM",
        "12:00 PM", "01:00 PM", "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM",
        "06:00 PM", "07:00 PM", "08:00 PM", "09:00 PM", "10:00 PM"
    ];

    const [selectedCourt, setSelectedCourt] = useState(null);
    const [playerCount, setPlayerCount] = useState(1);

    const [addBall, setAddBall] = useState(false);
    const [addScoreboard, setAddScoreboard] = useState(false);
    const [addReferee, setAddReferee] = useState(false);

    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState('gcash');
    const [referenceNumber, setReferenceNumber] = useState('');
    const [bookingDetails, setBookingDetails] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const requestedBookingCourtId = searchParams.get('book');
    const manilaNow = getManilaDateTime();

    // 2. MODAL CONTROLLERS
    const openModal = useCallback((court) => {
        if (!user) {
            setGuestBookingCourtId(court.court_id);
            setShowAuthPrompt(true);
            return;
        }
        setBookedSlots([]);
        setIsAvailabilityLoading(true);
        setAvailabilityError('');
        setSelectedSlot(null);
        setSelectedCourt(court);
        setIsModalOpen(true);
    }, [user]);

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedCourt(null);
        setPlayerCount(1); setIsPublic(false); setOpenSpots(5);
        setAddBall(false); setAddScoreboard(false); setAddReferee(false);
    };

    useEffect(() => {
        if (!isModalOpen || !selectedCourt) return;

        let isCurrent = true;
        let requestId = 0;
        const loadBookedSlots = async () => {
            const currentRequestId = ++requestId;
            try {
                const response = await apiFetch(
                    `get_booked_slots?court_id=${encodeURIComponent(selectedCourt.court_id)}&date=${encodeURIComponent(selectedDate)}`,
                    { cache: 'no-store' }
                );
                if (!response.ok) throw new Error(`Request failed (${response.status})`);

                const data = await response.json();
                if (!Array.isArray(data) || data.some(slot => typeof slot !== 'string')) {
                    throw new Error('Unexpected availability response');
                }

                if (isCurrent && currentRequestId === requestId) {
                    setBookedSlots(data);
                    setAvailabilityError('');
                    setSelectedSlot(current => current && data.includes(current) ? null : current);
                }
            } catch (error) {
                if (isCurrent && currentRequestId === requestId) {
                    console.error('Could not load booking availability:', error);
                    setAvailabilityError('Availability could not be loaded. Retry before choosing a time.');
                    setSelectedSlot(null);
                }
            } finally {
                if (isCurrent && currentRequestId === requestId) {
                    setIsAvailabilityLoading(false);
                }
            }
        };

        loadBookedSlots();
        const refreshInterval = window.setInterval(loadBookedSlots, 30_000);
        return () => {
            isCurrent = false;
            window.clearInterval(refreshInterval);
        };
    }, [availabilityRefreshKey, isModalOpen, selectedCourt, selectedDate]);
    useEffect(() => {
        apiFetch('get_reviews')
            .then(res => res.json())
            .then(data => {
                if (data.status === 'success') {
                    setReviews(data.reviews);
                    setAvgRating(data.average);
                }
            })
            .catch(err => console.error(err));
    }, []);

    useEffect(() => {
        if (!requestedBookingCourtId) return;

        const court = courts.find(item => String(item.court_id) === requestedBookingCourtId);
        if (!court) return;

        const nextSearchParams = new URLSearchParams(searchParams);
        nextSearchParams.delete('book');

        const timeoutId = window.setTimeout(() => {
            setSearchParams(nextSearchParams, { replace: true });

            if (!user) {
                navigate('/login', { state: { bookingCourtId: court.court_id } });
                return;
            }

            openModal(court);
        }, 0);

        return () => window.clearTimeout(timeoutId);
    }, [courts, navigate, openModal, requestedBookingCourtId, searchParams, setSearchParams, user]);

    // 4. DATA FETCHING LIFECYCLE
    useEffect(() => {
        apiFetch('get_courts')
            .then(res => {
                if (!res.ok) throw new Error(`Request failed (${res.status})`);
                return res.json();
            })
            .then(async (data) => {
                if (!Array.isArray(data)) throw new Error('Unexpected courts response');
                const apiError = data.find(court => court?.error);
                if (apiError) throw new Error(apiError.message || 'Could not load courts');

                const courtsWithStatus = await Promise.all(data.map(async (court) => {
                    try {
                        const isOccupied = await fetchCourtOccupancy(court.court_id);
                        return {
                            ...court,
                            isOccupied,
                            rating: (Math.random() * (5.0 - 4.0) + 4.0).toFixed(1),
                            reviewsCount: Math.floor(Math.random() * 200) + 15
                        };
                    } catch (error) {
                        console.error(`Could not load availability for court ${court.court_id}:`, error);
                        return { ...court, isOccupied: null, rating: '4.8', reviewsCount: 42 };
                    }
                }));
                setCourts(courtsWithStatus);
            })
            .catch(error => {
                console.error('Could not load courts:', error);
                setCourtsError('Could not load courts. Please refresh and try again.');
            })
            .finally(() => setIsCourtsLoading(false));

        apiFetch('get_public_games')
            .then(res => res.json())
            .then(data => { if (Array.isArray(data)) setPublicGames(data); })
            .catch(err => console.error(err));

    }, []);

    useEffect(() => {
        if (user?.role !== 'player') return undefined;

        let isCurrent = true;
        apiFetch(`get_user_bookings?user_id=${encodeURIComponent(user.id)}`)
            .then(async response => {
                if (!response.ok) throw new Error(`Request failed (${response.status}).`);
                const data = await response.json();
                if (!Array.isArray(data)) throw new Error('Unexpected bookings response.');
                if (isCurrent) setPlayerBookings(data);
            })
            .catch(error => {
                console.error('Could not load player bookings:', error);
                if (isCurrent) setPlayerBookingsError('Your booking summary could not be loaded.');
            })
            .finally(() => {
                if (isCurrent) setIsPlayerBookingsLoading(false);
            });

        return () => {
            isCurrent = false;
        };
    }, [user?.id, user?.role]);

    useEffect(() => {
        if (courts.length === 0) return;

        let isCurrent = true;
        const refreshOccupancy = async () => {
            const occupancyResults = await Promise.all(courts.map(async court => {
                try {
                    return [String(court.court_id), await fetchCourtOccupancy(court.court_id)];
                } catch (error) {
                    console.error(`Could not refresh availability for court ${court.court_id}:`, error);
                    return [String(court.court_id), null];
                }
            }));

            if (!isCurrent) return;
            const occupancyByCourtId = new Map(occupancyResults);
            setCourts(currentCourts => {
                let changed = false;
                const updatedCourts = currentCourts.map(court => {
                    const isOccupied = occupancyByCourtId.get(String(court.court_id));
                    if (isOccupied === undefined || court.isOccupied === isOccupied) return court;
                    changed = true;
                    return { ...court, isOccupied };
                });
                return changed ? updatedCourts : currentCourts;
            });
        };

        const refreshInterval = window.setInterval(refreshOccupancy, 30_000);
        return () => {
            isCurrent = false;
            window.clearInterval(refreshInterval);
        };
    }, [courts]);


    const handleReviewSubmit = async (e) => {
        e.preventDefault();
        try {
            const response = await apiFetch('submit_review', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newReview)
            });
            const data = await response.json();
            if (data.status === 'success') {
                alert('Thanks for your feedback!');
                setShowReviewForm(false);
                window.location.reload();
            } else {
                alert('Error: ' + data.message);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleReviewClick = () => {
        if (!user) {
            setGuestBookingCourtId(null);
            setShowAuthPrompt(true);
            return;
        }
        setNewReview(current => ({ ...current, user_name: user.name || current.user_name }));
        setShowReviewForm(true);
    };

    // 5. HELPER FUNCTIONS
    const scrollToCourts = () => {
        setViewMode('map');
        setTimeout(() => {
            const courtsSection = document.getElementById('courts-section');
            if (courtsSection) courtsSection.scrollIntoView({ behavior: 'smooth' });
        }, 100);
    };

    const toggleFavorite = (courtId) => {
        let updatedFavs = favorites.includes(courtId) ? favorites.filter(id => id !== courtId) : [...favorites, courtId];
        setFavorites(updatedFavs);
        localStorage.setItem('courtsync_favorites', JSON.stringify(updatedFavs));
    };

    const filteredCourts = courts.filter((court) => {
        const matchesSearch = court.name.toLowerCase().includes(searchQuery.toLowerCase()) || court.location.toLowerCase().includes(searchQuery.toLowerCase());
        let matchesCategory = activeCategory === 'All' ? true : activeCategory === 'Favorites' ? favorites.includes(court.court_id) : court.sport_type.toLowerCase() === activeCategory.toLowerCase();
        return matchesSearch && matchesCategory;
    }).sort((a, b) => {
        if (sortOption === 'price_asc') return parseFloat(a.base_price) - parseFloat(b.base_price);
        if (sortOption === 'price_desc') return parseFloat(b.base_price) - parseFloat(a.base_price);
        if (sortOption === 'rating_desc') return parseFloat(b.rating) - parseFloat(a.rating);
        return 0;
    });

    const handleLogoutClick = () => setIsLogoutModalOpen(true);
    const confirmLogout = () => {
        localStorage.removeItem('courtsync_user');
        localStorage.removeItem('courtsync_token');
        setUser(null);
        setIsLogoutModalOpen(false);
        navigate('/');
    };

    const handleJoinGame = async (game) => {
        if (!user) {
            setGuestBookingCourtId(null);
            setShowAuthPrompt(true);
            return;
        }
        const splitCost = Number(game.split_price ?? (game.amount / (game.total_spots + 1))).toFixed(2);

        if (!window.confirm(`Join this squad? The estimated split is ₱${splitCost}. Coordinate payment directly with the host; CourtSync does not collect it.`)) return;

        try {
            const response = await apiFetch('join_game', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ game_id: game.game_id })
            });
            const data = await response.json();
            if (!response.ok || data.status !== 'success') {
                throw new Error(data.message || `Request failed (${response.status}).`);
            }
            alert(data.message);
            const refresh = await apiFetch('get_public_games');
            const refreshedGames = await refresh.json();
            if (!refresh.ok || !Array.isArray(refreshedGames)) {
                throw new Error('You joined, but the lobby list could not be refreshed.');
            }
            setPublicGames(refreshedGames);
        } catch (error) {
            console.error('Could not join squad lobby:', error);
            alert(error.message || 'Could not join this lobby.');
        }
    };

    const calculateTotal = () => {
        if (!selectedSlot || !selectedCourt) return { total: 0, isPeak: false, addonsTotal: 0 };
        const [slotTime, period] = selectedSlot.split(' ');
        let hour = Number.parseInt(slotTime.split(':')[0], 10);
        if (period === 'PM' && hour !== 12) hour += 12;
        if (period === 'AM' && hour === 12) hour = 0;
        const isPeak = hour >= 17 && hour <= 21;
        const baseTotal = parseFloat(selectedCourt.base_price);
        const surgeTotal = isPeak ? (baseTotal * 1.2) : baseTotal;
        let addonsPrice = 0;
        if (addBall) addonsPrice += 50;
        if (addScoreboard) addonsPrice += 150;
        if (addReferee) addonsPrice += 300;
        return { total: (surgeTotal + addonsPrice).toFixed(2), isPeak, surgeAmount: (baseTotal * 0.2).toFixed(2), addonsTotal: addonsPrice };
    };

    const handleDeleteCourt = (court_id) => {
        if (!window.confirm("Are you sure you want to permanently delete this court?")) return;
        apiFetch('delete_court', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ court_id: court_id })
        })
            .then(res => res.json())
            .then(data => { if (data.status === 'success') setCourts(courts.filter(c => c.court_id !== court_id)); else alert(data.message); })
            .catch(err => console.error(err));
    };

    const handleBookingSubmit = (e) => {
        e.preventDefault();
        if (!selectedCourt || !selectedDate || !selectedSlot) return;

        setBookingDetails({
            court: selectedCourt,
            date: selectedDate,
            startTime: selectedSlot,
            isPublic,
            openSpots,
            totalPrice: calculateTotal().total,
            addons: { ball: addBall, scoreboard: addScoreboard, referee: addReferee },
        });

        setIsModalOpen(false);
        setIsPaymentModalOpen(true);
    };

    const handleConfirmPayment = async (e) => {
        e.preventDefault();
        setIsProcessing(true);
        try {
            const response = await apiFetch('book_court', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: user.id,
                    court_id: bookingDetails.court.court_id,
                    date: bookingDetails.date,
                    start_time: bookingDetails.startTime,
                    is_public: bookingDetails.isPublic,
                    open_spots: bookingDetails.openSpots,
                    amount: bookingDetails.totalPrice,
                    addons: bookingDetails.addons,
                    payment_method: paymentMethod,
                    payment_reference: referenceNumber
                })
            });
            const data = await response.json();

            if (response.status === 401) {
                localStorage.removeItem('courtsync_user');
                localStorage.removeItem('courtsync_token');
                setUser(null);
                navigate('/login', {
                    state: {
                        bookingCourtId: bookingDetails.court.court_id,
                        sessionExpired: true,
                    },
                });
                return;
            }

            if (!response.ok || data.status !== 'success') {
                throw new Error(data.message || `Request failed (${response.status}).`);
            }

            alert(data.message);
            setIsPaymentModalOpen(false);
            setReferenceNumber('');
            closeModal();
            navigate('/my-bookings');
        } catch (error) {
            console.error('Booking submission failed:', error);
            alert(error.message || 'Could not contact the server. Please try again.');
        } finally {
            setIsProcessing(false);
        }
    };

    const pricing = calculateTotal();
    const categories = ['All', 'Favorites', 'Basketball', 'Badminton', 'Tennis', 'Volleyball', 'Pickleball'];
    const upcomingBooking = playerBookings
        .filter(booking => {
            const status = String(booking.status || '').toLowerCase();
            if (!['pending', 'confirmed', 'active'].includes(status)) return false;
            const bookingDate = String(booking.date || '').slice(0, 10);
            const startTime = String(booking.start_time || '').slice(0, 5);
            if (!bookingDate || !startTime) return false;
            const [hours, minutes] = startTime.split(':').map(Number);
            const startMinutes = hours * 60 + minutes;
            return bookingDate > manilaNow.date ||
                (bookingDate === manilaNow.date && startMinutes > manilaNow.minutes);
        })
        .sort((a, b) => {
            const first = `${a.date || ''} ${a.start_time || ''}`;
            const second = `${b.date || ''} ${b.start_time || ''}`;
            return first.localeCompare(second);
        })[0];
    const matchesPlayed = playerBookings.filter(booking =>
        ['completed', 'attended'].includes(String(booking.status || '').toLowerCase())
    ).length;

    return (
        <div className={`min-h-screen relative transition-colors duration-500 font-sans ${isDarkMode ? 'bg-gray-900 text-gray-100' : 'bg-gray-50 text-gray-900'}`}>

            {/* NAVBAR */}
            <nav className={`fixed w-full z-50 transition-all ${isDarkMode ? 'bg-gray-900/90 border-gray-800' : 'bg-white/80 border-gray-100'} backdrop-blur-md border-b`}>
                <div className="container mx-auto px-6 py-4 flex justify-between items-center">
                    <Link to="/" onClick={() => window.scrollTo(0, 0)} className="text-2xl font-black tracking-tight text-blue-600">CourtSync</Link>

                    <div className="hidden md:flex space-x-8 items-center font-medium text-sm">
                        <Link to="/" onClick={() => window.scrollTo(0, 0)} className="hover:text-blue-600 transition">Home</Link>
                        <button onClick={scrollToCourts} className="hover:text-blue-600 transition">Find Courts</button>
                        {user && <Link to="/my-bookings" className="hover:text-blue-600 transition">My Bookings</Link>}

                        <Link to="/about" className="hover:text-blue-600 transition">About Us</Link>
                        <Link to="/support" className="hover:text-blue-600 transition">Help & Support</Link>

                        {user?.role === 'admin' && (
                            <Link to="/admin" className="text-yellow-600 hover:text-yellow-700 transition font-bold">Admin Panel</Link>
                        )}
                        {user?.role === 'owner' && (
                            <Link to="/owner-dashboard" className="text-green-600 hover:text-green-700 transition font-bold">Owner Dashboard</Link>
                        )}
                    </div>

                    <div className="flex items-center space-x-4">
                        <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition">
                            {isDarkMode ? <Sun className="w-5 h-5 text-yellow-400" /> : <Moon className="w-5 h-5 text-gray-600" />}
                        </button>

                        {user ? (
                            <div className="flex items-center space-x-3">
                                {user.role === 'player' && <PlayerNotifications darkMode={isDarkMode} />}
                                <Link to="/profile" className="flex items-center space-x-2 text-sm font-bold bg-gray-100 dark:bg-gray-800 px-4 py-2 rounded-full hover:bg-gray-200 transition">
                                    <User className="w-4 h-4" />
                                    <span>{user.name}</span>
                                </Link>

                                <button onClick={handleLogoutClick} className="p-2 rounded-full text-gray-500 hover:text-red-500 hover:bg-red-50 transition">
                                    <LogOut className="w-5 h-5" />
                                </button>
                            </div>
                        ) : (
                            <Link to="/login" className="bg-blue-600 text-white px-6 py-2.5 rounded-full text-sm font-bold shadow-sm hover:bg-blue-700 transition">Log In</Link>
                        )}
                    </div>
                </div>
            </nav>

            {/* HERO SECTION */}
            <header className="pt-32 pb-16 px-6 lg:pt-40 lg:pb-24">
                <div className={`container mx-auto flex flex-col items-center ${user?.role === 'player' ? 'text-left' : 'text-center'}`}>
                    {user?.role === 'player' ? (
                        <div className={`mb-8 w-full max-w-6xl rounded-3xl border p-6 shadow-sm md:p-8 ${isDarkMode ? 'border-gray-700 bg-gray-800' : 'border-gray-100 bg-white'}`}>
                            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <p className="mb-2 text-xs font-black uppercase tracking-[0.2em] text-blue-600">Player dashboard</p>
                                    <h1 className={`text-3xl font-black tracking-tight md:text-4xl ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                        Welcome back, {user.name || 'Player'}
                                    </h1>
                                    <p className={`mt-2 font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                        Find your next game and get back on court.
                                    </p>
                                </div>
                                <Link
                                    to="/my-bookings"
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-5 py-3 font-bold text-white transition hover:bg-black dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100"
                                >
                                    <Calendar className="h-4 w-4" /> My Bookings
                                </Link>
                            </div>

                            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                                <div className={`rounded-2xl border p-5 ${isDarkMode ? 'border-gray-700 bg-gray-900/60' : 'border-blue-100 bg-blue-50/70'}`}>
                                    <div className="mb-3 flex items-center gap-2 text-blue-600">
                                        <Calendar className="h-4 w-4" />
                                        <p className="text-xs font-black uppercase tracking-wider">Next upcoming booking</p>
                                    </div>
                                    {isPlayerBookingsLoading ? (
                                        <p className="text-sm font-medium text-gray-500" role="status">Loading your bookings…</p>
                                    ) : playerBookingsError ? (
                                        <p className="text-sm font-medium text-red-500" role="alert">{playerBookingsError}</p>
                                    ) : upcomingBooking ? (
                                        <>
                                            <p className={`truncate text-lg font-black ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                                {upcomingBooking.court_name || 'Court reservation'}
                                            </p>
                                            <p className="mt-1 text-sm font-medium text-gray-500">
                                                {String(upcomingBooking.date).slice(0, 10)} · {String(upcomingBooking.start_time).slice(0, 5)}
                                            </p>
                                            <Link to="/my-bookings" className="mt-4 inline-flex items-center gap-2 text-sm font-black text-blue-600 hover:text-blue-700">
                                                View QR Pass <ArrowRight className="h-4 w-4" />
                                            </Link>
                                        </>
                                    ) : (
                                        <>
                                            <p className={`text-lg font-black ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>No upcoming booking</p>
                                            <button type="button" onClick={scrollToCourts} className="mt-4 text-sm font-black text-blue-600 hover:text-blue-700">
                                                Find a court <ArrowRight className="ml-1 inline h-4 w-4" />
                                            </button>
                                        </>
                                    )}
                                </div>

                                <div className={`rounded-2xl border p-5 ${isDarkMode ? 'border-gray-700 bg-gray-900/60' : 'border-purple-100 bg-purple-50/70'}`}>
                                    <div className="mb-3 flex items-center gap-2 text-purple-600">
                                        <Trophy className="h-4 w-4" />
                                        <p className="text-xs font-black uppercase tracking-wider">Total matches played</p>
                                    </div>
                                    <p className={`text-3xl font-black ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                        {isPlayerBookingsLoading ? '—' : matchesPlayed}
                                    </p>
                                    <p className="mt-1 text-sm font-medium text-gray-500">Completed court bookings</p>
                                </div>

                                <div className={`rounded-2xl border p-5 ${isDarkMode ? 'border-gray-700 bg-gray-900/60' : 'border-rose-100 bg-rose-50/70'}`}>
                                    <div className="mb-3 flex items-center gap-2 text-rose-600">
                                        <Heart className="h-4 w-4" />
                                        <p className="text-xs font-black uppercase tracking-wider">Saved courts</p>
                                    </div>
                                    <p className={`text-3xl font-black ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{favorites.length}</p>
                                    <p className="mt-1 text-sm font-medium text-gray-500">Your favorites, ready to book</p>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <>
                            <h1 className="text-5xl lg:text-7xl font-black tracking-tight mb-6 leading-tight">
                                Elevate Your Game.<br />
                                <span className="text-blue-600">Book Your Court Instantly.</span>
                            </h1>
                            <p className={`text-lg mb-10 max-w-2xl ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                Precision sports management at your fingertips. Find available courts, secure your slot, and hit the ground running with real-time availability.
                            </p>
                        </>
                    )}

                    <div className={`w-full max-w-4xl p-2 rounded-2xl flex flex-col md:flex-row items-center gap-2 shadow-xl border ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
                        <div className="flex-1 flex items-center px-4 py-3 w-full">
                            <Search className="w-5 h-5 text-gray-400 mr-3" />
                            <input
                                type="text"
                                placeholder="Search courts or locations..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-transparent focus:outline-none text-gray-700 dark:text-gray-200"
                            />
                        </div>
                        <div className="hidden md:block w-px h-8 bg-gray-200 dark:bg-gray-700"></div>
                        <div className="px-4 py-3 w-full md:w-auto">
                            <select
                                value={sortOption}
                                onChange={(e) => setSortOption(e.target.value)}
                                className="w-full bg-transparent focus:outline-none text-gray-700 dark:text-gray-200 font-medium cursor-pointer"
                            >
                                <option value="recommended">Sort: Recommended</option>
                                <option value="price_asc">Price: Low to High</option>
                                <option value="price_desc">Price: High to Low</option>
                                <option value="rating_desc">Highest Rated</option>
                            </select>
                        </div>
                        <div className="flex w-full md:w-auto gap-2">
                            <button
                                onClick={scrollToCourts}
                                className="flex-1 md:flex-none bg-gray-900 hover:bg-black dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100 text-white px-6 py-4 rounded-xl font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-md"
                            >
                                <MapIcon className="w-5 h-5" /> Browse
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            <main id="courts-section" className="container mx-auto px-6 pb-24">
                <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
                    <div>
                        <h2 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Top Rated Courts</h2>
                        <p className={`text-sm mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Precision facilities ready for action.</p>
                    </div>

                    <div className="flex items-center space-x-4">
                        <div className={`flex p-1 rounded-xl shadow-sm border ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-200'}`}>
                            <button onClick={() => setViewMode('grid')} className={`px-4 py-2 rounded-lg text-sm font-bold transition flex items-center gap-2 ${viewMode === 'grid' ? 'bg-white dark:bg-gray-700 shadow-sm' : 'text-gray-500'}`}>
                                <LayoutGrid className="w-4 h-4" /> Grid
                            </button>
                            <button onClick={() => setViewMode('map')} className={`px-4 py-2 rounded-lg text-sm font-bold transition flex items-center gap-2 ${viewMode === 'map' ? 'bg-white dark:bg-gray-700 shadow-sm' : 'text-gray-500'}`}>
                                <MapIcon className="w-4 h-4" /> Map
                            </button>
                        </div>
                    </div>
                </div>

                <div className="flex space-x-3 overflow-x-auto pb-4 mb-8 scrollbar-hide">
                    {categories.map((category) => (
                        <button key={category} onClick={() => setActiveCategory(category)} className={`px-6 py-2.5 rounded-full text-sm font-bold whitespace-nowrap transition flex items-center gap-2 border ${activeCategory === category ? 'bg-gray-900 text-white border-gray-900 dark:bg-white dark:text-gray-900 dark:border-white' : 'bg-transparent text-gray-600 border-gray-200 hover:border-gray-900 dark:border-gray-700 dark:text-gray-400'}`}>
                            {category === 'Favorites' && <Heart className={`w-4 h-4 ${activeCategory === category ? 'text-red-500' : ''}`} />}
                            {category}
                        </button>
                    ))}
                </div>

                {viewMode === 'grid' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {isCourtsLoading ? (
                            <div className="col-span-full py-20 text-center text-lg font-medium text-gray-500" role="status">
                                Loading courts and availability...
                            </div>
                        ) : courtsError ? (
                            <div className="col-span-full py-20 text-center text-lg font-medium text-red-600" role="alert">
                                {courtsError}
                            </div>
                        ) : filteredCourts.length > 0 ? (
                            filteredCourts.map((court) => (
                                <div key={court.court_id} className={`group rounded-2xl overflow-hidden border transition duration-300 hover:shadow-xl flex flex-col ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
                                    <div className="relative h-60 overflow-hidden bg-gray-200">
                                        <img src={court.image_url} alt={court.name} className="w-full h-full object-cover transition duration-500 group-hover:scale-105" />

                                        <div className="absolute top-4 left-4 flex flex-col gap-2">
                                            {court.status === 'maintenance' ? (
                                                <span className="bg-orange-500 text-white text-xs px-3 py-1.5 rounded-md font-bold shadow-md">Maintenance</span>
                                            ) : court.isOccupied ? (
                                                <span className="bg-red-600/95 backdrop-blur text-white text-xs px-3 py-1.5 rounded-md font-bold flex items-center gap-2 shadow-lg border border-red-400">
                                                    <Clock className="w-3.5 h-3.5" /> In Session
                                                </span>
                                            ) : court.isOccupied === false ? (
                                                <span className="bg-green-500/90 backdrop-blur text-white text-xs px-3 py-1.5 rounded-md font-bold shadow-md">Available Now</span>
                                            ) : (
                                                <span className="bg-gray-600/90 backdrop-blur text-white text-xs px-3 py-1.5 rounded-md font-bold shadow-md">Availability unavailable</span>
                                            )}
                                        </div>

                                        <button onClick={() => toggleFavorite(court.court_id)} className="absolute top-4 right-4 p-2.5 bg-white/90 backdrop-blur rounded-full hover:bg-white transition shadow-sm">
                                            <Heart className={`w-5 h-5 ${favorites.includes(court.court_id) ? 'fill-red-500 text-red-500' : 'text-gray-400'}`} />
                                        </button>
                                    </div>

                                    <div className="p-6 flex-grow flex flex-col">
                                        <div className="flex justify-between items-start mb-2">
                                            <h3 className="text-xl font-bold tracking-tight">{court.name}</h3>
                                            <div className="flex items-center space-x-1 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded text-sm font-bold">
                                                <Star className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />
                                                <span>{court.rating}</span>
                                            </div>
                                        </div>

                                        <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 mb-5">
                                            <MapPin className="w-4 h-4 mr-1.5 opacity-70" />
                                            {court.location}
                                        </div>

                                        <div className="flex flex-wrap gap-2 mb-4">
                                            <span className="flex items-center text-xs font-semibold bg-gray-50 dark:bg-gray-700/50 text-gray-600 dark:text-gray-300 px-2.5 py-1.5 rounded-md border dark:border-gray-600"><Car className="w-3.5 h-3.5 mr-1.5 opacity-60" /> Parking</span>
                                            <span className="flex items-center text-xs font-semibold bg-gray-50 dark:bg-gray-700/50 text-gray-600 dark:text-gray-300 px-2.5 py-1.5 rounded-md border dark:border-gray-600"><Lock className="w-3.5 h-3.5 mr-1.5 opacity-60" /> Lockers</span>
                                            <span className="flex items-center text-xs font-semibold bg-gray-50 dark:bg-gray-700/50 text-gray-600 dark:text-gray-300 px-2.5 py-1.5 rounded-md border dark:border-gray-600"><ShoppingBag className="w-3.5 h-3.5 mr-1.5 opacity-60" /> Store</span>
                                        </div>

                                        {publicGames.filter(pg => pg.court_id === court.court_id).map((pg, index) => (
                                            <div key={index} className="mt-2 mb-4 bg-gradient-to-r from-indigo-500 to-purple-600 text-white p-3 rounded-lg shadow-sm flex justify-between items-center">
                                                <div>
                                                    <p className="text-[10px] font-black uppercase tracking-wider text-purple-200 mb-0.5">Looking for Group</p>
                                                    <p className="text-sm font-bold">{pg.host}'s Game @ {pg.start_time.slice(0, 5)}</p>
                                                </div>
                                                <button
                                                    onClick={() => handleJoinGame(pg)}
                                                    className="bg-white text-indigo-700 px-3 py-1.5 rounded-md text-sm font-black hover:bg-gray-100 transition shadow-sm"
                                                >
                                                    Join ({pg.available_spots} Left)
                                                </button>
                                            </div>
                                        ))}

                                        <div className="flex justify-between items-center mt-auto pt-5 border-t border-gray-100 dark:border-gray-700">
                                            <div>
                                                <span className="text-2xl font-black">₱{court.base_price}</span>
                                                <span className="text-sm text-gray-500"> /hr</span>
                                            </div>

                                            <div className="flex space-x-2">
                                                {(user?.role === 'owner' || user?.role === 'admin') && (
                                                    <button
                                                        onClick={() => handleDeleteCourt(court.court_id)}
                                                        className="p-2.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition shadow-sm border border-red-100"
                                                        title="Delete Court"
                                                    >
                                                        <Trash2 className="w-5 h-5" />
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => openModal(court)}
                                                    disabled={court.status === 'maintenance' || court.status === 'in-session'}
                                                    style={{
                                                        background: (court.status === 'maintenance' || court.status === 'in-session') ? '#94a3b8' : '#2563eb',
                                                        color: 'white',
                                                        border: 'none',
                                                        padding: '6px 12px',
                                                        borderRadius: '6px',
                                                        fontWeight: 'bold',
                                                        cursor: (court.status === 'maintenance' || court.status === 'in-session') ? 'not-allowed' : 'pointer',
                                                        marginTop: '4px',
                                                        width: '100%'
                                                    }}
                                                >
                                                    {(court.status === 'maintenance' || court.status === 'in-session') ? 'Unavailable' : 'Book Now'}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="col-span-full text-center py-20">
                                <Search className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                                <p className="text-xl font-medium text-gray-500">No courts found matching your criteria.</p>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className={`w-full h-[600px] rounded-3xl relative overflow-hidden shadow-lg border ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                        <div style={{ height: '100%', width: '100%', zIndex: 0, position: 'relative' }}>
                            <MapContainer center={[10.3157, 123.9593]} zoom={13} style={{ height: '100%', width: '100%' }}>
                                <TileLayer
                                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                />
                                {filteredCourts.map((court) => {
                                    const lat = parseFloat(court.latitude);
                                    const lng = parseFloat(court.longitude);

                                    // Safety check to prevent Leaflet from crashing on null/0 coordinates
                                    if (!lat || !lng || isNaN(lat) || isNaN(lng) || lat === 0 || lng === 0) {
                                        return null;
                                    }

                                    return (
                                        <Marker key={court.court_id} position={[lat, lng]}>
                                            <Popup>
                                                <div style={{ textAlign: 'center', padding: '4px', fontFamily: 'sans-serif' }}>
                                                    <h3 style={{ fontWeight: 900, fontSize: '16px', margin: '0 0 4px 0', color: '#111827' }}>
                                                        {court.name}
                                                    </h3>
                                                    <p style={{ fontWeight: 800, color: '#2563eb', margin: '0 0 10px 0', fontSize: '14px' }}>
                                                        ₱{parseFloat(court.base_price || 0).toFixed(2)} / hr
                                                    </p>
                                                    <button
                                                        onClick={() => openModal(court)}
                                                        disabled={court.status === 'maintenance' || court.status === 'in-session'}
                                                        className={`px-6 py-2.5 rounded-lg text-sm font-bold transition ${(court.status === 'maintenance' || court.status === 'in-session')
                                                            ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                                                            : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
                                                            }`}
                                                    >
                                                        {(court.status === 'maintenance' || court.status === 'in-session') ? 'Currently in Session' : 'Book Now'}
                                                    </button>
                                                </div>
                                            </Popup>
                                        </Marker>
                                    );
                                })}
                            </MapContainer>
                        </div>
                        {isCourtsLoading && (
                            <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-white/80 text-lg font-medium text-gray-600" role="status">
                                Loading courts and availability...
                            </div>
                        )}
                        {courtsError && (
                            <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-white/80 p-6 text-center font-medium text-red-600" role="alert">
                                {courtsError}
                            </div>
                        )}
                    </div>
                )}

                {/* LIVE MATCH FINDER */}
                <div className="py-16">
                    <div className="mb-8">
                        <div>
                            <h2 className={`text-3xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'} flex items-center gap-3 tracking-tight`}>
                                <span className="relative flex h-2.5 w-2.5">
                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-40"></span>
                                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-blue-600"></span>
                                </span>
                                Live Match Finder
                            </h2>
                            <p className={`mt-1.5 text-sm font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Jump into an open game. No full squad needed.</p>
                        </div>
                    </div>

                    <div className={`flex gap-6 overflow-x-auto scrollbar-hide snap-x ${publicGames.length > 0 ? 'pb-8' : ''}`} style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                        {publicGames.length > 0 ? (
                            publicGames.map((game, idx) => {
                                const court = courts.find(c => c.court_id === game.court_id) || { name: 'Unknown Court', base_price: 0, image_url: '', sport_type: 'Sport' };

                                return (
                                    <div key={idx} className={`snap-start flex-shrink-0 w-80 rounded-[1.5rem] overflow-hidden shadow-lg border ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'} transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl flex flex-col`}>
                                        <div className="h-36 bg-gray-200 relative">
                                            <img src={court.image_url} alt={court.name} className="w-full h-full object-cover" />
                                            <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/40 to-transparent"></div>
                                            <div className="absolute bottom-4 left-5 right-5">
                                                <span className="px-2.5 py-1 bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest rounded shadow-sm">
                                                    {court.sport_type}
                                                </span>
                                                <h3 className="text-white font-bold text-lg leading-tight mt-2 truncate drop-shadow-md">{court.name}</h3>
                                            </div>
                                        </div>

                                        <div className="p-6 flex-grow flex flex-col">
                                            <div className="flex items-center gap-4 mb-5">
                                                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center font-black text-gray-600 border-2 border-white shadow-sm text-lg">
                                                    {game.host ? game.host.charAt(0).toUpperCase() : 'U'}
                                                </div>
                                                <div>
                                                    <p className={`text-sm font-black ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>{game.host}'s Match</p>
                                                    <p className="text-xs text-gray-500 flex items-center gap-1.5 font-medium mt-0.5">
                                                        <Calendar className="w-3.5 h-3.5" /> {game.date} • <Clock className="w-3.5 h-3.5" /> {game.start_time?.slice(0, 5)}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className={`p-4 rounded-2xl mb-6 flex justify-between items-center ${isDarkMode ? 'bg-gray-700/50' : 'bg-blue-50/70 border border-blue-100'}`}>
                                                <div>
                                                    <p className={`text-[10px] uppercase font-black tracking-widest ${isDarkMode ? 'text-gray-400' : 'text-blue-600/80'}`}>Slots Left</p>
                                                    <p className={`text-2xl font-black ${isDarkMode ? 'text-white' : 'text-blue-950'}`}>{game.available_spots} <span className="text-sm font-medium text-gray-500">/ {game.total_spots}</span></p>
                                                </div>
                                                <div className="text-right border-l border-blue-200/50 dark:border-gray-600 pl-4">
                                                    <p className={`text-[10px] uppercase font-black tracking-widest ${isDarkMode ? 'text-gray-400' : 'text-blue-600/80'}`}>Split Cost</p>
                                                    <p className={`text-2xl font-black ${isDarkMode ? 'text-white' : 'text-blue-950'}`}>₱{Number(game.split_price ?? (game.amount / (game.total_spots + 1))).toFixed(2)}</p>
                                                </div>
                                            </div>

                                            <button
                                                onClick={() => handleJoinGame(game)}
                                                className="mt-auto w-full bg-gray-900 hover:bg-black dark:bg-white dark:hover:bg-gray-100 dark:text-gray-900 text-white font-black py-3.5 rounded-xl transition shadow-md flex items-center justify-center gap-2"
                                            >
                                                Join Squad
                                            </button>
                                        </div>
                                    </div>
                                )
                            })
                        ) : (
                            <div className={`flex w-full flex-col gap-4 rounded-2xl border px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${isDarkMode ? 'border-slate-700 bg-slate-900 text-slate-200' : 'border-slate-200/70 bg-white text-slate-700'}`}>
                                <div className="flex min-w-0 items-center gap-3">
                                    <span className="relative flex h-2.5 w-2.5 shrink-0">
                                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-40"></span>
                                        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-blue-600"></span>
                                    </span>
                                    <p className="text-sm font-medium sm:text-base">No open lobbies right now — book a court to start one</p>
                                </div>
                                <Link
                                    to="/map?view=lobbies"
                                    className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition ${isDarkMode ? 'border-slate-600 text-slate-200 hover:bg-slate-800' : 'border-slate-300 text-slate-700 hover:border-slate-400 hover:bg-slate-50'}`}
                                >
                                    View Lobbies <ArrowRight className="h-4 w-4" />
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
                {/* OPTIMAL BOOKING TIMES */}
                <div className="py-16">

                    {/* HEADER SECTION (Title and Badge) */}
                    <div className="flex flex-col md:flex-row justify-between items-end mb-10 gap-4">
                        <div>
                            <div className="flex items-center gap-2 mb-2">
                                <Activity className="w-5 h-5 text-blue-600" />
                                <span className={`text-sm font-black uppercase tracking-widest ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>Live Traffic Tracker</span>
                            </div>
                            <h2 className={`text-3xl font-black tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                Optimal Booking Times
                            </h2>
                        </div>
                        <div className={`flex items-center gap-3 rounded-xl border px-5 py-3 font-bold ${isDarkMode ? 'border-slate-700 bg-slate-900 text-slate-300' : 'border-slate-200/70 bg-white text-slate-600'}`}>
                            <BarChart3 className="w-5 h-5 text-blue-500" />
                            Based on 30-day historical data
                        </div>
                    </div>

                    <div className={`flex flex-col gap-8 rounded-3xl border p-6 md:p-8 lg:flex-row lg:gap-10 ${isDarkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200/70 bg-white'}`}>

                        {/* Traffic Bars */}
                        <div className="flex-1 min-w-0">
                            <div
                                className="relative h-60 flex justify-between gap-2 px-2"
                                role="img"
                                aria-label="Court booking demand by time: 20% at 6 AM, 45% at 9 AM, 60% at 12 PM, 55% at 3 PM, 95% at 6 PM, 80% at 9 PM, and 30% at 11 PM."
                            >
                                {/* Background Grid Lines */}
                                <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20">
                                    <div className={`w-full border-t border-dashed ${isDarkMode ? 'border-gray-700' : 'border-gray-300'}`}></div>
                                    <div className={`w-full border-t border-dashed ${isDarkMode ? 'border-gray-700' : 'border-gray-300'}`}></div>
                                    <div className={`w-full border-t border-dashed ${isDarkMode ? 'border-gray-700' : 'border-gray-300'}`}></div>
                                </div>

                                {/* The Bars */}
                                {[
                                    { time: '6 AM', traffic: 20 },
                                    { time: '9 AM', traffic: 45 },
                                    { time: '12 PM', traffic: 60 },
                                    { time: '3 PM', traffic: 55 },
                                    { time: '6 PM', traffic: 95, isPeak: true },
                                    { time: '9 PM', traffic: 80 },
                                    { time: '11 PM', traffic: 30 }
                                ].map((slot) => (
                                    <div key={slot.time} className="relative z-10 flex h-full flex-1 flex-col items-center group">
                                        <div className="flex w-full flex-1 items-end justify-center">
                                            <div
                                                className={`w-full max-w-[40px] rounded-t-xl transition-all duration-300 group-hover:brightness-110 ${slot.isPeak ? 'bg-blue-600' : 'bg-blue-400'}`}
                                                style={{ height: `${slot.traffic}%` }}
                                                title={`${slot.traffic}% booked at ${slot.time}`}
                                            ></div>
                                        </div>
                                        <span className={`shrink-0 pt-3 text-xs font-bold ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                            {slot.time}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className={`flex w-full flex-col justify-center rounded-2xl border p-6 lg:w-72 ${isDarkMode ? 'border-slate-700 bg-slate-800' : 'border-slate-200/70 bg-slate-50'}`}>
                            <p className={`mb-2 text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Smart recommendation</p>
                            <p className={`mb-5 text-2xl font-black tracking-tight ${isDarkMode ? 'text-blue-300' : 'text-blue-700'}`}>6 AM - 11 AM</p>
                            <button onClick={scrollToCourts} className="w-full rounded-xl bg-slate-900 py-3 font-bold text-white transition hover:bg-slate-800">
                                Find a morning slot
                            </button>
                        </div>

                    </div>
                </div>

                {/* COMMUNITY REVIEWS */}
                <div className="py-16">
                    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <div className="mb-3 flex items-center gap-2">
                                <MessageSquare className="h-4 w-4 text-blue-600" />
                                <span className={`text-xs font-bold uppercase tracking-widest ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>The Word on the Court</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-3">
                                <h2 className={`text-3xl font-black tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                    Trusted by local ballers.
                                </h2>
                                <div className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-bold ${isDarkMode ? 'border-slate-700 bg-slate-900 text-slate-200' : 'border-slate-200/70 bg-white text-slate-700'}`}>
                                    <Star className="h-4 w-4 fill-blue-600 text-blue-600" />
                                    {Number(avgRating).toFixed(2)} / 5.0
                                </div>
                            </div>
                        </div>
                        {user && (
                            <button
                                onClick={handleReviewClick}
                                className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                                Leave a Review
                            </button>
                        )}
                    </div>

                    <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                        {reviews.length > 0 ? reviews.slice(0, 3).map((review, index) => {
                            const authorName = String(review.user_name || 'Player').trim();
                            const initials = authorName
                                .split(/\s+/)
                                .filter(Boolean)
                                .slice(0, 2)
                                .map(name => name.charAt(0).toUpperCase())
                                .join('') || 'P';
                            return (
                                <div key={`${review.created_at || authorName}-${index}`} className={`flex min-h-52 flex-col justify-between rounded-2xl border p-6 ${isDarkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200/70 bg-white'}`}>
                                    <p className={`mb-7 text-base leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                        “{review.comment}”
                                    </p>
                                    <div className="flex items-center gap-3">
                                        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${isDarkMode ? 'bg-slate-800 text-blue-300' : 'bg-blue-50 text-blue-700'}`}>
                                            {initials}
                                        </div>
                                        <div>
                                            <p className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                                {authorName}
                                            </p>
                                            <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Verified Player</p>
                                        </div>
                                    </div>
                                </div>
                            );
                        }) : (
                            <p className={`col-span-3 text-center py-8 font-medium ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>No reviews yet. Be the first to share your experience!</p>
                        )}
                    </div>

                    {/* SUBMIT REVIEW MODAL */}
                    {showReviewForm && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                            <div className={`w-full max-w-md rounded-[2rem] p-8 border ${isDarkMode ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-100 shadow-2xl'}`}>
                                <h3 className={`text-2xl font-black mb-6 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Leave Feedback</h3>

                                <form onSubmit={handleReviewSubmit} className="space-y-5">
                                    <div>
                                        <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Your Name</label>
                                        <input type="text" required onChange={(e) => setNewReview({ ...newReview, user_name: e.target.value })} className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium ${isDarkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`} />
                                    </div>

                                    <div>
                                        <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Rating</label>
                                        <select required onChange={(e) => setNewReview({ ...newReview, rating: parseInt(e.target.value) })} className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium ${isDarkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}>
                                            <option value="5">5 - Excellent</option>
                                            <option value="4">4 - Good</option>
                                            <option value="3">3 - Okay</option>
                                            <option value="2">2 - Poor</option>
                                            <option value="1">1 - Terrible</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Comment</label>
                                        <textarea required rows="4" onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })} className={`w-full px-4 py-3 rounded-xl border resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium ${isDarkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}></textarea>
                                    </div>

                                    <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-800">
                                        <button type="button" onClick={() => setShowReviewForm(false)} className={`px-6 py-3 rounded-xl font-bold transition ${isDarkMode ? 'text-gray-400 hover:text-white hover:bg-gray-800' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'}`}>Cancel</button>
                                        <button type="submit" className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-3 rounded-xl font-black transition shadow-lg shadow-blue-900/20 hover:-translate-y-0.5">Submit</button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}
                </div>

                {!user && (
                    <>
                {/* HOW IT WORKS */}
                <div className="py-20">
                    <div className="mb-12 text-center">
                        <h2 className={`mb-4 text-3xl font-black tracking-tight md:text-4xl ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                            From Screen to <span className="text-blue-600">Court</span> in Seconds.
                        </h2>
                        <p className={`mx-auto max-w-2xl font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                            Three simple steps from finding your court to game time.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
                        <div className="px-4 py-6 md:px-8">
                            <p className={`mb-4 text-4xl font-black tracking-tight ${isDarkMode ? 'text-slate-700' : 'text-slate-200'}`}>01</p>
                            <h3 className={`mb-2 text-xl font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Find Your Arena</h3>
                            <p className={`max-w-xs leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                Browse nearby courts and check live availability.
                            </p>
                        </div>
                        <div className="px-4 py-6 md:px-8">
                            <p className={`mb-4 text-4xl font-black tracking-tight ${isDarkMode ? 'text-slate-700' : 'text-slate-200'}`}>02</p>
                            <h3 className={`mb-2 text-xl font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Instant Booking</h3>
                            <p className={`max-w-xs leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                Choose a time, book instantly, and get your QR pass.
                            </p>
                        </div>
                        <div className="px-4 py-6 md:px-8">
                            <p className={`mb-4 text-4xl font-black tracking-tight ${isDarkMode ? 'text-slate-700' : 'text-slate-200'}`}>03</p>
                            <h3 className={`mb-2 text-xl font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Play &amp; Dominate</h3>
                            <p className={`max-w-xs leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                Show up, scan your pass, and get in the game.
                            </p>
                        </div>
                    </div>
                </div>

                {/* FACILITY PARTNER CTA */}
                <div className="pb-16">
                    <div className="flex flex-col gap-7 rounded-3xl bg-slate-900 px-6 py-8 text-white md:flex-row md:items-center md:justify-between md:px-10 md:py-10">
                        <div>
                            <h2 className="mb-5 text-2xl font-black tracking-tight md:text-3xl">
                                Own a sports facility? Partner with CourtSync.
                            </h2>
                            <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-slate-300">
                                <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-blue-400" /> Automated booking</span>
                                <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-blue-400" /> AI forecasting</span>
                                <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-blue-400" /> Zero no-shows</span>
                            </div>
                        </div>
                        <Link
                            to="/owner-dashboard"
                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 font-bold text-slate-900 transition hover:bg-slate-100"
                        >
                            Partner with Us <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>
                </div>
                    </>
                )}
            </main >

            {showAuthPrompt && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="guest-auth-title"
                        className={`relative w-full max-w-md rounded-3xl border p-8 shadow-2xl ${isDarkMode ? 'border-gray-700 bg-gray-900 text-white' : 'border-gray-100 bg-white text-gray-900'}`}
                    >
                        <button
                            type="button"
                            onClick={() => {
                                setShowAuthPrompt(false);
                                setGuestBookingCourtId(null);
                            }}
                            aria-label="Close sign-in prompt"
                            className="absolute right-5 top-5 rounded-full p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-white"
                        >
                            <X className="h-5 w-5" />
                        </button>
                        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400">
                            <User className="h-6 w-6" />
                        </div>
                        <h2 id="guest-auth-title" className="mb-2 text-2xl font-black">Join the game</h2>
                        <p className={`mb-7 text-sm leading-relaxed ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                            Log in or create a free CourtSync account to book a court or leave a review.
                        </p>
                        <div className="grid grid-cols-2 gap-3">
                            <Link
                                to="/login"
                                state={guestBookingCourtId ? { bookingCourtId: guestBookingCourtId } : undefined}
                                className="rounded-xl bg-blue-600 px-4 py-3 text-center font-black text-white transition hover:bg-blue-700"
                            >
                                Log In
                            </Link>
                            <Link
                                to="/register"
                                className={`rounded-xl border px-4 py-3 text-center font-black transition ${isDarkMode ? 'border-gray-700 text-gray-200 hover:bg-gray-800' : 'border-gray-200 text-gray-800 hover:bg-gray-50'}`}
                            >
                                Sign Up
                            </Link>
                        </div>
                    </div>
                </div>
            )}

            {/* BOOKING MODAL */}
            {
                isModalOpen && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                        <div className={`p-8 rounded-[2rem] shadow-2xl w-full max-w-lg relative max-h-[90vh] overflow-y-auto border border-gray-100 ${isDarkMode ? 'bg-gray-800 text-white border-gray-700' : 'bg-white text-gray-900'}`}>
                            <button onClick={closeModal} className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-full p-2 transition">
                                <X className="w-5 h-5" />
                            </button>

                            <div className="mb-8">
                                <h3 className="text-3xl font-black mb-3 tracking-tight text-blue-600">Book {selectedCourt?.name}</h3>
                                <div className="flex items-center space-x-2 mb-2">
                                    <div className="flex items-center space-x-1 bg-yellow-50 px-2.5 py-1 rounded-md border border-yellow-100">
                                        <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                                        <span className="text-sm font-bold text-yellow-700">{selectedCourt?.rating} Overall Rating</span>
                                    </div>
                                </div>
                            </div>

                            <form onSubmit={handleBookingSubmit} className="space-y-6">
                                <div className="space-y-4">

                                    {/* 1. DATE PICKER (Triggers DB check) */}
                                    <div>
                                        <label className="block font-bold mb-1.5 text-sm text-gray-700 dark:text-gray-300">Date</label>
                                        <div className="relative">
                                            <Calendar className="w-5 h-5 absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                            <input
                                                type="date"
                                                required
                                                min={manilaNow.date}
                                                value={selectedDate}
                                                onChange={(e) => {
                                                    setSelectedDate(e.target.value);
                                                    setBookedSlots([]);
                                                    setIsAvailabilityLoading(true);
                                                    setAvailabilityError('');
                                                    setSelectedSlot(null);
                                                }}
                                                className={`w-full pl-11 p-3.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 border-gray-200 text-gray-900 focus:bg-white shadow-sm'}`}
                                            />
                                        </div>
                                    </div>

                                    {/* 2. DYNAMIC TIME SLOT GRID */}
                                    <div>
                                        <div className="mb-1.5 flex items-center justify-between gap-3">
                                            <label className="block font-bold text-sm text-gray-700 dark:text-gray-300">Available Times</label>
                                            <span className="text-xs font-medium text-gray-500">Refreshes every 30 seconds</span>
                                        </div>
                                        {isAvailabilityLoading && (
                                            <p className="mb-2 text-sm font-medium text-blue-600" role="status">Checking this date’s availability...</p>
                                        )}
                                        {availabilityError && (
                                            <div className="mb-2 flex items-center justify-between gap-3 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
                                                <span>{availabilityError}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setIsAvailabilityLoading(true);
                                                        setAvailabilityError('');
                                                        setAvailabilityRefreshKey(key => key + 1);
                                                    }}
                                                    className="shrink-0 font-bold underline"
                                                >
                                                    Retry
                                                </button>
                                            </div>
                                        )}
                                        <div className="grid grid-cols-3 gap-3 max-h-48 overflow-y-auto p-1">
                                            {timeSlots.map((slot) => {
                                                const isBooked = bookedSlots.includes(slot);
                                                const [slotTime, period] = slot.split(' ');
                                                let slotHour = Number.parseInt(slotTime.split(':')[0], 10);
                                                if (period === 'PM' && slotHour !== 12) slotHour += 12;
                                                if (period === 'AM' && slotHour === 12) slotHour = 0;
                                                const isPast = selectedDate === manilaNow.date &&
                                                    slotHour * 60 <= manilaNow.minutes;
                                                const isUnavailable = isAvailabilityLoading || Boolean(availabilityError) || isBooked || isPast;
                                                const isSelected = selectedSlot === slot;

                                                return (
                                                    <button
                                                        key={slot}
                                                        type="button" // Prevents form submission when clicking a time
                                                        disabled={isUnavailable}
                                                        onClick={() => setSelectedSlot(slot)}
                                                        title={isAvailabilityLoading
                                                            ? 'Checking availability'
                                                            : availabilityError
                                                                ? 'Availability could not be checked'
                                                                : isBooked
                                                                    ? 'Already booked'
                                                                    : isPast
                                                                        ? 'This time has passed'
                                                                        : undefined}
                                                        className={`py-2 px-1 rounded-lg text-sm font-bold transition-all border ${isBooked || isPast
                                                            ? 'bg-gray-100 text-gray-400 border-transparent cursor-not-allowed line-through opacity-60 dark:bg-gray-800 dark:text-gray-600'
                                                            : isUnavailable
                                                                ? 'bg-gray-50 text-gray-400 border-gray-200 cursor-wait opacity-70 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-500'
                                                            : isSelected
                                                                ? 'bg-blue-600 text-white border-blue-600 shadow-md transform scale-[1.02]'
                                                                : `bg-white text-gray-700 border-gray-200 hover:border-blue-500 hover:text-blue-600 ${isDarkMode ? 'dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200' : ''}`
                                                            }`}
                                                    >
                                                        {slot}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* 3. TOTAL PLAYERS */}
                                    <div>
                                        <label className="block font-bold mb-1.5 text-sm text-gray-700 dark:text-gray-300">Total Players</label>
                                        <div className="relative">
                                            <Users className="w-5 h-5 absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                            <input type="number" min="1" value={playerCount} onChange={(e) => setPlayerCount(Math.max(1, e.target.value))} className={`w-full pl-11 p-3.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 border-gray-200 text-gray-900 focus:bg-white shadow-sm'}`} />
                                        </div>
                                    </div>
                                </div>

                                {/* PUBLIC MATCH TOGGLE (Kept exactly as you had it) */}
                                <div className={`p-4 rounded-xl border transition-all ${isPublic ? 'bg-blue-50 border-blue-300 ring-1 ring-blue-500' : isDarkMode ? 'bg-gray-750 border-gray-600' : 'bg-gray-50 border-gray-200 hover:border-gray-300'}`}>
                                    <label className="flex items-center space-x-3 cursor-pointer">
                                        <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="w-5 h-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500 cursor-pointer" />
                                        <div className="flex items-center gap-2">
                                            <Globe className={`w-5 h-5 ${isPublic ? 'text-blue-600' : 'text-gray-400'}`} />
                                            <span className={`font-bold ${isPublic ? 'text-blue-900' : isDarkMode ? 'text-white' : 'text-gray-800'}`}>Make this a Public Match</span>
                                        </div>
                                    </label>
                                    {isPublic && (
                                        <div className="mt-4 pt-4 border-t border-blue-200/60 flex justify-between items-center gap-4">
                                            <p className={`text-xs font-semibold ${isDarkMode ? 'text-gray-300' : 'text-blue-800'}`}>Allow other players to join.</p>
                                            <div className="w-24">
                                                <label className="block font-bold mb-1 text-xs text-blue-900 text-center">Open spots</label>
                                                <input type="number" min="1" max="20" value={openSpots} onChange={(e) => setOpenSpots(Math.min(20, Math.max(1, Number(e.target.value) || 1)))} className={`w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-center font-black shadow-sm ${isDarkMode ? 'bg-gray-600 border-gray-500 text-white' : 'bg-white border-blue-200 text-blue-900'}`} />
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* PRICING (Shows when a slot is selected) */}
                                {selectedSlot && (
                                    <div className={`p-6 rounded-2xl shadow-sm border ${isDarkMode ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
                                        <div className="flex justify-between items-center mb-2">
                                            <span className={`text-sm font-bold ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Base Rate:</span>
                                            <span className="font-bold text-gray-900 dark:text-white">₱{selectedCourt?.base_price}</span>
                                        </div>
                                        <div className="flex justify-between items-center pt-4 mt-4 border-t border-gray-200 dark:border-gray-600">
                                            <span className={`text-sm font-black uppercase tracking-widest ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Total to Pay</span>
                                            <span className="text-3xl font-black text-blue-600 tracking-tight">₱{pricing.total}</span>
                                        </div>
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={!selectedSlot}
                                    className={`w-full text-white font-black py-4 rounded-xl shadow-lg transition-all mt-4 text-lg ${selectedSlot
                                        ? 'bg-blue-600 hover:bg-blue-700'
                                        : 'bg-gray-300 cursor-not-allowed dark:bg-gray-700 dark:text-gray-500'
                                        }`}
                                >
                                    {selectedSlot ? `Confirm Booking for ${selectedSlot}` : 'Select a time slot'}
                                </button>
                            </form>
                        </div>
                    </div>
                )
            }
            {/* PAYMENT MODAL */}
            {
                isPaymentModalOpen && bookingDetails && (
                    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                        <div className={`p-8 rounded-3xl shadow-2xl w-full max-w-md relative ${isDarkMode ? 'bg-gray-800 text-white' : 'bg-white text-gray-900'}`}>
                            <button onClick={() => { setIsPaymentModalOpen(false); closeModal(); setReferenceNumber(''); }} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
                            <h3 className="text-2xl font-black mb-2 text-center">Manual Payment Reference</h3>
                            <p className="text-center text-gray-500 mb-6 text-sm">Booking <span className="font-bold text-blue-600">{bookingDetails.court.name}</span></p>

                            <div className={`p-4 rounded-xl mb-6 border flex justify-between items-center ${isDarkMode ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
                                <span className="font-bold">Booking amount:</span>
                                <span className="text-3xl font-black text-blue-600">₱{bookingDetails.totalPrice}</span>
                            </div>

                            <form onSubmit={handleConfirmPayment}>
                                <div className="grid grid-cols-2 gap-4 mb-6">
                                    <div onClick={() => setPaymentMethod('gcash')} className={`cursor-pointer p-4 rounded-xl border-2 text-center font-bold transition-all ${paymentMethod === 'gcash' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 text-gray-400'}`}>
                                        GCash
                                    </div>
                                    <div onClick={() => setPaymentMethod('maya')} className={`cursor-pointer p-4 rounded-xl border-2 text-center font-bold transition-all ${paymentMethod === 'maya' ? 'border-green-500 bg-green-50 text-green-700' : 'border-gray-200 text-gray-400'}`}>
                                        Maya
                                    </div>
                                </div>
                                <div className="mb-8">
                                    <label htmlFor="payment-reference" className="block text-sm font-bold mb-2">Payment reference number</label>
                                    <input id="payment-reference" type="text" required maxLength="13" value={referenceNumber} onChange={(e) => setReferenceNumber(e.target.value.replace(/[^0-9]/g, ''))} placeholder="Reference No." className={`w-full p-3 border rounded-xl font-mono ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 text-gray-900 border-gray-200'}`} />
                                    <p className="mt-2 text-xs text-gray-500">Only enter a reference after paying using the venue’s payment instructions. CourtSync does not transfer or verify money. Staff must verify the transaction; this booking stays unpaid until then.</p>
                                </div>
                                <button type="submit" disabled={isProcessing || referenceNumber.length < 8} className={`w-full text-white font-black py-4 rounded-xl shadow-lg transition-all flex justify-center items-center ${isProcessing ? 'bg-gray-400' : paymentMethod === 'gcash' ? 'bg-blue-600' : 'bg-green-500'}`}>
                                    {isProcessing ? <span className="animate-pulse">Submitting...</span> : 'Submit booking & reference'}
                                </button>
                            </form>
                        </div>
                    </div>
                )
            }

            {/* LOGOUT MODAL */}
            {
                isLogoutModalOpen && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
                        <div className={`p-8 rounded-2xl shadow-2xl w-full max-w-sm text-center ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
                            <LogOut className="w-12 h-12 mx-auto mb-4 text-red-500 opacity-80" />
                            <h3 className="text-2xl font-bold mb-2">Ready to leave?</h3>
                            <div className="flex space-x-3 mt-8">
                                <button onClick={() => setIsLogoutModalOpen(false)} className="flex-1 font-bold py-3 rounded-xl bg-gray-100 text-gray-800 hover:bg-gray-200 transition">Cancel</button>
                                <button onClick={confirmLogout} className="flex-1 bg-red-600 text-white font-bold py-3 rounded-xl shadow hover:bg-red-700 transition">Log Out</button>
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
}

export default Home;
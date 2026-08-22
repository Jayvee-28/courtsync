import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import {
    Search, Map as MapIcon, LayoutGrid, Heart, Star,
    MapPin, Car, Lock, ShoppingBag, Moon, Sun, LogOut, User, Trash2,
    X, Calendar, Clock, Users, Globe, Target, Monitor, Scale
} from 'lucide-react';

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

const LiveTimer = ({ endTime, onFinish }) => {
    const [timeLeft, setTimeLeft] = React.useState('Calculating...');

    React.useEffect(() => {
        const timer = setInterval(() => {
            const now = new Date().getTime();
            const distance = endTime - now;

            if (distance < 0) {
                clearInterval(timer);
                setTimeLeft('FINISHED');
                if (onFinish) onFinish();
                return;
            }

            const h = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)).toString().padStart(2, '0');
            const m = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)).toString().padStart(2, '0');
            const s = Math.floor((distance % (1000 * 60)) / 1000).toString().padStart(2, '0');

            setTimeLeft(`${h}:${m}:${s}`);
        }, 1000);
        return () => clearInterval(timer);
    }, [endTime, onFinish]);

    return <span className="font-mono tracking-widest">{timeLeft}</span>;
};

function Home() {
    const [courts, setCourts] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeCategory, setActiveCategory] = useState('All');
    const [user, setUser] = useState(null);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [favorites, setFavorites] = useState([]);
    const [sortOption, setSortOption] = useState('recommended');
    const [viewMode, setViewMode] = useState('grid');

    const [isPublic, setIsPublic] = useState(false);
    const [openSpots, setOpenSpots] = useState(5);
    const [publicGames, setPublicGames] = useState([]);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedCourt, setSelectedCourt] = useState(null);
    const [bookingDate, setBookingDate] = useState('');
    const [startTime, setStartTime] = useState('');
    const [endTime, setEndTime] = useState('');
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

    useEffect(() => {
        fetch('http://localhost/courtsync/api/get_courts.php')
            .then(res => res.json())
            .then(async (data) => {
                const courtsWithStatus = await Promise.all(data.map(async (court) => {
                    try {
                        const occRes = await fetch(`http://localhost/courtsync/api/check_occupancy.php?court_id=${court.court_id}`);
                        const occData = await occRes.json();
                        const randomMinutes = Math.floor(Math.random() * 40) + 5;

                        return {
                            ...court,
                            isOccupied: occData.is_occupied,
                            mockEndTime: occData.is_occupied ? new Date().getTime() + randomMinutes * 60000 : null,
                            rating: (Math.random() * (5.0 - 4.0) + 4.0).toFixed(1),
                            reviewsCount: Math.floor(Math.random() * 200) + 15
                        };
                    } catch (e) {
                        return { ...court, isOccupied: false, rating: '4.8', reviewsCount: 42, mockEndTime: null };
                    }
                }));
                setCourts(courtsWithStatus);
            }).catch(err => console.error(err));

        fetch('http://localhost/courtsync/api/get_public_games.php')
            .then(res => res.json())
            .then(data => { if (Array.isArray(data)) setPublicGames(data); })
            .catch(err => console.error(err));

        const loggedInUser = localStorage.getItem('courtsync_user');
        if (loggedInUser) setUser(JSON.parse(loggedInUser));

        const savedFavs = localStorage.getItem('courtsync_favorites');
        if (savedFavs) setFavorites(JSON.parse(savedFavs));
    }, []);

    // SMOOTH SCROLL FUNCTION FOR "FIND COURT" BUTTONS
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
        setUser(null);
        setIsLogoutModalOpen(false);
        navigate('/');
    };

    const openModal = (court) => {
        if (!user) { alert("You must be logged in to book a court!"); navigate('/login'); return; }
        setSelectedCourt(court);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedCourt(null);
        setBookingDate(''); setStartTime(''); setEndTime('');
        setPlayerCount(1); setIsPublic(false); setOpenSpots(5);
        setAddBall(false); setAddScoreboard(false); setAddReferee(false);
    };

    const handleJoinGame = (game_id, base_price, total_spots) => {
        if (!user) { alert("Please login first!"); navigate('/login'); return; }
        const splitCost = (base_price / (total_spots + 1)).toFixed(2);

        if (!window.confirm(`Join this match? Your split cost is ₱${splitCost}`)) return;

        fetch('http://localhost/courtsync/api/join_game.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ game_id, user_id: user.id })
        }).then(res => res.json()).then(data => {
            alert(data.message);
            if (data.status === 'success') {
                setPublicGames(publicGames.map(pg => pg.game_id === game_id ? { ...pg, available_spots: pg.available_spots - 1 } : pg).filter(pg => pg.available_spots > 0));
            }
        });
    };

    const calculateTotal = () => {
        if (!startTime || !selectedCourt) return { total: 0, isPeak: false, addonsTotal: 0 };
        const hour = parseInt(startTime.split(':')[0]);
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
        fetch('http://localhost/courtsync/api/delete_court.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ court_id: court_id })
        })
            .then(res => res.json())
            .then(data => { if (data.status === 'success') setCourts(courts.filter(c => c.court_id !== court_id)); else alert(data.message); })
            .catch(err => console.error(err));
    };

    const pricing = calculateTotal();
    const categories = ['All', 'Favorites', 'Basketball', 'Badminton', 'Tennis', 'Volleyball', 'Pickleball'];

    const handleBookingSubmit = (e) => {
        e.preventDefault();
        setBookingDetails({ court: selectedCourt, date: bookingDate, startTime, endTime, isPublic, openSpots, totalPrice: pricing.total });
        setIsModalOpen(false);
        setIsPaymentModalOpen(true);
    };

    const handleConfirmPayment = (e) => {
        e.preventDefault();
        setIsProcessing(true);
        setTimeout(() => {
            fetch('http://localhost/courtsync/api/book_court.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: user.id,
                    court_id: bookingDetails.court.court_id,
                    date: bookingDetails.date,
                    start_time: bookingDetails.startTime,
                    end_time: bookingDetails.endTime,
                    is_public: bookingDetails.isPublic,
                    open_spots: bookingDetails.openSpots
                })
            }).then(res => res.json()).then(data => {
                setIsProcessing(false);
                if (data.status === 'success') {
                    alert(`Payment Verified! Reference: ${referenceNumber}.`);
                    setIsPaymentModalOpen(false); setReferenceNumber(''); closeModal(); navigate('/my-bookings');
                } else alert(data.message);
            }).catch(() => { setIsProcessing(false); alert('Server error.'); });
        }, 1500);
    };

    return (
        <div className={`min-h-screen relative transition-colors duration-500 font-sans ${isDarkMode ? 'bg-gray-900 text-gray-100' : 'bg-gray-50 text-gray-900'}`}>

            {/* SLEEK NAVBAR */}
            {/* SLEEK NAVBAR */}
            <nav className={`fixed w-full z-50 transition-all ${isDarkMode ? 'bg-gray-900/90 border-gray-800' : 'bg-white/80 border-gray-100'} backdrop-blur-md border-b`}>
                <div className="container mx-auto px-6 py-4 flex justify-between items-center">
                    <Link to="/" onClick={() => window.scrollTo(0,0)} className="text-2xl font-black tracking-tight text-blue-600">CourtSync</Link>

                    {/* MAIN NAVIGATION LINKS */}
                    <div className="hidden md:flex space-x-8 items-center font-medium text-sm">
                        <Link to="/" onClick={() => window.scrollTo(0,0)} className="hover:text-blue-600 transition">Home</Link>
                        <button onClick={scrollToCourts} className="hover:text-blue-600 transition">Find Courts</button>
                        {user && <Link to="/my-bookings" className="hover:text-blue-600 transition">My Bookings</Link>}
                        {/* ONLY ONE ADMIN PANEL LINK HERE */}
                        {user?.role === 'admin' && (
                            <Link to="/admin" className="text-yellow-600 hover:text-yellow-700 transition font-bold">Admin Panel</Link>
                        )}
                    </div>

                    {/* RIGHT SIDE: PROFILE & DARK MODE */}
                    <div className="flex items-center space-x-4">
                        <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition">
                            {isDarkMode ? <Sun className="w-5 h-5 text-yellow-400" /> : <Moon className="w-5 h-5 text-gray-600" />}
                        </button>
                        {user ? (
                            <div className="flex items-center space-x-3">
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
                <div className="container mx-auto flex flex-col items-center text-center">
                    <h1 className="text-5xl lg:text-7xl font-black tracking-tight mb-6 leading-tight">
                        Elevate Your Game.<br />
                        <span className="text-blue-600">Book Your Court Instantly.</span>
                    </h1>
                    <p className={`text-lg mb-10 max-w-2xl ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        Precision sports management at your fingertips. Find available courts, secure your slot, and hit the ground running with real-time availability.
                    </p>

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
                        <button
                            onClick={scrollToCourts}
                            className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-xl font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-md"
                        >
                            <MapIcon className="w-5 h-5" /> Find Court
                        </button>
                    </div>
                </div>
            </header>

            {/* Added id="courts-section" so the button knows where to scroll */}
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
                        {filteredCourts.length > 0 ? (
                            filteredCourts.map((court) => (
                                <div key={court.court_id} className={`group rounded-2xl overflow-hidden border transition duration-300 hover:shadow-xl flex flex-col ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`}>
                                    <div className="relative h-60 overflow-hidden bg-gray-200">
                                        <img src={court.image_url} alt={court.name} className="w-full h-full object-cover transition duration-500 group-hover:scale-105" />

                                        <div className="absolute top-4 left-4 flex flex-col gap-2">
                                            {court.status === 'maintenance' ? (
                                                <span className="bg-orange-500 text-white text-xs px-3 py-1.5 rounded-md font-bold shadow-md">Maintenance</span>
                                            ) : court.isOccupied ? (
                                                <>
                                                    <span className="bg-red-600/95 backdrop-blur text-white text-xs px-3 py-1.5 rounded-md font-bold flex items-center gap-2 shadow-lg animate-pulse border border-red-400">
                                                        <Clock className="w-3.5 h-3.5" />
                                                        <LiveTimer
                                                            endTime={court.mockEndTime}
                                                            onFinish={() => {
                                                                const updatedCourts = courts.map(c => c.court_id === court.court_id ? { ...c, isOccupied: false } : c);
                                                                setCourts(updatedCourts);
                                                            }}
                                                        />
                                                    </span>
                                                    {user && (
                                                        <button
                                                            onClick={() => {
                                                                if (window.confirm("Finish your session early? The court will become available to others instantly.")) {
                                                                    const updatedCourts = courts.map(c => c.court_id === court.court_id ? { ...c, isOccupied: false } : c);
                                                                    setCourts(updatedCourts);
                                                                    alert("Session ended. Court is now available.");
                                                                }
                                                            }}
                                                            className="bg-black/80 hover:bg-black backdrop-blur text-white text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-md font-black shadow-md transition border border-gray-700"
                                                        >
                                                            End Session
                                                        </button>
                                                    )}
                                                </>
                                            ) : (
                                                <span className="bg-green-500/90 backdrop-blur text-white text-xs px-3 py-1.5 rounded-md font-bold shadow-md">Available Now</span>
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
                                                    onClick={() => handleJoinGame(pg.game_id, court.base_price, pg.total_spots)}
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
                                                    disabled={court.status === 'maintenance'}
                                                    className={`px-6 py-2.5 rounded-lg text-sm font-bold transition ${court.status === 'maintenance' ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'}`}
                                                >
                                                    Book Now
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
                        {/* THE NEW REACT LEAFLET MAP IMPLEMENTATION */}
                        <div style={{ height: '100%', width: '100%', zIndex: 0, position: 'relative' }}>
                            <MapContainer center={[10.3157, 123.9593]} zoom={13} style={{ height: '100%', width: '100%' }}>
                                <TileLayer
                                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                />
                                {filteredCourts.map((court) => {
                                    const lat = court.latitude ? parseFloat(court.latitude) : 10.3157 + (Math.random() - 0.5) * 0.05;
                                    const lng = court.longitude ? parseFloat(court.longitude) : 123.9593 + (Math.random() - 0.5) * 0.05;

                                    return (
                                        <Marker key={court.court_id} position={[lat, lng]}>
                                            <Popup>
                                                <div style={{ textAlign: 'center', padding: '4px', fontFamily: 'sans-serif' }}>
                                                    <h3 style={{ fontWeight: 900, fontSize: '16px', margin: '0 0 4px 0', color: '#111827' }}>{court.name}</h3>
                                                    <p style={{ fontWeight: 800, color: '#2563eb', margin: '0 0 10px 0', fontSize: '14px' }}>₱{parseFloat(court.base_price).toFixed(2)} / hr</p>
                                                    <button
                                                        onClick={() => openModal(court)}
                                                        style={{ background: '#2563eb', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', marginTop: '4px', width: '100%' }}
                                                    >
                                                        Book Now
                                                    </button>
                                                </div>
                                            </Popup>
                                        </Marker>
                                    );
                                })}
                            </MapContainer>
                        </div>
                    </div>
                )}
            </main>

            {/* Premium Redesigned Booking Modal */}
            {isModalOpen && (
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
                            <p className={`text-sm italic ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>"Great lighting and the floor is well maintained." - Verified Player</p>
                        </div>

                        <form onSubmit={handleBookingSubmit} className="space-y-6">

                            {/* Icon-Based Input Fields */}
                            <div className="space-y-4">
                                <div>
                                    <label className="block font-bold mb-1.5 text-sm text-gray-700">Date</label>
                                    <div className="relative">
                                        <Calendar className="w-5 h-5 absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                        <input type="date" required value={bookingDate} onChange={(e) => setBookingDate(e.target.value)} className={`w-full pl-11 p-3.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 border-gray-200 text-gray-900 focus:bg-white shadow-sm'}`} />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block font-bold mb-1.5 text-sm text-gray-700">Start Time</label>
                                        <div className="relative">
                                            <Clock className="w-5 h-5 absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                            <input type="time" required value={startTime} onChange={(e) => setStartTime(e.target.value)} className={`w-full pl-11 p-3.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 border-gray-200 text-gray-900 focus:bg-white shadow-sm'}`} />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block font-bold mb-1.5 text-sm text-gray-700">End Time</label>
                                        <div className="relative">
                                            <Clock className="w-5 h-5 absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                            <input type="time" required value={endTime} onChange={(e) => setEndTime(e.target.value)} className={`w-full pl-11 p-3.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 border-gray-200 text-gray-900 focus:bg-white shadow-sm'}`} />
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label className="block font-bold mb-1.5 text-sm text-gray-700">Total Players</label>
                                    <div className="relative">
                                        <Users className="w-5 h-5 absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                        <input type="number" min="1" value={playerCount} onChange={(e) => setPlayerCount(Math.max(1, e.target.value))} className={`w-full pl-11 p-3.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 border-gray-200 text-gray-900 focus:bg-white shadow-sm'}`} />
                                    </div>
                                </div>
                            </div>

                            {/* Public Match Toggle */}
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
                                        <p className={`text-xs font-semibold ${isDarkMode ? 'text-gray-300' : 'text-blue-800'}`}>Allow other players to join and split the cost.</p>
                                        <div className="w-24">
                                            <label className="block font-bold mb-1 text-xs text-blue-900 text-center">Spots</label>
                                            <input type="number" min="1" value={openSpots} onChange={(e) => setOpenSpots(Math.max(1, e.target.value))} className={`w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-center font-black shadow-sm ${isDarkMode ? 'bg-gray-600 border-gray-500 text-white' : 'bg-white border-blue-200 text-blue-900'}`} />
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Optional Add-ons List */}
                            <div className={`p-5 rounded-2xl border shadow-sm ${isDarkMode ? 'bg-gray-750 border-gray-600' : 'bg-white border-gray-200'}`}>
                                <h4 className={`font-black mb-4 uppercase tracking-wider text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Optional Equipment & Staff</h4>
                                <div className="space-y-3">

                                    <label className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${addBall ? 'border-orange-500 bg-orange-50' : 'border-gray-100 hover:bg-gray-50'}`}>
                                        <div className="flex items-center space-x-3">
                                            <input type="checkbox" checked={addBall} onChange={(e) => setAddBall(e.target.checked)} className="w-4 h-4 text-orange-500 rounded border-gray-300 focus:ring-orange-500 cursor-pointer" />
                                            <div className="flex items-center gap-2.5">
                                                <Target className={`w-5 h-5 ${addBall ? 'text-orange-600' : 'text-gray-400'}`} />
                                                <span className={`text-sm font-bold ${addBall ? 'text-orange-900' : isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Premium Ball Rental</span>
                                            </div>
                                        </div>
                                        <span className="text-sm font-black text-orange-600">+₱50</span>
                                    </label>

                                    <label className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${addScoreboard ? 'border-emerald-500 bg-emerald-50' : 'border-gray-100 hover:bg-gray-50'}`}>
                                        <div className="flex items-center space-x-3">
                                            <input type="checkbox" checked={addScoreboard} onChange={(e) => setAddScoreboard(e.target.checked)} className="w-4 h-4 text-emerald-600 rounded border-gray-300 focus:ring-emerald-500 cursor-pointer" />
                                            <div className="flex items-center gap-2.5">
                                                <Monitor className={`w-5 h-5 ${addScoreboard ? 'text-emerald-600' : 'text-gray-400'}`} />
                                                <span className={`text-sm font-bold ${addScoreboard ? 'text-emerald-900' : isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Scoreboard & Operator</span>
                                            </div>
                                        </div>
                                        <span className="text-sm font-black text-emerald-600">+₱150</span>
                                    </label>

                                    <label className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${addReferee ? 'border-purple-500 bg-purple-50' : 'border-gray-100 hover:bg-gray-50'}`}>
                                        <div className="flex items-center space-x-3">
                                            <input type="checkbox" checked={addReferee} onChange={(e) => setAddReferee(e.target.checked)} className="w-4 h-4 text-purple-600 rounded border-gray-300 focus:ring-purple-500 cursor-pointer" />
                                            <div className="flex items-center gap-2.5">
                                                <Scale className={`w-5 h-5 ${addReferee ? 'text-purple-600' : 'text-gray-400'}`} />
                                                <span className={`text-sm font-bold ${addReferee ? 'text-purple-900' : isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Certified Referee</span>
                                            </div>
                                        </div>
                                        <span className="text-sm font-black text-purple-600">+₱300</span>
                                    </label>
                                </div>
                            </div>

                            {/* Total Calculator */}
                            {startTime && endTime && (
                                <div className={`p-6 rounded-2xl shadow-sm border ${isDarkMode ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
                                    <div className="flex justify-between items-center mb-2">
                                        <span className={`text-sm font-bold ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Base Rate:</span>
                                        <span className="font-bold text-gray-900">₱{selectedCourt?.base_price}</span>
                                    </div>
                                    {pricing.addonsTotal > 0 && (
                                        <div className="flex justify-between items-center mb-4 pb-4 border-b border-gray-200 dark:border-gray-600">
                                            <span className={`text-sm font-bold ${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>Equipment Add-ons:</span>
                                            <span className="font-black text-blue-600">+₱{pricing.addonsTotal}</span>
                                        </div>
                                    )}
                                    <div className={`flex justify-between items-center ${pricing.addonsTotal > 0 ? '' : 'pt-4 mt-4 border-t border-gray-200 dark:border-gray-600'}`}>
                                        <span className="text-sm font-black text-gray-900 uppercase tracking-widest">Total to Pay</span>
                                        <span className="text-3xl font-black text-blue-600 tracking-tight">₱{pricing.total}</span>
                                    </div>
                                </div>
                            )}

                            <button type="submit" className="w-full bg-blue-600 text-white font-black py-4 rounded-xl shadow-lg hover:bg-blue-700 hover:shadow-blue-500/30 hover:-translate-y-0.5 transition-all mt-4 text-lg">
                                Proceed to Secure Checkout
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {isPaymentModalOpen && bookingDetails && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className={`p-8 rounded-3xl shadow-2xl w-full max-w-md relative ${isDarkMode ? 'bg-gray-800 text-white' : 'bg-white text-gray-900'}`}>
                        <button onClick={() => { setIsPaymentModalOpen(false); closeModal(); setReferenceNumber(''); }} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>

                        <h3 className="text-2xl font-black mb-2 text-center">Secure Checkout</h3>
                        <p className="text-center text-gray-500 mb-6 text-sm">Booking <span className="font-bold text-blue-600">{bookingDetails.court.name}</span></p>

                        <div className={`p-4 rounded-xl mb-6 border flex justify-between items-center ${isDarkMode ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
                            <span className="font-bold">Total Amount:</span>
                            <span className="text-3xl font-black text-blue-600">₱{bookingDetails.totalPrice}</span>
                        </div>

                        <form onSubmit={handleConfirmPayment}>
                            <label className="block font-bold mb-3">Select E-Wallet</label>
                            <div className="grid grid-cols-2 gap-4 mb-6">
                                <div onClick={() => setPaymentMethod('gcash')} className={`cursor-pointer p-4 rounded-xl border-2 text-center font-bold transition-all ${paymentMethod === 'gcash' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 text-gray-400 hover:border-blue-300'}`}>
                                    GCash
                                </div>
                                <div onClick={() => setPaymentMethod('maya')} className={`cursor-pointer p-4 rounded-xl border-2 text-center font-bold transition-all ${paymentMethod === 'maya' ? 'border-green-500 bg-green-50 text-green-700' : 'border-gray-200 text-gray-400 hover:border-green-300'}`}>
                                    Maya
                                </div>
                            </div>

                            <div className="mb-8">
                                <label className="block font-bold mb-2">Reference No. (Mock)</label>
                                <input type="text" required maxLength="13" value={referenceNumber} onChange={(e) => setReferenceNumber(e.target.value.replace(/[^0-9]/g, ''))} placeholder="e.g. 10029384756" className={`w-full p-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 tracking-widest font-mono ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 text-gray-900 border-gray-200'}`} />
                            </div>

                            <button type="submit" disabled={isProcessing || referenceNumber.length < 8} className={`w-full text-white font-black py-4 rounded-xl shadow-lg transition-all flex justify-center items-center ${isProcessing ? 'bg-gray-400 cursor-not-allowed' : paymentMethod === 'gcash' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-green-500 hover:bg-green-600'}`}>
                                {isProcessing ? <span className="animate-pulse">Verifying...</span> : `Pay ₱${bookingDetails.totalPrice}`}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* LOGOUT MODAL */}
            {isLogoutModalOpen && (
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
            )}

            {/* FOOTER SECTION */}
            <footer className={`border-t py-12 mt-16 transition-colors duration-500 ${isDarkMode ? 'bg-gray-900 border-gray-800 text-gray-400' : 'bg-gray-50 border-gray-200 text-gray-500'}`}>
                <div className="container mx-auto px-6">
                    <div className="flex flex-col md:flex-row justify-between items-center gap-6">

                        {/* Brand Section */}
                        <div className="text-center md:text-left">
                            <span className="text-2xl font-black tracking-tight text-blue-600 block mb-2">CourtSync</span>
                            <p className="text-sm font-medium">Precision sports management at your fingertips.</p>
                        </div>

                        {/* Quick Links */}
                        <div className="flex flex-wrap justify-center gap-6 text-sm font-bold">
                            <a href="#" className={`hover:text-blue-600 transition ${isDarkMode ? 'hover:text-blue-400' : ''}`}>About Platform</a>
                            <a href="#" className={`hover:text-blue-600 transition ${isDarkMode ? 'hover:text-blue-400' : ''}`}>List Your Court</a>
                            <a href="#" className={`hover:text-blue-600 transition ${isDarkMode ? 'hover:text-blue-400' : ''}`}>Privacy Policy</a>
                            <a href="#" className={`hover:text-blue-600 transition ${isDarkMode ? 'hover:text-blue-400' : ''}`}>Terms of Service</a>
                        </div>
                    </div>

                    {/* Copyright & Bottom Bar */}
                    <div className={`mt-8 pt-8 border-t flex flex-col md:flex-row justify-between items-center text-xs font-semibold ${isDarkMode ? 'border-gray-800' : 'border-gray-200'}`}>
                        <p>© {new Date().getFullYear()} CourtSync. All rights reserved.</p>
                        <div className="mt-4 md:mt-0 space-x-4 flex items-center">
                            <span className="cursor-pointer hover:text-blue-600 transition">Partner Support</span>
                            <span>•</span>
                            <span className="cursor-pointer hover:text-blue-600 transition">System Status: Online</span>
                        </div>
                    </div>
                </div>
            </footer>

        </div>
    );
}

export default Home;
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    LayoutDashboard, DollarSign, CalendarDays, Settings,
    Power, Users, Bell, Search, LogOut, AlertCircle, CheckCircle2, X,
    UploadCloud, MapPin, QrCode, ImagePlus, Clock
} from 'lucide-react';
import { apiFetch } from '../lib/api';

export default function OwnerDashboard() {
    const navigate = useNavigate();

    // 1. Basic State
    const [user] = useState(() => {
        const loggedInUser = localStorage.getItem('courtsync_user');
        return loggedInUser ? JSON.parse(loggedInUser) : null;
    });
    const [courts, setCourts] = useState([]);
    const [activeTab, setActiveTab] = useState('overview');
    const [searchQuery, setSearchQuery] = useState('');
    const [showNotifications, setShowNotifications] = useState(false);

    // 2. Dashboard Metrics State
    const [recentBookings, setRecentBookings] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    // 3. Venue Onboarding State
    const [showAddModal, setShowAddModal] = useState(false);
    const [newVenue, setNewVenue] = useState({
        name: '', sportType: '', basePrice: '', description: '', address: '', region: '', lat: '', lng: '',
        phone: '', houseRules: '', faqs: '', cancellationPolicy: '',
        amenities: [], photos: [], qrCodes: []
    });
    const [editingVenue, setEditingVenue] = useState(null);

    const handleUpdateVenue = async (e) => {
        if (e) e.preventDefault();

        try {
            const formData = new FormData();
            formData.append('court_id', editingVenue.court_id);
            formData.append('name', editingVenue.name);
            formData.append('sport_type', editingVenue.sport_type);
            formData.append('base_price', editingVenue.base_price);
            formData.append('description', editingVenue.description || '');
            formData.append('location', editingVenue.location || '');
            formData.append('region', editingVenue.region || '');
            formData.append('latitude', editingVenue.latitude);
            formData.append('longitude', editingVenue.longitude);

            const response = await apiFetch('edit_court', {
                method: 'POST',
                body: formData
            });

            // This forces whatever PHP spits out to appear on your screen
            const resultText = await response.text();
            alert("Backend PHP says: \n\n" + resultText);

            // If it was successful, close and reload
            if (resultText.includes("success") || resultText.includes("true")) {
                setEditingVenue(null);
                window.location.reload();
            }

        } catch (error) {
            alert("Fetch failed to connect! \n\nError: " + error.message);
        }
    };
    const amenitiesList = [
        "Parking", "Restroom", "Shower", "Locker", "WiFi", "Water Station",
        "Canteen", "First Aid", "Air Conditioning", "Lighting", "Sound System", "Spectator Seating"
    ];

    // Mock Analytics Data
    const metrics = {
        dailyRevenue: 12450,
        weeklyGrowth: '+18.5%',
        activeBookings: 34,
        idleCourts: 2,
        totalPlayers: 156
    };

    // 4. Data Fetching Hook
    useEffect(() => {
        // Authenticate User
        if (!user) {
            navigate('/login');
            return;
        }
        window.scrollTo(0, 0);

        // Fetch courts to manage
        apiFetch('get_courts')
            .then(res => res.json())
            .then(data => setCourts(data))
            .catch(err => console.error(err));

        // Fetch Recent Bookings
        apiFetch('get_recent_bookings')
            .then(res => res.json())
            .then(data => {
                if (data.status === 'success') {
                    setRecentBookings(data.data);
                }
                setIsLoading(false);
            })
            .catch(err => {
                console.error('Error fetching recent bookings:', err);
                setIsLoading(false);
            });

    }, [navigate, user]);

    const toggleCourtStatus = (courtId, currentStatus) => {
        const newStatus = currentStatus === 'available' ? 'maintenance' : 'available';
        setCourts(courts.map(c => c.court_id === courtId ? { ...c, status: newStatus } : c));

        apiFetch('toggle_court_status', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ court_id: courtId, status: newStatus })
        })
            .then(res => res.json())
            .then(data => {
                if (data.status !== 'success') {
                    alert('Failed to update status: ' + data.message);
                    setCourts(courts.map(c => c.court_id === courtId ? { ...c, status: currentStatus } : c));
                }
            })
            .catch(err => {
                console.error("Error updating court:", err);
                setCourts(courts.map(c => c.court_id === courtId ? { ...c, status: currentStatus } : c));
            });
    };

    const updateBookingStatus = async (bookingId, status) => {
        try {
            const response = await apiFetch('update_booking_status', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ booking_id: bookingId, status })
            });
            const data = await response.json();
            if (!response.ok || data.status !== 'success') {
                throw new Error(data.message || `Request failed (${response.status}).`);
            }

            setRecentBookings(currentBookings => currentBookings.map(booking =>
                String(booking.booking_id) === String(bookingId) ? { ...booking, status } : booking
            ));
        } catch (error) {
            console.error('Could not update booking status:', error);
            alert(error.message || 'Could not update this booking.');
        }
    };

    const handleAddVenue = async (e) => {
        e.preventDefault();

        const formData = new FormData();
        formData.append('owner_id', user?.id || 1);
        formData.append('name', newVenue.name);
        formData.append('sport_type', newVenue.sportType);
        formData.append('base_price', newVenue.basePrice);
        formData.append('description', newVenue.description);
        formData.append('address', newVenue.address);
        formData.append('region', newVenue.region);
        formData.append('latitude', newVenue.lat);
        formData.append('longitude', newVenue.lng);
        formData.append('phone', newVenue.phone);
        formData.append('house_rules', newVenue.houseRules);
        formData.append('faqs', newVenue.faqs);
        formData.append('cancellation_policy', newVenue.cancellationPolicy);
        formData.append('amenities', JSON.stringify(newVenue.amenities));

        Array.from(newVenue.photos).forEach(file => formData.append('photos[]', file));
        Array.from(newVenue.qrCodes).forEach(file => formData.append('qrCodes[]', file));

        try {
            const response = await apiFetch('add_court_advanced', {
                method: 'POST',
                body: formData
            });
            const data = await response.json();

            if (data.status === 'success') {
                alert('Venue added successfully!');
                setShowAddModal(false);
                window.location.reload();
            } else {
                alert('Database Error: ' + data.message);
            }
        } catch (err) {
            console.error(err);
            alert("Failed to connect to the server.");
        }
    };

    const filteredCourts = courts.filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase()));

    return (
        <div className="min-h-screen bg-[#0f172a] text-gray-100 font-sans flex overflow-hidden">

            {/* SIDEBAR */}
            <aside className="w-72 bg-[#1e293b] border-r border-slate-800 flex flex-col hidden md:flex">
                <div className="p-6 border-b border-slate-800">
                    <Link to="/" className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
                        Court<span className="text-blue-500">Sync</span> <span className="text-[10px] bg-blue-500/20 text-blue-400 px-2 py-1 rounded uppercase tracking-widest ml-1">Partner</span>
                    </Link>
                </div>

                <div className="p-6 flex-grow flex flex-col gap-2">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Main Menu</p>

                    <button onClick={() => setActiveTab('overview')} className={`flex items-center gap-3 w-full p-3 rounded-xl font-bold transition ${activeTab === 'overview' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
                        <LayoutDashboard className="w-5 h-5" /> Overview
                    </button>
                    <button onClick={() => setActiveTab('schedule')} className={`flex items-center gap-3 w-full p-3 rounded-xl font-bold transition ${activeTab === 'schedule' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
                        <CalendarDays className="w-5 h-5" /> Schedule & Bookings
                    </button>
                    <button onClick={() => setActiveTab('revenue')} className={`flex items-center gap-3 w-full p-3 rounded-xl font-bold transition ${activeTab === 'revenue' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
                        <DollarSign className="w-5 h-5" /> Revenue Reports
                    </button>
                    <button onClick={() => setActiveTab('customers')} className={`flex items-center gap-3 w-full p-3 rounded-xl font-bold transition ${activeTab === 'customers' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
                        <Users className="w-5 h-5" /> Customer Directory
                    </button>

                    <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 mt-6">Settings</p>
                    <button onClick={() => setActiveTab('settings')} className={`flex items-center gap-3 w-full p-3 rounded-xl font-bold transition ${activeTab === 'settings' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
                        <Settings className="w-5 h-5" /> Facility Settings
                    </button>
                </div>

                <div className="p-6 border-t border-slate-800">
                    <button onClick={() => { localStorage.removeItem('courtsync_user'); localStorage.removeItem('courtsync_token'); navigate('/'); }} className="flex items-center gap-3 w-full p-3 rounded-xl text-red-400 hover:bg-red-900/20 font-bold transition">
                        <LogOut className="w-5 h-5" /> Secure Logout
                    </button>
                </div>
            </aside>

            {/* MAIN CONTENT AREA */}
            <main className="flex-1 overflow-y-auto bg-gradient-to-br from-[#0f172a] to-[#1e293b] relative">

                {/* Top Header */}
                <header className="px-8 py-6 border-b border-slate-800 flex justify-between items-center bg-[#0f172a]/80 backdrop-blur sticky top-0 z-10">
                    <div>
                        <h1 className="text-2xl font-black text-white">Facility Command Center</h1>
                        <p className="text-slate-400 text-sm font-medium mt-1">Welcome back, {user?.name || 'Owner'}</p>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="relative">
                            <button
                                onClick={() => setShowNotifications(!showNotifications)}
                                className="relative p-2 text-slate-400 hover:text-white transition bg-slate-800 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                <Bell className="w-5 h-5" />
                                <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-[#0f172a] animate-pulse"></span>
                            </button>

                            {showNotifications && (
                                <div className="absolute right-0 mt-3 w-80 bg-[#1e293b] border border-slate-700 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-4 duration-200">
                                    <div className="p-4 border-b border-slate-700 bg-slate-800/50 flex justify-between items-center">
                                        <h4 className="font-bold text-white">Notifications</h4>
                                        <span className="text-xs font-bold bg-blue-600 text-white px-2 py-0.5 rounded-full">2 New</span>
                                    </div>
                                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-700/50">
                                        <div className="p-4 hover:bg-slate-700/30 transition cursor-pointer flex gap-3">
                                            <div className="mt-1 w-2 h-2 rounded-full bg-blue-500 shrink-0"></div>
                                            <div>
                                                <p className="text-sm font-bold text-white mb-1">New Match Booked!</p>
                                                <p className="text-xs text-slate-400 leading-relaxed">John Paul L. Manayon booked Hoopsdome Main Court for tonight at 7:00 PM.</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full border-2 border-slate-700 flex items-center justify-center font-black text-white shadow-lg">
                            {user?.name ? user.name.charAt(0).toUpperCase() : 'O'}
                        </div>
                    </div>
                </header>

                <div className="p-8 max-w-7xl mx-auto space-y-8">

                    {/* --- OVERVIEW TAB --- */}
                    {activeTab === 'overview' && (
                        <div className="space-y-8 animate-in fade-in duration-300">

                            {/* TOP METRICS ROW */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                <div className="bg-slate-800/50 p-6 rounded-3xl border border-slate-700/50 relative overflow-hidden group">
                                    <div className="flex justify-between items-start mb-4">
                                        <p className="text-slate-400 font-bold text-sm uppercase tracking-wider">Today's Revenue</p>
                                        <div className="p-2 bg-blue-500/20 text-blue-400 rounded-lg"><DollarSign className="w-5 h-5" /></div>
                                    </div>
                                    <h3 className="text-4xl font-black text-white mb-2">₱{metrics.dailyRevenue.toLocaleString()}</h3>
                                </div>
                                <div className="bg-slate-800/50 p-6 rounded-3xl border border-slate-700/50 relative overflow-hidden group">
                                    <div className="flex justify-between items-start mb-4">
                                        <p className="text-slate-400 font-bold text-sm uppercase tracking-wider">Active Bookings</p>
                                        <div className="p-2 bg-purple-500/20 text-purple-400 rounded-lg"><CalendarDays className="w-5 h-5" /></div>
                                    </div>
                                    <h3 className="text-4xl font-black text-white mb-2">{metrics.activeBookings}</h3>
                                </div>
                                <div className="bg-slate-800/50 p-6 rounded-3xl border border-slate-700/50 relative overflow-hidden group">
                                    <div className="flex justify-between items-start mb-4">
                                        <p className="text-slate-400 font-bold text-sm uppercase tracking-wider">Total Players</p>
                                        <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg"><Users className="w-5 h-5" /></div>
                                    </div>
                                    <h3 className="text-4xl font-black text-white mb-2">{metrics.totalPlayers}</h3>
                                </div>
                                <div className="bg-slate-800/50 p-6 rounded-3xl border border-slate-700/50 relative overflow-hidden group">
                                    <div className="flex justify-between items-start mb-4">
                                        <p className="text-slate-400 font-bold text-sm uppercase tracking-wider">Idle Courts</p>
                                        <div className="p-2 bg-red-500/20 text-red-400 rounded-lg"><AlertCircle className="w-5 h-5" /></div>
                                    </div>
                                    <h3 className="text-4xl font-black text-white mb-2">{metrics.idleCourts}</h3>
                                </div>
                            </div>

                            {/* COURT MANAGEMENT TABLE */}
                            <div className="bg-slate-800/50 rounded-3xl border border-slate-700/50 overflow-hidden w-full">

                                <div className="p-6 border-b border-slate-700/50 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                                    <h3 className="text-xl font-black text-white shrink-0">Live Court Management</h3>

                                    <div className="flex flex-col sm:flex-row w-full lg:w-auto items-center gap-3">
                                        <div className="relative w-full sm:w-64">
                                            <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500" />
                                            <input
                                                type="text"
                                                placeholder="Search courts..."
                                                value={searchQuery}
                                                onChange={(e) => setSearchQuery(e.target.value)}
                                                className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white font-medium focus:outline-none focus:border-blue-500 transition"
                                            />
                                        </div>

                                        <button
                                            onClick={() => setShowAddModal(true)}
                                            className="bg-blue-600 hover:bg-blue-500 text-white px-5 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 transition whitespace-nowrap shadow-lg shadow-blue-900/20 w-full sm:w-auto shrink-0"
                                        >
                                            + Add New Venue
                                        </button>
                                    </div>
                                </div>

                                <div className="overflow-x-auto w-full">
                                    <table className="w-full text-left border-collapse whitespace-nowrap">
                                        <thead>
                                            <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-widest">
                                                <th className="p-4 font-bold">Court Name</th>
                                                <th className="p-4 font-bold">Sport</th>
                                                <th className="p-4 font-bold">Location</th>
                                                <th className="p-4 font-bold">Base Rate</th>
                                                <th className="p-4 font-bold">Current Status</th>
                                                <th className="p-4 font-bold text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-700/50">
                                            {filteredCourts.length > 0 ? (
                                                filteredCourts.map(court => (
                                                    <tr key={court.court_id} className="hover:bg-slate-700/20 transition duration-200">
                                                        <td className="p-4 flex items-center gap-3">
                                                            <div className="w-10 h-10 rounded-lg bg-slate-700 overflow-hidden shrink-0">
                                                                <img src={court.image_url} alt="court" className="w-full h-full object-cover opacity-80" />
                                                            </div>
                                                            <span className="font-bold text-white">{court.name}</span>
                                                        </td>
                                                        <td className="p-4 text-slate-300 font-medium">{court.sport_type}</td>
                                                        <td className="p-4 text-slate-400 text-sm">
                                                            <div className="flex items-center gap-1">
                                                                <MapPin className="w-3.5 h-3.5" /> {court.location}
                                                            </div>
                                                        </td>
                                                        <td className="p-4 text-slate-300 font-medium font-mono">₱{court.base_price}/hr</td>
                                                        <td className="p-4">
                                                            {court.status === 'maintenance' ? (
                                                                <span className="px-3 py-1 bg-red-500/10 text-red-400 border border-red-500/20 text-xs font-black uppercase tracking-wider rounded-md flex items-center w-fit gap-1.5">
                                                                    <AlertCircle className="w-3.5 h-3.5" /> Maintenance
                                                                </span>
                                                            ) : (
                                                                <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-black uppercase tracking-wider rounded-md flex items-center w-fit gap-1.5">
                                                                    <CheckCircle2 className="w-3.5 h-3.5" /> Active
                                                                </span>
                                                            )}
                                                        </td>

                                                        {/* BOTH BUTTONS ARE NOW SAFELY INSIDE THIS <td> */}
                                                        <td className="p-4 text-right flex items-center justify-end gap-2">
                                                            <button
                                                                onClick={() => setEditingVenue(court)}
                                                                className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-xs font-bold transition shadow-md"
                                                            >
                                                                Edit
                                                            </button>

                                                            <button
                                                                onClick={() => toggleCourtStatus(court.court_id, court.status)}
                                                                className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${court.status === 'maintenance' ? 'bg-emerald-600 hover:bg-emerald-500 text-white' : 'bg-slate-700 hover:bg-slate-600 text-white'}`}
                                                            >
                                                                <Power className="w-3.5 h-3.5" />
                                                                {court.status === 'maintenance' ? 'Enable' : 'Set Offline'}
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan="6" className="p-8 text-center text-slate-500 font-medium">
                                                        No courts found. Add your first venue to start managing inventory.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* RECENT TRANSACTIONS TABLE (Now Properly Styled & Placed) */}
                            <div className="bg-slate-800/50 rounded-3xl border border-slate-700/50 overflow-hidden w-full mt-8">
                                <div className="p-6 border-b border-slate-700/50 flex justify-between items-center">
                                    <h3 className="text-xl font-black text-white flex items-center gap-2">
                                        <Clock className="w-5 h-5 text-blue-500" /> Recent Transactions
                                    </h3>
                                </div>

                                <div className="overflow-x-auto w-full">
                                    <table className="w-full text-left border-collapse whitespace-nowrap">
                                        <thead>
                                            <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-widest">
                                                <th className="p-4 font-bold">Player Name</th>
                                                <th className="p-4 font-bold">Venue</th>
                                                <th className="p-4 font-bold">Date</th>
                                                <th className="p-4 font-bold">Amount</th>
                                                <th className="p-4 font-bold">Status</th>
                                                <th className="p-4 font-bold text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-700/50">
                                            {recentBookings.length > 0 ? (
                                                recentBookings.map((booking) => (
                                                    <tr key={booking.booking_id} className="hover:bg-slate-700/20 transition-colors">
                                                        <td className="p-4 font-bold text-white">{booking.user_name}</td>
                                                        <td className="p-4 text-slate-300 font-medium">{booking.court_name}</td>
                                                        <td className="p-4 text-slate-400 text-sm">{booking.booking_date || booking.date}</td>
                                                        <td className="p-4 text-white font-bold font-mono">₱{booking.amount}</td>
                                                        <td className="p-4">
                                                            <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                                                                booking.status === 'confirmed'
                                                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                                                    : booking.status === 'cancelled'
                                                                        ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                                                                        : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                                            }`}>
                                                                {booking.status}
                                                            </span>
                                                        </td>
                                                        <td className="p-4 text-right">
                                                            {booking.status === 'pending' && (
                                                                <div className="flex justify-end gap-2">
                                                                    <button
                                                                        onClick={() => updateBookingStatus(booking.booking_id, 'confirmed')}
                                                                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-500"
                                                                    >
                                                                        Accept
                                                                    </button>
                                                                    <button
                                                                        onClick={() => updateBookingStatus(booking.booking_id, 'cancelled')}
                                                                        className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-500"
                                                                    >
                                                                        Reject
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan="6" className="p-8 text-center text-slate-500 font-medium">
                                                        {isLoading ? 'Loading records...' : 'No recent bookings found.'}
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                        </div>
                    )}

                </div>

                {/* --- COMPREHENSIVE ADD VENUE MODAL --- */}
                {showAddModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/90 backdrop-blur-sm p-4 sm:p-6 animate-in fade-in duration-200">
                        <div className="bg-[#1e293b] border border-slate-700 w-full max-w-4xl rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden zoom-in-95 animate-in duration-200">

                            {/* Sticky Modal Header */}
                            <div className="p-6 border-b border-slate-700 flex justify-between items-center bg-slate-800/50 shrink-0">
                                <div>
                                    <h3 className="text-2xl font-black text-white">Add New Venue</h3>
                                    <p className="text-sm font-medium text-slate-400 mt-1">Complete your facility profile to start accepting online bookings.</p>
                                </div>
                                <button
                                    onClick={() => setShowAddModal(false)}
                                    className="text-slate-400 hover:text-white transition bg-slate-700/50 hover:bg-red-500/20 hover:text-red-400 p-2 rounded-full"
                                >
                                    <X className="w-6 h-6" />
                                </button>
                            </div>

                            {/* Scrollable Form Body */}
                            <div className="p-6 overflow-y-auto flex-1 custom-scrollbar">
                                <form id="addVenueForm" onSubmit={handleAddVenue} className="space-y-10">

                                    {/* SECTION: Photos */}
                                    <section>
                                        <h4 className="text-sm font-black text-slate-300 uppercase tracking-widest mb-4 flex items-center gap-2">
                                            <ImagePlus className="w-4 h-4 text-blue-500" /> Venue Photos
                                        </h4>

                                        <label className="border-2 border-dashed border-slate-600 rounded-2xl p-10 flex flex-col items-center justify-center text-center hover:border-blue-500 hover:bg-slate-800/50 transition cursor-pointer group">

                                            <input
                                                type="file"
                                                multiple
                                                accept="image/*"
                                                className="hidden"
                                                onChange={(e) => setNewVenue({ ...newVenue, photos: e.target.files })}
                                            />

                                            <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                                <UploadCloud className="w-8 h-8 text-blue-500" />
                                            </div>

                                            <p className="text-white font-bold mb-1">
                                                {newVenue.photos && newVenue.photos.length > 0
                                                    ? `${newVenue.photos.length} files selected`
                                                    : "Click to upload photos"}
                                            </p>

                                            <p className="text-sm font-medium text-slate-500">SVG, PNG, JPG or GIF (max. 5MB)</p>
                                        </label>
                                    </section>

                                    {/* SECTION: Basic Info */}
                                    <section className="space-y-5">
                                        <h4 className="text-sm font-black text-slate-300 uppercase tracking-widest mb-4 border-b border-slate-700 pb-2">Basic Information</h4>

                                        <div>
                                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Venue Name <span className="text-red-500">*</span></label>
                                            <input type="text" required placeholder="e.g. Hoopsdome Main Court" onChange={(e) => setNewVenue({ ...newVenue, name: e.target.value })} className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white font-medium focus:outline-none focus:border-blue-500 transition" />
                                        </div>

                                        {/* NEW SPORT TYPE & PRICE GRID */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                            <div>
                                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Sport Type <span className="text-red-500">*</span></label>
                                                <select required value={newVenue.sportType} onChange={(e) => setNewVenue({ ...newVenue, sportType: e.target.value })} className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white font-medium focus:outline-none focus:border-blue-500 transition">
                                                    <option value="">Select Sport</option>
                                                    <option value="Basketball">Basketball</option>
                                                    <option value="Badminton">Badminton</option>
                                                    <option value="Tennis">Tennis</option>
                                                    <option value="Volleyball">Volleyball</option>
                                                    <option value="Pickleball">Pickleball</option>
                                                    <option value="Multi-Sport">Multi-Sport</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Hourly Rate (₱) <span className="text-red-500">*</span></label>
                                                <input type="number" required placeholder="e.g. 500" value={newVenue.basePrice} onChange={(e) => setNewVenue({ ...newVenue, basePrice: e.target.value })} className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white font-medium focus:outline-none focus:border-blue-500 transition" />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Description</label>
                                            <textarea rows="3" value={newVenue.description} onChange={(e) => setNewVenue({ ...newVenue, description: e.target.value })} placeholder="Describe your court, flooring type, and overall vibe..." className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white font-medium focus:outline-none focus:border-blue-500 transition resize-none"></textarea>
                                        </div>
                                    </section>

                                    {/* SECTION: Location */}
                                    <section className="space-y-5">
                                        <h4 className="text-sm font-black text-slate-300 uppercase tracking-widest mb-4 border-b border-slate-700 pb-2 flex items-center gap-2">
                                            <MapPin className="w-4 h-4 text-emerald-500" /> Location
                                        </h4>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                            <div className="md:col-span-2">
                                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Full Address <span className="text-red-500">*</span></label>
                                                <input
                                                    type="text"
                                                    required
                                                    placeholder="Street, Barangay, City"
                                                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white font-medium focus:outline-none focus:border-blue-500 transition"
                                                    value={newVenue.address}
                                                    onChange={(e) => setNewVenue({ ...newVenue, address: e.target.value })}
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Region <span className="text-red-500">*</span></label>
                                                <select
                                                    required
                                                    value={newVenue.region}
                                                    onChange={(e) => setNewVenue({ ...newVenue, region: e.target.value })}
                                                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white font-medium focus:outline-none focus:border-blue-500 transition"
                                                >
                                                    <option value="">Select region</option>
                                                    <option value="NCR">Metro Manila (NCR)</option>
                                                    <option value="Region VII">Central Visayas (Region VII)</option>
                                                    <option value="Region XI">Davao Region (Region XI)</option>
                                                </select>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                                            <div>
                                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Latitude <span className="text-red-500">*</span></label>
                                                <input
                                                    type="text"
                                                    required
                                                    value={newVenue.lat}
                                                    onChange={(e) => setNewVenue({ ...newVenue, lat: e.target.value })}
                                                    placeholder="e.g. 10.3157"
                                                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white font-medium focus:outline-none focus:border-blue-500 transition font-mono text-sm"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Longitude <span className="text-red-500">*</span></label>
                                                <input
                                                    type="text"
                                                    required
                                                    value={newVenue.lng}
                                                    onChange={(e) => setNewVenue({ ...newVenue, lng: e.target.value })}
                                                    placeholder="e.g. 123.8854"
                                                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white font-medium focus:outline-none focus:border-blue-500 transition font-mono text-sm"
                                                />
                                            </div>
                                        </div>
                                        <p className="text-xs font-medium text-slate-500 flex items-center gap-1">
                                            <AlertCircle className="w-3.5 h-3.5" /> Get coordinates from Google Maps by right-clicking on your location.
                                        </p>
                                    </section>

                                    {/* SECTION: Contact & Payments */}
                                    <section className="space-y-5 bg-slate-800/30 p-6 rounded-2xl border border-slate-700/50">
                                        <h4 className="text-sm font-black text-slate-300 uppercase tracking-widest mb-4 flex items-center gap-2">
                                            <QrCode className="w-4 h-4 text-purple-500" /> Venue Contact & Payments
                                        </h4>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Phone Number <span className="text-red-500">*</span></label>
                                            <input type="tel" required placeholder="+63 900 000 0000" className="w-full md:w-1/2 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white font-medium focus:outline-none focus:border-blue-500 transition" />
                                            <p className="text-xs text-slate-500 font-medium mt-2">This will be shared with players for GCash/Maya payments.</p>
                                        </div>

                                        <div className="pt-4">
                                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Account QR Codes (up to 3)</label>
                                            <p className="text-xs text-slate-500 font-medium mb-4">Upload up to 3 QR codes. Tap to toggle which ones are active (multiple can be shown to players).</p>

                                            <div className="flex flex-wrap gap-4">
                                                <div className="w-32 h-32 border-2 border-dashed border-slate-600 rounded-xl flex flex-col items-center justify-center text-slate-400 hover:border-purple-500 hover:text-purple-400 hover:bg-purple-500/10 transition cursor-pointer">
                                                    <QrCode className="w-8 h-8 mb-2" />
                                                    <span className="text-xs font-bold">+ Add QR</span>
                                                </div>
                                            </div>
                                        </div>
                                    </section>

                                    {/* SECTION: Amenities */}
                                    <section>
                                        <h4 className="text-sm font-black text-slate-300 uppercase tracking-widest mb-4 border-b border-slate-700 pb-2">Amenities</h4>
                                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                                            {amenitiesList.map((amenity) => (
                                                <label key={amenity} className="flex items-center gap-3 p-3 bg-slate-900 border border-slate-700 rounded-xl cursor-pointer hover:border-blue-500 transition group">
                                                    <input
                                                        type="checkbox"
                                                        checked={newVenue.amenities.includes(amenity)}
                                                        onChange={() => setNewVenue(prev => ({
                                                            ...prev,
                                                            amenities: prev.amenities.includes(amenity)
                                                                ? prev.amenities.filter(item => item !== amenity)
                                                                : [...prev.amenities, amenity]
                                                        }))}
                                                        className="w-4 h-4 rounded border-slate-600 bg-slate-800 text-blue-600 focus:ring-blue-500 focus:ring-offset-slate-900"
                                                    />
                                                    <span className="text-sm font-bold text-slate-300 group-hover:text-white transition">{amenity}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </section>

                                    {/* SECTION: Rules & Policies */}
                                    <section className="space-y-6">
                                        <h4 className="text-sm font-black text-slate-300 uppercase tracking-widest mb-4 border-b border-slate-700 pb-2">House Rules & Policies</h4>

                                        <div>
                                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">House Rules</label>
                                            <textarea rows="3" placeholder="E.g. No smoking inside, proper sports attire required..." className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white font-medium focus:outline-none focus:border-blue-500 transition resize-none"></textarea>
                                        </div>

                                        <div className="bg-blue-900/20 border border-blue-500/30 p-5 rounded-2xl">
                                            <label className="block text-xs font-black text-blue-400 uppercase tracking-wider mb-2">Venue FAQs (Shown to AI)</label>
                                            <p className="text-xs text-blue-200/70 font-medium mb-3">Add common questions and answers (pricing, availability windows, rules, amenities). The AI will use this to answer players via chat.</p>
                                            <textarea rows="4" placeholder="Q: Do you offer ball rentals? A: Yes, ₱50 per hour..." className="w-full bg-slate-900/80 border border-slate-700 rounded-xl px-4 py-3 text-white font-medium focus:outline-none focus:border-blue-500 transition resize-none"></textarea>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Cancellation Policy <span className="text-red-500">*</span></label>
                                            <select required className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white font-medium focus:outline-none focus:border-blue-500 transition">
                                                <option value="">Select a policy</option>
                                                <option value="Flexible">Flexible (Full refund up to 24 hrs before)</option>
                                                <option value="Moderate">Moderate (Full refund up to 48 hrs before)</option>
                                                <option value="Strict">Strict (No refunds allowed)</option>
                                            </select>
                                        </div>
                                    </section>
                                </form>
                            </div>

                            {/* Sticky Modal Footer */}
                            <div className="p-6 border-t border-slate-700 bg-slate-800/80 flex justify-end gap-4 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setShowAddModal(false)}
                                    className="px-6 py-3 rounded-xl font-bold text-slate-300 hover:text-white hover:bg-slate-700 transition"
                                >
                                    Cancel
                                </button>
                                <button
                                    form="addVenueForm"
                                    type="submit"
                                    className="bg-blue-600 hover:bg-blue-500 text-white font-black px-8 py-3 rounded-xl shadow-lg shadow-blue-900/20 transition hover:scale-[1.02]"
                                >
                                    Submit Facility
                                </button>
                            </div>

                        </div>
                    </div>
                )}

                {/* EDIT VENUE MODAL */}
                {editingVenue && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
                        <div className="bg-[#1e293b] border border-slate-700 rounded-xl w-full max-w-3xl shadow-2xl my-8">
                            {/* Header */}
                            <div className="flex justify-between items-center p-6 border-b border-slate-700 bg-slate-800/50 rounded-t-xl">
                                <h3 className="text-xl font-black text-white">Edit Venue</h3>
                                <button onClick={() => setEditingVenue(null)} className="text-slate-400 hover:text-white font-bold text-2xl leading-none">&times;</button>
                            </div>

                            <form onSubmit={handleUpdateVenue} className="p-6 space-y-8">
                                {/* BASIC INFORMATION SECTION */}
                                <div>
                                    <h4 className="text-sm font-black text-slate-300 uppercase tracking-wider mb-5 border-b border-slate-700 pb-2">Basic Information</h4>

                                    <div className="space-y-5">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Venue Name <span className="text-red-500">*</span></label>
                                            <input type="text" required value={editingVenue.name || ''} onChange={(e) => setEditingVenue({ ...editingVenue, name: e.target.value })} className="w-full bg-[#0f172a] border border-slate-700 rounded-lg px-4 py-3 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition" />
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                            <div>
                                                <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Sport Type <span className="text-red-500">*</span></label>
                                                <select required value={editingVenue.sport_type || ''} onChange={(e) => setEditingVenue({ ...editingVenue, sport_type: e.target.value })} className="w-full bg-[#0f172a] border border-slate-700 rounded-lg px-4 py-3 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition">
                                                    <option value="Basketball">Basketball</option>
                                                    <option value="Badminton">Badminton</option>
                                                    <option value="Pickleball">Pickleball</option>
                                                    <option value="Multi-Sport">Multi-Sport</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Hourly Rate (₱) <span className="text-red-500">*</span></label>
                                                <input type="number" required value={editingVenue.base_price || ''} onChange={(e) => setEditingVenue({ ...editingVenue, base_price: e.target.value })} className="w-full bg-[#0f172a] border border-slate-700 rounded-lg px-4 py-3 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition" />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Description</label>
                                            <textarea rows="3" value={editingVenue.description || ''} onChange={(e) => setEditingVenue({ ...editingVenue, description: e.target.value })} placeholder="Describe your court..." className="w-full bg-[#0f172a] border border-slate-700 rounded-lg px-4 py-3 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition resize-none"></textarea>
                                        </div>
                                    </div>
                                </div>

                                {/* LOCATION SECTION */}
                                <div>
                                    <h4 className="text-sm font-black text-slate-300 uppercase tracking-wider mb-5 border-b border-slate-700 pb-2 flex items-center gap-2">
                                        <MapPin className="w-4 h-4 text-emerald-500" /> Location
                                    </h4>

                                    <div className="space-y-5">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                            <div>
                                                <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Full Address <span className="text-red-500">*</span></label>
                                                <input type="text" required value={editingVenue.location || ''} onChange={(e) => setEditingVenue({ ...editingVenue, location: e.target.value })} placeholder="Street, Barangay, City" className="w-full bg-[#0f172a] border border-slate-700 rounded-lg px-4 py-3 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition" />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Region <span className="text-red-500">*</span></label>
                                                <select required value={editingVenue.region || ''} onChange={(e) => setEditingVenue({ ...editingVenue, region: e.target.value })} className="w-full bg-[#0f172a] border border-slate-700 rounded-lg px-4 py-3 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition">
                                                    <option value="">Select region</option>
                                                    <option value="NCR">Metro Manila (NCR)</option>
                                                    <option value="Region VII">Central Visayas (Region VII)</option>
                                                    <option value="Region XI">Davao Region (Region XI)</option>
                                                </select>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                            <div>
                                                <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Latitude <span className="text-red-500">*</span></label>
                                                <input type="text" required value={editingVenue.latitude || ''} onChange={(e) => setEditingVenue({ ...editingVenue, latitude: e.target.value })} placeholder="e.g. 10.3157" className="w-full bg-[#0f172a] border border-slate-700 rounded-lg px-4 py-3 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition font-mono" />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Longitude <span className="text-red-500">*</span></label>
                                                <input type="text" required value={editingVenue.longitude || ''} onChange={(e) => setEditingVenue({ ...editingVenue, longitude: e.target.value })} placeholder="e.g. 123.8854" className="w-full bg-[#0f172a] border border-slate-700 rounded-lg px-4 py-3 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition font-mono" />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-4 flex justify-end gap-3">
                                    <button type="button" onClick={() => setEditingVenue(null)} className="px-6 py-3 rounded-lg font-bold text-slate-300 hover:text-white hover:bg-slate-700 transition">
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            alert("The button is alive! Latitude is: " + editingVenue.latitude);
                                            handleUpdateVenue(e);
                                        }}
                                        className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-lg transition shadow-lg shadow-blue-900/20"
                                    >
                                        Save Changes
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

            </main>
        </div>

    );
}
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    LayoutDashboard, DollarSign, CalendarDays, Settings,
    Power, Users, Bell, Search, LogOut, AlertCircle, CheckCircle2, X,
    UploadCloud, MapPin, QrCode, ImagePlus, Clock, Trash2, CreditCard
} from 'lucide-react';
import { apiFetch } from '../lib/api';

export default function OwnerDashboard({ adminMode = false } = {}) {
    const navigate = useNavigate();

    // 1. Basic State
    const [user] = useState(() => {
        const loggedInUser = localStorage.getItem('courtsync_user');
        return loggedInUser ? JSON.parse(loggedInUser) : null;
    });
    const [courts, setCourts] = useState([]);
    const [activeTab, setActiveTab] = useState('overview');
    const [searchQuery, setSearchQuery] = useState('');
    const [bookingSearch, setBookingSearch] = useState('');
    const [bookingStatusFilter, setBookingStatusFilter] = useState('all');
    const [revenuePeriod, setRevenuePeriod] = useState('week');
    const [revenueReport, setRevenueReport] = useState({
        totals: { collected_revenue: 0, pending_revenue: 0, booking_count: 0, paid_bookings: 0 },
        daily: []
    });
    const [revenueRequestId, setRevenueRequestId] = useState(0);
    const [loadedRevenueRequestId, setLoadedRevenueRequestId] = useState(-1);
    const [revenueError, setRevenueError] = useState('');
    const [paymentReviews, setPaymentReviews] = useState({ pending: [], history: [] });
    const [paymentReviewRequestId, setPaymentReviewRequestId] = useState(0);
    const [loadedPaymentReviewRequestId, setLoadedPaymentReviewRequestId] = useState(-1);
    const [paymentReviewError, setPaymentReviewError] = useState('');
    const [paymentReviewNotice, setPaymentReviewNotice] = useState('');
    const [paymentActionId, setPaymentActionId] = useState(null);
    const [paymentRejectTarget, setPaymentRejectTarget] = useState(null);
    const [paymentRejectReason, setPaymentRejectReason] = useState('');
    const [bookingActionId, setBookingActionId] = useState(null);
    const [bookingRejectTarget, setBookingRejectTarget] = useState(null);
    const [bookingRejectReason, setBookingRejectReason] = useState('');
    const [showNotifications, setShowNotifications] = useState(false);

    // 2. Dashboard Metrics State
    const [recentBookings, setRecentBookings] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [adminMetrics, setAdminMetrics] = useState({
        today_revenue: 0,
        active_bookings: 0,
        total_players: 0,
        idle_courts: 0
    });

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
            const result = await response.json();
            if (!response.ok || !result.success) {
                throw new Error(result.message || `Request failed (${response.status}).`);
            }

            setCourts(currentCourts => currentCourts.map(court =>
                String(court.court_id) === String(editingVenue.court_id)
                    ? { ...court, ...editingVenue }
                    : court
            ));
            setEditingVenue(null);
        } catch (error) {
            console.error('Could not update venue:', error);
            alert(error.message || 'Could not update this venue.');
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
        if (adminMode && user.role !== 'admin') {
            navigate('/');
            return;
        }
        if (!adminMode && user.role !== 'owner') {
            navigate(user.role === 'admin' ? '/admin' : '/');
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

        if (adminMode) {
            apiFetch('get_admin_stats')
                .then(async response => {
                    const data = await response.json();
                    if (!response.ok) {
                        throw new Error(data.message || `Request failed (${response.status}).`);
                    }
                    setAdminMetrics(data);
                })
                .catch(err => console.error('Error fetching admin metrics:', err));
        }

    }, [adminMode, navigate, user]);

    useEffect(() => {
        if (activeTab !== 'revenue') return undefined;

        let isCurrent = true;
        const requestId = revenueRequestId;
        apiFetch(`get_revenue_report?period=${revenuePeriod}`)
            .then(async response => {
                const data = await response.json();
                if (!response.ok || data.status !== 'success') {
                    throw new Error(data.message || `Request failed (${response.status}).`);
                }
                if (isCurrent) {
                    setRevenueReport(data);
                    setLoadedRevenueRequestId(requestId);
                }
            })
            .catch(error => {
                console.error('Could not load revenue report:', error);
                if (isCurrent) {
                    setRevenueError(error.message || 'Could not load the revenue report.');
                    setRevenueReport({
                        period: revenuePeriod,
                        totals: { collected_revenue: 0, pending_revenue: 0, booking_count: 0, paid_bookings: 0 },
                        daily: []
                    });
                    setLoadedRevenueRequestId(requestId);
                }
            });

        return () => {
            isCurrent = false;
        };
    }, [activeTab, revenuePeriod, revenueRequestId]);

    useEffect(() => {
        if (!adminMode || activeTab !== 'payments') return undefined;

        let isCurrent = true;
        const requestId = paymentReviewRequestId;
        apiFetch('get_payment_review_queue')
            .then(async response => {
                const data = await response.json();
                if (!response.ok || data.status !== 'success') {
                    throw new Error(data.message || `Request failed (${response.status}).`);
                }
                if (isCurrent) {
                    setPaymentReviews({ pending: data.pending, history: data.history });
                    setPaymentReviewError('');
                    setLoadedPaymentReviewRequestId(requestId);
                }
            })
            .catch(error => {
                console.error('Could not load payment reviews:', error);
                if (isCurrent) {
                    setPaymentReviewError(error.message || 'Could not load payment reviews.');
                    setLoadedPaymentReviewRequestId(requestId);
                }
            });

        return () => {
            isCurrent = false;
        };
    }, [activeTab, adminMode, paymentReviewRequestId]);

    const toggleCourtStatus = (courtId, currentStatus) => {
        const newStatus = currentStatus === 'maintenance' ? 'active' : 'maintenance';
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

    const handleDeleteCourt = async (court) => {
        if (!window.confirm(`Permanently delete "${court.name}"? This will also delete its booking history and cannot be undone.`)) return;

        try {
            const response = await apiFetch('delete_court', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ court_id: court.court_id })
            });
            const data = await response.json();
            if (!response.ok || data.status !== 'success') {
                throw new Error(data.message || `Request failed (${response.status}).`);
            }

            setCourts(currentCourts => currentCourts.filter(
                currentCourt => String(currentCourt.court_id) !== String(court.court_id)
            ));
        } catch (error) {
            console.error('Could not delete court:', error);
            alert(error.message || 'Could not delete this court.');
        }
    };

    const updateBookingStatus = async (bookingId, status, reason = '') => {
        setBookingActionId(bookingId);
        try {
            const response = await apiFetch('update_booking_status', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ booking_id: bookingId, status, reason })
            });
            const data = await response.json();
            if (!response.ok || data.status !== 'success') {
                throw new Error(data.message || `Request failed (${response.status}).`);
            }

            setRecentBookings(currentBookings => currentBookings.map(booking =>
                String(booking.booking_id) === String(bookingId)
                    ? { ...booking, status, booking_rejection_reason: status === 'cancelled' ? reason : null }
                    : booking
            ));
            setBookingRejectTarget(null);
            setBookingRejectReason('');
        } catch (error) {
            console.error('Could not update booking status:', error);
            alert(error.message || 'Could not update this booking.');
        } finally {
            setBookingActionId(null);
        }
    };

    const submitPaymentReview = async (action, booking, reason = '') => {
        setPaymentActionId(booking.booking_id);
        setPaymentReviewError('');
        setPaymentReviewNotice('');

        try {
            const response = await apiFetch('review_booking_payment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ booking_id: booking.booking_id, action, reason })
            });
            const data = await response.json();
            if (!response.ok || data.status !== 'success') {
                throw new Error(data.message || `Request failed (${response.status}).`);
            }

            setRecentBookings(currentBookings => currentBookings.map(currentBooking =>
                String(currentBooking.booking_id) === String(booking.booking_id)
                    ? {
                        ...currentBooking,
                        ...(action === 'approved' ? { payment_status: 'paid' } : { status: 'cancelled' })
                    }
                    : currentBooking
            ));
            setPaymentReviewNotice(data.message);
            setPaymentReviewRequestId(requestId => requestId + 1);
            setPaymentRejectTarget(null);
            setPaymentRejectReason('');
        } catch (error) {
            console.error('Could not submit payment review:', error);
            setPaymentReviewError(error.message || 'Could not submit this payment review.');
        } finally {
            setPaymentActionId(null);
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
    const bookingCounts = recentBookings.reduce((counts, booking) => {
        const status = String(booking.status || 'pending').toLowerCase();
        counts.total += 1;
        if (status === 'pending') counts.pending += 1;
        if (status === 'confirmed') counts.confirmed += 1;
        if (status === 'cancelled' || status === 'canceled') counts.cancelled += 1;
        return counts;
    }, { total: 0, pending: 0, confirmed: 0, cancelled: 0 });
    const filteredBookings = recentBookings
        .filter(booking => {
            const status = String(booking.status || 'pending').toLowerCase();
            const query = bookingSearch.trim().toLowerCase();
            const matchesSearch = !query || [booking.user_name, booking.court_name]
                .some(value => String(value || '').toLowerCase().includes(query));
            const matchesStatus = bookingStatusFilter === 'all' || status === bookingStatusFilter;
            return matchesSearch && matchesStatus;
        })
        .sort((a, b) => {
            const aSchedule = `${a.booking_date || a.date || ''} ${a.start_time || ''}`;
            const bSchedule = `${b.booking_date || b.date || ''} ${b.start_time || ''}`;
            return aSchedule.localeCompare(bSchedule);
        });
    const revenueChartData = revenueReport.daily.map(row => {
        const reportDate = String(row.report_date || '').slice(0, 10);
        return {
            ...row,
            label: new Date(`${reportDate}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
            collected_revenue: Number(row.collected_revenue || 0),
            pending_revenue: Number(row.pending_revenue || 0)
        };
    });
    const revenueChartMax = Math.max(
        1,
        ...revenueChartData.flatMap(row => [row.collected_revenue, row.pending_revenue])
    );
    const isLoadingRevenue = activeTab === 'revenue' && loadedRevenueRequestId !== revenueRequestId;
    const isLoadingPaymentReviews = activeTab === 'payments' &&
        loadedPaymentReviewRequestId !== paymentReviewRequestId;

    return (
        <div className="min-h-screen bg-[#0f172a] text-gray-100 font-sans flex overflow-hidden">

            {/* SIDEBAR */}
            <aside className="w-72 bg-[#1e293b] border-r border-slate-800 flex flex-col hidden md:flex">
                <div className="p-6 border-b border-slate-800">
                    <Link to={adminMode ? '/admin' : '/'} className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
                        Court<span className="text-blue-500">Sync</span> <span className="text-[10px] bg-blue-500/20 text-blue-400 px-2 py-1 rounded uppercase tracking-widest ml-1">{adminMode ? 'Admin' : 'Partner'}</span>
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
                    <button onClick={() => {
                        setRevenueError('');
                        setRevenueRequestId(requestId => requestId + 1);
                        setActiveTab('revenue');
                    }} className={`flex items-center gap-3 w-full p-3 rounded-xl font-bold transition ${activeTab === 'revenue' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
                        <DollarSign className="w-5 h-5" /> Revenue Reports
                    </button>
                    {adminMode && (
                        <button onClick={() => {
                            setPaymentReviewError('');
                            setPaymentReviewNotice('');
                            setPaymentReviewRequestId(requestId => requestId + 1);
                            setActiveTab('payments');
                        }} className={`flex items-center gap-3 w-full p-3 rounded-xl font-bold transition ${activeTab === 'payments' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
                            <CreditCard className="w-5 h-5" /> Payment Reviews
                        </button>
                    )}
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
                        <p className="text-slate-400 text-sm font-medium mt-1">Welcome back, {user?.name || (adminMode ? 'Admin' : 'Owner')}</p>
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
                            {user?.name ? user.name.charAt(0).toUpperCase() : (adminMode ? 'A' : 'O')}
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
                                    <h3 className="text-4xl font-black text-white mb-2">₱{(adminMode ? Number(adminMetrics.today_revenue) : metrics.dailyRevenue).toLocaleString()}</h3>
                                </div>
                                <div className="bg-slate-800/50 p-6 rounded-3xl border border-slate-700/50 relative overflow-hidden group">
                                    <div className="flex justify-between items-start mb-4">
                                        <p className="text-slate-400 font-bold text-sm uppercase tracking-wider">Active Bookings</p>
                                        <div className="p-2 bg-purple-500/20 text-purple-400 rounded-lg"><CalendarDays className="w-5 h-5" /></div>
                                    </div>
                                    <h3 className="text-4xl font-black text-white mb-2">{adminMode ? adminMetrics.active_bookings : metrics.activeBookings}</h3>
                                </div>
                                <div className="bg-slate-800/50 p-6 rounded-3xl border border-slate-700/50 relative overflow-hidden group">
                                    <div className="flex justify-between items-start mb-4">
                                        <p className="text-slate-400 font-bold text-sm uppercase tracking-wider">Total Players</p>
                                        <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg"><Users className="w-5 h-5" /></div>
                                    </div>
                                    <h3 className="text-4xl font-black text-white mb-2">{adminMode ? adminMetrics.total_players : metrics.totalPlayers}</h3>
                                </div>
                                <div className="bg-slate-800/50 p-6 rounded-3xl border border-slate-700/50 relative overflow-hidden group">
                                    <div className="flex justify-between items-start mb-4">
                                        <p className="text-slate-400 font-bold text-sm uppercase tracking-wider">Idle Courts</p>
                                        <div className="p-2 bg-red-500/20 text-red-400 rounded-lg"><AlertCircle className="w-5 h-5" /></div>
                                    </div>
                                    <h3 className="text-4xl font-black text-white mb-2">{adminMode ? adminMetrics.idle_courts : metrics.idleCourts}</h3>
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

                                <div className="grid grid-cols-1 gap-3 p-3 sm:p-4 xl:grid-cols-2 2xl:hidden">
                                    {filteredCourts.length > 0 ? filteredCourts.map(court => (
                                        <article key={court.court_id} className="min-w-0 rounded-2xl border border-slate-700/70 bg-slate-900/60 p-4">
                                            <div className="flex min-w-0 items-center gap-3">
                                                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-slate-700">
                                                    <img src={court.image_url} alt={court.name} className="h-full w-full object-cover opacity-80" />
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <h4 className="break-words text-base font-black text-white">{court.name}</h4>
                                                    <p className="mt-1 text-sm font-medium text-slate-400">{court.sport_type}</p>
                                                </div>
                                            </div>

                                            <div className="mt-4 grid grid-cols-2 gap-3 border-y border-slate-700/70 py-3">
                                                <div className="col-span-2 min-w-0">
                                                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Location</p>
                                                    <p className="mt-1 flex min-w-0 items-start gap-1.5 break-words text-sm text-slate-300">
                                                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                                                        <span className="break-words">{court.location}</span>
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Base rate</p>
                                                    <p className="mt-1 font-mono text-sm font-bold text-white">₱{court.base_price}/hr</p>
                                                </div>
                                                <div>
                                                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Status</p>
                                                    {court.status === 'maintenance' ? (
                                                        <span className="mt-1 inline-flex items-center gap-1 rounded-md border border-red-500/20 bg-red-500/10 px-2 py-1 text-[10px] font-black uppercase tracking-wider text-red-400">
                                                            <AlertCircle className="h-3 w-3" /> Maintenance
                                                        </span>
                                                    ) : (
                                                        <span className="mt-1 inline-flex items-center gap-1 rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-400">
                                                            <CheckCircle2 className="h-3 w-3" /> Active
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="mt-3 grid grid-cols-2 gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteCourt(court)}
                                                    aria-label={`Delete ${court.name}`}
                                                    className="col-span-2 flex min-h-10 items-center justify-center gap-2 rounded-lg bg-red-500/10 px-3 py-2 text-xs font-bold text-red-400 transition hover:bg-red-500/20"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                    Delete
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setEditingVenue(court)}
                                                    aria-label={`Edit ${court.name}`}
                                                    className="flex min-h-10 items-center justify-center rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-blue-500"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => toggleCourtStatus(court.court_id, court.status)}
                                                    aria-label={`${court.status === 'maintenance' ? 'Enable' : 'Set offline'} ${court.name}`}
                                                    className={`flex min-h-10 items-center justify-center gap-1 rounded-lg px-2 py-2 text-center text-xs font-bold transition ${court.status === 'maintenance' ? 'bg-emerald-600 text-white hover:bg-emerald-500' : 'bg-slate-700 text-white hover:bg-slate-600'}`}
                                                >
                                                    <Power className="h-3.5 w-3.5 shrink-0" />
                                                    {court.status === 'maintenance' ? 'Enable' : 'Set Offline'}
                                                </button>
                                            </div>
                                        </article>
                                    )) : (
                                        <p className="rounded-2xl border border-slate-700/70 bg-slate-900/60 p-8 text-center text-sm font-medium text-slate-400 xl:col-span-2">
                                            No courts found. Add your first venue to start managing inventory.
                                        </p>
                                    )}
                                </div>

                                <div className="hidden overflow-x-auto 2xl:block">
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

                                                        <td className="p-4 text-right flex items-center justify-end gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeleteCourt(court)}
                                                                aria-label={`Delete ${court.name}`}
                                                                title="Delete court and booking history"
                                                                className="flex items-center gap-2 rounded-lg bg-red-500/10 px-3 py-2 text-xs font-bold text-red-400 transition hover:bg-red-500/20"
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" />
                                                                Delete
                                                            </button>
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
                                                                        type="button"
                                                                        disabled={String(booking.payment_status || '').toLowerCase() !== 'paid'}
                                                                        onClick={() => updateBookingStatus(booking.booking_id, 'confirmed')}
                                                                        title={booking.payment_status === 'paid' ? 'Confirm this verified payment booking' : 'Payment must be verified before confirming'}
                                                                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
                                                                    >
                                                                        {booking.payment_status === 'paid' ? 'Accept' : 'Payment pending'}
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        disabled={String(booking.payment_status || '').toLowerCase() === 'paid'}
                                                                        onClick={() => {
                                                                            setBookingRejectTarget(booking);
                                                                            setBookingRejectReason('');
                                                                        }}
                                                                        title={booking.payment_status === 'paid' ? 'A refund workflow is required before cancellation' : 'Reject booking'}
                                                                        className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                                                                    >
                                                                        {booking.payment_status === 'paid' ? 'Refund required' : 'Reject'}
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

                    {activeTab === 'schedule' && (
                        <section className="space-y-6 animate-in fade-in duration-300">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                                <div>
                                    <h2 className="text-3xl font-black text-white">Schedule &amp; Bookings</h2>
                                    <p className="mt-1 text-sm font-medium text-slate-400">
                                        Verify payment before confirming bookings. Paid bookings cannot be cancelled here until refunds are supported.
                                    </p>
                                </div>
                                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                    Showing latest {bookingCounts.total} booking{bookingCounts.total === 1 ? '' : 's'}
                                </p>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                {[
                                    { label: 'Latest bookings', value: bookingCounts.total, color: 'text-blue-400' },
                                    { label: 'Pending review', value: bookingCounts.pending, color: 'text-amber-400' },
                                    { label: 'Confirmed', value: bookingCounts.confirmed, color: 'text-emerald-400' },
                                    { label: 'Cancelled', value: bookingCounts.cancelled, color: 'text-red-400' }
                                ].map(card => (
                                    <div key={card.label} className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-5">
                                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{card.label}</p>
                                        <p className={`mt-2 text-3xl font-black ${card.color}`}>{card.value}</p>
                                    </div>
                                ))}
                            </div>

                            <div className="overflow-hidden rounded-3xl border border-slate-700/50 bg-slate-800/50">
                                <div className="flex flex-col gap-3 border-b border-slate-700/50 p-5 sm:flex-row sm:items-center sm:justify-between">
                                    <div>
                                        <h3 className="text-lg font-black text-white">Booking schedule</h3>
                                        <p className="mt-1 text-xs text-slate-400">Latest 10 requests, ordered by court date and time.</p>
                                    </div>
                                    <div className="flex flex-col gap-3 sm:flex-row">
                                        <input
                                            type="search"
                                            value={bookingSearch}
                                            onChange={event => setBookingSearch(event.target.value)}
                                            placeholder="Search player or venue"
                                            aria-label="Search bookings by player or venue"
                                            className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500"
                                        />
                                        <select
                                            value={bookingStatusFilter}
                                            onChange={event => setBookingStatusFilter(event.target.value)}
                                            aria-label="Filter bookings by status"
                                            className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-white outline-none transition focus:border-blue-500"
                                        >
                                            <option value="all">All statuses</option>
                                            <option value="pending">Pending</option>
                                            <option value="confirmed">Confirmed</option>
                                            <option value="cancelled">Cancelled</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[900px] text-left">
                                        <thead>
                                            <tr className="bg-slate-900/50 text-xs uppercase tracking-widest text-slate-400">
                                                <th className="p-4 font-bold">Date &amp; time</th>
                                                <th className="p-4 font-bold">Player</th>
                                                <th className="p-4 font-bold">Venue</th>
                                                <th className="p-4 font-bold">Amount</th>
                                                <th className="p-4 font-bold">Status</th>
                                                <th className="p-4 text-right font-bold">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-700/50">
                                            {filteredBookings.length > 0 ? filteredBookings.map(booking => {
                                                const status = String(booking.status || 'pending').toLowerCase();
                                                const statusStyle = status === 'confirmed'
                                                    ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                                                    : status === 'cancelled' || status === 'canceled'
                                                        ? 'border-red-500/20 bg-red-500/10 text-red-400'
                                                        : 'border-amber-500/20 bg-amber-500/10 text-amber-400';

                                                return (
                                                    <tr key={booking.booking_id} className="hover:bg-slate-700/20">
                                                        <td className="p-4">
                                                            <p className="font-bold text-white">{String(booking.booking_date || booking.date || '—').slice(0, 10)}</p>
                                                            <p className="mt-1 text-xs text-slate-400">
                                                                {booking.start_time ? String(booking.start_time).slice(0, 5) : 'Time not set'}
                                                                {booking.end_time ? ` – ${String(booking.end_time).slice(0, 5)}` : ''}
                                                            </p>
                                                        </td>
                                                        <td className="p-4 font-bold text-white">{booking.user_name || 'Unknown player'}</td>
                                                        <td className="p-4 text-slate-300">{booking.court_name || 'Venue unavailable'}</td>
                                                        <td className="p-4 font-mono font-bold text-white">₱{Number(booking.amount || 0).toLocaleString()}</td>
                                                        <td className="p-4">
                                                            <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-black uppercase tracking-wider ${statusStyle}`}>
                                                                {status}
                                                            </span>
                                                            <p className={`mt-1 text-[10px] font-bold uppercase tracking-wider ${String(booking.payment_status || '').toLowerCase() === 'paid' ? 'text-emerald-400' : 'text-amber-400'}`}>
                                                                Payment {String(booking.payment_status || 'unpaid').toLowerCase() === 'paid' ? 'verified' : 'awaiting verification'}
                                                            </p>
                                                        </td>
                                                        <td className="p-4 text-right">
                                                            {status === 'pending' ? (
                                                                <div className="flex justify-end gap-2">
                                                                    <button
                                                                        type="button"
                                                                        disabled={String(booking.payment_status || '').toLowerCase() !== 'paid'}
                                                                        onClick={() => updateBookingStatus(booking.booking_id, 'confirmed')}
                                                                        title={booking.payment_status === 'paid' ? 'Confirm this verified payment booking' : 'Verify payment before confirming'}
                                                                        className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
                                                                    >
                                                                        {booking.payment_status === 'paid' ? 'Confirm' : 'Payment pending'}
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        disabled={String(booking.payment_status || '').toLowerCase() === 'paid'}
                                                                        onClick={() => {
                                                                            setBookingRejectTarget(booking);
                                                                            setBookingRejectReason('');
                                                                        }}
                                                                        title={booking.payment_status === 'paid' ? 'A refund workflow is required before cancellation' : 'Reject booking'}
                                                                        className="rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                                                                    >
                                                                        {booking.payment_status === 'paid' ? 'Refund required' : 'Reject'}
                                                                    </button>
                                                                </div>
                                                            ) : <span className="text-xs text-slate-500">No actions</span>}
                                                        </td>
                                                    </tr>
                                                );
                                            }) : (
                                                <tr>
                                                    <td colSpan="6" className="p-10 text-center text-sm font-medium text-slate-400">
                                                        {isLoading
                                                            ? 'Loading bookings...'
                                                            : recentBookings.length
                                                                ? 'No bookings match these filters.'
                                                                : 'No recent bookings found.'}
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </section>
                    )}

                    {activeTab === 'payments' && adminMode && (
                        <section className="space-y-6 animate-in fade-in duration-300">
                            <div>
                                <h2 className="text-3xl font-black text-white">Payment Reviews</h2>
                                <p className="mt-1 max-w-3xl text-sm font-medium text-slate-400">
                                    Verify each GCash or Maya transaction with the provider before approving it. Payment review is separate from booking approval.
                                </p>
                            </div>

                            {paymentReviewError && (
                                <div role="alert" className="flex items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-medium text-red-300">
                                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                                    <span>{paymentReviewError}</span>
                                </div>
                            )}
                            {paymentReviewNotice && (
                                <div role="status" className="flex items-start gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-medium text-emerald-300">
                                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                                    <span>{paymentReviewNotice}</span>
                                </div>
                            )}

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-5">
                                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Awaiting payment review</p>
                                    <p className="mt-2 text-3xl font-black text-amber-400">{paymentReviews.pending.length}</p>
                                </div>
                                <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-5">
                                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Recorded decisions</p>
                                    <p className="mt-2 text-3xl font-black text-blue-400">{paymentReviews.history.length}</p>
                                </div>
                            </div>

                            <div className="overflow-hidden rounded-3xl border border-slate-700/50 bg-slate-800/50">
                                <div className="border-b border-slate-700/50 p-5">
                                    <h3 className="text-lg font-black text-white">Awaiting review</h3>
                                    <p className="mt-1 text-xs text-slate-400">Oldest requests appear first, with up to 100 shown at a time. Approving marks payment received; rejecting cancels the booking and releases its time slot.</p>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[1050px] text-left">
                                        <thead>
                                            <tr className="bg-slate-900/50 text-xs uppercase tracking-widest text-slate-400">
                                                <th className="p-4 font-bold">Booking</th>
                                                <th className="p-4 font-bold">Player</th>
                                                <th className="p-4 font-bold">Venue</th>
                                                <th className="p-4 font-bold">Amount</th>
                                                <th className="p-4 font-bold">Payment reference</th>
                                                <th className="p-4 text-right font-bold">Decision</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-700/50">
                                            {paymentReviews.pending.length > 0 ? paymentReviews.pending.map(booking => (
                                                <tr key={booking.booking_id} className="hover:bg-slate-700/20">
                                                    <td className="p-4">
                                                        <p className="font-bold text-white">{String(booking.booking_date || '').slice(0, 10)}</p>
                                                        <p className="mt-1 text-xs text-slate-400">
                                                            {String(booking.start_time || '').slice(0, 5)} – {String(booking.end_time || '').slice(0, 5)}
                                                        </p>
                                                        <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-amber-400">
                                                            Booking: {booking.booking_status || 'pending'}
                                                        </p>
                                                    </td>
                                                    <td className="p-4 font-bold text-white">{booking.player_name}</td>
                                                    <td className="p-4 text-slate-300">{booking.court_name}</td>
                                                    <td className="p-4 font-mono font-bold text-white">
                                                        ₱{Number(booking.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </td>
                                                    <td className="p-4">
                                                        <p className="font-bold uppercase text-slate-200">{booking.payment_method || 'Method not set'}</p>
                                                        <p className="mt-1 font-mono text-xs text-slate-400">{booking.payment_reference}</p>
                                                    </td>
                                                    <td className="p-4">
                                                        <div className="flex justify-end gap-2">
                                                            <button
                                                                type="button"
                                                                disabled={paymentActionId !== null}
                                                                onClick={() => {
                                                                    if (window.confirm(`Confirm that you verified payment reference ${booking.payment_reference} with the provider and want to mark it as received?`)) {
                                                                        submitPaymentReview('approved', booking);
                                                                    }
                                                                }}
                                                                className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
                                                            >
                                                                {paymentActionId === booking.booking_id ? 'Saving...' : 'Approve'}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                disabled={paymentActionId !== null}
                                                                onClick={() => {
                                                                    setPaymentReviewError('');
                                                                    setPaymentReviewNotice('');
                                                                    setPaymentRejectTarget(booking);
                                                                    setPaymentRejectReason('');
                                                                }}
                                                                className="rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                                                            >
                                                                Reject &amp; cancel
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )) : (
                                                <tr>
                                                    <td colSpan="6" className="p-10 text-center text-sm font-medium text-slate-400">
                                                        {isLoadingPaymentReviews ? 'Loading payment reviews...' : 'No payments are awaiting review.'}
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            <div className="overflow-hidden rounded-3xl border border-slate-700/50 bg-slate-800/50">
                                <div className="border-b border-slate-700/50 p-5">
                                    <h3 className="text-lg font-black text-white">Review audit trail</h3>
                                    <p className="mt-1 text-xs text-slate-400">Latest 100 decisions. Reviewer, payment reference, booking details, and rejection reason are retained with each record.</p>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[1050px] text-left">
                                        <thead>
                                            <tr className="bg-slate-900/50 text-xs uppercase tracking-widest text-slate-400">
                                                <th className="p-4 font-bold">Reviewed</th>
                                                <th className="p-4 font-bold">Decision</th>
                                                <th className="p-4 font-bold">Booking / player</th>
                                                <th className="p-4 font-bold">Amount / reference</th>
                                                <th className="p-4 font-bold">Reviewer</th>
                                                <th className="p-4 font-bold">Reason</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-700/50">
                                            {paymentReviews.history.length > 0 ? paymentReviews.history.map(review => (
                                                <tr key={review.review_id} className="hover:bg-slate-700/20">
                                                    <td className="p-4 text-sm text-slate-300">{String(review.reviewed_at || '').slice(0, 16)}</td>
                                                    <td className="p-4">
                                                        <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-black uppercase tracking-wider ${review.action === 'approved' ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400' : 'border-red-500/20 bg-red-500/10 text-red-400'}`}>
                                                            {review.action}
                                                        </span>
                                                    </td>
                                                    <td className="p-4">
                                                        <p className="font-bold text-white">#{review.booking_id} · {review.player_name}</p>
                                                        <p className="mt-1 text-xs text-slate-400">{review.court_name} · {String(review.booking_date || '').slice(0, 10)}</p>
                                                    </td>
                                                    <td className="p-4">
                                                        <p className="font-mono font-bold text-white">₱{Number(review.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                                                        <p className="mt-1 font-mono text-xs text-slate-400">{review.payment_reference}</p>
                                                    </td>
                                                    <td className="p-4 text-slate-300">{review.reviewer_name}</td>
                                                    <td className="max-w-xs whitespace-normal p-4 text-sm text-slate-400">{review.reason || '—'}</td>
                                                </tr>
                                            )) : (
                                                <tr>
                                                    <td colSpan="6" className="p-10 text-center text-sm font-medium text-slate-400">
                                                        {isLoadingPaymentReviews ? 'Loading audit history...' : 'No payment decisions have been recorded yet.'}
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </section>
                    )}

                    {activeTab === 'revenue' && (
                        <section className="space-y-6 animate-in fade-in duration-300">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                                <div>
                                    <h2 className="text-3xl font-black text-white">Revenue Reports</h2>
                                    <p className="mt-1 text-sm font-medium text-slate-400">
                                        Track collected payments and outstanding booking amounts.
                                    </p>
                                </div>
                                <label className="flex items-center gap-3 text-sm font-bold text-slate-400">
                                    Report range
                                    <select
                                        value={revenuePeriod}
                                        onChange={event => {
                                            setRevenueError('');
                                            setRevenueRequestId(requestId => requestId + 1);
                                            setRevenuePeriod(event.target.value);
                                        }}
                                        className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-bold text-white outline-none transition focus:border-blue-500"
                                    >
                                        <option value="week">Last 7 days</option>
                                        <option value="month">Last 30 days</option>
                                    </select>
                                </label>
                            </div>

                            {revenueError && (
                                <div role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-medium text-red-300">
                                    {revenueError}
                                </div>
                            )}

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                {[
                                    {
                                        label: 'Collected revenue',
                                        value: `₱${Number(revenueReport.totals.collected_revenue || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                                        color: 'text-emerald-400'
                                    },
                                    {
                                        label: 'Awaiting payment',
                                        value: `₱${Number(revenueReport.totals.pending_revenue || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                                        color: 'text-amber-400'
                                    },
                                    { label: 'Bookings in period', value: revenueReport.totals.booking_count || 0, color: 'text-blue-400' },
                                    { label: 'Paid bookings', value: revenueReport.totals.paid_bookings || 0, color: 'text-purple-400' }
                                ].map(card => (
                                    <div key={card.label} className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-5">
                                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{card.label}</p>
                                        <p className={`mt-2 text-2xl font-black ${card.color}`}>{isLoadingRevenue ? '—' : card.value}</p>
                                    </div>
                                ))}
                            </div>

                            <div className="rounded-3xl border border-slate-700/50 bg-slate-800/50 p-5 sm:p-6">
                                <div className="mb-5">
                                    <h3 className="text-lg font-black text-white">Daily revenue breakdown</h3>
                                    <p className="mt-1 text-xs text-slate-400">
                                        Collected amounts are payments marked received. Awaiting payment excludes cancelled bookings.
                                    </p>
                                </div>
                                <div className="h-80">
                                    {isLoadingRevenue ? (
                                        <div className="flex h-full items-center justify-center text-sm font-medium text-slate-400">Loading revenue report...</div>
                                    ) : revenueChartData.length > 0 ? (
                                        <div role="img" aria-label="Daily collected revenue and awaiting payments bar chart" className="overflow-x-auto">
                                            <div className="flex h-[280px] min-w-[520px] items-end gap-3 border-b border-slate-700 pb-2">
                                                {revenueChartData.map(row => (
                                                    <div key={row.report_date} className="flex h-full min-w-[38px] flex-1 flex-col items-center justify-end">
                                                        <div className="flex h-[235px] w-full items-end justify-center gap-1">
                                                            <div
                                                                className="w-3 rounded-t bg-emerald-500"
                                                                style={{ height: row.collected_revenue ? `${Math.max(2, row.collected_revenue / revenueChartMax * 100)}%` : '0%' }}
                                                                title={`${row.label}: ₱${row.collected_revenue.toLocaleString()} collected`}
                                                            />
                                                            <div
                                                                className="w-3 rounded-t bg-amber-500"
                                                                style={{ height: row.pending_revenue ? `${Math.max(2, row.pending_revenue / revenueChartMax * 100)}%` : '0%' }}
                                                                title={`${row.label}: ₱${row.pending_revenue.toLocaleString()} awaiting payment`}
                                                            />
                                                        </div>
                                                        <span className="mt-2 text-[10px] font-medium text-slate-400">{row.label}</span>
                                                    </div>
                                                ))}
                                            </div>
                                            <div className="mt-4 flex flex-wrap gap-5 text-xs font-bold text-slate-400">
                                                <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Collected</span>
                                                <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> Awaiting payment</span>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex h-full items-center justify-center text-sm font-medium text-slate-400">
                                            No bookings found in this report period.
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="overflow-hidden rounded-3xl border border-slate-700/50 bg-slate-800/50">
                                <div className="border-b border-slate-700/50 p-5">
                                    <h3 className="text-lg font-black text-white">Daily totals</h3>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[700px] text-left">
                                        <thead>
                                            <tr className="bg-slate-900/50 text-xs uppercase tracking-widest text-slate-400">
                                                <th className="p-4 font-bold">Date</th>
                                                <th className="p-4 font-bold">Bookings</th>
                                                <th className="p-4 font-bold">Paid</th>
                                                <th className="p-4 font-bold">Collected</th>
                                                <th className="p-4 font-bold">Awaiting payment</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-700/50">
                                            {revenueChartData.length > 0 ? revenueChartData.map(row => (
                                                <tr key={row.report_date} className="hover:bg-slate-700/20">
                                                    <td className="p-4 font-bold text-white">{row.label}</td>
                                                    <td className="p-4 text-slate-300">{row.booking_count}</td>
                                                    <td className="p-4 text-slate-300">{row.paid_bookings}</td>
                                                    <td className="p-4 font-mono font-bold text-emerald-400">
                                                        ₱{Number(row.collected_revenue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </td>
                                                    <td className="p-4 font-mono font-bold text-amber-400">
                                                        ₱{Number(row.pending_revenue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </td>
                                                </tr>
                                            )) : (
                                                <tr>
                                                    <td colSpan="5" className="p-8 text-center text-sm font-medium text-slate-400">
                                                        {isLoadingRevenue ? 'Loading daily totals...' : 'No daily totals available for this period.'}
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </section>
                    )}

                </div>

                {bookingRejectTarget && (
                    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0f172a]/90 p-4 backdrop-blur-sm">
                        <form
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="decline-booking-title"
                            onSubmit={event => {
                                event.preventDefault();
                                updateBookingStatus(
                                    bookingRejectTarget.booking_id,
                                    'cancelled',
                                    bookingRejectReason
                                );
                            }}
                            className="w-full max-w-lg space-y-5 rounded-3xl border border-slate-700 bg-[#1e293b] p-6 shadow-2xl"
                        >
                            <div>
                                <h3 id="decline-booking-title" className="text-xl font-black text-white">Decline booking request</h3>
                                <p className="mt-1 text-sm text-slate-400">
                                    {bookingRejectTarget.court_name || 'Court'} · {bookingRejectTarget.user_name || 'Player'}
                                </p>
                            </div>
                            <p className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-sm text-amber-200">
                                The player will see this reason in My Bookings and receive an in-app notification.
                            </p>
                            <div>
                                <label htmlFor="booking-decline-reason" className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-300">
                                    Reason for declining
                                </label>
                                <textarea
                                    id="booking-decline-reason"
                                    required
                                    maxLength={500}
                                    rows={4}
                                    value={bookingRejectReason}
                                    onChange={event => setBookingRejectReason(event.target.value)}
                                    placeholder="For example: the court is unavailable at the requested time."
                                    className="w-full resize-none rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500"
                                />
                                <p className="mt-1 text-right text-xs text-slate-500">{bookingRejectReason.length}/500</p>
                            </div>
                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    disabled={bookingActionId !== null}
                                    onClick={() => setBookingRejectTarget(null)}
                                    className="rounded-xl border border-slate-600 px-4 py-2.5 text-sm font-bold text-slate-300 transition hover:bg-slate-700 disabled:opacity-50"
                                >
                                    Keep request
                                </button>
                                <button
                                    type="submit"
                                    disabled={bookingActionId !== null || !bookingRejectReason.trim()}
                                    className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {bookingActionId === bookingRejectTarget.booking_id ? 'Saving...' : 'Decline booking'}
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {paymentRejectTarget && (
                    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0f172a]/90 p-4 backdrop-blur-sm">
                        <form
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="reject-payment-title"
                            onSubmit={event => {
                                event.preventDefault();
                                submitPaymentReview('rejected', paymentRejectTarget, paymentRejectReason);
                            }}
                            className="w-full max-w-lg space-y-5 rounded-3xl border border-slate-700 bg-[#1e293b] p-6 shadow-2xl"
                        >
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <h3 id="reject-payment-title" className="text-xl font-black text-white">Reject payment reference</h3>
                                    <p className="mt-1 text-sm text-slate-400">
                                        Booking #{paymentRejectTarget.booking_id} · {paymentRejectTarget.player_name}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    aria-label="Close rejection dialog"
                                    onClick={() => setPaymentRejectTarget(null)}
                                    className="rounded-full bg-slate-700/50 p-2 text-slate-300 transition hover:bg-slate-700 hover:text-white"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>
                            <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-200">
                                Rejecting will cancel the booking and release its time slot. This decision and reason will be recorded in the audit trail.
                            </div>
                            {paymentReviewError && (
                                <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
                                    {paymentReviewError}
                                </div>
                            )}
                            <div>
                                <label htmlFor="payment-rejection-reason" className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-300">
                                    Rejection reason
                                </label>
                                <textarea
                                    id="payment-rejection-reason"
                                    required
                                    maxLength={500}
                                    rows={4}
                                    value={paymentRejectReason}
                                    onChange={event => setPaymentRejectReason(event.target.value)}
                                    placeholder="For example: reference not found in the provider transaction history."
                                    className="w-full resize-none rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500"
                                />
                                <p className="mt-1 text-right text-xs text-slate-500">{paymentRejectReason.length}/500</p>
                            </div>
                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setPaymentRejectTarget(null)}
                                    className="rounded-xl border border-slate-600 px-4 py-2.5 text-sm font-bold text-slate-300 transition hover:bg-slate-700"
                                >
                                    Keep booking
                                </button>
                                <button
                                    type="submit"
                                    disabled={paymentActionId !== null || !paymentRejectReason.trim()}
                                    className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {paymentActionId === paymentRejectTarget.booking_id ? 'Saving...' : 'Reject & cancel booking'}
                                </button>
                            </div>
                        </form>
                    </div>
                )}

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
                                        type="submit"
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
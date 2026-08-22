import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
    Store, Ban, UserPlus, Clock, LayoutDashboard, CalendarCheck, 
    DollarSign, MapPin, CheckCircle2, XCircle, ChevronLeft, Sun, Moon 
} from 'lucide-react';
function OwnerDashboard() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [myCourts, setMyCourts] = useState([]);
    const [myBookings, setMyBookings] = useState([]);
    const [earnings, setEarnings] = useState(0);

    useEffect(() => {
        const loggedInUser = localStorage.getItem('courtsync_user');
        if (!loggedInUser) {
            navigate('/login');
            return;
        }
        const currentUser = JSON.parse(loggedInUser);

        // Security Check: Kick them out if they aren't an owner
        if (currentUser.role !== 'owner' && currentUser.role !== 'admin') {
            navigate('/');
            return;
        }
        setUser(currentUser);

        // MOCK DATA: Replace these with real PHP fetches scoped to this specific owner's ID
        setMyCourts([
            { court_id: 1, name: 'UCLM Main Arena', sport: 'Basketball', status: 'active', price: 250 },
            { court_id: 2, name: 'UCLM Badminton A', sport: 'Badminton', status: 'maintenance', price: 150 }
        ]);

        setMyBookings([
            { id: 101, player: 'minik', court: 'UCLM Main Arena', date: '2026-08-25', time: '18:00', status: 'PENDING', total: 250 },
            { id: 102, player: 'Jayvee', court: 'UCLM Badminton A', date: '2026-08-26', time: '10:00', status: 'CONFIRMED', total: 150 }
        ]);

        setEarnings(400); // Mock earnings
    }, [navigate]);

    const handleBookingAction = (id, action) => {
        if (action === 'REJECT' && !window.confirm("Are you sure you want to reject this booking?")) return;

        // Update local state to reflect action immediately
        setMyBookings(prev => prev.map(b => b.id === id ? { ...b, status: action === 'APPROVE' ? 'CONFIRMED' : 'CANCELLED' } : b));
        alert(`Booking ${action.toLowerCase()} successfully.`);
        // TODO: Add fetch call to update_booking_status.php here
    };

    const toggleCourtStatus = (id, currentStatus) => {
        const newStatus = currentStatus === 'active' ? 'maintenance' : 'active';
        setMyCourts(prev => prev.map(c => c.court_id === id ? { ...c, status: newStatus } : c));
        // TODO: Add fetch call to toggle_court_status.php here
    };

    return (
        <div className={`min-h-screen flex flex-col font-sans transition-colors duration-500 ${isDarkMode ? 'bg-gray-900 text-gray-100' : 'bg-gray-50 text-gray-900'}`}>

            {/* OWNER NAVBAR */}
            <nav className={`p-4 shadow-sm border-b ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                <div className="container mx-auto flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <h1 className="text-2xl font-black tracking-tight text-blue-600">CourtSync</h1>
                        <span className="bg-blue-100 text-blue-800 text-xs font-black px-2.5 py-1 rounded-md border border-blue-200 uppercase tracking-widest">Partner Portal</span>
                    </div>
                    <div className="flex items-center gap-4">
                        <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition">
                            {isDarkMode ? <Sun className="w-5 h-5 text-yellow-400" /> : <Moon className="w-5 h-5 text-gray-600" />}
                        </button>
                        <Link to="/" className={`px-4 py-2 rounded-xl text-sm font-bold transition flex items-center gap-2 ${isDarkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-100 hover:bg-gray-200'}`}>
                            <ChevronLeft className="w-4 h-4" /> Exit Portal
                        </Link>
                    </div>
                </div>
            </nav>

            <main className="container mx-auto p-6 mt-4 flex-grow max-w-6xl">

                <div className="mb-8">
                    <h2 className="text-3xl font-black tracking-tight mb-1">Welcome back, {user?.name}</h2>
                    <p className={`font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Manage your facilities and review incoming bookings.</p>
                </div>

                {/* SUMMARY METRICS */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div className={`p-6 rounded-3xl border shadow-sm flex items-center gap-4 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                        <div className="w-14 h-14 rounded-2xl bg-green-100 text-green-600 flex items-center justify-center">
                            <DollarSign className="w-7 h-7" />
                        </div>
                        <div>
                            <p className={`text-xs font-bold uppercase tracking-wider mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>My Earnings</p>
                            <h3 className="text-3xl font-black">₱{earnings.toLocaleString()}</h3>
                        </div>
                    </div>
                    <div className={`p-6 rounded-3xl border shadow-sm flex items-center gap-4 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                        <div className="w-14 h-14 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center">
                            <Clock className="w-7 h-7" />
                        </div>
                        <div>
                            <p className={`text-xs font-bold uppercase tracking-wider mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Pending Action</p>
                            <h3 className="text-3xl font-black">{myBookings.filter(b => b.status === 'PENDING').length}</h3>
                        </div>
                    </div>
                    <div className={`p-6 rounded-3xl border shadow-sm flex items-center gap-4 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                        <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center">
                            <MapPin className="w-7 h-7" />
                        </div>
                        <div>
                            <p className={`text-xs font-bold uppercase tracking-wider mb-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Active Courts</p>
                            <h3 className="text-3xl font-black">{myCourts.filter(c => c.status === 'active').length}</h3>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                    {/* INCOMING BOOKINGS TABLE */}
                    <div className={`lg:col-span-2 p-6 rounded-3xl border shadow-sm ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                        <div className="flex items-center gap-3 mb-6">
                            <CalendarCheck className="w-6 h-6 text-blue-500" />
                            <h3 className="text-xl font-bold">Manage Bookings</h3>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className={`text-xs uppercase tracking-wider border-b ${isDarkMode ? 'text-gray-400 border-gray-700' : 'text-gray-500 border-gray-100'}`}>
                                        <th className="pb-3 font-black">Player</th>
                                        <th className="pb-3 font-black">Court & Time</th>
                                        <th className="pb-3 font-black text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {myBookings.map(booking => (
                                        <tr key={booking.id} className={`border-b last:border-0 ${isDarkMode ? 'border-gray-750' : 'border-gray-50'}`}>
                                            <td className="py-4 font-bold">{booking.player}</td>
                                            <td className="py-4">
                                                <div className="font-bold text-blue-600 dark:text-blue-400">{booking.court}</div>
                                                <div className={`text-xs font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>{booking.date} @ {booking.time}</div>
                                            </td>
                                            <td className="py-4 text-right">
                                                {booking.status === 'PENDING' ? (
                                                    <div className="flex justify-end gap-2">
                                                        <button onClick={() => handleBookingAction(booking.id, 'APPROVE')} className="p-2 bg-green-100 text-green-700 hover:bg-green-200 rounded-lg transition" title="Approve">
                                                            <CheckCircle2 className="w-5 h-5" />
                                                        </button>
                                                        <button onClick={() => handleBookingAction(booking.id, 'REJECT')} className="p-2 bg-red-100 text-red-700 hover:bg-red-200 rounded-lg transition" title="Reject">
                                                            <XCircle className="w-5 h-5" />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <span className={`px-3 py-1 rounded-lg text-xs font-black tracking-widest uppercase ${booking.status === 'CONFIRMED' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                                        {booking.status}
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* MY FACILITIES CONTROL */}
                    <div className={`p-6 rounded-3xl border shadow-sm h-fit ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                        <div className="flex items-center gap-3 mb-6">
                            <LayoutDashboard className="w-6 h-6 text-indigo-500" />
                            <h3 className="text-xl font-bold">My Facilities</h3>
                        </div>
                        {/* WALK-IN & SCHEDULE BLOCKER */}
                        <div className={`p-6 rounded-3xl border shadow-sm h-fit ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                            <div className="flex items-center justify-between mb-6">
                                <div className="flex items-center gap-3">
                                    <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl dark:bg-indigo-900/30 dark:text-indigo-400">
                                        <Store className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-bold">Walk-In Manager</h3>
                                        <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Prevent double-bookings instantly.</p>
                                    </div>
                                </div>
                            </div>

                            <form className="space-y-4">
                                {/* Select Court */}
                                <div>
                                    <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Select Facility</label>
                                    <select className={`w-full p-3 border rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition ${isDarkMode ? 'bg-gray-750 border-gray-600 text-white' : 'bg-gray-50 border-gray-200 focus:bg-white'}`}>
                                        <option>UCLM Main Arena</option>
                                        <option>UCLM Badminton A</option>
                                    </select>
                                </div>

                                {/* Time Slot */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Start Time</label>
                                        <div className="relative">
                                            <Clock className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                            <input type="time" className={`w-full pl-10 p-3 border rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition ${isDarkMode ? 'bg-gray-750 border-gray-600 text-white' : 'bg-gray-50 border-gray-200 focus:bg-white'}`} />
                                        </div>
                                    </div>
                                    <div>
                                        <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>End Time</label>
                                        <div className="relative">
                                            <Clock className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                            <input type="time" className={`w-full pl-10 p-3 border rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition ${isDarkMode ? 'bg-gray-750 border-gray-600 text-white' : 'bg-gray-50 border-gray-200 focus:bg-white'}`} />
                                        </div>
                                    </div>
                                </div>

                                {/* Action Buttons */}
                                <div className="flex gap-3 pt-2">
                                    <button type="button" className={`flex-1 py-3 rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition ${isDarkMode ? 'bg-indigo-600 hover:bg-indigo-700 text-white' : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200'}`}>
                                        <UserPlus className="w-4 h-4" /> Add Walk-In
                                    </button>
                                    <button type="button" className={`flex-1 py-3 rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition ${isDarkMode ? 'bg-gray-700 hover:bg-gray-600 text-gray-300' : 'bg-white border-2 border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                                        <Ban className="w-4 h-4" /> Block Slot
                                    </button>
                                </div>
                            </form>
                        </div>

                        <div className="space-y-4">
                            {myCourts.map(court => (
                                <div key={court.court_id} className={`p-4 rounded-2xl border-2 transition-all ${court.status === 'maintenance' ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20 dark:border-orange-800' : isDarkMode ? 'border-gray-700 bg-gray-750' : 'border-gray-100 bg-gray-50'}`}>
                                    <div className="flex justify-between items-start mb-3">
                                        <div>
                                            <h4 className="font-bold text-lg leading-tight">{court.name}</h4>
                                            <p className={`text-xs font-bold ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>{court.sport} • ₱{court.price}/hr</p>
                                        </div>
                                        <div className={`w-3 h-3 rounded-full flex-shrink-0 mt-1 ${court.status === 'maintenance' ? 'bg-orange-500 animate-pulse' : 'bg-green-500'}`}></div>
                                    </div>

                                    <button
                                        onClick={() => toggleCourtStatus(court.court_id, court.status)}
                                        className={`w-full py-2.5 rounded-xl font-black text-xs uppercase tracking-widest transition ${court.status === 'maintenance' ? 'bg-orange-500 text-white hover:bg-orange-600 shadow-md' : isDarkMode ? 'bg-gray-600 text-gray-300 hover:bg-gray-500' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-100'}`}
                                    >
                                        {court.status === 'maintenance' ? 'Unlock Court' : 'Set Maintenance'}
                                    </button>
                                </div>
                            ))}
                        </div>

                        <button className="w-full mt-4 py-3 rounded-xl font-black text-sm text-blue-600 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800">
                            + Add New Facility
                        </button>
                    </div>

                </div>
            </main>
        </div>
    );
}

export default OwnerDashboard;
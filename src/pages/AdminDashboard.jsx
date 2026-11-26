import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, PieChart, Pie, Cell, Legend
} from 'recharts';
import { Sun, Moon } from 'lucide-react';
import { apiFetch } from '../lib/api';

// --- MOCK DATA FOR CHARTS ---
const revenueData = [
  { name: 'Mon', revenue: 4200 },
  { name: 'Tue', revenue: 3800 },
  { name: 'Wed', revenue: 5100 },
  { name: 'Thu', revenue: 4900 },
  { name: 'Fri', revenue: 7500 },
  { name: 'Sat', revenue: 12000 },
  { name: 'Sun', revenue: 10500 },
];

const peakHoursData = [
  { time: '6 AM', bookings: 5 },
  { time: '9 AM', bookings: 12 },
  { time: '12 PM', bookings: 8 },
  { time: '3 PM', bookings: 15 },
  { time: '6 PM', bookings: 45 },
  { time: '9 PM', bookings: 38 },
  { time: '11 PM', bookings: 10 },
];

const sportsData = [
  { name: 'Basketball', value: 65 },
  { name: 'Badminton', value: 25 },
  { name: 'Volleyball', value: 10 },
  { name: 'Pickleball', value: 5 },
];
const COLORS = ['#2563eb', '#10b981', '#8b5cf6', '#f59e0b'];

function AdminDashboard() {
  const [stats, setStats] = useState({
    total_bookings: 0,
    total_revenue: 0,
    peak_hour: 'Loading...',
    recent_bookings: []
  });

  const [courts, setCourts] = useState([]);
  const navigate = useNavigate();
  const [user] = useState(() => {
    const loggedInUser = localStorage.getItem('courtsync_user');
    return loggedInUser ? JSON.parse(loggedInUser) : null;
  });
  const [isDarkMode, setIsDarkMode] = useState(false);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newCourt, setNewCourt] = useState({
    name: '',
    location: '',
    sport_type: 'Basketball',
    base_price: '',
    image_url: ''
  });

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    const currentUser = user;
    if (currentUser.role !== 'admin') {
      navigate('/');
      return;
    }

    apiFetch(`get_admin_stats?user_id=${currentUser.id}&role=${currentUser.role}`)
      .then(res => res.json())
      .then(data => setStats(data))
      .catch(err => console.error("Error fetching stats:", err));

    apiFetch(`get_courts?user_id=${currentUser.id}&role=${currentUser.role}`)
      .then(res => res.json())
      .then(data => setCourts(data))
      .catch(err => console.error("Error fetching courts:", err));
  }, [navigate, user]);

  const handleToggleMaintenance = (court_id, currentStatus) => {
    const newStatus = currentStatus === 'maintenance' ? 'active' : 'maintenance';

    apiFetch('toggle_court_status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ court_id: court_id, status: newStatus })
    })
      .then(res => res.json())
      .then(data => {
        if (data.status === 'success') {
          setCourts(courts.map(c => c.court_id === court_id ? { ...c, status: newStatus } : c));
        } else {
          alert(data.message);
        }
      })
      .catch(err => console.error(err));
  };

  const handleUpdateStatus = (bookingId, newStatus) => {
    if (newStatus === 'CANCELLED' && !window.confirm('Are you sure you want to reject this booking?')) {
      return;
    }

    apiFetch('update_booking_status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ booking_id: bookingId, status: newStatus })
    })
      .then(response => response.json())
      .then(data => {
        if (data.status === 'success') {
          setStats(prevStats => ({
            ...prevStats,
            recent_bookings: prevStats.recent_bookings.map(booking =>
              (booking.id === bookingId || booking.booking_id === bookingId)
                ? { ...booking, status: newStatus }
                : booking
            )
          }));
        } else {
          alert('Failed to update status: ' + data.message);
        }
      })
      .catch(error => console.error('Error updating status:', error));
  };

  const handleConfirmPayment = (booking) => {
    if (!window.confirm(`Verify the ${booking.payment_method?.toUpperCase() || ''} transaction for reference ${booking.payment_reference} outside CourtSync before marking ₱${booking.amount} as received.`)) {
      return;
    }

    apiFetch('confirm_booking_payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ booking_id: booking.booking_id })
    })
      .then(async response => {
        const data = await response.json();
        if (!response.ok || data.status !== 'success') {
          throw new Error(data.message || `Request failed (${response.status}).`);
        }
        setStats(prevStats => ({
          ...prevStats,
          total_revenue: Number(prevStats.total_revenue) + Number(booking.amount),
          recent_bookings: prevStats.recent_bookings.map(row =>
            row.booking_id === booking.booking_id ? { ...row, payment_status: 'paid' } : row
          )
        }));
      })
      .catch(error => {
        console.error('Payment confirmation failed:', error);
        alert(error.message || 'Could not confirm payment. Please try again.');
      });
  };

  const handleAddSubmit = (e) => {
    e.preventDefault();
    const payload = { ...newCourt, owner_id: user.id };

    apiFetch('add_court', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(res => res.json())
      .then(data => {
        if (data.status === 'success') {
          alert('Court added successfully!');
          setIsAddModalOpen(false);
          setNewCourt({ name: '', location: '', sport_type: 'Basketball', base_price: '', image_url: '' });
          window.location.reload();
        } else {
          alert(data.message);
        }
      })
      .catch(err => console.error('Error adding court:', err));
  };

  return (
    <div className={`min-h-screen font-sans flex flex-col overflow-x-hidden transition-colors duration-500 ${isDarkMode ? 'bg-gray-900 text-gray-100' : 'bg-gray-50 text-gray-900'}`}>
      
      {/* ZERO-CONFIG ANIMATION STYLES */}
      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes modalPop {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fade-in-up { animation: fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; }
        .animate-modal-pop { animation: modalPop 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      `}</style>

      {/* Admin Navbar */}
      <nav className={`p-4 shadow-lg sticky top-0 z-40 border-b ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-blue-900 text-white border-blue-800'}`}>
        <div className="container mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black tracking-wider text-blue-400 dark:text-blue-500">CourtSync</h1>
            <span className="bg-yellow-400 text-yellow-900 text-[10px] font-black px-2.5 py-1 rounded-md uppercase tracking-widest">Admin</span>
          </div>
          <div className="flex items-center gap-4">
            <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 rounded-full hover:bg-white/10 transition">
              {isDarkMode ? <Sun className="w-5 h-5 text-yellow-400" /> : <Moon className="w-5 h-5 text-gray-300" />}
            </button>
            <Link to="/" className={`px-4 py-2 rounded-lg font-bold transition-all shadow-sm hover:shadow-md active:scale-95 ${isDarkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-blue-700 hover:bg-blue-600'}`}>
              Exit Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <main className="container mx-auto mt-8 p-4 flex-grow max-w-7xl">
        <div className="mb-8 flex justify-between items-end animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
          <div>
            <h2 className="text-3xl font-black tracking-tight">Business Overview</h2>
            <p className={`mt-1 font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Real-time statistics and forecasting.</p>
          </div>
          <button onClick={() => window.location.reload()} className={`text-sm border shadow-sm px-4 py-2 rounded-lg font-bold hover:shadow active:scale-95 transition-all ${isDarkMode ? 'bg-gray-800 border-gray-700 hover:bg-gray-750' : 'bg-white border-gray-200 hover:bg-gray-50'}`}>
            Refresh Data
          </button>
        </div>

        {/* Top Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className={`animate-fade-in-up p-6 rounded-2xl shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 border border-l-4 border-l-blue-500 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`} style={{ animationDelay: '0.2s' }}>
            <h3 className={`font-bold uppercase tracking-wider text-xs mb-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Bookings</h3>
            <p className="text-4xl font-black">{stats.total_bookings}</p>
          </div>

          <div className={`animate-fade-in-up p-6 rounded-2xl shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 border border-l-4 border-l-green-500 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`} style={{ animationDelay: '0.3s' }}>
            <h3 className={`font-bold uppercase tracking-wider text-xs mb-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Revenue</h3>
            <p className="text-4xl font-black text-green-500">₱{stats.total_revenue ? parseFloat(stats.total_revenue).toLocaleString(undefined, { minimumFractionDigits: 2 }) : '0.00'}</p>
          </div>

          <div className={`animate-fade-in-up p-6 rounded-2xl shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 border border-l-4 border-l-purple-500 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`} style={{ animationDelay: '0.4s' }}>
            <h3 className={`font-bold uppercase tracking-wider text-xs mb-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>AI Forecast: Peak Hour</h3>
            <p className="text-3xl font-black text-purple-500 mt-1">{stats.peak_hour}</p>
          </div>
        </div>

        {/* --- RECHARTS ANALYTICS GRID --- */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className={`animate-fade-in-up lg:col-span-2 p-6 rounded-2xl border shadow-sm hover:shadow-md transition-shadow duration-300 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`} style={{ animationDelay: '0.5s' }}>
            <h3 className="text-lg font-black mb-6">Weekly Revenue Trends</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? '#374151' : '#e5e7eb'} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontWeight: 'bold'}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontWeight: 'bold'}} />
                  <Tooltip cursor={{fill: isDarkMode ? '#1f2937' : '#f3f4f6'}} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: isDarkMode ? '#1f2937' : 'white', color: isDarkMode ? 'white' : 'black' }} />
                  <Bar dataKey="revenue" fill="#2563eb" radius={[6, 6, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`animate-fade-in-up p-6 rounded-2xl border shadow-sm hover:shadow-md transition-shadow duration-300 flex flex-col ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`} style={{ animationDelay: '0.6s' }}>
            <h3 className="text-lg font-black mb-1">Sport Popularity</h3>
            <p className={`text-xs font-bold mb-6 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Based on total platform bookings</p>
            <div className="flex-1 min-h-[250px] transform hover:scale-105 transition-transform duration-500">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={sportsData} innerRadius={70} outerRadius={100} paddingAngle={5} dataKey="value" stroke="none" className="outline-none focus:outline-none">
                    {sportsData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} className="hover:opacity-80 transition-opacity cursor-pointer outline-none" />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: isDarkMode ? '#1f2937' : 'white', color: isDarkMode ? 'white' : 'black' }} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', fontWeight: 'bold' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`animate-fade-in-up lg:col-span-3 p-6 rounded-2xl border shadow-sm hover:shadow-md transition-shadow duration-300 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`} style={{ animationDelay: '0.7s' }}>
            <h3 className="text-lg font-black mb-6">Court Utilization (Peak Hours)</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={peakHoursData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorBookings" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? '#374151' : '#e5e7eb'} />
                  <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontWeight: 'bold'}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontWeight: 'bold'}} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: isDarkMode ? '#1f2937' : 'white', color: isDarkMode ? 'white' : 'black' }} />
                  <Area type="monotone" dataKey="bookings" stroke="#10b981" strokeWidth={4} fillOpacity={1} fill="url(#colorBookings)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Facility Management */}
        <div className={`animate-fade-in-up rounded-2xl shadow-sm border overflow-hidden mb-8 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`} style={{ animationDelay: '0.8s' }}>
          <div className={`p-6 border-b flex justify-between items-center ${isDarkMode ? 'bg-gray-800/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
            <div className="flex items-center gap-4">
              <h3 className="font-bold text-lg">Facility Management Controls</h3>
              <span className="text-xs bg-orange-100 text-orange-800 font-bold px-3 py-1 rounded-full border border-orange-200 dark:bg-orange-900/30 dark:text-orange-400 dark:border-orange-800">
                Lock/Unlock Courts
              </span>
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold px-4 py-2 rounded-lg text-sm transition-all shadow-sm"
              >
                ➕ Add New Court
              </button>
              <Link to="/scan" className="bg-yellow-500 hover:bg-yellow-600 active:scale-95 text-gray-900 font-bold px-4 py-2 rounded-lg text-sm transition-all shadow-sm flex items-center gap-2">
                📷 Open QR Scanner
              </Link>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courts.length > 0 ? (
              courts.map((court) => (
                <div key={court.court_id} className={`p-5 rounded-xl border-2 transition-all duration-300 hover:shadow-lg hover:-translate-y-1 ${court.status === 'maintenance' ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20 dark:border-orange-800' : isDarkMode ? 'border-gray-700 bg-gray-750' : 'border-gray-200 bg-white'}`}>
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-bold text-lg truncate pr-2">{court.name}</h4>
                    <div className={`w-3 h-3 rounded-full flex-shrink-0 mt-1.5 ${court.status === 'maintenance' ? 'bg-orange-500 animate-pulse' : 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]'}`}></div>
                  </div>
                  <p className={`text-sm mb-5 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>{court.sport_type} • {court.location}</p>
                  <button
                    onClick={(e) => {
                      e.stopPropagation(); 
                      handleToggleMaintenance(court.court_id, court.status);
                    }}
                    className={`w-full py-2.5 rounded-lg font-black tracking-wide text-sm active:scale-95 transition-all ${court.status === 'maintenance' ? 'bg-orange-500 text-white hover:bg-orange-600 shadow-md' : isDarkMode ? 'bg-gray-600 text-gray-300 hover:bg-gray-500' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                  >
                    {court.status === 'maintenance' ? 'UNLOCK FACILITY' : 'PUT IN MAINTENANCE'}
                  </button>
                </div>
              ))
            ) : (
              <p className="col-span-full text-center text-gray-400 py-4 animate-pulse">Loading facilities...</p>
            )}
          </div>
        </div>

        {/* Recent Bookings Data Table */}
        <div className={`animate-fade-in-up rounded-2xl shadow-sm border overflow-hidden mb-8 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`} style={{ animationDelay: '0.9s' }}>
          <div className={`p-6 border-b ${isDarkMode ? 'bg-gray-800/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
            <h3 className="font-bold text-lg">Recent Transactions</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={`text-xs uppercase tracking-wider border-b ${isDarkMode ? 'text-gray-400 border-gray-700' : 'text-gray-500 border-gray-100'}`}>
                  <th className="p-4 font-black">Player</th>
                  <th className="p-4 font-black">Court</th>
                  <th className="p-4 font-black">Date</th>
                  <th className="p-4 font-black">Time</th>
                  <th className="p-4 font-black">Booking / payment</th>
                  <th className="p-4 font-black text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {stats.recent_bookings && stats.recent_bookings.length > 0 ? (
                  stats.recent_bookings.map((row, index) => (
                    <tr key={index} className={`border-b last:border-0 transition-colors duration-200 ${isDarkMode ? 'border-gray-750 hover:bg-gray-700/50' : 'border-gray-50 hover:bg-blue-50/50'}`}>
                      <td className="p-4 font-bold">{row.player_name}</td>
                      <td className={`p-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>{row.court_name}</td>
                      <td className={`p-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>{row.date}</td>
                      <td className={`p-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>{row.start_time?.slice(0, 5)} · ₱{row.amount}</td>
                      <td className="p-4">
                        <div className="flex flex-col items-start gap-1">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-black tracking-widest uppercase ${row.status.toLowerCase() === 'confirmed' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                              row.status.toLowerCase() === 'cancelled' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                                'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                            }`}>
                            Booking: {row.status}
                          </span>
                          <span className={`text-xs font-bold ${row.payment_status === 'paid' ? 'text-green-600' : 'text-amber-600'}`}>
                            Payment: {row.payment_status === 'paid' ? 'Received' : 'Unpaid'}
                          </span>
                          {row.payment_reference && (
                            <span className="text-xs text-gray-500">
                              {row.payment_method?.toUpperCase()} ref: <span className="font-mono">{row.payment_reference}</span>
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex flex-col items-end gap-2">
                        {row.status.toUpperCase() === 'PENDING' ? (
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => handleUpdateStatus(row.id || row.booking_id, 'CONFIRMED')}
                              className="bg-green-500 hover:bg-green-600 active:scale-90 text-white text-xs font-black px-3 py-1.5 rounded shadow-sm transition-all"
                            >
                              Confirm booking
                            </button>
                            <button
                              onClick={() => handleUpdateStatus(row.id || row.booking_id, 'CANCELLED')}
                              className="bg-red-500 hover:bg-red-600 active:scale-90 text-white text-xs font-black px-3 py-1.5 rounded shadow-sm transition-all"
                            >
                              Reject
                            </button>
                          </div>
                        ) : null}
                        {row.payment_status !== 'paid' && row.payment_reference && (
                          <button
                            onClick={() => handleConfirmPayment(row)}
                            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-black px-3 py-1.5 rounded shadow-sm transition-all"
                          >
                            Verify reference &amp; mark paid
                          </button>
                        )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className={`p-8 text-center italic font-medium ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>No recent bookings found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Add Court Modal Form with Animation */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm transition-opacity duration-300">
          <div className={`animate-modal-pop p-8 rounded-2xl shadow-2xl w-full max-w-md relative ${isDarkMode ? 'bg-gray-800 text-white border border-gray-700' : 'bg-white text-gray-900'}`}>
            <button onClick={() => setIsAddModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-red-500 hover:rotate-90 text-2xl font-bold transition-all duration-300">&times;</button>
            <h3 className="text-2xl font-black mb-6">Add New Court</h3>

            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className={`block text-sm font-bold mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Court Name *</label>
                <input type="text" required value={newCourt.name} onChange={(e) => setNewCourt({ ...newCourt, name: e.target.value })} className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none transition-shadow ${isDarkMode ? 'bg-gray-750 border-gray-600 text-white' : 'bg-white border-gray-300'}`} placeholder="e.g. UCLM Main Arena" />
              </div>
              <div>
                <label className={`block text-sm font-bold mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Location *</label>
                <input type="text" required value={newCourt.location} onChange={(e) => setNewCourt({ ...newCourt, location: e.target.value })} className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none transition-shadow ${isDarkMode ? 'bg-gray-750 border-gray-600 text-white' : 'bg-white border-gray-300'}`} placeholder="e.g. Mandaue City" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm font-bold mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Sport *</label>
                  <select value={newCourt.sport_type} onChange={(e) => setNewCourt({ ...newCourt, sport_type: e.target.value })} className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none transition-shadow cursor-pointer ${isDarkMode ? 'bg-gray-750 border-gray-600 text-white' : 'bg-white border-gray-300'}`}>
                    <option value="Basketball">Basketball</option>
                    <option value="Badminton">Badminton</option>
                    <option value="Tennis">Tennis</option>
                    <option value="Volleyball">Volleyball</option>
                    <option value="Pickleball">Pickleball</option>
                  </select>
                </div>
                <div>
                  <label className={`block text-sm font-bold mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Price / hr (₱) *</label>
                  <input type="number" required min="0" value={newCourt.base_price} onChange={(e) => setNewCourt({ ...newCourt, base_price: e.target.value })} className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none transition-shadow ${isDarkMode ? 'bg-gray-750 border-gray-600 text-white' : 'bg-white border-gray-300'}`} placeholder="250" />
                </div>
              </div>
              <div>
                <label className={`block text-sm font-bold mb-1 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Image URL (Optional)</label>
                <input type="url" value={newCourt.image_url} onChange={(e) => setNewCourt({ ...newCourt, image_url: e.target.value })} className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none transition-shadow ${isDarkMode ? 'bg-gray-750 border-gray-600 text-white' : 'bg-white border-gray-300'}`} placeholder="https://example.com/image.jpg" />
              </div>

              <button type="submit" className="w-full bg-blue-600 text-white font-bold py-3.5 rounded-xl shadow-lg hover:shadow-blue-500/30 hover:-translate-y-0.5 active:scale-95 transition-all mt-4">
                Create Facility
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default AdminDashboard;
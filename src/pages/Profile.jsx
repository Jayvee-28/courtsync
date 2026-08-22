import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
    User, Mail, Lock, ShieldAlert, HeartPulse, Phone, 
    Trophy, Medal, Flame, Moon, Sunrise, Wallet, 
    CreditCard, Activity, Target, CheckCircle2 
} from 'lucide-react';

// --- Gamification Math (Moved outside as a pure function) ---
const calculateLevel = (matches) => {
  const level = Math.floor(matches / 5) + 1;
  const currentExp = matches % 5;
  const expNeeded = 5;
  const progressPercentage = (currentExp / expNeeded) * 100;

  let rankTitle = "Rookie";
  if (level >= 3) rankTitle = "Amateur";
  if (level >= 5) rankTitle = "Court Regular";
  if (level >= 10) rankTitle = "Pro Player";
  if (level >= 20) rankTitle = "Hall of Famer";

  return { level, currentExp, expNeeded, progressPercentage, rankTitle };
};

function Profile() {

  // E-Wallet States
  const [ewalletProvider, setEwalletProvider] = useState('GCash');
  const [ewalletNumber, setEwalletNumber] = useState('');
  const [isWalletLinked, setIsWalletLinked] = useState(false);

  const [user, setUser] = useState(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');

  // Emergency States
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [medicalNotes, setMedicalNotes] = useState('');

  const [isDarkMode, setIsDarkMode] = useState(false);
  const [stats, setStats] = useState({ total: 0, nightGames: 0, morningGames: 0 });

  const navigate = useNavigate();

  // Automatically calculate level based on actual fetched bookings
  const playerStats = calculateLevel(stats.total);

  useEffect(() => {
    const loggedInUser = localStorage.getItem('courtsync_user');
    if (!loggedInUser) {
      navigate('/login');
      return;
    }

    const parsedUser = JSON.parse(loggedInUser);
    setUser(parsedUser);
    setName(parsedUser.name);
    if (parsedUser.email) setEmail(parsedUser.email);

    // Fetch booking history
    fetch(`http://localhost/courtsync/api/get_user_bookings.php?user_id=${parsedUser.id}`)
      .then(response => response.json())
      .then(data => {
        if (Array.isArray(data)) {
          let night = 0;
          let morning = 0;

          data.forEach(booking => {
            if (booking.start_time) {
              const hour = parseInt(booking.start_time.split(':')[0]);
              if (hour >= 18) night++; // 6 PM or later
              if (hour < 10) morning++; // Before 10 AM
            }
          });

          setStats({
            total: data.length,
            nightGames: night,
            morningGames: morning
          });
        }
      })
      .catch(error => console.error('Error fetching stats:', error));
  }, [navigate]);

  const handleUpdate = (e) => {
    e.preventDefault();
    setMessage('Updating profile...');

    fetch('http://localhost/courtsync/api/update_profile.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: user.id,
        role: user.role,
        name: name,
        email: email,
        password: password,
        emergency_contact_name: emergencyName,
        emergency_contact_phone: emergencyPhone,
        medical_notes: medicalNotes
      })
    })
      .then(response => response.json())
      .then(data => {
        setMessage(data.message);
        setStatus(data.status);
        if (data.status === 'success') {
          localStorage.setItem('courtsync_user', JSON.stringify(data.user));
          setUser(data.user);
          setPassword('');
        }
      })
      .catch(error => {
        console.error('Error:', error);
        setMessage('Server error. Please try again.');
        setStatus('error');
      });
  };

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-500 font-sans ${isDarkMode ? 'bg-gray-900 text-gray-100' : 'bg-gray-50 text-gray-900'}`}>

      {/* Navbar */}
      <nav className={`fixed w-full z-50 transition-all ${isDarkMode ? 'bg-gray-900/90 border-gray-800' : 'bg-white/80 border-gray-100'} backdrop-blur-md border-b`}>
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <Link to="/" className="text-2xl font-black tracking-tight text-blue-600">CourtSync</Link>
          <div className="space-x-6 flex items-center text-sm font-bold">
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className={`px-4 py-2 rounded-full transition duration-300 flex items-center gap-2 border ${isDarkMode ? 'bg-gray-800 border-gray-700 text-yellow-400 hover:bg-gray-700' : 'bg-gray-100 border-gray-200 text-gray-700 hover:bg-gray-200'}`}
              title="Toggle Dark Mode"
            >
              {isDarkMode ? <span>☀️ Light Mode</span> : <span>🌙 Dark Mode</span>}
            </button>
            <Link to="/map" className="hover:text-blue-600 transition">Find Courts</Link>
            <Link to="/my-bookings" className="hover:text-blue-600 transition">My Bookings</Link>
          </div>
        </div>
      </nav>

      <main className="container mx-auto mt-32 p-6 flex-grow max-w-7xl">
        <h2 className="text-3xl font-black tracking-tight mb-8">Player Profile</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

          {/* Left Column: Settings & Safety */}
          <div className="col-span-1 flex flex-col gap-8">

            {/* 1. Account Settings Card */}
            <div className={`p-8 rounded-3xl shadow-sm border h-fit ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 bg-blue-100 text-blue-600 rounded-xl">
                  <User className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold">Account Settings</h3>
              </div>

              {message && (
                <div className={`p-3 mb-4 rounded-xl font-bold text-center text-sm ${status === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {message}
                </div>
              )}

              <form onSubmit={handleUpdate} className="space-y-4">
                <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Full Name</label>
                  <div className="relative">
                    <User className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className={`w-full pl-12 p-3.5 border rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none transition ${isDarkMode ? 'bg-gray-750 border-gray-600 text-white' : 'bg-gray-50 border-gray-200 focus:bg-white'}`} />
                  </div>
                </div>
                <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Email Address</label>
                  <div className="relative">
                    <Mail className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter email to update" className={`w-full pl-12 p-3.5 border rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none transition ${isDarkMode ? 'bg-gray-750 border-gray-600 text-white' : 'bg-gray-50 border-gray-200 focus:bg-white'}`} />
                  </div>
                </div>
                <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>New Password <span className="text-[10px] lowercase font-normal italic">(leave blank)</span></label>
                  <div className="relative">
                    <Lock className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className={`w-full pl-12 p-3.5 border rounded-xl font-medium focus:ring-2 focus:ring-blue-500 outline-none transition ${isDarkMode ? 'bg-gray-750 border-gray-600 text-white' : 'bg-gray-50 border-gray-200 focus:bg-white'}`} />
                  </div>
                </div>
                <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-xl shadow-lg hover:shadow-blue-500/30 transition-all mt-4">
                  Save Changes
                </button>
              </form>
            </div>

            {/* 2. Safety & Emergency Info Card */}
            <div className={`p-8 rounded-3xl shadow-sm border h-fit ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 bg-red-100 text-red-600 rounded-xl">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-bold">Safety & Emergency</h3>
                  <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Securely stored for facility triage.</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Emergency Contact Name</label>
                  <div className="relative">
                    <HeartPulse className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={emergencyName}
                      onChange={(e) => setEmergencyName(e.target.value)}
                      placeholder="e.g. Maria Manayon (Mother)"
                      className={`w-full pl-12 p-3.5 border rounded-xl font-medium focus:ring-2 focus:ring-red-500 outline-none transition ${isDarkMode ? 'bg-gray-750 border-gray-600 text-white' : 'bg-gray-50 border-gray-200 focus:bg-white'}`}
                    />
                  </div>
                </div>
                <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Contact Number</label>
                  <div className="relative">
                    <Phone className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    <input
                      type="tel"
                      value={emergencyPhone}
                      onChange={(e) => setEmergencyPhone(e.target.value)}
                      placeholder="09XX XXX XXXX"
                      className={`w-full pl-12 p-3.5 border rounded-xl font-medium focus:ring-2 focus:ring-red-500 outline-none transition ${isDarkMode ? 'bg-gray-750 border-gray-600 text-white' : 'bg-gray-50 border-gray-200 focus:bg-white'}`}
                    />
                  </div>
                </div>
                <div>
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Medical Notes / Allergies</label>
                  <textarea
                    rows="3"
                    value={medicalNotes}
                    onChange={(e) => setMedicalNotes(e.target.value)}
                    placeholder="e.g. Asthmatic, allergic to ibuprofen..."
                    className={`w-full p-4 border rounded-xl font-medium focus:ring-2 focus:ring-red-500 outline-none transition resize-none ${isDarkMode ? 'bg-gray-750 border-gray-600 text-white' : 'bg-gray-50 border-gray-200 focus:bg-white'}`}
                  ></textarea>
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Player Identity, Trophies & E-Wallet */}
          <div className="col-span-1 md:col-span-2 space-y-8">

            {/* Enhanced Player Identity Card */}
            <div className={`p-8 rounded-3xl shadow-sm border flex flex-col md:flex-row items-center justify-between gap-6 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>

              <div className="flex items-center gap-6 w-full md:w-auto">
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center text-4xl font-black shadow-lg flex-shrink-0">
                  {name ? name.charAt(0).toUpperCase() : 'P'}
                </div>
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <h2 className="text-3xl font-black">{name || 'Player'}</h2>
                    <span className="bg-yellow-100 text-yellow-800 text-xs font-black px-3 py-1 rounded-md border border-yellow-200 tracking-wide">
                      {playerStats.rankTitle}
                    </span>
                  </div>
                  <p className={`font-medium mb-3 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                    Total Matches Booked: <span className="font-black text-blue-600">{stats.total}</span>
                  </p>

                  <div className="flex gap-2">
                    <span className={`text-xs font-bold flex items-center gap-1.5 px-3 py-1.5 rounded-lg border ${isDarkMode ? 'bg-gray-750 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
                      <Activity className="w-3.5 h-3.5 text-blue-500" /> Basketball
                    </span>
                    <span className={`text-xs font-bold flex items-center gap-1.5 px-3 py-1.5 rounded-lg border ${isDarkMode ? 'bg-gray-750 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
                      <Activity className="w-3.5 h-3.5 text-emerald-500" /> Badminton
                    </span>
                  </div>
                </div>
              </div>

              <div className={`w-full md:w-64 p-5 rounded-2xl border ${isDarkMode ? 'bg-gray-750 border-gray-600' : 'bg-blue-50/50 border-blue-100'}`}>
                <div className="flex justify-between text-sm font-black mb-2">
                  <span className="text-blue-700 dark:text-blue-400">Level {playerStats.level}</span>
                  <span className="text-blue-600">{playerStats.currentExp} / {playerStats.expNeeded} EXP</span>
                </div>
                <div className="w-full bg-blue-200/50 dark:bg-gray-600 rounded-full h-2.5 mb-2 overflow-hidden">
                  <div className="bg-blue-600 h-2.5 rounded-full shadow-sm transition-all duration-1000" style={{ width: `${playerStats.progressPercentage}%` }}></div>
                </div>
                <p className="text-[10px] font-bold text-center text-gray-500 uppercase tracking-wider">
                  Book {playerStats.expNeeded - playerStats.currentExp} more match{playerStats.expNeeded - playerStats.currentExp !== 1 ? 'es' : ''} to level up!
                </p>
              </div>

            </div>

            {/* Trophy Case */}
            <div className={`p-8 rounded-3xl shadow-sm border ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 bg-yellow-100 text-yellow-700 rounded-xl">
                  <Trophy className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold">Trophy Case</h3>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className={`p-5 rounded-2xl border-2 flex flex-col items-center text-center transition ${stats.total >= 1 ? 'border-blue-200 bg-blue-50 text-blue-900 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-400' : 'border-dashed opacity-50 grayscale ' + (isDarkMode ? 'border-gray-600 bg-gray-750 text-gray-400' : 'border-gray-300 bg-gray-50 text-gray-500')}`}>
                  <Medal className="w-10 h-10 text-blue-500 mb-3" />
                  <h4 className="font-black text-sm mb-1">First Blood</h4>
                  <p className="text-[10px] font-semibold opacity-80">Book your first court.</p>
                </div>

                <div className={`p-5 rounded-2xl border-2 flex flex-col items-center text-center transition ${stats.total >= 3 ? 'border-orange-200 bg-orange-50 text-orange-900 dark:bg-orange-900/20 dark:border-orange-800 dark:text-orange-400' : 'border-dashed opacity-50 grayscale ' + (isDarkMode ? 'border-gray-600 bg-gray-750 text-gray-400' : 'border-gray-300 bg-gray-50 text-gray-500')}`}>
                  <Flame className="w-10 h-10 text-orange-500 mb-3" />
                  <h4 className="font-black text-sm mb-1">Court Regular</h4>
                  <p className="text-[10px] font-semibold opacity-80">Book 3+ matches.</p>
                </div>

                <div className={`p-5 rounded-2xl border-2 flex flex-col items-center text-center transition ${stats.nightGames > 0 ? 'border-purple-200 bg-purple-50 text-purple-900 dark:bg-purple-900/20 dark:border-purple-800 dark:text-purple-400' : 'border-dashed opacity-50 grayscale ' + (isDarkMode ? 'border-gray-600 bg-gray-750 text-gray-400' : 'border-gray-300 bg-gray-50 text-gray-500')}`}>
                  <Moon className="w-10 h-10 text-indigo-500 mb-3" />
                  <h4 className="font-black text-sm mb-1">Night Owl</h4>
                  <p className="text-[10px] font-semibold opacity-80">Play an evening game.</p>
                </div>

                <div className={`p-5 rounded-2xl border-2 flex flex-col items-center text-center transition ${stats.morningGames > 0 ? 'border-yellow-200 bg-yellow-50 text-yellow-900 dark:bg-yellow-900/20 dark:border-yellow-800 dark:text-yellow-400' : 'border-dashed opacity-50 grayscale ' + (isDarkMode ? 'border-gray-600 bg-gray-750 text-gray-400' : 'border-gray-300 bg-gray-50 text-gray-500')}`}>
                  <Sunrise className="w-10 h-10 text-yellow-500 mb-3" />
                  <h4 className="font-black text-sm mb-1">Early Bird</h4>
                  <p className="text-[10px] font-semibold opacity-80">Play a morning game.</p>
                </div>
              </div>
            </div>

            {/* E-Wallet & Billing Management */}
            <div className={`p-8 rounded-3xl shadow-sm border ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-emerald-100 text-emerald-600 rounded-xl">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">Payment Methods</h3>
                    <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Link your e-wallet for faster 1-tap bookings.</p>
                  </div>
                </div>
                {isWalletLinked && (
                  <span className="bg-green-100 text-green-700 text-xs font-bold px-3 py-1 rounded-full flex items-center shadow-sm">
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-600 mr-1.5" /> Linked
                  </span>
                )}
              </div>

              {isWalletLinked ? (
                <div className={`p-5 rounded-2xl border flex justify-between items-center ${isDarkMode ? 'bg-gray-750 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-white text-lg shadow-sm ${ewalletProvider === 'GCash' ? 'bg-blue-600' : 'bg-green-500'}`}>
                      {ewalletProvider === 'GCash' ? 'G' : 'M'}
                    </div>
                    <div>
                      <p className={`font-black text-base ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{ewalletProvider}</p>
                      <p className={`text-sm font-mono tracking-widest font-bold ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        •••• ••• {ewalletNumber.slice(-4) || 'XXXX'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsWalletLinked(false)}
                    className="text-red-500 text-sm font-bold hover:bg-red-50 px-4 py-2 rounded-xl transition"
                  >
                    Unlink
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => setEwalletProvider('GCash')}
                      className={`p-4 rounded-xl border-2 font-black flex items-center justify-center gap-2 transition-all ${ewalletProvider === 'GCash' ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' : isDarkMode ? 'border-gray-700 text-gray-400 hover:border-gray-500' : 'border-gray-200 text-gray-500 hover:border-blue-200'}`}
                    >
                      <div className={`w-3 h-3 rounded-full ${ewalletProvider === 'GCash' ? 'bg-blue-600' : 'bg-gray-300'}`}></div>
                      GCash
                    </button>
                    <button
                      onClick={() => setEwalletProvider('Maya')}
                      className={`p-4 rounded-xl border-2 font-black flex items-center justify-center gap-2 transition-all ${ewalletProvider === 'Maya' ? 'border-green-500 bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400' : isDarkMode ? 'border-gray-700 text-gray-400 hover:border-gray-500' : 'border-gray-200 text-gray-500 hover:border-green-200'}`}
                    >
                      <div className={`w-3 h-3 rounded-full ${ewalletProvider === 'Maya' ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                      Maya
                    </button>
                  </div>

                  <div className="flex gap-3">
                    <div className="relative flex-1">
                      <CreditCard className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        value={ewalletNumber}
                        onChange={(e) => setEwalletNumber(e.target.value.replace(/[^0-9]/g, ''))}
                        maxLength="11"
                        placeholder="09XX XXX XXXX"
                        className={`w-full pl-12 p-4 border rounded-xl font-mono tracking-widest font-bold focus:ring-2 outline-none transition ${ewalletProvider === 'GCash' ? 'focus:ring-blue-500' : 'focus:ring-green-500'} ${isDarkMode ? 'bg-gray-750 border-gray-600 text-white' : 'bg-gray-50 border-gray-200 focus:bg-white'}`}
                      />
                    </div>
                    <button
                      onClick={() => {
                        if (ewalletNumber.length >= 10) setIsWalletLinked(true);
                        else alert('Please enter a valid mobile number.');
                      }}
                      className={`px-8 py-4 rounded-xl font-black text-white shadow-lg transition-all hover:-translate-y-0.5 ${ewalletProvider === 'GCash' ? 'bg-blue-600 hover:bg-blue-700 hover:shadow-blue-500/30' : 'bg-green-500 hover:bg-green-600 hover:shadow-green-500/30'}`}
                    >
                      Link
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>

        </div>
      </main>
    </div>
  );
}

export default Profile;
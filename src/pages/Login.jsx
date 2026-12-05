import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiFetch } from '../lib/api';

function Login() {
  const location = useLocation();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState(
    location.state?.sessionExpired
      ? 'Your session expired. Sign in again to continue booking; your booking and payment reference were not submitted.'
      : '',
  );
  const [messageType, setMessageType] = useState(location.state?.sessionExpired ? 'error' : '');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage('Verifying credentials...');
    setMessageType('');

    apiFetch('login_user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    })
      .then(response => response.json())
      .then(data => {
        setMessage(data.message);
        setMessageType(data.status);

        if (data.status === 'success') {
          // 1. Store the cryptographic token for future secure API calls
          localStorage.setItem('courtsync_token', data.token);

          // 2. Store non-sensitive UI data (name, email)
          localStorage.setItem('courtsync_user', JSON.stringify(data.user));

          setTimeout(() => {
            const bookingCourtId = location.state?.bookingCourtId;
            const destination = data.user.role === 'admin'
              ? '/admin'
              : data.user.role === 'owner'
                ? '/owner-dashboard'
                : bookingCourtId
                  ? `/?book=${encodeURIComponent(bookingCourtId)}`
                  : '/';
            navigate(destination);
          }, 1000);
        } else {
          setIsLoading(false);
        }
      })
      .catch(error => {
        console.error('Error:', error);
        setMessage('Server error. Please try again later.');
        setMessageType('error');
        setIsLoading(false);
      });
  };

  return (
    <div className="min-h-screen flex bg-white text-gray-900 font-sans">

      {/* Left Panel: Glassmorphism Image Graphic (Hidden on mobile) */}
      <div className="hidden lg:flex w-1/2 relative bg-gray-900 overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1504450758481-7338eba7524a?auto=format&fit=crop&q=80&w=1600"
          alt="Basketball Court"
          className="absolute inset-0 w-full h-full object-cover opacity-60 hover:scale-105 transition-transform duration-1000"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/20 to-transparent"></div>
        <div className="relative z-10 p-16 flex flex-col justify-end h-full w-full">
          <div className="bg-white/10 backdrop-blur-md p-8 rounded-3xl border border-white/20 shadow-2xl">
            <h1 className="text-4xl font-black text-white mb-3 tracking-tight">Your Court Awaits.</h1>
            <p className="text-lg text-gray-200 font-medium">Join the elite network of players. Book instantly, skip the lines, and focus on the game.</p>
          </div>
        </div>
      </div>

      {/* Right Panel: Login Form */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center px-8 sm:px-16 lg:px-24 xl:px-32 relative">
        <Link to="/" className="absolute top-8 left-8 sm:left-16 lg:left-24 flex items-center gap-2 text-sm font-bold text-gray-400 hover:text-gray-900 transition">
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>

        <div className="w-full max-w-md mx-auto">
          <div className="mb-10">
            <h2 className="text-4xl font-black tracking-tight mb-2">Welcome Back</h2>
            <p className="text-gray-500 font-medium">Enter your details to access your digital wallet.</p>
          </div>

          {message && (
            <div className={`p-4 mb-6 rounded-xl font-bold text-sm flex items-center gap-3 animate-in fade-in duration-300 ${messageType === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
              {messageType === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
              {message}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Email Address</label>
              <div className="relative">
                <Mail className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-12 p-4 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all font-medium text-gray-900"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">Password</label>
                <a href="#" className="text-xs font-bold text-blue-600 hover:text-blue-800">Forgot?</a>
              </div>
              <div className="relative">
                <Lock className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-12 p-4 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all font-medium text-gray-900"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className={`w-full font-black py-4 rounded-xl shadow-lg transition-all mt-6 flex justify-center items-center ${isLoading ? 'bg-blue-400 text-white cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-blue-600/30 hover:-translate-y-0.5'}`}
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Authenticating...
                </span>
              ) : 'Secure Log In'}
            </button>
          </form>

          <p className="text-center text-gray-500 font-medium mt-8">
            Don't have an account yet? <Link to="/register" className="text-blue-600 font-black hover:underline">Create one</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
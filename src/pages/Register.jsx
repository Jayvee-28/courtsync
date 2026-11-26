import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Lock, User, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiFetch } from '../lib/api';

function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleRegister = (e) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage('Setting up your profile...');
    setMessageType('');

    apiFetch('register_user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    })
    .then(response => response.json())
    .then(data => {
      setMessage(data.message);
      setMessageType(data.status);
      setIsLoading(false);
      
      if(data.status === 'success') {
        setName('');
        setEmail('');
        setPassword('');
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
    <div className="min-h-screen flex flex-row-reverse bg-white text-gray-900 font-sans">
      
      {/* Right Panel: Glassmorphism Image Graphic (Hidden on mobile) */}
      <div className="hidden lg:flex w-1/2 relative bg-gray-900 overflow-hidden">
        <img 
            src="https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&q=80&w=1600" 
            alt="Badminton Court" 
            className="absolute inset-0 w-full h-full object-cover opacity-60 hover:scale-105 transition-transform duration-1000"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/20 to-transparent"></div>
        <div className="relative z-10 p-16 flex flex-col justify-end h-full w-full">
            <div className="bg-white/10 backdrop-blur-md p-8 rounded-3xl border border-white/20 shadow-2xl">
                <h1 className="text-4xl font-black text-white mb-3 tracking-tight">Step onto the Court.</h1>
                <p className="text-lg text-gray-200 font-medium">Create your profile to track your rank, join public lobbies, and split costs with friends.</p>
            </div>
        </div>
      </div>

      {/* Left Panel: Register Form */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center px-8 sm:px-16 lg:px-24 xl:px-32 relative">
        <Link to="/" className="absolute top-8 left-8 sm:left-16 lg:left-24 flex items-center gap-2 text-sm font-bold text-gray-400 hover:text-gray-900 transition">
            <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>

        <div className="w-full max-w-md mx-auto">
          <div className="mb-10 mt-12 lg:mt-0">
            <h2 className="text-4xl font-black tracking-tight mb-2">Create Account</h2>
            <p className="text-gray-500 font-medium">It only takes a minute to get started.</p>
          </div>

          {message && (
            <div className={`p-4 mb-6 rounded-xl font-bold text-sm flex items-center gap-3 animate-in fade-in duration-300 ${messageType === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
              {messageType === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
              {message}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Full Name</label>
              <div className="relative">
                <User className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input 
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. John Doe" 
                  className="w-full pl-12 p-4 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all font-medium text-gray-900"
                  required
                />
              </div>
            </div>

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
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Password</label>
              <div className="relative">
                <Lock className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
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
                      Creating...
                  </span>
              ) : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-gray-500 font-medium mt-8">
            Already have an account? <Link to="/login" className="text-blue-600 font-black hover:underline">Log in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Register;
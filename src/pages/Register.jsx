import React, { useState } from 'react';
import { Link } from 'react-router-dom';

function Register() {
  // State to hold user input and server messages
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState(''); // 'success' or 'error'

  // Function to handle the form submission
  const handleRegister = (e) => {
    e.preventDefault(); // Prevents the page from reloading
    setMessage('Creating account...');

    // Send data to PHP API
    fetch('http://localhost/courtsync/api/register_user.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: name,
        email: email,
        password: password
      })
    })
    .then(response => response.json())
    .then(data => {
      setMessage(data.message);
      setMessageType(data.status);
      
      // Clear the form if successful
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
    });
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="bg-white p-8 rounded-xl shadow-lg w-full max-w-md border border-gray-200">
        
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-blue-700 mb-2">CourtSync</h2>
          <p className="text-gray-500 font-medium">Create your account to start booking.</p>
        </div>

        {/* Display Success or Error Messages */}
        {message && (
          <div className={`p-3 mb-4 rounded text-center font-bold ${messageType === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            {message}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-5">
          <div>
            <label className="block text-gray-700 font-semibold mb-1">Full Name</label>
            <input 
              type="text" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. John Doe" 
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-gray-700 font-semibold mb-1">Email Address</label>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com" 
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-gray-700 font-semibold mb-1">Password</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••" 
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <button 
            type="submit" 
            className="w-full bg-blue-700 text-white font-bold py-3 rounded-lg shadow-md hover:bg-blue-800 transition mt-4"
          >
            Create Account
          </button>
        </form>

        <p className="text-center text-gray-500 mt-6">
          Already have an account? <Link to="/login" className="text-blue-700 font-bold hover:underline">Log in</Link>
        </p>
        <div className="text-center mt-4">
            <Link to="/" className="text-sm text-gray-400 hover:text-gray-600 underline">Return to Home</Link>
        </div>
      </div>
    </div>
  );
}

export default Register;
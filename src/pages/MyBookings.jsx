import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';

function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [user, setUser] = useState(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const navigate = useNavigate();

  const fetchBookings = (userId) => {
    fetch(`http://localhost/courtsync/api/get_user_bookings.php?user_id=${userId}`)
      .then(response => response.json())
      .then(data => {
        if (!data.error) setBookings(data);
      })
      .catch(error => console.error('Error fetching bookings:', error));
  };

  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewData, setReviewData] = useState({ booking_id: '', court_id: '', rating: 5, comment: '' });

  const handleReviewSubmit = (e) => {
    e.preventDefault();
    fetch('http://localhost/courtsync/api/submit_review.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...reviewData, user_id: user.id })
    }).then(res => res.json()).then(data => {
      alert(data.message);
      setIsReviewModalOpen(false);
    });
  };

  // Function to check if a booking is at least 24 hours away
  const canCancelBooking = (bookingDate, startTime) => {
    const bookingDateTime = new Date(`${bookingDate}T${startTime}`);
    const now = new Date();
    const diffInHours = (bookingDateTime - now) / (1000 * 60 * 60);
    return diffInHours >= 24;
  };

  useEffect(() => {
    const loggedInUser = localStorage.getItem('courtsync_user');
    if (!loggedInUser) {
      navigate('/login');
      return;
    }
    const parsedUser = JSON.parse(loggedInUser);
    setUser(parsedUser);
    fetchBookings(parsedUser.id);
  }, [navigate]);

  const handleCancel = (booking_id) => {
    if (!window.confirm("Are you sure you want to cancel this reservation?")) return;
    fetch('http://localhost/courtsync/api/cancel_booking.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ booking_id: booking_id })
    })
      .then(response => response.json())
      .then(data => {
        if (data.status === 'success') fetchBookings(user.id);
        else alert(data.message);
      })
      .catch(error => console.error('Error canceling booking:', error));
  };
  // PDF Ticket Generation Logic
  const printTicket = (booking) => {
    const printWindow = window.open('', '', 'width=800,height=600');
    printWindow.document.write(`
      <html>
        <head>
          <title>CourtSync Ticket - ${booking.qr_code}</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #1f2937; background: #f9fafb; }
            .ticket { background: white; border: 2px dashed #cbd5e1; padding: 30px; border-radius: 16px; max-width: 450px; margin: 0 auto; text-align: center; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
            .header { background: #1d4ed8; color: white; padding: 20px; border-radius: 10px; margin-bottom: 25px; }
            .header h2 { margin: 0 0 5px 0; font-size: 24px; }
            .header p { margin: 0; font-size: 16px; opacity: 0.9; }
            .details { margin-bottom: 25px; text-align: left; background: #f3f4f6; padding: 15px; border-radius: 8px; }
            .details p { margin: 8px 0; font-size: 15px; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px; }
            .details p:last-child { border-bottom: none; padding-bottom: 0; }
            .qr-code img { border: 4px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.1); border-radius: 8px; }
            .code-text { font-family: monospace; font-size: 18px; font-weight: bold; color: #1d4ed8; letter-spacing: 2px; margin-top: 10px; }
          </style>
        </head>
        <body>
          <div class="ticket">
            <div class="header">
              <h2>CourtSync Official Ticket</h2>
              <p>${booking.court_name}</p>
            </div>
            <div class="details">
              <p><strong>Location:</strong> ${booking.location}</p>
              <p><strong>Date:</strong> ${booking.date}</p>
              <p><strong>Time:</strong> ${booking.start_time.slice(0, 5)} - ${booking.end_time.slice(0, 5)}</p>
              <p><strong>Status:</strong> ${booking.status.toUpperCase()}</p>
            </div>
            <div class="qr-code">
              <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${booking.qr_code}" alt="QR Code" />
            </div>
            <p class="code-text">${booking.qr_code}</p>
            <p style="color: #6b7280; font-size: 12px; margin-top: 20px;">Present this QR code at the facility entrance.</p>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();

    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 750);
  };

  // 1. Generate & Download .ics File (Apple Calendar / Outlook)
  const downloadICS = (booking) => {
    const startFormatted = `${booking.date.replace(/-/g, '')}T${booking.start_time.replace(/:/g, '')}`;
    const endFormatted = `${booking.date.replace(/-/g, '')}T${booking.end_time.replace(/:/g, '')}`;

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//CourtSync//Booking System//EN',
      'BEGIN:VEVENT',
      `SUMMARY:Match at ${booking.court_name}`,
      `DESCRIPTION:CourtSync Reservation. Ticket Ref: ${booking.qr_code}`,
      `LOCATION:${booking.location}`,
      `DTSTART:${startFormatted}`,
      `DTEND:${endFormatted}`,
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    link.setAttribute('download', `CourtSync_${booking.qr_code}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 2. Direct Google Calendar Web Link
  const addToGoogleCalendar = (booking) => {
    const startFormatted = `${booking.date.replace(/-/g, '')}T${booking.start_time.replace(/:/g, '')}`;
    const endFormatted = `${booking.date.replace(/-/g, '')}T${booking.end_time.replace(/:/g, '')}`;

    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`Game at ${booking.court_name}`)}&dates=${startFormatted}/${endFormatted}&details=${encodeURIComponent(`CourtSync Ticket: ${booking.qr_code}`)}&location=${encodeURIComponent(booking.location)}`;

    window.open(url, '_blank');
  };

  // THE UI LAYOUT STARTS HERE
  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-500 ${isDarkMode ? 'bg-gray-900 text-gray-100' : 'bg-gray-100 text-gray-900'}`}>

      <nav className="bg-blue-700 text-white p-4 shadow-md">
        <div className="container mx-auto flex justify-between items-center">
          <Link to="/" className="text-2xl font-bold tracking-wider">CourtSync</Link>
          <div className="space-x-4 flex items-center">

            {/* Dark Mode Toggle */}
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className={`px-4 py-2 rounded-full transition duration-300 mr-4 font-bold ${isDarkMode ? 'bg-gray-800 text-yellow-300 hover:bg-gray-700' : 'bg-blue-600 text-white hover:bg-blue-800'}`}
              title="Toggle Dark Mode"
            >
              {isDarkMode ? '☀️ Light' : '🌙 Dark'}
            </button>

            <Link to="/" className="hover:text-blue-200 font-medium mr-4">Find Courts</Link>
            <Link to="/profile" className="font-medium mr-4 hover:text-blue-200 underline decoration-dashed underline-offset-4">
              Welcome, {user?.name}!
            </Link>
          </div>
        </div>
      </nav>

      {/* The rest of your <main> content goes down here... */}


      <main className="container mx-auto mt-8 p-4 flex-grow">
        <h2 className={`text-3xl font-bold mb-8 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>My Digital Tickets</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {bookings.length > 0 ? (
            bookings.map((booking) => (
              <div key={booking.booking_id} className={`rounded-xl shadow-lg overflow-hidden border flex flex-col transition duration-300 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>

                <div className="bg-blue-800 p-4 text-white flex justify-between items-center">
                  <h3 className="font-bold text-lg truncate">{booking.court_name}</h3>
                  <span className={`text-xs px-2 py-1 rounded-full font-bold uppercase tracking-wider ${booking.status === 'confirmed' ? 'bg-green-500 text-white' :
                    booking.status === 'cancelled' ? 'bg-red-500 text-white' : 'bg-yellow-400 text-yellow-900'
                    }`}>
                    {booking.status}
                  </span>
                </div>

                <div className="p-5 flex-grow">
                  <div className="mb-4">
                    <p className={`text-sm uppercase tracking-wide font-semibold ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Location</p>
                    <p className={`font-medium ${isDarkMode ? 'text-gray-200' : 'text-gray-900'}`}>{booking.location}</p>
                  </div>

                  <div className={`grid grid-cols-2 gap-4 mb-4 border-t border-b py-4 ${isDarkMode ? 'border-gray-700' : 'border-gray-100'}`}>
                    <div>
                      <p className={`text-sm uppercase tracking-wide font-semibold ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Date</p>
                      <p className={`font-bold ${isDarkMode ? 'text-gray-200' : 'text-gray-900'}`}>{booking.date}</p>
                    </div>
                    <div>
                      <p className={`text-sm uppercase tracking-wide font-semibold ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Time</p>
                      <p className={`font-bold ${isDarkMode ? 'text-gray-200' : 'text-gray-900'}`}>{booking.start_time.slice(0, 5)} - {booking.end_time.slice(0, 5)}</p>
                    </div>
                  </div>

                  {/* SMART AUTOMATION: 24-Hour Cancellation Lock */}
                  {booking.status === 'pending' && (
                    canCancelBooking(booking.date, booking.start_time) ? (
                      <button
                        onClick={() => handleCancel(booking.booking_id)}
                        className={`w-full mt-2 font-bold py-2 rounded-lg transition ${isDarkMode ? 'bg-red-900 text-red-200 hover:bg-red-800' : 'bg-red-100 text-red-600 hover:bg-red-200'}`}
                      >
                        Cancel Reservation
                      </button>
                    ) : (
                      <div className={`w-full mt-2 py-2 text-center rounded-lg text-sm font-bold ${isDarkMode ? 'bg-gray-700 text-red-400' : 'bg-gray-100 text-red-500'}`}>
                        🔒 Cancellation Locked (Under 24h)
                      </div>
                    )
                  )}
                </div>

                <div className={`p-4 border-t flex flex-col items-center justify-center ${isDarkMode ? 'bg-gray-900 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
                  <p className={`text-xs mb-3 uppercase tracking-widest font-bold ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Digital Ticket Code</p>

                  <div className={`p-2 rounded-lg shadow-sm mb-2 border ${booking.status === 'cancelled' ? 'opacity-30' : ''} ${isDarkMode ? 'bg-gray-200 border-gray-600' : 'bg-white border-gray-200'}`}>
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${booking.qr_code}`}
                      alt="Booking QR Code"
                      className="w-32 h-32 object-contain"
                    />
                  </div>

                  <p className="font-mono text-blue-500 font-bold tracking-widest text-sm mb-2">
                    {booking.qr_code}
                  </p>

                  <button
                    onClick={() => printTicket(booking)}
                    className={`mt-2 flex items-center justify-center space-x-2 w-full font-bold py-2 px-4 rounded-lg transition shadow-sm ${isDarkMode ? 'bg-gray-700 text-white hover:bg-gray-600' : 'bg-gray-800 text-white hover:bg-gray-900'}`}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    <span>Download PDF</span>
                  </button>
                </div>

              </div>
            ))
          ) : (
            <p className={`text-lg col-span-full text-center mt-10 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>You have no upcoming bookings.</p>
          )}
        </div>
      </main>
    </div>
  );
}

export default MyBookings;
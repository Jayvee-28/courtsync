import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
    ArrowLeft, Ticket, Calendar as CalendarIcon, Clock, 
    MapPin, CheckCircle2, AlertCircle
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import PlayerNotifications from '../components/PlayerNotifications';

function getPaymentSummary(booking) {
  const status = String(booking.status || 'pending').toLowerCase();
  const isPaid = String(booking.payment_status || 'unpaid').toLowerCase() === 'paid';

  if (isPaid && ['cancelled', 'canceled'].includes(status)) {
    return {
      label: 'Payment received — contact the facility about a refund',
      textClass: 'text-red-600',
    };
  }
  if (isPaid && status === 'pending') {
    return {
      label: 'Payment verified — awaiting facility confirmation',
      textClass: 'text-blue-600',
    };
  }
  if (isPaid) {
    return { label: 'Received (staff verified)', textClass: 'text-green-600' };
  }
  if (['cancelled', 'canceled'].includes(status)) {
    return { label: 'Not received — booking cancelled', textClass: 'text-gray-600' };
  }
  return {
    label: 'Unpaid — awaiting staff verification',
    textClass: 'text-amber-700',
  };
}

function getBookingDecision(booking) {
  const status = String(booking.status || 'pending').toLowerCase();
  const isPaid = String(booking.payment_status || 'unpaid').toLowerCase() === 'paid';
  const paymentReviewAction = String(booking.payment_review_action || '').toLowerCase();

  if (paymentReviewAction === 'rejected') {
    return {
      label: 'Payment reference rejected',
      reason: booking.payment_review_reason,
      nextStep: 'If you believe the transfer succeeded, contact the facility before paying again. Otherwise, choose another slot and submit a new booking.',
      tone: 'danger',
    };
  }
  if (['cancelled', 'canceled'].includes(status)) {
    return {
      label: isPaid ? 'Booking cancelled after payment was received' : booking.booking_rejection_reason ? 'Booking declined' : 'Booking cancelled',
      reason: booking.booking_rejection_reason,
      nextStep: isPaid
        ? 'Contact the facility about a refund before booking again.'
        : 'Choose another available court or time if you still want to play.',
      tone: isPaid || booking.booking_rejection_reason ? 'danger' : 'neutral',
    };
  }
  if (['confirmed', 'active'].includes(status)) {
    if (!isPaid) {
      return {
        label: 'Booking confirmation needs payment verification',
        reason: null,
        nextStep: 'Contact the facility to verify your payment. The QR pass cannot be used until both the booking and payment are confirmed.',
        tone: 'pending',
      };
    }
    return {
      label: 'Booking confirmed',
      reason: null,
      nextStep: 'Present your QR pass at the venue.',
      tone: 'success',
    };
  }
  if (['completed', 'attended'].includes(status)) {
    return {
      label: 'Booking completed',
      reason: null,
      nextStep: 'This booking is in your past history.',
      tone: 'neutral',
    };
  }
  if (isPaid) {
    return {
      label: 'Payment verified — awaiting facility confirmation',
      reason: null,
      nextStep: 'Wait for the facility to confirm your booking. Your QR pass is valid after confirmation.',
      tone: 'info',
    };
  }
  return {
    label: 'Awaiting payment verification',
    reason: null,
    nextStep: 'An admin must verify your payment reference, then the facility will confirm the booking.',
    tone: 'pending',
  };
}

function MyBookings() {
  const [activeTab, setActiveTab] = useState('upcoming');
  const [bookings, setBookings] = useState([]);
  const [user] = useState(() => {
    const loggedInUser = localStorage.getItem('courtsync_user');
    return loggedInUser ? JSON.parse(loggedInUser) : null;
  });
  const [isDarkMode, setIsDarkMode] = useState(false);
  const navigate = useNavigate();

  const fetchBookings = (userId) => {
    apiFetch(`get_user_bookings?user_id=${userId}`)
      .then(response => response.json())
      .then(data => {
        if (!data.error) setBookings(data);
      })
      .catch(error => console.error('Error fetching bookings:', error));
  };

  const canCancelBooking = (bookingDate, startTime) => {
    const bookingDateTime = new Date(`${bookingDate}T${startTime}`);
    const now = new Date();
    const diffInHours = (bookingDateTime - now) / (1000 * 60 * 60);
    return diffInHours >= 24;
  };

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchBookings(user.id);
    window.scrollTo(0, 0);
  }, [navigate, user]);

  const handleCancel = (booking_id) => {
    if (!window.confirm("Are you sure you want to cancel this reservation?")) return;
    apiFetch('cancel_booking', {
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
              <p><strong>Time:</strong> ${booking.start_time?.slice(0, 5)} - ${booking.end_time?.slice(0, 5)}</p>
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

  const addToGoogleCalendar = (booking) => {
    const startFormatted = `${booking.date.replace(/-/g, '')}T${booking.start_time.replace(/:/g, '')}`;
    const endFormatted = `${booking.date.replace(/-/g, '')}T${booking.end_time.replace(/:/g, '')}`;

    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`Game at ${booking.court_name}`)}&dates=${startFormatted}/${endFormatted}&details=${encodeURIComponent(`CourtSync Ticket: ${booking.qr_code}`)}&location=${encodeURIComponent(booking.location)}`;

    window.open(url, '_blank');
  };

  // Filter bookings based on active tab
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcomingBookings = bookings.filter(b => {
      const bookingDate = new Date(b.date);
      return bookingDate >= today && b.status !== 'cancelled';
  });

  const pastBookings = bookings.filter(b => {
      const bookingDate = new Date(b.date);
      return bookingDate < today || b.status === 'cancelled';
  });

  const bookingsToDisplay = activeTab === 'upcoming' ? upcomingBookings : pastBookings;

  return (
    <div className={`min-h-screen font-sans pb-24 transition-colors duration-500 ${isDarkMode ? 'bg-gray-900 text-gray-100' : 'bg-gray-50 text-gray-900'}`}>
        
        {/* Simple Navbar for Bookings Page */}
        <nav className={`sticky top-0 z-50 border-b ${isDarkMode ? 'bg-gray-900/90 border-gray-800' : 'bg-white/90 border-gray-200'} backdrop-blur-md`}>
            <div className="container mx-auto px-6 py-4 flex items-center justify-between">
                <Link to="/" className={`flex items-center gap-2 font-bold transition ${isDarkMode ? 'text-gray-400 hover:text-blue-400' : 'text-gray-500 hover:text-blue-600'}`}>
                    <ArrowLeft className="w-5 h-5" /> Back to Home
                </Link>
                <span className="text-xl font-black tracking-tight text-blue-600">CourtSync</span>
                <div className="flex items-center space-x-4">
                    {user?.role === 'player' && <PlayerNotifications darkMode={isDarkMode} />}
                    <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 transition">
                        {isDarkMode ? '☀️' : '🌙'}
                    </button>
                </div>
            </div>
        </nav>

        <main className="container mx-auto px-6 pt-12 max-w-4xl">
            <div className="mb-10">
                <h1 className="text-4xl font-black tracking-tight mb-2 flex items-center gap-3">
                    <Ticket className="w-10 h-10 text-blue-600" /> Digital Wallet
                </h1>
                <p className={`font-medium text-lg ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Present your QR code at the venue desk for instant entry.</p>
            </div>

            {/* Tabs */}
            <div className={`flex space-x-2 mb-8 p-1.5 rounded-2xl w-fit ${isDarkMode ? 'bg-gray-800' : 'bg-gray-200/50'}`}>
                <button 
                    onClick={() => setActiveTab('upcoming')}
                    className={`px-8 py-3 rounded-xl font-bold transition-all ${activeTab === 'upcoming' ? (isDarkMode ? 'bg-gray-700 text-blue-400 shadow-sm' : 'bg-white text-blue-600 shadow-sm') : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                >
                    Upcoming Matches
                </button>
                <button 
                    onClick={() => setActiveTab('past')}
                    className={`px-8 py-3 rounded-xl font-bold transition-all ${activeTab === 'past' ? (isDarkMode ? 'bg-gray-700 text-white shadow-sm' : 'bg-white text-gray-900 shadow-sm') : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                >
                    Past History
                </button>
            </div>

            {/* Ticket Feed */}
            <div className="space-y-8">
                {bookingsToDisplay.length > 0 ? (
                    bookingsToDisplay.map((booking) => {
                        const paymentSummary = getPaymentSummary(booking);
                        const bookingDecision = getBookingDecision(booking);
                        const paymentIsVerified = String(booking.payment_status || '').toLowerCase() === 'paid';
                        const bookingStatus = String(booking.status || 'pending').toLowerCase();
                        const bookingStatusLabel = bookingStatus === 'pending' && paymentIsVerified
                            ? 'Awaiting confirmation'
                            : ['confirmed', 'active'].includes(bookingStatus) && !paymentIsVerified
                                ? 'Payment unverified'
                                : booking.status;
                        const decisionToneClass = bookingDecision.tone === 'success'
                            ? 'text-green-700'
                            : bookingDecision.tone === 'danger'
                                ? 'text-red-700'
                                : bookingDecision.tone === 'info'
                                    ? 'text-blue-700'
                                    : bookingDecision.tone === 'pending'
                                        ? 'text-amber-700'
                                        : 'text-gray-700';
                        return (
                        <div key={booking.booking_id} className={`rounded-[2rem] border shadow-lg overflow-hidden flex flex-col md:flex-row relative group transition-shadow duration-300 ${isDarkMode ? 'bg-gray-800 border-gray-700 hover:shadow-2xl hover:shadow-blue-900/20' : 'bg-white border-gray-200 hover:shadow-2xl'}`}>
                            
                            {/* Left Side: Venue Info */}
                            <div className="md:w-2/3 p-8 flex flex-col justify-between relative">
                                <div className="relative z-10">
                                    <div className="flex justify-between items-start mb-6">
                                        <span className={`px-3 py-1 font-black text-[10px] uppercase tracking-widest rounded-md ${isDarkMode ? 'bg-blue-900/50 text-blue-400' : 'bg-blue-100 text-blue-700'}`}>
                                            Court Booking
                                        </span>
                                        <span className={`px-3 py-1 font-black text-[10px] uppercase tracking-widest rounded-md flex items-center gap-1 ${
                                            ['confirmed', 'active'].includes(bookingStatus) && paymentIsVerified ? 'bg-green-100 text-green-700' :
                                            ['cancelled', 'canceled'].includes(bookingStatus) ? 'bg-red-100 text-red-700' :
                                            paymentIsVerified ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
                                        }`}>
                                            <CheckCircle2 className="w-3 h-3" /> {bookingStatusLabel}
                                        </span>
                                    </div>

                                    <h2 className="text-3xl font-black tracking-tight mb-2 truncate">{booking.court_name}</h2>
                                    <p className={`font-medium flex items-center gap-1.5 mb-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                        <MapPin className="w-4 h-4" /> {booking.location}
                                    </p>

                                    <div className={`grid grid-cols-2 gap-6 p-4 rounded-2xl border ${isDarkMode ? 'bg-gray-700/50 border-gray-600' : 'bg-gray-50 border-gray-100'}`}>
                                        <div>
                                            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Date</p>
                                            <p className="font-black flex items-center gap-2"><CalendarIcon className="w-4 h-4 text-blue-500" /> {booking.date}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Time</p>
                                            <p className="font-black flex items-center gap-2"><Clock className="w-4 h-4 text-blue-500" /> {booking.start_time?.slice(0, 5)} - {booking.end_time?.slice(0, 5)}</p>
                                        </div>
                                    </div>

                                    <div className={`mt-4 p-4 rounded-2xl border ${isDarkMode ? 'bg-gray-700/50 border-gray-600' : 'bg-amber-50 border-amber-100'}`}>
                                        <div className="flex items-center justify-between gap-3">
                                            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Manual payment status</p>
                                            <span className={`text-xs font-black uppercase ${paymentSummary.textClass}`}>
                                                {paymentSummary.label}
                                            </span>
                                        </div>
                                        {booking.payment_method && (
                                            <p className="text-sm font-bold mt-2">
                                                {booking.payment_method.toUpperCase()} reference: <span className="font-mono">{booking.payment_reference || 'Not provided'}</span>
                                            </p>
                                        )}
                                        <p className="text-xs text-gray-500 mt-1">CourtSync does not process or verify payments automatically.</p>
                                    </div>

                                    <div className={`mt-4 rounded-2xl border p-4 ${isDarkMode ? 'border-gray-600 bg-gray-700/50' : 'border-gray-100 bg-gray-50'}`}>
                                        <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Booking decision</p>
                                        <p className={`mt-1 font-black ${isDarkMode && bookingDecision.tone === 'success' ? 'text-green-300' : isDarkMode && bookingDecision.tone === 'danger' ? 'text-red-300' : isDarkMode && bookingDecision.tone === 'info' ? 'text-blue-300' : isDarkMode && bookingDecision.tone === 'pending' ? 'text-amber-300' : decisionToneClass}`}>
                                            {bookingDecision.label}
                                        </p>
                                        {bookingDecision.reason && (
                                            <p className={`mt-2 text-sm ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>
                                                <span className="font-bold">Reason: </span>{bookingDecision.reason}
                                            </p>
                                        )}
                                        <p className={`mt-2 text-xs leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                            <span className="font-bold">Next step: </span>{bookingDecision.nextStep}
                                        </p>
                                    </div>

                                    <div className="flex gap-2 mt-6">
                                        <button onClick={() => addToGoogleCalendar(booking)} className={`text-sm font-bold px-4 py-2 rounded-lg border transition ${isDarkMode ? 'border-gray-600 hover:bg-gray-700' : 'border-gray-200 hover:bg-gray-50'}`}>
                                            Add to Google Calendar
                                        </button>
                                        <button onClick={() => downloadICS(booking)} className={`text-sm font-bold px-4 py-2 rounded-lg border transition ${isDarkMode ? 'border-gray-600 hover:bg-gray-700' : 'border-gray-200 hover:bg-gray-50'}`}>
                                            Download .ICS
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Perforation Divider */}
                            <div className={`hidden md:flex flex-col justify-between items-center relative border-l-2 border-dashed w-0 ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                                <div className={`w-8 h-8 rounded-full absolute -top-4 -left-4 border-b ${isDarkMode ? 'bg-gray-900 border-gray-700' : 'bg-gray-50 border-gray-200'}`}></div>
                                <div className={`w-8 h-8 rounded-full absolute -bottom-4 -left-4 border-t ${isDarkMode ? 'bg-gray-900 border-gray-700' : 'bg-gray-50 border-gray-200'}`}></div>
                            </div>

                            {/* Right Side: QR Code & Actions */}
                            <div className="md:w-1/3 bg-gray-900 text-white p-8 flex flex-col items-center justify-center text-center relative overflow-hidden">
                                <div className="absolute inset-0 -translate-x-full group-hover:animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/5 to-transparent skew-x-12"></div>
                                
                                <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-1">Digital Ticket</p>
                                <p className="font-mono text-lg font-black mb-6 tracking-wider text-blue-400">{booking.qr_code}</p>

                                <div className={`p-3 rounded-2xl mb-6 shadow-xl ${booking.status === 'cancelled' ? 'opacity-30 bg-gray-800' : 'bg-white'}`}>
                                    <img
                                        src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${booking.qr_code}`}
                                        alt="QR Code"
                                        className="w-28 h-28 object-contain"
                                    />
                                </div>

                                <div className="w-full flex flex-col gap-2 relative z-10">
                                    <button
                                        onClick={() => printTicket(booking)}
                                        className="w-full bg-white text-gray-900 hover:bg-gray-200 font-black py-2.5 rounded-xl transition shadow-md text-sm"
                                    >
                                        Print PDF Ticket
                                    </button>
                                    
                                    {booking.status === 'pending' && !paymentIsVerified && canCancelBooking(booking.date, booking.start_time) && (
                                        <button
                                            onClick={() => handleCancel(booking.booking_id)}
                                            className="w-full bg-red-900/50 text-red-300 hover:bg-red-800 hover:text-white font-bold py-2.5 rounded-xl transition text-sm border border-red-800"
                                        >
                                            Cancel Booking
                                        </button>
                                    )}
                                    {booking.status === 'pending' && !paymentIsVerified && !canCancelBooking(booking.date, booking.start_time) && (
                                        <div className="w-full mt-2 py-2 text-center rounded-lg text-xs font-bold bg-gray-800 text-gray-500 border border-gray-700">
                                            🔒 Under 24h (Locked)
                                        </div>
                                    )}
                                    {booking.status === 'pending' && paymentIsVerified && (
                                        <div className="w-full mt-2 py-2 text-center rounded-lg border border-blue-800 bg-blue-900/30 text-xs font-bold text-blue-300">
                                            Payment verified. In-app cancellation is disabled until refunds are supported.
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                    })
                ) : (
                    <div className={`py-20 text-center rounded-[2rem] border shadow-sm ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                        <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-2xl font-black mb-2">No {activeTab} bookings</h3>
                        <p className={`font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>When you book a court, your digital entry passes will appear here.</p>
                        <Link to="/" className="inline-block mt-6 px-8 py-3 bg-blue-600 text-white font-black rounded-xl hover:bg-blue-700 transition shadow-md">
                            Find a Court
                        </Link>
                    </div>
                )}
            </div>
        </main>
    </div>
  );
}

export default MyBookings;
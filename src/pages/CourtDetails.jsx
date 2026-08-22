import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
    MapPin, Share, Heart, Snowflake, Car,
    Lock, Droplets, Star, CheckCircle2, ChevronLeft, Clock
} from 'lucide-react';
function CourtDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [court, setCourt] = useState(null);
    const [user, setUser] = useState(null);

    // Booking States
    const [selectedDate, setSelectedDate] = useState('');
    const [selectedTime, setSelectedTime] = useState('');
    const [isPublic, setIsPublic] = useState(false);

    // Mock Data based on your reference image
    const mockCourt = {
        name: "Elite Hoops Arena",
        location: "1200 Court Ave, Downtown District",
        base_price: 55.00,
        rating: 4.9,
        reviewsCount: 128,
        images: [
            "https://images.unsplash.com/photo-1546519638-68e109498ffc?w=800&q=80",
            "https://images.unsplash.com/photo-1505666287802-931dc83948e9?w=400&q=80",
            "https://images.unsplash.com/photo-1627627256672-027a461ea683?w=400&q=80"
        ]
    };

    useEffect(() => {
        // In reality, you will fetch your specific court by ID here:
        // fetch(`http://localhost/courtsync/api/get_court.php?id=${id}`)
        setCourt(mockCourt);

        const loggedInUser = localStorage.getItem('courtsync_user');
        if (loggedInUser) setUser(JSON.parse(loggedInUser));
    }, [id]);

    if (!court) return <div className="min-h-screen flex items-center justify-center">Loading facility...</div>;

    const serviceFee = 4.50;
    const total = (court.base_price + serviceFee).toFixed(2);

    return (
        <div className="min-h-screen bg-gray-50 text-gray-900 font-sans pb-24">
            {/* Simple Navbar (You can replace this with your main Nav) */}
            <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
                    <Link to="/" className="text-2xl font-black text-blue-600">CourtSync</Link>
                    <button onClick={() => navigate(-1)} className="flex items-center text-sm font-bold text-gray-600 hover:text-blue-600 transition">
                        <ChevronLeft className="w-4 h-4 mr-1" /> Back to Search
                    </button>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">

                {/* Title & Actions */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-6 gap-4">
                    <div>
                        <div className="flex gap-2 mb-3">
                            <span className="bg-gray-100 text-gray-700 text-xs font-bold px-2.5 py-1 rounded-md border">🏀 Basketball</span>
                            <span className="bg-gray-100 text-gray-700 text-xs font-bold px-2.5 py-1 rounded-md border">🏠 Indoor</span>
                            <span className="bg-orange-100 text-orange-700 text-xs font-bold px-2.5 py-1 rounded-md border border-orange-200">Premium Facility</span>
                        </div>
                        <h1 className="text-4xl font-black tracking-tight mb-2">{court.name}</h1>
                        <div className="flex items-center text-gray-600 font-medium text-sm">
                            <MapPin className="w-4 h-4 mr-1.5 text-blue-600" />
                            {court.location} <span className="mx-2 underline cursor-pointer text-gray-900 font-bold">View Map</span>
                        </div>
                    </div>

                    <div className="flex gap-3">
                        <button className="flex items-center px-4 py-2 rounded-lg border border-gray-300 font-bold text-sm hover:bg-gray-50 transition">
                            <Share className="w-4 h-4 mr-2" /> Share
                        </button>
                        <button className="flex items-center px-4 py-2 rounded-lg border border-gray-300 font-bold text-sm hover:bg-gray-50 transition">
                            <Heart className="w-4 h-4 mr-2" /> Save
                        </button>
                    </div>
                </div>

                {/* Image Gallery Grid */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-10 h-[400px]">
                    <div className="md:col-span-3 rounded-l-2xl overflow-hidden relative">
                        <img src={court.images[0]} alt="Main Court" className="w-full h-full object-cover hover:scale-105 transition duration-500" />
                    </div>
                    <div className="hidden md:flex flex-col gap-3">
                        <div className="h-1/2 rounded-tr-2xl overflow-hidden relative">
                            <img src={court.images[1]} alt="Hoop" className="w-full h-full object-cover hover:scale-105 transition duration-500" />
                        </div>
                        <div className="h-1/2 rounded-br-2xl overflow-hidden relative group cursor-pointer">
                            <img src={court.images[2]} alt="Locker Room" className="w-full h-full object-cover group-hover:scale-105 transition duration-500 brightness-75 group-hover:brightness-100" />
                            <div className="absolute inset-0 flex items-center justify-center text-white font-bold bg-black/30 group-hover:bg-transparent transition">
                                View all photos
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Content Split Layout */}
                <div className="flex flex-col lg:flex-row gap-12">

                    {/* Left Column (Details & Availability) */}
                    <div className="lg:w-2/3 space-y-10">

                        {/* About Section */}
                        <section className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm">
                            <h2 className="text-2xl font-black mb-4">About this facility</h2>
                            <p className="text-gray-600 leading-relaxed mb-8">
                                Experience premier indoor basketball at {court.name}. Featuring three full-sized FIBA-regulated courts with shock-absorbent hardwood flooring, state-of-the-art LED lighting, and digital scoreboards. Perfect for team practices, pickup games, or individual training sessions.
                            </p>

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-6 border-t border-gray-100">
                                <div className="flex flex-col items-center text-center">
                                    <Snowflake className="w-6 h-6 text-blue-600 mb-2" />
                                    <span className="text-xs font-bold text-gray-700">Air Conditioned</span>
                                </div>
                                <div className="flex flex-col items-center text-center">
                                    <Car className="w-6 h-6 text-blue-600 mb-2" />
                                    <span className="text-xs font-bold text-gray-700">Free Parking</span>
                                </div>
                                <div className="flex flex-col items-center text-center">
                                    <Lock className="w-6 h-6 text-blue-600 mb-2" />
                                    <span className="text-xs font-bold text-gray-700">Locker Rooms</span>
                                </div>
                                <div className="flex flex-col items-center text-center">
                                    <Droplets className="w-6 h-6 text-blue-600 mb-2" />
                                    <span className="text-xs font-bold text-gray-700">Water Stations</span>
                                </div>
                            </div>
                        </section>

                        {/* Court Availability Selector */}
                        <section className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm">
                            <div className="flex justify-between items-center mb-6">
                                <div>
                                    <h2 className="text-2xl font-black">Court Availability</h2>
                                    <p className="text-sm text-gray-500 font-medium mt-1">Court 1 (Main Floor) • Select a time slot</p>
                                </div>
                                <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="p-2 border rounded-lg font-bold text-sm bg-gray-50" />
                            </div>

                            {/* Mock Grid exactly like reference image */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                {/* Disabled / Booked */}
                                <button disabled className="p-4 rounded-xl border border-gray-200 bg-gray-100 text-gray-400 flex flex-col items-center justify-center opacity-70">
                                    <span className="font-bold">6:00 AM</span>
                                    <span className="text-xs uppercase mt-1">Booked</span>
                                </button>
                                <button disabled className="p-4 rounded-xl border border-gray-200 bg-gray-100 text-gray-400 flex flex-col items-center justify-center opacity-70">
                                    <span className="font-bold">7:00 AM</span>
                                    <span className="text-xs uppercase mt-1">Booked</span>
                                </button>

                                {/* Available */}
                                <button onClick={() => setSelectedTime('8:00 AM')} className={`p-4 rounded-xl border transition flex flex-col items-center justify-center ${selectedTime === '8:00 AM' ? 'border-blue-600 bg-blue-600 text-white shadow-md' : 'border-gray-200 hover:border-blue-300'}`}>
                                    <span className="font-bold">8:00 AM</span>
                                    <span className="text-xs font-bold text-blue-500 mt-1">${court.base_price}/hr</span>
                                </button>
                                <button onClick={() => setSelectedTime('9:00 AM')} className={`p-4 rounded-xl border transition flex flex-col items-center justify-center ${selectedTime === '9:00 AM' ? 'border-blue-600 bg-blue-600 text-white shadow-md' : 'border-gray-200 hover:border-blue-300'}`}>
                                    <span className="font-bold">9:00 AM</span>
                                    <span className="text-xs font-bold text-blue-500 mt-1">${court.base_price}/hr</span>
                                </button>

                                {/* AI Recommended / Premium */}
                                <button onClick={() => setSelectedTime('10:00 AM')} className={`p-4 rounded-xl border transition flex flex-col items-center justify-center relative overflow-hidden ${selectedTime === '10:00 AM' ? 'border-blue-700 bg-blue-700 text-white shadow-lg' : 'border-blue-600 bg-blue-600 text-white hover:bg-blue-700'}`}>
                                    <span className="absolute top-1 right-1 text-[10px]">✨</span>
                                    <span className="font-bold">10:00 AM</span>
                                    <span className="text-xs font-bold text-blue-200 mt-1">${court.base_price}/hr</span>
                                </button>
                            </div>
                        </section>
                    </div>

                    {/* Right Column (Sticky Booking Sidebar) */}
                    <div className="lg:w-1/3">
                        <div className="sticky top-28 bg-white p-6 rounded-2xl shadow-xl border border-gray-200">
                            <h3 className="text-xl font-black mb-6">Booking Summary</h3>

                            <div className="space-y-4 mb-6">
                                <div className="flex justify-between items-start border-b border-gray-100 pb-4">
                                    <div>
                                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Date & Time</p>
                                        <p className="font-bold text-gray-900">{selectedDate || 'Select Date'} • {selectedTime || 'Select Time'}</p>
                                    </div>
                                    <button className="text-xs font-bold text-blue-600">Edit</button>
                                </div>
                                <div className="border-b border-gray-100 pb-4">
                                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Court Details</p>
                                    <p className="font-bold text-gray-900">Court 1 (Main Floor)</p>
                                </div>
                            </div>

                            <div className="bg-gray-50 p-4 rounded-xl space-y-3 mb-6">
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-600">${court.base_price.toFixed(2)} x 1 hour</span>
                                    <span className="font-bold">${court.base_price.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-600">Service Fee</span>
                                    <span className="font-bold">${serviceFee.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between pt-3 border-t border-gray-200">
                                    <span className="font-black text-gray-900">Total</span>
                                    <span className="font-black text-blue-600 text-lg">${total}</span>
                                </div>
                            </div>

                            <button
                                disabled={!selectedDate || !selectedTime}
                                className={`w-full py-4 rounded-xl font-black text-white transition-all flex items-center justify-center gap-2 ${selectedDate && selectedTime ? 'bg-orange-700 hover:bg-orange-800 shadow-lg' : 'bg-gray-300 cursor-not-allowed'}`}
                            >
                                <Lock className="w-4 h-4" /> Secure Checkout
                            </button>
                            <p className="text-xs text-center text-gray-500 mt-4">You won't be charged yet</p>
                        </div>
                    </div>

                </div>
            </main>
        </div>
    );
}

export default CourtDetails;
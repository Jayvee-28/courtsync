import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
    MessageCircle, HelpCircle, Send, ChevronDown, 
    ChevronUp, CheckCircle2, AlertCircle, ArrowLeft,
    Phone, LifeBuoy, X
} from 'lucide-react';
import { apiFetch } from '../lib/api';

export default function CustomerSupport() {
    const navigate = useNavigate();
    
    // UI State
    const [openFaq, setOpenFaq] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [statusMessage, setStatusMessage] = useState('');
    const [statusType, setStatusType] = useState('');
    
    // Support Form State
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        category: 'billing',
        message: ''
    });

    // Mock Live Chat State
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [chatMessages, setChatMessages] = useState([{ sender: 'bot', text: 'Hi! How can we help you today?' }]);
    const [chatInput, setChatInput] = useState('');
    const [isChatResponding, setIsChatResponding] = useState(false);
    const chatMessagesEndRef = useRef(null);

    useEffect(() => {
        chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatMessages, isChatResponding]);

    const faqs = [
        { q: "How do I cancel a booking?", a: "Open My Bookings and use the cancel option when it is available. CourtSync changes the booking status but does not issue refunds automatically. Contact the venue or submit a support ticket about refunds." },
        { q: "How does a public squad lobby work?", a: "Enable Public Match when creating a booking to let other signed-in players join after the host booking is confirmed and marked paid. Any player split is an estimate; payment is arranged directly with the host." },
        { q: "How are GCash or Maya payments handled?", a: "CourtSync records your selected payment method and reference number but does not charge or verify a transfer. Staff must verify the payment; the booking stays unpaid until an admin marks it received." },
        { q: "What happens if a court is unplayable?", a: "Submit a support ticket using the form below or call 09924680736 for an urgent court issue. The team will review it; refunds are not automatic." }
    ];

    // Your actual backend fetch logic
    const handleTicketSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setStatusMessage('');
        
        try {
            const response = await apiFetch('submit_ticket', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...formData,
                })
            });

            const data = await response.json();

            if (data.status === 'success') {
                setStatusMessage('Support ticket submitted successfully! Our team will review it shortly.');
                setStatusType('success');
                setFormData({ name: '', email: '', category: 'billing', message: '' });
            } else {
                setStatusMessage(data.message || 'Error submitting ticket.');
                setStatusType('error');
            }
        } catch (error) {
            console.error('Fetch error:', error);
            setStatusMessage('Server error. Please try again later.');
            setStatusType('error');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleChatSubmit = async (e) => {
        e.preventDefault();
        const message = chatInput.trim();
        if (!message || isChatResponding) return;
        
        setChatMessages(prev => [...prev, { sender: 'user', text: message }]);
        setChatInput('');
        setIsChatResponding(true);
        try {
            const response = await apiFetch('chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message })
            });
            const data = await response.json();
            if (!response.ok || data.status !== 'success' || typeof data.reply !== 'string') {
                throw new Error(data.message || 'The assistant could not answer right now.');
            }
            setChatMessages(prev => [...prev, { sender: 'bot', text: data.reply }]);
        } catch (error) {
            console.error('Chat request failed:', error);
            setChatMessages(prev => [...prev, { sender: 'bot', text: 'I could not reach the CourtSync assistant just now. Please try again, or submit a support ticket on this page.' }]);
        } finally {
            setIsChatResponding(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-24 relative">
            
            {/* Minimal Navigation */}
            <nav className="bg-white border-b border-slate-200 sticky top-0 z-40">
                <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
                    <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-500 hover:text-blue-600 transition font-bold">
                        <ArrowLeft className="w-5 h-5" /> Back
                    </button>
                    <span className="text-xl font-black tracking-tight text-blue-600 flex items-center gap-2">
                        <LifeBuoy className="w-6 h-6" /> Support Hub
                    </span>
                    <div className="w-20"></div>
                </div>
            </nav>

            {/* Hero Section */}
            <div className="bg-blue-600 text-white py-16 px-6">
                <div className="max-w-4xl mx-auto text-center space-y-4">
                    <h1 className="text-4xl md:text-5xl font-black tracking-tight">How can we help you?</h1>
                    <p className="text-blue-200 text-lg font-medium max-w-2xl mx-auto">
                        Search our FAQ or send a message to the CourtSync team.
                    </p>
                </div>
            </div>

            <main className="max-w-6xl mx-auto px-6 -mt-8">
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
                    
                    {/* LEFT COLUMN: FAQs & Contact Info */}
                    <div className="lg:col-span-3 space-y-8">
                        
                        {/* Quick Contact Cards */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-start gap-4">
                                <div className="p-3 bg-blue-50 text-blue-600 rounded-xl"><MessageCircle className="w-6 h-6" /></div>
                                <div>
                                    <h3 className="font-black text-lg mb-1">CourtSync Assistant</h3>
                                    <p className="text-slate-500 text-sm font-medium mb-3">Answers questions about courts, bookings, payments, and support.</p>
                                    <button onClick={() => setIsChatOpen(true)} className="text-blue-600 font-bold text-sm hover:underline">Start a conversation</button>
                                </div>
                            </div>
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-start gap-4">
                                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl"><Phone className="w-6 h-6" /></div>
                                <div>
                                    <h3 className="font-black text-lg mb-1">Call Us</h3>
                                    <p className="text-slate-500 text-sm font-medium mb-3">Urgent court issues only</p>
                                    <p className="font-black text-slate-800">09924680736</p>
                                </div>
                            </div>
                        </div>

                        {/* Interactive FAQ Accordion */}
                        <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-200">
                            <h2 className="text-2xl font-black mb-6 flex items-center gap-2">
                                <HelpCircle className="w-6 h-6 text-blue-600" /> Frequently Asked Questions
                            </h2>
                            <div className="space-y-4">
                                {faqs.map((faq, index) => (
                                    <div key={index} className={`border rounded-2xl overflow-hidden transition-colors ${openFaq === index ? 'border-blue-500 bg-blue-50/30' : 'border-slate-200 hover:border-blue-300'}`}>
                                        <button 
                                            onClick={() => setOpenFaq(openFaq === index ? null : index)}
                                            className="w-full flex justify-between items-center p-5 text-left font-bold text-slate-800 focus:outline-none"
                                        >
                                            <span>{faq.q}</span>
                                            {openFaq === index ? <ChevronUp className="w-5 h-5 text-blue-600 shrink-0" /> : <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />}
                                        </button>
                                        {openFaq === index && (
                                            <div className="px-5 pb-5 text-slate-600 font-medium leading-relaxed animate-in slide-in-from-top-2 duration-200">
                                                {faq.a}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* RIGHT COLUMN: Submit a Ticket Form */}
                    <div className="lg:col-span-2 relative">
                        <div className="bg-white rounded-3xl p-8 shadow-xl border border-slate-200 sticky top-24">
                            <h2 className="text-2xl font-black mb-6">Submit a Ticket</h2>

                            {statusMessage && (
                                <div className={`p-4 mb-6 rounded-xl font-bold text-sm flex items-start gap-3 animate-in fade-in ${statusType === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                                    {statusType === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" /> : <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />}
                                    <p>{statusMessage}</p>
                                </div>
                            )}

                            <form onSubmit={handleTicketSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Your Name</label>
                                    <input 
                                        type="text" required
                                        value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})}
                                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition font-medium"
                                        placeholder="John Doe"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Email Address</label>
                                    <input 
                                        type="email" required
                                        value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})}
                                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition font-medium"
                                        placeholder="john@example.com"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Issue Category</label>
                                    <select 
                                        required value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})}
                                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition font-medium text-slate-700"
                                    >
                                        <option value="billing">Billing & Refunds</option>
                                        <option value="maintenance">Court Maintenance</option>
                                        <option value="bug">App Bug / Glitch</option>
                                        <option value="other">Other / General</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Details</label>
                                    <textarea 
                                        required rows="4"
                                        value={formData.message} onChange={(e) => setFormData({...formData, message: e.target.value})}
                                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition font-medium resize-none"
                                        placeholder="Please describe your issue..."
                                    ></textarea>
                                </div>

                                <button 
                                    type="submit" disabled={isSubmitting}
                                    className={`w-full font-black py-4 rounded-xl shadow-lg transition-all mt-2 flex justify-center items-center gap-2 ${isSubmitting ? 'bg-blue-400 text-white cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-700 hover:-translate-y-0.5'}`}
                                >
                                    {isSubmitting ? 'Sending...' : <><Send className="w-5 h-5" /> Send Message</>}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </main>

            {/* CourtSync support assistant */}
            <div className="fixed bottom-6 right-6 z-50">
                {isChatOpen ? (
                    <div className="w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col h-[28rem] overflow-hidden animate-in slide-in-from-bottom-4 duration-300">
                        <div className="bg-blue-600 text-white p-4 flex justify-between items-center shadow-md z-10">
                            <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                                <span className="font-bold">CourtSync Assistant</span>
                            </div>
                            <button onClick={() => setIsChatOpen(false)} className="text-blue-200 hover:text-white transition bg-blue-700/50 p-1.5 rounded-lg"><X className="w-5 h-5"/></button>
                        </div>
                        
                        <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-slate-50 flex flex-col">
                            {chatMessages.map((msg, idx) => (
                                <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`p-3 max-w-[85%] whitespace-pre-line rounded-2xl text-sm font-medium shadow-sm ${msg.sender === 'user' ? 'bg-blue-600 text-white rounded-tr-sm' : 'bg-white border border-slate-200 text-slate-700 rounded-tl-sm'}`}>
                                        {msg.text}
                                    </div>
                                </div>
                            ))}
                            {isChatResponding && (
                                <div className="self-start rounded-2xl rounded-tl-sm border border-slate-200 bg-white p-3 text-sm text-slate-500 shadow-sm" aria-live="polite">
                                    Checking CourtSync information...
                                </div>
                            )}
                            <div ref={chatMessagesEndRef} />
                        </div>

                        <form onSubmit={handleChatSubmit} className="p-4 border-t border-slate-200 bg-white flex gap-2">
                            <input 
                                type="text" 
                                maxLength={500}
                                disabled={isChatResponding}
                                className="flex-1 border border-slate-200 bg-slate-50 rounded-xl p-3 text-sm focus:outline-none focus:border-blue-500 transition font-medium"
                                placeholder="Type a message..."
                                value={chatInput}
                                onChange={(e) => setChatInput(e.target.value)}
                            />
                            <button type="submit" disabled={isChatResponding || !chatInput.trim()} aria-label="Send message" className="bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-xl transition shadow-md flex items-center justify-center disabled:cursor-not-allowed disabled:opacity-60">
                                <Send className="w-4 h-4 ml-0.5" />
                            </button>
                        </form>
                    </div>
                ) : (
                    <button 
                        onClick={() => setIsChatOpen(true)}
                        className="bg-blue-600 text-white p-4 rounded-full shadow-2xl shadow-blue-600/40 hover:bg-blue-700 transition-transform hover:scale-110 flex items-center justify-center"
                    >
                        <MessageCircle className="w-7 h-7" />
                    </button>
                )}
            </div>
        </div>
    );
}
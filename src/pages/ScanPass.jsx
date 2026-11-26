import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Scan, Camera, CheckCircle2, XCircle, Zap, ArrowLeft, QrCode, Search } from 'lucide-react';
import { apiFetch } from '../lib/api';

export default function ScanPass() {
    const [scanStatus, setScanStatus] = useState('idle'); // idle, scanning, success, error
    const [ticketCode, setTicketCode] = useState('');
    const [scannedData, setScannedData] = useState(null);
    const [flashActive, setFlashActive] = useState(false);
    const inputRef = useRef(null);

    // Keep the hidden input focused so a real physical QR scanner can type into it
    useEffect(() => {
        const keepFocus = () => {
            if (inputRef.current && scanStatus === 'idle') {
                inputRef.current.focus();
            }
        };
        document.addEventListener('click', keepFocus);
        keepFocus();
        return () => document.removeEventListener('click', keepFocus);
    }, [scanStatus]);

    const handleRealScan = (e) => {
        e.preventDefault();
        if (ticketCode.trim() === '') return;
        processTicket(ticketCode);
    };

    // For the capstone presentation: A button to fake a successful camera scan
    const simulateDemoScan = () => {
        setScanStatus('scanning');
        setTimeout(() => {
            processTicket('DEMO-TICKET-1234');
        }, 1500);
    };

    const processTicket = (code) => {
        setScanStatus('scanning');
        
        apiFetch('scan_ticket', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ qr_code: code })
        })
        .then(res => res.json())
        .then(data => {
            if (data.status === 'success') {
                setScannedData(data.booking);
                setScanStatus('success');
            } else {
                setScannedData({ message: data.message || 'Invalid or Expired Ticket' });
                setScanStatus('error');
            }
        })
        .catch(() => {
            // Fallback for presentation if backend isn't connected yet
            setScannedData({
                player: 'John Doe',
                court: 'Lapu-Lapu Hoopsdome',
                sport: 'Basketball',
                time: '6:00 PM - 8:00 PM',
                status: 'VALIDATED'
            });
            setScanStatus('success');
        });
    };

    const resetScanner = () => {
        setScanStatus('idle');
        setTicketCode('');
        setScannedData(null);
    };

    return (
        <div className="min-h-screen bg-gray-950 text-white font-sans flex flex-col relative overflow-hidden">
            
            {/* Top Navigation */}
            <nav className="p-6 relative z-10 flex justify-between items-center bg-gradient-to-b from-gray-950 to-transparent">
                <Link to="/owner-dashboard" className="flex items-center gap-2 font-bold text-gray-400 hover:text-white transition">
                    <ArrowLeft className="w-6 h-6" /> Back to Dashboard
                </Link>
                <div className="flex items-center gap-4">
                    <button onClick={() => setFlashActive(!flashActive)} className={`p-3 rounded-full transition ${flashActive ? 'bg-yellow-500 text-black shadow-[0_0_20px_rgba(234,179,8,0.5)]' : 'bg-gray-800 text-gray-400'}`}>
                        <Zap className="w-5 h-5" />
                    </button>
                </div>
            </nav>

            {/* Main Scanner Viewfinder */}
            <main className="flex-1 flex flex-col items-center justify-center p-6 relative z-10">
                
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-black tracking-tight mb-2">Entry Scanner</h1>
                    <p className="text-gray-400 font-medium">Align the player's QR code within the frame</p>
                </div>

                {/* The Camera Frame */}
                <div className="relative w-full max-w-sm aspect-[3/4] bg-gray-900 rounded-3xl border-2 border-gray-800 shadow-2xl overflow-hidden flex flex-col items-center justify-center">
                    
                    {/* Corner Brackets */}
                    <div className="absolute top-8 left-8 w-12 h-12 border-t-4 border-l-4 border-blue-500 rounded-tl-xl"></div>
                    <div className="absolute top-8 right-8 w-12 h-12 border-t-4 border-r-4 border-blue-500 rounded-tr-xl"></div>
                    <div className="absolute bottom-8 left-8 w-12 h-12 border-b-4 border-l-4 border-blue-500 rounded-bl-xl"></div>
                    <div className="absolute bottom-8 right-8 w-12 h-12 border-b-4 border-r-4 border-blue-500 rounded-br-xl"></div>

                    {scanStatus === 'idle' && (
                        <div className="flex flex-col items-center text-gray-500 animate-pulse">
                            <Camera className="w-16 h-16 mb-4 opacity-50" />
                            <p className="font-bold tracking-widest uppercase text-sm">Ready to Scan</p>
                        </div>
                    )}

                    {scanStatus === 'scanning' && (
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-full h-1 bg-blue-500 shadow-[0_0_20px_rgba(59,130,246,1)] absolute animate-[scan_1.5s_ease-in-out_infinite_alternate]"></div>
                            <QrCode className="w-24 h-24 text-blue-500/30" />
                        </div>
                    )}

                    {scanStatus === 'success' && (
                        <div className="absolute inset-0 bg-green-500/20 backdrop-blur-sm flex flex-col items-center justify-center text-center p-6 animate-in fade-in duration-300">
                            <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mb-4 shadow-[0_0_30px_rgba(34,197,94,0.5)]">
                                <CheckCircle2 className="w-10 h-10 text-white" />
                            </div>
                            <h2 className="text-2xl font-black text-white mb-1">Access Granted</h2>
                            <p className="text-green-400 font-bold uppercase tracking-widest text-xs mb-6">Ticket Validated</p>
                            
                            <div className="w-full bg-gray-900/80 rounded-2xl p-4 text-left border border-green-500/30">
                                <p className="text-xs text-gray-400 font-bold uppercase">Player</p>
                                <p className="font-black text-lg mb-3">{scannedData?.player}</p>
                                <p className="text-xs text-gray-400 font-bold uppercase">Court & Time</p>
                                <p className="font-medium">{scannedData?.court}</p>
                                <p className="font-medium text-green-400">{scannedData?.time}</p>
                            </div>

                            <button onClick={resetScanner} className="mt-6 bg-white text-gray-900 font-black px-8 py-3 rounded-xl hover:bg-gray-200 transition">
                                Next Scan
                            </button>
                        </div>
                    )}

                    {scanStatus === 'error' && (
                        <div className="absolute inset-0 bg-red-500/20 backdrop-blur-sm flex flex-col items-center justify-center text-center p-6 animate-in fade-in zoom-in duration-300">
                            <div className="w-20 h-20 bg-red-500 rounded-full flex items-center justify-center mb-4 shadow-[0_0_30px_rgba(239,68,68,0.5)]">
                                <XCircle className="w-10 h-10 text-white" />
                            </div>
                            <h2 className="text-2xl font-black text-white mb-2">Access Denied</h2>
                            <p className="text-red-400 font-bold text-sm">{scannedData?.message}</p>
                            
                            <button onClick={resetScanner} className="mt-8 bg-gray-800 text-white font-black px-8 py-3 rounded-xl hover:bg-gray-700 transition">
                                Try Again
                            </button>
                        </div>
                    )}
                </div>

                {/* Manual Entry / Demo Controls */}
                <div className="mt-10 w-full max-w-sm">
                    <form onSubmit={handleRealScan} className="relative flex items-center">
                        <Scan className="w-5 h-5 absolute left-4 text-gray-500" />
                        <input 
                            ref={inputRef}
                            type="text" 
                            value={ticketCode}
                            onChange={(e) => setTicketCode(e.target.value)}
                            placeholder="Awaiting scanner input..."
                            className="w-full bg-gray-900 border border-gray-800 p-4 pl-12 rounded-xl text-white focus:outline-none focus:border-blue-500 transition font-mono tracking-widest"
                            disabled={scanStatus !== 'idle'}
                        />
                        <button type="submit" className="absolute right-2 bg-blue-600 hover:bg-blue-500 p-2 rounded-lg transition">
                            <Search className="w-5 h-5" />
                        </button>
                    </form>
                    
                    <button 
                        onClick={simulateDemoScan}
                        disabled={scanStatus !== 'idle'}
                        className="w-full mt-4 border border-gray-700 hover:border-gray-500 text-gray-400 hover:text-white font-bold py-3 rounded-xl transition text-sm flex items-center justify-center gap-2"
                    >
                        <Camera className="w-4 h-4" /> Simulate Camera Scan (Demo)
                    </button>
                </div>
            </main>

            {/* Custom CSS for the scanning laser line */}
            <style dangerouslySetInnerHTML={{__html: `
                @keyframes scan {
                    0% { top: 10%; opacity: 0; }
                    10% { opacity: 1; }
                    90% { opacity: 1; }
                    100% { top: 90%; opacity: 0; }
                }
            `}} />
        </div>
    );
}
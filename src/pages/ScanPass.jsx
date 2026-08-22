import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { ArrowLeft, CheckCircle2, AlertTriangle, XCircle, Camera, RefreshCw } from 'lucide-react';

function ScanPass() {
    const [scanResult, setScanResult] = useState(null);
    const [scanStatus, setScanStatus] = useState(null); // 'success', 'warning', 'error'
    const [scannedDetails, setScannedDetails] = useState(null);
    const [isScanning, setIsScanning] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const loggedInUser = localStorage.getItem('courtsync_user');
        if (!loggedInUser) {
            navigate('/login');
            return;
        }

        // Initialize the HTML5 QR Scanner targeting a div with ID 'reader'
        const scanner = new Html5QrcodeScanner('reader', {
            fps: 10,
            qrbox: { width: 250, height: 250 }
        }, false);

        scanner.render(onScanSuccess, onScanError);

        function onScanSuccess(decodedText) {
            // Stop scanning temporarily to process result
            scanner.clear();
            setIsScanning(false);
            verifyTicketWithBackend(decodedText);
        }

        function onScanError(errorMessage) {
            // Ignore continuous minor scanning frames errors
        }

        return () => {
            scanner.clear().catch(error => console.error("Failed to clear scanner", error));
        };
    }, []);

    const verifyTicketWithBackend = (qrCodeString) => {
        fetch('http://localhost/courtsync/api/scan_ticket.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ qr_code: qrCodeString })
        })
        .then(res => res.json())
        .then(data => {
            setScanStatus(data.status);
            setScanResult(data.message);
            if (data.booking) {
                setScannedDetails(data.booking);
            }
        })
        .catch(err => {
            console.error(err);
            setScanStatus('error');
            setScanResult('Network error connecting to verification server.');
        });
    };

    const resetScanner = () => {
        window.location.reload();
    };

    return (
        <div className="min-h-screen bg-gray-900 text-gray-100 font-sans pb-20">
            
            {/* Top Bar */}
            <nav className="bg-gray-800/80 border-b border-gray-700 backdrop-blur-md sticky top-0 z-50">
                <div className="container mx-auto px-6 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <Link to="/admin" className="text-gray-400 hover:text-white transition">
                            <ArrowLeft className="w-6 h-6" />
                        </Link>
                        <h1 className="text-xl font-black tracking-tight text-yellow-400">Front Desk Gate Scanner</h1>
                    </div>
                </div>
            </nav>

            <main className="container mx-auto mt-8 px-6 max-w-xl text-center">
                <div className="mb-6">
                    <h2 className="text-3xl font-black mb-2">Scan Player Gate Pass</h2>
                    <p className="text-gray-400 text-sm">Point your webcam or phone camera at the customer's digital E-Ticket QR code.</p>
                </div>

                {isScanning ? (
                    <div className="bg-white p-4 rounded-3xl shadow-2xl border border-gray-700 overflow-hidden inline-block w-full">
                        <div id="reader" className="w-full rounded-2xl overflow-hidden"></div>
                    </div>
                ) : (
                    <div className={`p-8 rounded-3xl shadow-2xl border-2 flex flex-col items-center animate-fade-in ${
                        scanStatus === 'success' ? 'bg-green-900/30 border-green-500 text-green-200' :
                        scanStatus === 'warning' ? 'bg-yellow-900/30 border-yellow-500 text-yellow-200' :
                        'bg-red-900/30 border-red-500 text-red-200'
                    }`}>
                        {scanStatus === 'success' ? <CheckCircle2 className="w-16 h-16 text-green-400 mb-4" /> :
                         scanStatus === 'warning' ? <AlertTriangle className="w-16 h-16 text-yellow-400 mb-4" /> :
                         <XCircle className="w-16 h-16 text-red-400 mb-4" />}

                        <h3 className="text-2xl font-black mb-2">{scanResult}</h3>

                        {scannedDetails && (
                            <div className="w-full bg-gray-900/80 p-6 rounded-2xl text-left mt-4 space-y-2 border border-gray-700 text-sm">
                                <p><span className="text-gray-400 font-bold">Player:</span> {scannedDetails.player_name}</p>
                                <p><span className="text-gray-400 font-bold">Facility:</span> {scannedDetails.court_name}</p>
                                <p><span className="text-gray-400 font-bold">Date:</span> {scannedDetails.date}</p>
                                <p><span className="text-gray-400 font-bold">Time:</span> {scannedDetails.start_time.slice(0, 5)} - {scannedDetails.end_time.slice(0, 5)}</p>
                            </div>
                        )}

                        <button 
                            onClick={resetScanner}
                            className="mt-8 bg-white text-gray-900 hover:bg-gray-100 font-black px-8 py-3.5 rounded-xl shadow-lg transition flex items-center gap-2"
                        >
                            <RefreshCw className="w-5 h-5" /> Scan Next Ticket
                        </button>
                    </div>
                )}
            </main>
        </div>
    );
}

export default ScanPass;
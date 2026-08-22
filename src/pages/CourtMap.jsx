import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

function CourtMap() {
    const mapContainer = useRef(null);
    const map = useRef(null);
    const [courts, setCourts] = useState([]);

    // PASTE YOUR MAPBOX TOKEN HERE
    const MAPBOX_TOKEN = 'pk.YOUR_COPIED_TOKEN_HERE';

    useEffect(() => {
        if (!MAPBOX_TOKEN || MAPBOX_TOKEN.includes('YOUR_COPIED_TOKEN_HERE')) {
            console.warn('Mapbox Token is missing.');
        }

        mapboxgl.accessToken = MAPBOX_TOKEN;

        // Initialize Map
        if (!map.current && mapContainer.current) {
            map.current = new mapboxgl.Map({
                container: mapContainer.current,
                style: 'mapbox://styles/mapbox/streets-v12',
                center: [123.9593, 10.3157], // [Longitude, Latitude] for Lapu-Lapu
                zoom: 13
            });

            map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');
        }

        // Fetch courts and attach markers
        fetch('http://localhost/courtsync/api/get_courts.php')
            .then(res => res.json())
            .then(data => {
                setCourts(data);
                
                data.forEach(court => {
                    const lat = court.latitude ? parseFloat(court.latitude) : 10.3157 + (Math.random() - 0.5) * 0.05;
                    const lng = court.longitude ? parseFloat(court.longitude) : 123.9593 + (Math.random() - 0.5) * 0.05;

                    // Custom popup card for each court
                    const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
                        <div style="text-align: center; padding: 4px; font-family: sans-serif;">
                            <h3 style="font-weight: 900; font-size: 16px; margin: 0 0 4px 0; color: #111827;">${court.name}</h3>
                            <p style="font-size: 12px; color: #6b7280; margin: 0 0 8px 0;">${court.location}</p>
                            <p style="font-weight: 800; color: #2563eb; margin: 0 0 10px 0; font-size: 14px;">₱${parseFloat(court.base_price).toFixed(2)} / hr</p>
                            <a href="/" style="display: block; background: #1d4ed8; color: white; font-weight: 700; padding: 6px 12px; border-radius: 6px; text-decoration: none; font-size: 13px;">Go to Bookings</a>
                        </div>
                    `);

                    // Add blue pin marker to the map
                    new mapboxgl.Marker({ color: '#2563eb' })
                        .setLngLat([lng, lat])
                        .setPopup(popup)
                        .addTo(map.current);
                });
            })
            .catch(err => console.error('Error fetching courts:', err));

        return () => {
            if (map.current) {
                map.current.remove();
                map.current = null;
            }
        };
    }, []);

    return (
        <div className="h-screen w-full flex flex-col bg-gray-100">
            <nav className="bg-blue-700 text-white p-4 shadow-md z-10 relative">
                <div className="container mx-auto flex justify-between items-center">
                    <h1 className="text-2xl font-bold tracking-wider">CourtSync Map</h1>
                    <Link to="/" className="font-medium hover:text-blue-200">Back to Home</Link>
                </div>
            </nav>

            <main className="flex-grow relative w-full h-full">
                <div ref={mapContainer} className="w-full h-full absolute inset-0" />
            </main>
        </div>
    );
}

export default CourtMap;
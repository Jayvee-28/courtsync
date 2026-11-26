import { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp } from 'lucide-react';

// Mock data: Later, you will fetch this from PHP
const initialTrafficData = [
  { time: '6 AM', traffic: 15 },
  { time: '9 AM', traffic: 45 },
  { time: '12 PM', traffic: 80 },
  { time: '3 PM', traffic: 65 },
  { time: '6 PM', traffic: 100 }, // Peak surge
  { time: '9 PM', traffic: 75 },
  { time: '11 PM', traffic: 30 },
];

export default function OptimalBookingTimes() {
    const [chartData, setChartData] = useState(initialTrafficData);

    // REAL-TIME SIMULATION: In production, replace this with a fetch to get_traffic.php
    useEffect(() => {
        const interval = setInterval(() => {
            // Simulates real-time data fluctuations every 5 seconds for the animation
            setChartData(prevData => prevData.map(d => ({
                ...d,
                traffic: Math.max(10, Math.min(100, d.traffic + (Math.random() * 10 - 5)))
            })));
        }, 5000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="bg-white border border-slate-100 rounded-2xl shadow-sm p-6 flex flex-col md:flex-row gap-8 mb-8">
            
            {/* THE ANIMATED CHART AREA */}
            <div className="flex-1 h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                            <linearGradient id="colorTraffic" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b', fontWeight: 700 }} dy={10} />
                        <YAxis hide domain={[0, 120]} />
                        <Tooltip 
                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                            labelStyle={{ fontWeight: 'bold', color: '#0f172a' }}
                        />
                        <Area 
                            type="monotone" 
                            dataKey="traffic" 
                            stroke="#f97316" 
                            strokeWidth={3}
                            fillOpacity={1} 
                            fill="url(#colorTraffic)" 
                            isAnimationActive={true}
                            animationDuration={1500}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>

            {/* THE SMART RECOMMENDATION CARD */}
            <div className="w-full md:w-[300px] bg-slate-50 border border-slate-100 rounded-xl p-5 shrink-0 h-fit">
                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mb-4">
                    <TrendingUp className="w-4 h-4" />
                </div>
                <h4 className="font-black text-slate-900 mb-2">Smart Recommendation</h4>
                <p className="text-sm text-slate-600 mb-5 leading-relaxed">
                    Avoid the 6 PM surge pricing. Book between <span className="font-bold text-emerald-600">6 AM - 11 AM</span> to secure the base rate and guarantee locker availability.
                </p>
                <button className="w-full bg-[#0f172a] hover:bg-slate-800 text-white font-bold py-3 rounded-lg text-sm transition shadow-md">
                    Find Morning Slots
                </button>
            </div>
            
        </div>
    );
}
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowLeft, Mail, Globe, Users, Trophy,
    RefreshCw, Code2, Zap, FileCode2, Database
} from 'lucide-react';
import { apiFetch } from '../lib/api';

export default function About() {
    const navigate = useNavigate();
    const [stats, setStats] = useState({ facilities: 0, matches: 0, sync: 100 });

    useEffect(() => {
        apiFetch('get_stats')
            .then(res => res.json())
            .then(data => {
                if (data.status === 'success') {
                    setStats({
                        facilities: data.facilities,
                        matches: data.matches,
                        sync: data.sync
                    });
                }
            })
            .catch(err => console.error('Error fetching stats:', err));
    }, []);

    return (
        <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans relative overflow-hidden">
            {/* Subtle Grid Background */}
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-30 pointer-events-none"></div>

            {/* Navigation */}
            <nav className="relative z-10 px-8 py-6 max-w-6xl mx-auto">
                <button
                    onClick={() => navigate('/owner-dashboard')}
                    className="flex items-center gap-2 font-bold text-slate-500 hover:text-blue-600 transition bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-200"
                >
                    <ArrowLeft className="w-5 h-5" /> Back to Dashboard
                </button>
            </nav>

            <div className="relative z-10 max-w-5xl mx-auto px-6 pb-24 space-y-16">
                {/* Header Section */}
                <div className="text-center space-y-6 mt-8">
                    <h1 className="text-5xl font-black text-slate-900 tracking-tight leading-tight">
                        Bridging the Gap Between <br /> Athletes and Facilities
                    </h1>
                    <p className="text-lg text-slate-600 max-w-3xl mx-auto font-medium leading-relaxed">
                        CourtSync was built to eliminate the friction of manual court reservations. We provide
                        a unified platform with real-time availability, seamless matchmaking, and powerful
                        facility management tools.
                    </p>
                </div>

                {/* Glassmorphism Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="bg-white p-8 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-blue-50 flex flex-col items-center text-center transform hover:-translate-y-1 transition duration-300">
                        <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center text-white mb-6 shadow-lg shadow-blue-500/30">
                            <Users className="w-7 h-7" />
                        </div>
                        <div className="text-5xl font-black text-blue-600 mb-2 tracking-tight">{stats.facilities}+</div>
                        <div className="text-slate-600 font-bold uppercase tracking-wider text-sm">Partner Facilities</div>
                    </div>

                    <div className="bg-white p-8 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-blue-50 flex flex-col items-center text-center transform hover:-translate-y-1 transition duration-300">
                        <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white mb-6 shadow-lg shadow-indigo-500/30">
                            <Trophy className="w-7 h-7" />
                        </div>
                        <div className="text-5xl font-black text-blue-600 mb-2 tracking-tight">{stats.matches}+</div>
                        <div className="text-slate-600 font-bold uppercase tracking-wider text-sm">Matches Played</div>
                    </div>

                    <div className="bg-white p-8 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-blue-50 flex flex-col items-center text-center transform hover:-translate-y-1 transition duration-300">
                        <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center text-white mb-6 shadow-lg shadow-purple-500/30">
                            <RefreshCw className="w-7 h-7" />
                        </div>
                        <div className="text-5xl font-black text-blue-600 mb-2 tracking-tight">{stats.sync}%</div>
                        <div className="text-slate-600 font-bold uppercase tracking-wider text-sm">Real-time Sync</div>
                    </div>
                </div>

                {/* Dark Mode Developer Profile Card */}
                <div className="bg-[#0f172a] rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col md:flex-row relative border border-slate-800">
                    {/* Left Panel: Profile Image */}
                    <div className="md:w-5/12 bg-gradient-to-b from-[#1e293b] to-[#0f172a] p-12 flex flex-col items-center justify-center relative border-r border-slate-800/50">
                        <div className="absolute top-6 right-6 bg-slate-800/80 backdrop-blur text-slate-300 text-xs font-bold px-4 py-1.5 rounded-full border border-slate-600">
                            Creator
                        </div>

                        <div className="relative mb-8 group">
                            <div className="absolute inset-0 bg-blue-500 rounded-full blur-2xl opacity-20 group-hover:opacity-40 transition duration-500"></div>
                            <div className="w-48 h-48 rounded-full border-4 border-slate-700/50 p-1.5 relative z-10 bg-[#0f172a]">
                                <img
                                    src="/image_cbd77e.png"
                                    alt="Jayvee S. Latonio"
                                    className="w-full h-full rounded-full object-cover"
                                />
                            </div>
                            <div className="absolute bottom-2 right-2 bg-white p-2.5 rounded-full z-20 shadow-lg border-4 border-[#0f172a]">
                                <Globe className="w-6 h-6 text-slate-800" />
                            </div>
                        </div>

                        <h3 className="text-3xl font-black text-white text-center tracking-tight mb-2">Jayvee S. Latonio</h3>
                        <p className="text-blue-400 font-bold text-sm uppercase tracking-widest">Lead Developer & Designer</p>
                    </div>

                    {/* Right Panel: Details & Tech Stack */}
                    <div className="md:w-7/12 p-10 md:p-14 flex flex-col justify-center relative">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl -mr-32 -mt-32"></div>

                        <h4 className="text-3xl font-black text-white mb-5 relative z-10">The Architecture Behind CourtSync</h4>
                        <p className="text-slate-300 mb-8 leading-relaxed font-medium relative z-10">
                            CourtSync is a full-stack portfolio project engineered to handle management and secure
                            transactions. The frontend is utilizing Tailwind CSS for a highly responsive, modern UI.
                            The backend relies on a custom PHP API database to handle real-time occupancy checks,
                            role-based dashboards, and secure user authentication.
                        </p>

                        <div className="flex flex-wrap gap-3 mb-10 relative z-10">
                            <span className="flex items-center gap-1.5 bg-teal-500/10 text-teal-400 border border-teal-500/20 px-4 py-2 rounded-xl text-sm font-bold">
                                <Code2 className="w-4 h-4" /> React
                            </span>
                            <span className="flex items-center gap-1.5 bg-purple-500/10 text-purple-400 border border-purple-500/20 px-4 py-2 rounded-xl text-sm font-bold">
                                <Zap className="w-4 h-4" /> Vite
                            </span>
                            <span className="flex items-center gap-1.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-4 py-2 rounded-xl text-sm font-bold">
                                <FileCode2 className="w-4 h-4" /> PHP
                            </span>
                            <span className="flex items-center gap-1.5 bg-orange-500/10 text-orange-400 border border-orange-500/20 px-4 py-2 rounded-xl text-sm font-bold">
                                <Database className="w-4 h-4" /> MySQL
                            </span>
                        </div>

                        <div className="flex flex-wrap gap-4 relative z-10">
                            <a href="https://github.com/Jayvee-28" target="_blank" rel="noreferrer" className="flex items-center gap-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-600 text-white px-8 py-3.5 rounded-xl font-bold transition-all">
                                View GitHub
                                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                                    <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.298 24 12c0-6.627-5.373-12-12-12z" />
                                </svg>
                            </a>
                            <button className="flex items-center gap-3 bg-blue-600 hover:bg-blue-500 text-white px-8 py-3.5 rounded-xl font-bold transition-all shadow-lg shadow-blue-900/30">
                                Contact Me <Mail className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
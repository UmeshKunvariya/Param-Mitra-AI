import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiTarget, FiCamera, FiTrendingUp, FiAward, FiRefreshCw, FiChevronRight } from 'react-icons/fi';

const API_BASE = 'http://localhost:8000/api/rage';

export default function RageMode() {
    const navigate = useNavigate();
    const [status, setStatus] = useState(null);
    const [taskName, setTaskName] = useState('');
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchStatus();
    }, []);

    const fetchStatus = async () => {
        try {
            const res = await fetch(`${API_BASE}/status`);
            const data = await res.json();
            setStatus(data);
        } catch (err) {
            console.error('Failed to fetch status:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateTask = async (e) => {
        e.preventDefault();
        if (!taskName.trim()) return;
        setError('');
        try {
            const res = await fetch(`${API_BASE}/task`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ task_name: taskName }),
            });
            const data = await res.json();
            if (res.ok) {
                fetchStatus();
            } else {
                setError(data.detail || 'Failed to create task');
            }
        } catch (err) {
            setError('Connection error');
        }
    };

    const handleRestartTask = async () => {
        if (!window.confirm("Are you sure you want to change your mission for today?")) return;
        try {
            const res = await fetch(`${API_BASE}/task`, { method: 'DELETE' });
            if (res.ok) {
                setTaskName('');
                fetchStatus();
            }
        } catch (err) {
            console.error('Failed to restart task');
        }
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setUploading(true);
        setError('');
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await fetch(`${API_BASE}/upload`, {
                method: 'POST',
                body: formData,
            });
            const data = await res.json();
            if (res.ok) {
                fetchStatus();
            } else {
                setError(data.detail || 'Upload failed');
            }
        } catch (err) {
            setError('Connection error during upload');
        } finally {
            setUploading(false);
        }
    };

    if (loading) return (
        <div className="h-screen w-full flex flex-col items-center justify-center bg-[#F8F9FE] text-primary overflow-hidden">
            <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
                className="text-4xl mb-4"
            >
                🔥
            </motion.div>
            <div className="font-black tracking-widest uppercase text-xs">Synchronizing Rage...</div>
        </div>
    );

    const currentStreak = status?.streak || 0;
    const currentLevel = Math.floor(currentStreak / 7) + 1;
    const daysUntilNextLevel = 7 - (currentStreak % 7);
    const levelProgress = ((currentStreak % 7) / 7) * 100;

    const levelTitles = ["Initiate", "Relentless", "Unstoppable", "Apex Predator", "Legendary", "Godlike"];
    const currentTitle = levelTitles[Math.min(currentLevel - 1, levelTitles.length - 1)];

    return (
        <div className="h-screen w-full bg-[#F8F9FE] text-[#2D3436] font-inter overflow-hidden flex items-center justify-center relative">
            {/* Minimal Background Aura */}
            <div className="absolute inset-0 pointer-events-none opacity-30">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/5 blur-[150px] rounded-full" />
            </div>

            {/* Content Container - Fixed Height/No Scroll */}
            <div className="relative z-10 w-full max-w-5xl h-full flex flex-col px-6 py-6 md:px-12 md:py-8 gap-6 overflow-hidden items-center">

                {/* Simplified Back Header */}
                <header className="w-full flex justify-between items-center shrink-0">
                    <motion.button
                        whileHover={{ x: -2 }}
                        whileTap={{ scale: 0.98 }}
                        className="flex items-center gap-1.5 text-primary font-black text-[10px] uppercase tracking-[0.2em] transition-all py-2"
                        onClick={() => navigate('/chat')}
                    >
                        <FiArrowLeft size={16} />
                        <span>Back</span>
                    </motion.button>

                    <div className="flex items-center gap-4">
                        <div className="text-right">
                            <span className="text-[9px] uppercase tracking-widest font-black text-text-muted block">Current Credits</span>
                            <div className="flex items-center justify-end gap-1.5 font-black text-primary text-xl">
                                {status?.credits || 0}
                                <FiAward className="text-primary-light" size={16} />
                            </div>
                        </div>
                    </div>
                </header>

                {/* Main Dashboard - Compact & Perfectly Centered */}
                <main className="flex-1 flex flex-col gap-6 justify-center items-center w-full">

                    {/* Hero Section: Streak Card (Centered Content) */}
                    <motion.section
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="w-full max-w-2xl text-center rounded-[32px] p-8 bg-white border border-white/50 shadow-xl backdrop-blur-md flex flex-col items-center justify-center relative overflow-hidden"
                    >
                        <motion.div
                            initial={{ y: 20 }}
                            animate={{ y: 0 }}
                            className="text-6xl md:text-7xl mb-4 relative"
                        >
                            <span className="relative z-10 drop-shadow-xl">🔥</span>
                            <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full scale-110 animate-pulse" />
                        </motion.div>

                        <h1 className="text-[10px] md:text-xs font-black uppercase tracking-[0.4em] text-text-muted mb-1">
                            Consistency Streak
                        </h1>
                        <div className="text-6xl md:text-8xl font-black text-[#2D3436] tracking-tighter mb-4">
                            {currentStreak} <span className="text-2xl text-primary font-black tracking-widest uppercase">Days</span>
                        </div>

                        <div className="w-full max-w-[300px] flex flex-col items-center gap-2">
                            <div className="h-2 w-full bg-[#F0F2FF] rounded-full overflow-hidden">
                                <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${levelProgress}%` }}
                                    className="h-full bg-primary"
                                />
                            </div>
                            <div className="w-full flex justify-between items-center text-[9px] font-black uppercase tracking-widest px-1">
                                <span className="text-primary">Level {currentLevel}: {currentTitle}</span>
                                <span className="text-text-muted">{daysUntilNextLevel} Days to Evolve</span>
                            </div>
                        </div>
                    </motion.section>

                    {/* Controls Grid - Perfectly Balanced */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-4xl mx-auto items-center">

                        {/* Daily Mission Card (Centered Content) */}
                        <section className="bg-white/70 border border-white/50 rounded-[24px] p-10 shadow-lg flex flex-col items-center text-center gap-6 relative group overflow-hidden min-h-[220px]">
                            <div className="flex flex-col items-center gap-3">
                                <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                                    <FiTarget size={24} />
                                </div>
                                <h2 className="text-lg font-black uppercase tracking-tight">Daily Mission</h2>
                            </div>

                            {!status?.today_task ? (
                                <form onSubmit={handleCreateTask} className="w-full flex flex-col items-center gap-4">
                                    <input
                                        type="text"
                                        placeholder="Define today's elite task..."
                                        className="w-full px-5 py-3.5 rounded-xl border border-[#E8E4FF] focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all outline-none font-medium text-sm text-center"
                                        value={taskName}
                                        onChange={(e) => setTaskName(e.target.value)}
                                        autoFocus
                                    />
                                    <button className="px-8 py-3.5 rounded-xl bg-primary text-white font-black text-[10px] tracking-[0.2em] uppercase hover:bg-primary/90 transition-all shadow-lg shadow-primary/20">
                                        Commit Mission
                                    </button>
                                </form>
                            ) : (
                                <div className="flex-1 flex flex-col items-center justify-center gap-3">
                                    <div className="flex items-center gap-3">
                                        <div className="text-2xl md:text-3xl font-black text-[#2D3436] leading-tight">{status.today_task}</div>
                                        <motion.button
                                            whileHover={{ scale: 1.1, rotate: 180 }}
                                            whileTap={{ scale: 0.9 }}
                                            onClick={handleRestartTask}
                                            className="text-text-muted hover:text-primary transition-colors p-1"
                                            title="Change Mission"
                                        >
                                            <FiRefreshCw size={14} />
                                        </motion.button>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className={`w-2 h-2 rounded-full ${status.is_completed ? 'bg-success' : 'bg-accent animate-pulse'}`} />
                                        <span className="text-[10px] uppercase font-black tracking-widest text-text-muted">
                                            {status.is_completed ? 'Objective Secured' : 'In Execution'}
                                        </span>
                                    </div>
                                </div>
                            )}
                        </section>

                        {/* Proof Depot Card (Centered - Cleaned Upload) */}
                        <section className="bg-white/70 border border-white/50 rounded-[24px] p-10 shadow-lg flex flex-col items-center text-center gap-6 relative overflow-hidden min-h-[220px]">
                            <div className="flex flex-col items-center gap-3">
                                <div className="w-12 h-12 rounded-2xl bg-danger/10 flex items-center justify-center text-danger">
                                    <FiCamera size={24} />
                                </div>
                                <h2 className="text-lg font-black uppercase tracking-tight">Proof Depot</h2>
                            </div>

                            {!status?.today_task ? (
                                <div className="flex-1 flex items-center justify-center text-[10px] font-black uppercase tracking-[0.2em] text-[#2D3436]/20 px-4">
                                    Awaiting Initial Protocol
                                </div>
                            ) : status.is_completed ? (
                                <div className="relative rounded-2xl overflow-hidden border-4 border-white shadow-md w-full max-w-[240px] aspect-[4/3]">
                                    <img
                                        src={`http://localhost:8000/uploads/${status.photo_url}`}
                                        alt="Proof"
                                        className="w-full h-full object-cover"
                                    />
                                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                                        <span className="text-white font-black text-[10px] uppercase tracking-[0.3em]">Verified</span>
                                    </div>
                                </div>
                            ) : (
                                <label className={`
                                    w-full max-w-[240px] flex-1 flex flex-col items-center justify-center cursor-pointer transition-all
                                    hover:bg-primary/5 rounded-2xl
                                    ${uploading ? 'opacity-50 pointer-events-none' : ''}
                                `}>
                                    <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-primary border-b-2 border-primary/20 pb-1 px-4">Upload Evidence</span>
                                </label>
                            )}
                        </section>
                    </div>
                </main>

                {/* Minimalist Spacing - Footer Info Removed */}
                <div className="shrink-0 mb-6" />
            </div>

            {error && (
                <motion.div
                    initial={{ y: 50, opacity: 0 }}
                    animate={{ y: -20, opacity: 1 }}
                    className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-danger text-white px-6 py-3 rounded-full font-black text-[10px] uppercase tracking-widest shadow-xl flex items-center gap-2"
                >
                    <span>⚠️</span> {error}
                </motion.div>
            )}
        </div>
    );
}

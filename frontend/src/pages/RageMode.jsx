import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiTarget, FiCamera, FiTrendingUp, FiAward, FiRefreshCw, FiChevronRight } from 'react-icons/fi';

const API_URL = import.meta.env.VITE_API_URL || '';
const API_BASE = `${API_URL}/api/rage`;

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
        <div className="h-screen w-full flex flex-col items-center justify-center bg-[var(--bg-main)] text-[var(--primary)] overflow-hidden">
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
        <div className="h-screen w-full bg-[var(--gradient-bg)] text-[var(--text-primary)] overflow-hidden flex items-center justify-center relative" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
            {/* Background Aura using CSS variables */}
            <div className="absolute inset-0 pointer-events-none opacity-20">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-[var(--primary)] blur-[150px] rounded-full" />
            </div>

            {/* Content Container - Fixed Height/No Scroll */}
            <div className="relative z-10 w-full max-w-5xl h-full flex flex-col px-6 py-4 md:px-12 md:py-6 gap-6 overflow-hidden items-center">

                {/* Simplified Back Header */}
                <header className="w-full flex justify-between items-center shrink-0">
                    <motion.button
                        whileHover={{ x: -2, color: 'var(--primary)' }}
                        whileTap={{ scale: 0.98 }}
                        className="btn-ghost flex items-center gap-1.5 text-[var(--text-muted)] font-black text-[10px] uppercase tracking-[0.2em] transition-all py-2"
                        style={{ background: 'none', border: 'none' }}
                        onClick={() => navigate('/chat')}
                    >
                        <FiArrowLeft size={16} />
                        <span>Back</span>
                    </motion.button>

                    <div className="flex items-center gap-4">
                        <div className="text-right">
                            <span className="text-[9px] uppercase tracking-widest font-black text-[var(--text-muted)] block" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Current Credits</span>
                            <div className="flex items-center justify-end gap-1.5 font-black text-[var(--primary)] text-xl" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                                {status?.credits || 0}
                                <span className="text-xl">🎖️</span>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Main Dashboard - Compact & Perfectly Aligned Grid */}
                <main className="flex-1 flex flex-col gap-6 justify-center items-center w-full overflow-hidden">

                    {/* Hero Section: Streak Card */}
                    <motion.section
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="glass w-full max-w-4xl text-center rounded-[32px] p-12 md:p-16 flex flex-col items-center justify-center relative overflow-hidden flex-grow-0 shadow-[var(--shadow-medium)]"
                    >
                        <motion.div
                            initial={{ y: 20 }}
                            animate={{ y: 0 }}
                            className="text-7xl md:text-8xl mb-6 relative"
                        >
                            <span className="relative z-10 drop-shadow-2xl">🔥</span>
                            <div className="absolute inset-0 bg-[var(--primary)] opacity-20 blur-3xl rounded-full scale-110 animate-pulse" />
                        </motion.div>

                        <h1 className="text-[10px] md:text-xs font-black uppercase tracking-[0.4em] text-[var(--text-muted)] mb-2">
                            Consistency Streak
                        </h1>
                        <div className="text-7xl md:text-9xl font-black text-[var(--text-primary)] tracking-tighter mb-6 leading-none" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                            {currentStreak} <span className="text-2xl md:text-3xl text-[var(--primary)] font-black tracking-widest uppercase align-middle ml-2" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Days</span>
                        </div>

                        <div className="w-full max-w-[450px] flex flex-col items-center gap-3">
                            <div className="h-2.5 w-full bg-[var(--bg-chat)] rounded-full overflow-hidden">
                                <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${levelProgress}%` }}
                                    className="h-full bg-[var(--primary)] shadow-[var(--shadow-glow)]"
                                />
                            </div>
                            <div className="w-full flex justify-between items-center text-[10px] font-black uppercase tracking-widest px-1">
                                <span className="text-[var(--primary)]">Level {currentLevel}: {currentTitle}</span>
                                <span className="text-[var(--text-muted)]">{daysUntilNextLevel} Days to Evolve</span>
                            </div>
                        </div>
                    </motion.section>

                    {/* Controls Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-4xl mx-auto items-stretch">

                        {/* Daily Mission Card */}
                        <section className="glass border border-[var(--border-glass)] rounded-[24px] p-8 shadow-[var(--shadow-soft)] flex flex-col items-center text-center gap-6 relative group overflow-hidden min-h-[180px]">
                            <div className="flex flex-col items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-[rgba(var(--primary-rgb),0.1)] flex items-center justify-center">
                                    <span className="text-2xl">🎯</span>
                                </div>
                                <h2 className="text-base font-black uppercase tracking-tight">Daily Mission</h2>
                            </div>

                            {!status?.today_task ? (
                                <form onSubmit={handleCreateTask} className="w-full flex flex-col items-center gap-4">
                                    <input
                                        type="text"
                                        placeholder="Define today's elite task..."
                                        className="w-full px-5 py-3 rounded-xl border border-[var(--border-glass)] focus:border-[var(--primary)] focus:ring-4 focus:ring-[rgba(var(--primary-rgb),0.1)] transition-all outline-none font-medium text-sm text-center bg-[var(--bg-main)] text-[var(--text-primary)]"
                                        value={taskName}
                                        onChange={(e) => setTaskName(e.target.value)}
                                        autoFocus
                                    />
                                    <button className="btn-primary px-8 py-3 rounded-xl font-black text-[9px] tracking-[0.2em] uppercase">
                                        Commit Mission
                                    </button>
                                </form>
                            ) : (
                                <div className="flex-1 flex flex-col items-center justify-center gap-2">
                                    <div className="flex items-center gap-3">
                                        <div className="text-2xl font-black text-[var(--text-primary)] leading-tight">{status.today_task}</div>
                                        <motion.button
                                            whileHover={{ scale: 1.1, rotate: 180 }}
                                            whileTap={{ scale: 0.9 }}
                                            onClick={handleRestartTask}
                                            className="text-[var(--text-muted)] hover:text-[var(--primary)] transition-colors p-1"
                                            style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                                            title="Change Mission"
                                        >
                                            <FiRefreshCw size={14} />
                                        </motion.button>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className={`w-1.5 h-1.5 rounded-full ${status.is_completed ? 'bg-[var(--success)]' : 'bg-[var(--accent-warm)] animate-pulse'}`} />
                                        <span className="text-[9px] uppercase font-black tracking-widest text-[var(--text-muted)]">
                                            {status.is_completed ? 'Objective Secured' : 'In Execution'}
                                        </span>
                                    </div>
                                </div>
                            )}
                        </section>

                        {/* Proof Depot Card */}
                        <section className="glass border border-[var(--border-glass)] rounded-[24px] p-8 shadow-[var(--shadow-soft)] flex flex-col items-center text-center gap-6 relative overflow-hidden min-h-[180px]">
                            <div className="flex flex-col items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-[rgba(225,112,85,0.1)] flex items-center justify-center">
                                    <span className="text-2xl">📷</span>
                                </div>
                                <h2 className="text-base font-black uppercase tracking-tight">Proof Depot</h2>
                            </div>

                            {!status?.today_task ? (
                                <div className="flex-1 flex items-center justify-center text-[9px] font-black uppercase tracking-[0.2em] text-[var(--text-muted)] px-4">
                                    Awaiting Initial Protocol
                                </div>
                            ) : status.is_completed ? (
                                <div className="relative rounded-xl overflow-hidden border-2 border-[var(--border-glass)] shadow-sm w-full max-w-[200px] aspect-[4/3]">
                                    <img
                                        src={`${API_URL}/uploads/${status.photo_url}`}
                                        alt="Proof"
                                        className="w-full h-full object-cover"
                                    />
                                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                                        <span className="text-white font-black text-[9px] uppercase tracking-[0.3em]">Verified</span>
                                    </div>
                                </div>
                            ) : (
                                <label className={`
                                    w-full max-w-[200px] flex-1 flex flex-col items-center justify-center cursor-pointer transition-all
                                    hover:bg-[rgba(var(--primary-rgb),0.05)] rounded-2xl
                                    ${uploading ? 'opacity-50 pointer-events-none' : ''}
                                `}>
                                    <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                                    <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[var(--primary)] border-b-2 border-[rgba(var(--primary-rgb),0.2)] pb-1 px-4">Upload Evidence</span>
                                </label>
                            )}
                        </section>
                    </div>
                </main>

                <div className="shrink-0 mb-4" />
            </div>

            {error && (
                <motion.div
                    initial={{ y: 50, opacity: 0 }}
                    animate={{ y: -20, opacity: 1 }}
                    className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[var(--danger)] text-white px-6 py-3 rounded-full font-black text-[10px] uppercase tracking-widest shadow-xl flex items-center gap-2"
                >
                    <span>⚠️</span> {error}
                </motion.div>
            )}
        </div>
    );
}

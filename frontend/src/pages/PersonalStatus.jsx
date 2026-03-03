import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import api from '../api/client';
import Mascot from '../components/Mascot';

export default function PersonalStatus() {
    const [stats, setStats] = useState(null);
    const [moodHistory, setMoodHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const loadData = async () => {
            try {
                const [predRes, moodRes] = await Promise.all([
                    api.get('/wellness/predictions'),
                    api.get('/wellness/mood-history')
                ]);
                setStats(predRes.data);
                setMoodHistory(moodRes.data);
            } catch (err) {
                console.error('Failed to load status data');
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, []);

    const renderMetric = (label, value, color, description) => {
        const percentage = Math.round(value * 100);
        return (
            <motion.div
                whileHover={{ scale: 1.02 }}
                className="glass"
                style={{ padding: '24px', borderRadius: 'var(--radius-lg)', flex: 1, minWidth: 250 }}
            >
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8, fontFamily: "'Space Grotesk', sans-serif", letterSpacing: '0.02em', textTransform: 'uppercase' }}>{label}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{
                        fontSize: 32,
                        fontWeight: 800,
                        color: color,
                        fontFamily: "'JetBrains Mono', monospace"
                    }}>
                        {percentage}%
                    </div>
                    <div style={{ flex: 1, height: 8, background: '#eee', borderRadius: 4, overflow: 'hidden' }}>
                        <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${percentage}%` }}
                            transition={{ duration: 1, ease: "easeOut" }}
                            style={{ height: '100%', background: color }}
                        />
                    </div>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 12 }}>{description}</div>
            </motion.div>
        );
    };

    if (loading) {
        return (
            <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Mascot state="thinking" size={100} message="Analyzing your patterns..." />
            </div>
        );
    }

    return (
        <div style={{ padding: '40px', maxWidth: 1200, margin: '0 auto', minHeight: '100vh', position: 'relative', zIndex: 1 }}>
            <motion.button
                onClick={() => navigate('/chat')}
                className="btn-ghost"
                style={{ marginBottom: 24 }}
                whileHover={{ x: -5 }}
            >
                ← Back to Chat
            </motion.button>

            <header style={{ marginBottom: 40, display: 'flex', alignItems: 'center', gap: 24 }}>
                <Mascot state={stats?.burnout_risk > 0.6 ? 'love' : 'happy'} size={80} />
                <div>
                    <h1 className="gradient-text" style={{ fontSize: 32, fontWeight: 800, fontFamily: "'Space Grotesk', sans-serif", letterSpacing: '-0.03em' }}>Personal Status</h1>
                    <p style={{ color: 'var(--text-muted)', fontSize: 16, fontFamily: "'Space Grotesk', sans-serif" }}>{stats?.summary}</p>
                </div>
            </header>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, marginBottom: 40 }}>
                {renderMetric(
                    "Burnout Risk",
                    stats?.burnout_risk || 0,
                    stats?.burnout_risk > 0.7 ? '#eb4d4b' : stats?.burnout_risk > 0.4 ? '#f0932b' : '#6ab04c',
                    "Based on your recent study vs rest patterns."
                )}
                {renderMetric(
                    "Stress Spike Likelihood",
                    stats?.stress_spike_prob || 0,
                    stats?.stress_spike_prob > 0.6 ? '#eb4d4b' : '#686de0',
                    "How likely you are to feel overwhelmed in the next 48h."
                )}
                {renderMetric(
                    "Productivity Drop",
                    stats?.productivity_drop_prob || 0,
                    '#f9ca24',
                    "Likelihood of focus fading due to fatigue."
                )}
            </div>

            <div className="glass" style={{ padding: '32px', borderRadius: 'var(--radius-lg)', marginBottom: 40 }}>
                <h3 style={{ marginBottom: 24, fontWeight: 700, fontFamily: "'Space Grotesk', sans-serif" }}>Mood Journey (Last 7 Days)</h3>
                <div style={{ height: 300, width: '100%' }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={moodHistory}>
                            <defs>
                                <linearGradient id="colorMood" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                            <XAxis
                                dataKey="date"
                                fontSize={11}
                                tickLine={false}
                                axisLine={false}
                            />
                            <YAxis
                                hide
                                domain={[0, 10]}
                            />
                            <Tooltip
                                contentStyle={{
                                    borderRadius: 12,
                                    border: 'none',
                                    boxShadow: 'var(--shadow-soft)',
                                    fontSize: 12
                                }}
                                itemStyle={{ fontWeight: 600 }}
                            />
                            <Area
                                type="monotone"
                                dataKey="severity"
                                stroke="var(--primary)"
                                strokeWidth={3}
                                fillOpacity={1}
                                fill="url(#colorMood)"
                                name="Intensity"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
                <div style={{ marginTop: 16, fontSize: 12, color: 'var(--text-muted)', textAlign: 'center' }}>
                    Note: Higher points indicate stronger emotional intensity detected in your chats.
                </div>
            </div>
        </div>
    );
}

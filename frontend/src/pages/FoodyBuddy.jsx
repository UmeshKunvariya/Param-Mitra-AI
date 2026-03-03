import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import Mascot from '../components/Mascot';

export default function FoodyBuddy() {
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const fileInput = useRef(null);
    const navigate = useNavigate();

    const handleFileChange = (e) => {
        const f = e.target.files[0];
        if (f) {
            setFile(f);
            setPreview(URL.createObjectURL(f));
            setResult(null);
        }
    };

    const analyzeFood = async () => {
        if (!file) return;
        setLoading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await api.post('/food/analyze', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setResult(res.data);
        } catch (err) {
            console.error('Analysis failed', err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ padding: '40px', maxWidth: 800, margin: '0 auto', minHeight: '100vh', position: 'relative', zIndex: 1 }}>
            <motion.button
                onClick={() => navigate('/chat')}
                className="btn-ghost"
                style={{ marginBottom: 24 }}
                whileHover={{ x: -5 }}
            >
                ← Back to Chat
            </motion.button>

            <header style={{ marginBottom: 40, textAlign: 'center' }}>
                <Mascot state={loading ? 'thinking' : 'happy'} size={80} />
                <h1 className="gradient-text" style={{ fontSize: 32, fontWeight: 800, marginTop: 16, fontFamily: "'Space Grotesk', sans-serif", letterSpacing: '-0.03em' }}>FoodyBuddy</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: 16, fontFamily: "'Space Grotesk', sans-serif" }}>Show me what you're eating, and I'll count the calories!</p>
            </header>

            <div className="glass" style={{ padding: '32px', borderRadius: 'var(--radius-lg)', textAlign: 'center' }}>
                {!preview ? (
                    <motion.div
                        onClick={() => fileInput.current?.click()}
                        whileHover={{ scale: 1.02 }}
                        style={{
                            border: '2px dashed var(--primary)',
                            borderRadius: 'var(--radius-md)',
                            padding: '60px 20px',
                            cursor: 'pointer',
                            background: 'rgba(108, 92, 231, 0.05)'
                        }}
                    >
                        <div style={{ fontSize: 40, marginBottom: 12 }}>📸</div>
                        <div style={{ fontWeight: 700, color: 'var(--primary)', fontFamily: "'Space Grotesk', sans-serif" }}>Click to upload or take a photo</div>
                        <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 8 }}>Supports JPG, PNG, WEBP</p>
                    </motion.div>
                ) : (
                    <div style={{ position: 'relative' }}>
                        <img
                            src={preview}
                            alt="Preview"
                            style={{ width: '100%', borderRadius: 'var(--radius-md)', maxHeight: 400, objectFit: 'cover' }}
                        />
                        <button
                            onClick={() => { setFile(null); setPreview(null); setResult(null); }}
                            style={{ position: 'absolute', top: 12, right: 12, background: 'rgba(0,0,0,0.5)', color: 'white', border: 'none', borderRadius: '50%', width: 32, height: 32, cursor: 'pointer' }}
                        >✕</button>
                    </div>
                )}

                <input
                    ref={fileInput}
                    type="file"
                    onChange={handleFileChange}
                    accept="image/*"
                    style={{ display: 'none' }}
                />

                <motion.button
                    onClick={analyzeFood}
                    disabled={!file || loading}
                    className="btn-primary"
                    style={{ marginTop: 24, width: '100%', padding: '16px', fontSize: 18 }}
                    whileTap={{ scale: 0.98 }}
                >
                    {loading ? 'Analyzing Food... 🔍' : 'Calculate Calories 🚀'}
                </motion.button>
            </div>

            <AnimatePresence>
                {result && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        style={{ marginTop: 32 }}
                    >
                        <div className="glass" style={{ padding: '32px', borderRadius: 'var(--radius-lg)', background: 'var(--gradient-primary)', color: 'white' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
                                <div>
                                    <h2 style={{ fontSize: 24, fontWeight: 800, fontFamily: "'Space Grotesk', sans-serif" }}>{result.food_name}</h2>
                                    <div style={{ fontSize: 48, fontWeight: 900, fontFamily: "'JetBrains Mono', monospace" }}>{result.calories} <span style={{ fontSize: 18, fontWeight: 400, fontFamily: "'Space Grotesk', sans-serif" }}>kcal</span></div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <div style={{ fontSize: 13, opacity: 0.8 }}>Macros</div>
                                    <div style={{ fontWeight: 700 }}>P: {result.macros.protein} • C: {result.macros.carbs} • F: {result.macros.fats}</div>
                                </div>
                            </div>
                            <div style={{ background: 'rgba(255,255,255,0.1)', padding: '16px', borderRadius: 'var(--radius-md)', fontStyle: 'italic' }}>
                                "{result.insight}"
                            </div>
                        </div>

                        <div className="glass" style={{ marginTop: 20, padding: '24px', borderRadius: 'var(--radius-lg)' }}>
                            <h3 style={{ fontWeight: 700, marginBottom: 16 }}>🥗 Healthy Alternatives</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                                {result.healthy_alternatives.map((alt, i) => (
                                    <div key={i} style={{ padding: '12px', background: '#f8f9fe', borderRadius: 'var(--radius-md)', borderLeft: '4px solid var(--secondary)' }}>
                                        <div style={{ fontWeight: 700, color: 'var(--primary)' }}>{alt.name}</div>
                                        <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{alt.reason}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

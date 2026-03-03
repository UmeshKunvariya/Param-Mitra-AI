import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import Mascot from '../components/Mascot';
import { FiActivity } from 'react-icons/fi';

export default function Chat() {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [profile, setProfile] = useState(null);
    const [documents, setDocuments] = useState([]);
    const [showSidebar, setShowSidebar] = useState(true);
    const [mascotState, setMascotState] = useState('happy');
    const [mascotMsg, setMascotMsg] = useState("Let's chat! 💬");
    const [uploadingDoc, setUploadingDoc] = useState(false);
    const messagesEnd = useRef(null);
    const fileInput = useRef(null);
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    // Load initial data
    useEffect(() => {
        loadProfile();
        loadHistory();
        loadDocuments();
    }, []);

    // Auto-scroll
    useEffect(() => {
        messagesEnd.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const loadProfile = async () => {
        try {
            const res = await api.get('/profile/');
            setProfile(res.data);
        } catch (err) {
            console.error('Failed to load profile');
        }
    };

    const loadHistory = async () => {
        try {
            const res = await api.get('/chat/history?limit=50');
            setMessages(res.data.map(m => ({
                id: m.id,
                role: m.role,
                content: m.content,
                feedback: m.feedback,
            })));
        } catch (err) {
            console.error('Failed to load history');
        }
    };

    const loadDocuments = async () => {
        try {
            const res = await api.get('/documents/');
            setDocuments(res.data);
        } catch (err) {
            console.error('Failed to load documents');
        }
    };

    const sendMessage = async () => {
        if (!input.trim() || loading) return;
        const text = input.trim();
        setInput('');

        // Add user message
        const userMsg = { id: Date.now(), role: 'user', content: text, feedback: 0 };
        setMessages(prev => [...prev, userMsg]);

        setLoading(true);
        setMascotState('thinking');
        setMascotMsg('Hmm, thinking... 🧠');

        try {
            const res = await api.post('/chat/', { message: text });
            const aiMsg = {
                id: res.data.id,
                role: 'assistant',
                content: res.data.content,
                feedback: 0,
                mood: res.data.mood,
                style: res.data.style,
                severity: res.data.severity,
                emergency_contacts: res.data.emergency_contacts || [],
                needs_intervention: res.data.needs_intervention || false,
            };
            setMessages(prev => [...prev, aiMsg]);

            // Update mascot based on mood and severity
            if (res.data.needs_intervention) {
                setMascotState('love');
                setMascotMsg('Your people care about you 💜 Reach out!');
            } else {
                const moods = {
                    sad: { state: 'love', msg: "I'm here for you 💜" },
                    lonely: { state: 'love', msg: "You're never alone 💜" },
                    happy: { state: 'celebrate', msg: "That's awesome! 🎉" },
                    excited: { state: 'celebrate', msg: "LET'S GO! 🔥" },
                    angry: { state: 'cool', msg: "Let's fix this 💪" },
                    stressed: { state: 'cool', msg: "We got this 💪" },
                    anxious: { state: 'love', msg: "Take a deep breath 🌊" },
                    scared: { state: 'love', msg: "I've got your back 🛡️" },
                    hopeless: { state: 'love', msg: "You matter. Reach out. 💜" },
                    neutral: { state: 'happy', msg: "Always here! 😊" },
                };
                const m = moods[res.data.mood] || moods.neutral;
                setMascotState(m.state);
                setMascotMsg(m.msg);
            }
        } catch (err) {
            setMessages(prev => [...prev, {
                id: Date.now() + 1,
                role: 'assistant',
                content: 'Oops! Something went wrong. Try again? 😅',
                feedback: 0,
            }]);
            setMascotState('surprised');
            setMascotMsg('Glitch! 😵');
        } finally {
            setLoading(false);
        }
    };

    const sendFeedback = async (msgId, value) => {
        try {
            await api.post('/chat/feedback', { message_id: msgId, feedback: value });
            setMessages(prev =>
                prev.map(m => m.id === msgId ? { ...m, feedback: value } : m)
            );
            if (value > 0) {
                setMascotState('happy');
                setMascotMsg('Glad you liked it! 😄');
            } else {
                setMascotState('thinking');
                setMascotMsg("I'll do better next time 🤔");
            }
        } catch (err) {
            console.error('Feedback failed');
        }
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setUploadingDoc(true);
        setMascotState('thinking');
        setMascotMsg('Reading your document... 📄');

        const formData = new FormData();
        formData.append('file', file);

        try {
            await api.post('/documents/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            loadDocuments();
            setMascotState('celebrate');
            setMascotMsg('Got it! Ask me anything about it! 📚');
        } catch (err) {
            const detail = err.response?.data?.detail || 'Upload failed';
            setMascotState('surprised');
            setMascotMsg(`Oops: ${detail} 😅`);
        } finally {
            setUploadingDoc(false);
            if (fileInput.current) fileInput.current.value = '';
        }
    };

    const deleteDocument = async (docId) => {
        try {
            await api.delete(`/documents/${docId}`);
            setDocuments(prev => prev.filter(d => d.id !== docId));
        } catch (err) {
            console.error('Delete failed');
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    return (
        <div style={{ display: 'flex', height: '100vh', position: 'relative', zIndex: 1 }}>
            {/* Sidebar */}
            <AnimatePresence>
                {showSidebar && (
                    <motion.aside
                        initial={{ x: -300, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        exit={{ x: -300, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                        className="glass-strong"
                        style={{
                            width: 280,
                            padding: '20px 16px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 16,
                            borderRight: '1px solid rgba(108, 92, 231, 0.1)',
                            overflowY: 'auto',
                        }}
                    >
                        {/* Logo */}
                        <div style={{ textAlign: 'center', paddingBottom: 12, borderBottom: '1px solid rgba(108, 92, 231, 0.1)' }}>
                            <Mascot state={mascotState} size={40} message={mascotMsg} />
                            <h2 className="gradient-text" style={{ fontSize: 18, fontWeight: 800, marginTop: 8, fontFamily: "'Space Grotesk', sans-serif", letterSpacing: '-0.02em' }}>
                                Param Mitra AI
                            </h2>
                        </div>

                        {/* Profile Card */}
                        {profile && (
                            <div style={{
                                background: 'var(--gradient-primary)',
                                borderRadius: 'var(--radius-md)',
                                padding: '14px',
                                color: 'white',
                            }}>
                                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>
                                    {profile.full_name || 'Friend'}
                                </div>
                                <div style={{ fontSize: 12, opacity: 0.8, marginBottom: 8 }}>
                                    Age: {profile.age || '?'} • {(profile.interests || []).length} interests
                                </div>
                                {(profile.interests || []).length > 0 && (
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                        {(profile.interests || []).slice(0, 4).map((i, idx) => (
                                            <span key={idx} style={{
                                                fontSize: 10,
                                                padding: '2px 8px',
                                                background: 'rgba(255,255,255,0.2)',
                                                borderRadius: 10,
                                            }}>
                                                {i}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Document Upload */}
                        <div style={{
                            background: 'rgba(232, 228, 255, 0.5)',
                            backdropFilter: 'blur(10px)',
                            borderRadius: 'var(--radius-md)',
                            padding: 14,
                            border: '1px solid rgba(108, 92, 231, 0.1)',
                        }}>
                            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10, color: 'var(--primary)' }}>
                                📄 Your Documents
                            </div>
                            <input
                                ref={fileInput}
                                type="file"
                                accept=".pdf,.png,.jpg,.jpeg,.bmp,.tiff,.webp"
                                onChange={handleFileUpload}
                                style={{ display: 'none' }}
                            />
                            <motion.button
                                onClick={() => fileInput.current?.click()}
                                disabled={uploadingDoc}
                                className="btn-ghost"
                                style={{ width: '100%', fontSize: 13, padding: '8px', marginBottom: 10 }}
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                            >
                                {uploadingDoc ? '⏳ Processing...' : '+ Upload PDF/Image'}
                            </motion.button>
                            <div style={{ maxHeight: 140, overflowY: 'auto' }}>
                                {documents.map(doc => (
                                    <motion.div
                                        key={doc.id}
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            padding: '6px 8px',
                                            background: 'rgba(232, 228, 255, 0.4)',
                                            borderRadius: 8,
                                            marginBottom: 4,
                                            fontSize: 12,
                                        }}
                                    >
                                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 160 }}>
                                            {doc.doc_type === 'pdf' ? '📎' : '🖼️'} {doc.filename}
                                        </span>
                                        <button
                                            onClick={() => deleteDocument(doc.id)}
                                            style={{
                                                background: 'none',
                                                border: 'none',
                                                color: 'var(--danger)',
                                                cursor: 'pointer',
                                                fontSize: 14,
                                            }}
                                        >
                                            ✕
                                        </button>
                                    </motion.div>
                                ))}
                                {documents.length === 0 && (
                                    <p style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center' }}>
                                        No documents yet. Upload PDFs or images!
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Actions */}
                        <div style={{ marginTop: 'auto' }}>
                            <motion.button
                                onClick={() => navigate('/onboarding')}
                                className="btn-ghost"
                                style={{ width: '100%', fontSize: 13, padding: 8, marginBottom: 8 }}
                                whileTap={{ scale: 0.98 }}
                            >
                                ✏️ Edit Profile
                            </motion.button>

                            <motion.button
                                onClick={() => navigate('/personal-status')}
                                className="btn-ghost"
                                style={{ width: '100%', fontSize: 13, padding: 8, marginBottom: 8 }}
                                whileTap={{ scale: 0.98 }}
                            >
                                📊 Personal Status
                            </motion.button>

                            <motion.button
                                onClick={() => navigate('/foody-buddy')}
                                className="btn-ghost"
                                style={{ width: '100%', fontSize: 13, padding: 8, marginBottom: 8 }}
                                whileTap={{ scale: 0.98 }}
                            >
                                🍎 FoodyBuddy
                            </motion.button>

                            <motion.button
                                onClick={() => navigate('/rage-mode')}
                                className="btn-primary"
                                style={{ width: '100%', fontSize: 13, padding: 8, marginBottom: 8, background: 'var(--gradient-warm)' }}
                                whileTap={{ scale: 0.98 }}
                            >
                                🔥 RAGE MODE
                            </motion.button>

                            <motion.button
                                onClick={logout}
                                style={{
                                    width: '100%',
                                    padding: 8,
                                    background: 'none',
                                    border: '1px solid var(--danger)',
                                    color: 'var(--danger)',
                                    borderRadius: 'var(--radius-sm)',
                                    fontSize: 13,
                                    cursor: 'pointer',
                                    fontWeight: 600,
                                }}
                                whileHover={{ background: 'rgba(225, 112, 85, 0.1)' }}
                                whileTap={{ scale: 0.98 }}
                            >
                                🚪 Logout
                            </motion.button>
                        </div>
                    </motion.aside>
                )}
            </AnimatePresence>

            {/* Main Chat Area */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                {/* Header */}
                <div className="glass" style={{
                    padding: '12px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    borderBottom: '1px solid rgba(108, 92, 231, 0.08)',
                }}>
                    <motion.button
                        onClick={() => setShowSidebar(!showSidebar)}
                        style={{
                            background: 'none',
                            border: 'none',
                            fontSize: 20,
                            cursor: 'pointer',
                            padding: '4px 8px',
                            borderRadius: 8,
                        }}
                        whileHover={{ background: 'rgba(232, 228, 255, 0.5)' }}
                        whileTap={{ scale: 0.9 }}
                    >
                        {showSidebar ? '◀' : '▶'}
                    </motion.button>
                    <div>
                        <h3 className="gradient-text" style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.2, fontFamily: "'Space Grotesk', sans-serif", letterSpacing: '-0.02em' }}>
                            Param Mitra AI
                        </h3>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: "'Space Grotesk', sans-serif" }}>
                            {loading ? '✍️ typing...' : '🟢 Online — your true friend'}
                        </span>
                    </div>
                </div>

                {/* Messages */}
                <div style={{
                    flex: 1,
                    overflowY: 'auto',
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 14,
                }}>
                    {messages.length === 0 && !loading && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            style={{ textAlign: 'center', marginTop: 60 }}
                        >
                            <Mascot state="hello" size={80} message="Hey! I'm your Param Mitra. Talk to me about anything! 💬" />
                            <div style={{ marginTop: 20, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
                                {[
                                    "What's on your mind today?",
                                    "Tell me about your day",
                                    "I need some advice",
                                    "What should I do this weekend?",
                                ].map((suggestion, i) => (
                                    <motion.button
                                        key={i}
                                        onClick={() => { setInput(suggestion); }}
                                        className="btn-ghost"
                                        style={{ fontSize: 12, padding: '8px 14px' }}
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.2 + i * 0.1 }}
                                    >
                                        {suggestion}
                                    </motion.button>
                                ))}
                            </div>
                        </motion.div>
                    )}

                    {messages.map((msg, index) => (
                        <motion.div
                            key={msg.id || index}
                            initial={{ opacity: 0, y: 12, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ duration: 0.3 }}
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start',
                            }}
                        >
                            {msg.role === 'assistant' && (
                                <span style={{ fontSize: 11, color: 'var(--primary)', fontWeight: 600, marginBottom: 4, marginLeft: 4 }}>
                                    🤖 Param Mitra
                                </span>
                            )}
                            <div className={msg.role === 'user' ? 'msg-user' : 'msg-ai'}>
                                <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, fontSize: 14 }}>
                                    {msg.content}
                                </div>
                            </div>
                            {/* Emergency Contact Cards */}
                            {msg.role === 'assistant' && msg.emergency_contacts && msg.emergency_contacts.length > 0 && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.3, duration: 0.5 }}
                                    style={{
                                        display: 'flex',
                                        flexWrap: 'wrap',
                                        gap: 10,
                                        marginTop: 10,
                                        marginLeft: 4,
                                    }}
                                >
                                    <div style={{
                                        width: '100%',
                                        fontSize: 12,
                                        fontWeight: 700,
                                        color: 'var(--primary)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 6,
                                        marginBottom: 2,
                                    }}>
                                        <span style={{ fontSize: 16 }}>💜</span>
                                        Reach out to someone who cares:
                                    </div>
                                    {msg.emergency_contacts.map((contact, ci) => (
                                        <motion.a
                                            key={ci}
                                            href={contact.phone ? `tel:${contact.phone}` : '#'}
                                            initial={{ opacity: 0, scale: 0.8 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            transition={{ delay: 0.4 + ci * 0.15 }}
                                            whileHover={{ scale: 1.05, boxShadow: '0 4px 20px rgba(108, 92, 231, 0.3)' }}
                                            whileTap={{ scale: 0.95 }}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 10,
                                                padding: '12px 18px',
                                                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                                borderRadius: 14,
                                                color: 'white',
                                                textDecoration: 'none',
                                                fontSize: 13,
                                                fontWeight: 600,
                                                cursor: 'pointer',
                                                boxShadow: '0 2px 12px rgba(108, 92, 231, 0.2)',
                                                minWidth: 160,
                                            }}
                                        >
                                            <span style={{
                                                width: 36,
                                                height: 36,
                                                borderRadius: '50%',
                                                background: 'rgba(255,255,255,0.2)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                fontSize: 18,
                                                flexShrink: 0,
                                            }}>
                                                📞
                                            </span>
                                            <div>
                                                <div style={{ fontWeight: 700, fontSize: 14 }}>
                                                    Call {contact.name}
                                                </div>
                                                <div style={{ fontSize: 11, opacity: 0.85 }}>
                                                    {contact.relation}{contact.phone ? ` • ${contact.phone}` : ''}
                                                </div>
                                            </div>
                                        </motion.a>
                                    ))}
                                </motion.div>
                            )}

                        </motion.div>
                    ))}

                    {loading && (
                        <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            style={{ display: 'flex', alignItems: 'center', gap: 8 }}
                        >
                            <span style={{ fontSize: 11, color: 'var(--primary)', fontWeight: 600 }}>🤖 Param Mitra</span>
                            <div className="msg-ai" style={{ display: 'flex', gap: 6, padding: '12px 18px' }}>
                                <span className="typing-dot"></span>
                                <span className="typing-dot"></span>
                                <span className="typing-dot"></span>
                            </div>
                        </motion.div>
                    )}

                    <div ref={messagesEnd} />
                </div>

                {/* Input Area */}
                <div className="glass" style={{
                    padding: '14px 20px',
                    borderTop: '1px solid rgba(108, 92, 231, 0.08)',
                }}>
                    <div style={{
                        display: 'flex',
                        gap: 10,
                        alignItems: 'flex-end',
                    }}>
                        <motion.button
                            onClick={() => fileInput.current?.click()}
                            style={{
                                width: 40,
                                height: 40,
                                borderRadius: 'var(--radius-sm)',
                                background: '#F0EDFF',
                                border: 'none',
                                fontSize: 18,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                            }}
                            whileHover={{ background: '#E0DBFF', scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            title="Upload document"
                        >
                            📎
                        </motion.button>
                        <textarea
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Talk to Param Mitra..."
                            rows={1}
                            style={{
                                flex: 1,
                                padding: '10px 16px',
                                border: '2px solid rgba(108, 92, 231, 0.15)',
                                borderRadius: 'var(--radius-md)',
                                fontSize: 14,
                                fontFamily: "'Inter', sans-serif",
                                resize: 'none',
                                outline: 'none',
                                background: 'rgba(232, 228, 255, 0.3)',
                                minHeight: 42,
                                maxHeight: 120,
                                lineHeight: 1.5,
                                transition: 'border-color 0.2s, background 0.2s',
                            }}
                            onFocus={(e) => { e.target.style.borderColor = 'var(--primary)'; e.target.style.background = 'rgba(232, 228, 255, 0.5)'; }}
                            onBlur={(e) => { e.target.style.borderColor = 'rgba(108, 92, 231, 0.15)'; e.target.style.background = 'rgba(232, 228, 255, 0.3)'; }}
                        />
                        <motion.button
                            onClick={sendMessage}
                            disabled={loading || !input.trim()}
                            className="btn-primary"
                            style={{
                                width: 42,
                                height: 42,
                                padding: 0,
                                borderRadius: 'var(--radius-sm)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 18,
                                flexShrink: 0,
                                opacity: (!input.trim() || loading) ? 0.5 : 1,
                            }}
                            whileHover={input.trim() && !loading ? { scale: 1.05 } : {}}
                            whileTap={input.trim() && !loading ? { scale: 0.95 } : {}}
                        >
                            🚀
                        </motion.button>
                    </div>
                </div>
            </div>
        </div>
    );
}

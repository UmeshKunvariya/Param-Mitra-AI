import { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import Mascot from '../components/Mascot';

export default function Login() {
    const [isSignup, setIsSignup] = useState(false);
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [mascotState, setMascotState] = useState('hello');
    const [mascotMsg, setMascotMsg] = useState('Hey! Welcome! 🎉');
    const { login, signup, isAuthenticated, user, loading: authLoading } = useAuth();
    const navigate = useNavigate();

    // Redirect authenticated users away from login page
    if (!authLoading && isAuthenticated) {
        return <Navigate to={user?.has_profile ? '/chat' : '/onboarding'} replace />;
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        setMascotState('thinking');
        setMascotMsg('Let me check...');

        try {
            let data;
            if (isSignup) {
                data = await signup(username, email, password);
                setMascotState('celebrate');
                setMascotMsg('Welcome aboard! 🚀');
                setTimeout(() => navigate('/onboarding'), 800);
            } else {
                data = await login(username, password);
                setMascotState('happy');
                setMascotMsg(`Hey ${data.username}! 💜`);
                setTimeout(() => navigate(data.has_profile ? '/chat' : '/onboarding'), 800);
            }
        } catch (err) {
            const detail = err.response?.data?.detail || 'Something went wrong';
            setError(detail);
            setMascotState('surprised');
            setMascotMsg('Oops! Try again 😅');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            position: 'relative',
            zIndex: 1,
        }}>
            <motion.div
                initial={{ opacity: 0, y: 30, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                className="glass-strong"
                style={{
                    width: '100%',
                    maxWidth: 420,
                    borderRadius: 'var(--radius-xl)',
                    padding: '40px 36px',
                    boxShadow: 'var(--shadow-glow)',
                }}
            >
                {/* Mascot */}
                <div style={{ textAlign: 'center', marginBottom: 24 }}>
                    <Mascot state={mascotState} size={64} message={mascotMsg} />
                </div>

                {/* Title */}
                <motion.h1
                    layout
                    style={{
                        textAlign: 'center',
                        fontSize: 28,
                        fontWeight: 800,
                        marginBottom: 4,
                        fontFamily: "'Space Grotesk', sans-serif",
                        letterSpacing: '-0.03em',
                    }}
                >
                    <span className="gradient-text">Param Mitra AI</span>
                </motion.h1>
                <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: 14, marginBottom: 28, fontFamily: "'Space Grotesk', sans-serif" }}>
                    Your True Friend, Always Here 💜
                </p>

                {/* Toggle */}
                <div style={{
                    display: 'flex',
                    background: '#F0EDFF',
                    borderRadius: 'var(--radius-md)',
                    padding: 4,
                    marginBottom: 24,
                }}>
                    {['Login', 'Sign Up'].map((label, i) => (
                        <motion.button
                            key={label}
                            onClick={() => { setIsSignup(i === 1); setError(''); setMascotState('hello'); setMascotMsg(i === 0 ? 'Welcome back! 👋' : 'Nice to meet you! ✨'); }}
                            style={{
                                flex: 1,
                                padding: '10px 0',
                                border: 'none',
                                borderRadius: 'var(--radius-sm)',
                                fontSize: 14,
                                fontWeight: 600,
                                cursor: 'pointer',
                                background: (i === 0 ? !isSignup : isSignup) ? 'white' : 'transparent',
                                color: (i === 0 ? !isSignup : isSignup) ? 'var(--primary)' : 'var(--text-muted)',
                                boxShadow: (i === 0 ? !isSignup : isSignup) ? 'var(--shadow-soft)' : 'none',
                                transition: 'all 0.3s ease',
                            }}
                        >
                            {label}
                        </motion.button>
                    ))}
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit}>
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={isSignup ? 'signup' : 'login'}
                            initial={{ opacity: 0, x: isSignup ? 20 : -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: isSignup ? -20 : 20 }}
                            transition={{ duration: 0.3 }}
                        >
                            <div style={{ marginBottom: 16 }}>
                                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                                    Username
                                </label>
                                <input
                                    className="input-field"
                                    type="text"
                                    placeholder="Enter your username"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    required
                                    onFocus={() => { setMascotState('cool'); setMascotMsg('Nice name! 😎'); }}
                                />
                            </div>

                            {isSignup && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    style={{ marginBottom: 16 }}
                                >
                                    <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                                        Email
                                    </label>
                                    <input
                                        className="input-field"
                                        type="email"
                                        placeholder="your@email.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required={isSignup}
                                        onFocus={() => { setMascotState('love'); setMascotMsg("I'll keep it safe 🔒"); }}
                                    />
                                </motion.div>
                            )}

                            <div style={{ marginBottom: 24 }}>
                                <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                                    Password
                                </label>
                                <input
                                    className="input-field"
                                    type="password"
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    onFocus={() => { setMascotState('thinking'); setMascotMsg('Shhh... 🤫'); }}
                                />
                            </div>
                        </motion.div>
                    </AnimatePresence>

                    {error && (
                        <motion.div
                            initial={{ opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            style={{
                                padding: '10px 14px',
                                background: '#FFF0ED',
                                color: 'var(--danger)',
                                borderRadius: 'var(--radius-sm)',
                                fontSize: 13,
                                fontWeight: 500,
                                marginBottom: 16,
                                textAlign: 'center',
                            }}
                        >
                            {error}
                        </motion.div>
                    )}

                    <motion.button
                        type="submit"
                        className="btn-primary"
                        disabled={loading}
                        style={{ width: '100%', padding: '14px', fontSize: 16 }}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                    >
                        {loading ? (
                            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                                <span className="typing-dot" style={{ width: 6, height: 6 }}></span>
                                <span className="typing-dot" style={{ width: 6, height: 6 }}></span>
                                <span className="typing-dot" style={{ width: 6, height: 6 }}></span>
                            </span>
                        ) : (
                            isSignup ? "Let's Go! 🚀" : "Welcome Back! 💜"
                        )}
                    </motion.button>
                </form>
            </motion.div>
        </div>
    );
}

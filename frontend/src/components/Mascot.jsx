import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// Mascot states with emoji expressions
const MASCOT_STATES = {
    idle: { emoji: '🤖', label: 'Waiting...' },
    hello: { emoji: '👋', label: 'Hello there!' },
    thinking: { emoji: '🤔', label: 'Hmm...' },
    happy: { emoji: '😄', label: 'Yaay!' },
    love: { emoji: '💜', label: 'I care!' },
    cool: { emoji: '😎', label: 'Cool!' },
    surprised: { emoji: '🫢', label: 'Woah!' },
    celebrate: { emoji: '🎉', label: 'Let\'s go!' },
};

export default function Mascot({ state = 'idle', size = 60, onClick, message }) {
    const [animClass, setAnimClass] = useState('mascot-bounce');
    const mascot = MASCOT_STATES[state] || MASCOT_STATES.idle;

    const handleClick = () => {
        // Cycle through fun animations on click
        setAnimClass('mascot-wave');
        setTimeout(() => setAnimClass('mascot-celebrate'), 500);
        setTimeout(() => setAnimClass('mascot-bounce'), 1300);
        if (onClick) onClick();
    };

    return (
        <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer' }} onClick={handleClick}>
            <motion.div
                className={animClass}
                style={{
                    fontSize: size,
                    lineHeight: 1,
                    filter: 'drop-shadow(0 4px 12px rgba(108, 92, 231, 0.3))',
                    userSelect: 'none',
                }}
                whileHover={{ scale: 1.15 }}
                whileTap={{ scale: 0.9, rotate: 15 }}
            >
                {mascot.emoji}
            </motion.div>
            <AnimatePresence mode="wait">
                {message && (
                    <motion.div
                        key={message}
                        initial={{ opacity: 0, y: 8, scale: 0.8 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8 }}
                        style={{
                            marginTop: 8,
                            padding: '4px 12px',
                            background: 'white',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: 12,
                            fontWeight: 600,
                            color: 'var(--primary)',
                            boxShadow: 'var(--shadow-soft)',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {message}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

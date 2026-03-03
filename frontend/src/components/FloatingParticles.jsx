import { useMemo } from 'react';

const COLORS = ['#6C5CE7', '#A29BFE', '#00CEC9', '#FDCB6E', '#FF7675', '#74B9FF'];

export default function FloatingParticles() {
    const particles = useMemo(() => {
        return Array.from({ length: 15 }, (_, i) => ({
            id: i,
            left: `${Math.random() * 100}%`,
            size: 4 + Math.random() * 12,
            duration: 15 + Math.random() * 25,
            delay: Math.random() * 20,
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
        }));
    }, []);

    return (
        <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }}>
            {particles.map(p => (
                <div
                    key={p.id}
                    className="particle"
                    style={{
                        left: p.left,
                        width: p.size,
                        height: p.size,
                        background: p.color,
                        animationDuration: `${p.duration}s`,
                        animationDelay: `${p.delay}s`,
                    }}
                />
            ))}
        </div>
    );
}

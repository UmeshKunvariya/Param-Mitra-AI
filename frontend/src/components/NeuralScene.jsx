/**
 * NeuralScene — 3D Particle Cloud with Morph Targets (Light Theme)
 * 
 * Particles morph: Sphere (brain) → Heart → Chat Bubble → Starburst
 * Light background with vibrant colored particles.
 */

import { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PointMaterial } from '@react-three/drei';
import * as THREE from 'three';

const PARTICLE_COUNT = 1400;

// ─── SPHERE (default shape) ──────────────────────────────
function generateSphere(count) {
    const positions = new Float32Array(count * 3);
    const radius = 2.2;
    for (let i = 0; i < count; i++) {
        const golden = Math.PI * (3 - Math.sqrt(5));
        const y = 1 - (i / (count - 1)) * 2;
        const r = Math.sqrt(1 - y * y);
        const theta = golden * i;
        const jitter = 0.06;
        positions[i * 3] = radius * r * Math.cos(theta) + (Math.random() - 0.5) * jitter;
        positions[i * 3 + 1] = radius * y + (Math.random() - 0.5) * jitter;
        positions[i * 3 + 2] = radius * r * Math.sin(theta) + (Math.random() - 0.5) * jitter;
    }
    return positions;
}


// ─── HEART (very clear) ─────────────────────────────────
function generateHeart(count) {
    const positions = new Float32Array(count * 3);
    const scale = 0.14;
    for (let i = 0; i < count; i++) {
        const t = (i / count) * Math.PI * 2;
        // Classic heart parametric: x=16sin³(t), y=13cos(t)-5cos(2t)-2cos(3t)-cos(4t)
        const x = 16 * Math.pow(Math.sin(t), 3);
        const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        const z = (Math.random() - 0.5) * 2.5;
        positions[i * 3] = x * scale + (Math.random() - 0.5) * 0.1;
        positions[i * 3 + 1] = y * scale + (Math.random() - 0.5) * 0.1;
        positions[i * 3 + 2] = z * 0.3;
    }
    return positions;
}

// ─── CHAT BUBBLE (clear rounded rect + tail) ────────────
function generateChatBubble(count) {
    const positions = new Float32Array(count * 3);
    const w = 2.8, h = 1.8, r = 0.6; // width, height, corner radius
    const tailCount = Math.floor(count * 0.12);
    const bodyCount = count - tailCount;

    for (let i = 0; i < bodyCount; i++) {
        // Distribute along rounded rectangle perimeter + fill
        const t = (i / bodyCount) * Math.PI * 2;
        let x, y;
        // Rounded rectangle parametric
        const hw = w / 2, hh = h / 2;
        const angle = t;
        const cos = Math.cos(angle), sin = Math.sin(angle);
        const ax = Math.abs(cos), ay = Math.abs(sin);
        const scale = Math.min(hw / Math.max(ax, 0.001), hh / Math.max(ay, 0.001));
        x = cos * scale * (0.7 + Math.random() * 0.3);
        y = sin * scale * (0.7 + Math.random() * 0.3) + 0.3;
        const z = (Math.random() - 0.5) * 0.6;
        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;
    }

    // Tail (bottom-left triangle)
    for (let i = 0; i < tailCount; i++) {
        const t = i / tailCount;
        const x = -0.8 + t * 0.6;
        const y = -h / 2 + 0.3 - t * 0.8;
        const z = (Math.random() - 0.5) * 0.3;
        positions[(bodyCount + i) * 3] = x + (Math.random() - 0.5) * 0.15;
        positions[(bodyCount + i) * 3 + 1] = y + (Math.random() - 0.5) * 0.1;
        positions[(bodyCount + i) * 3 + 2] = z;
    }
    return positions;
}

// ─── STARBURST (explosion) ──────────────────────────────
function generateStarburst(count) {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        // Spiky rays: some particles go far, most stay close
        const isRay = Math.random() < 0.3;
        const r = isRay ? (2.5 + Math.random() * 2.0) : (0.5 + Math.random() * 1.5);
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        positions[i * 3 + 2] = r * Math.cos(phi);
    }
    return positions;
}

// ─── Color Palette (dark dots on light bg) ──────────────
const COLORS = [
    new THREE.Color('#2D3436'), // Dark gray (sphere)
    new THREE.Color('#6C5CE7'), // Purple (heart)
    new THREE.Color('#2D3436'), // Dark gray (chat)
    new THREE.Color('#636E72'), // Medium gray (starburst)
];

// ─── Particles Component ────────────────────────────────
function Particles({ scrollProgress, mousePos }) {
    const meshRef = useRef();
    const linesRef = useRef();

    const shapes = useMemo(() => [
        generateSphere(PARTICLE_COUNT),
        generateHeart(PARTICLE_COUNT),
        generateChatBubble(PARTICLE_COUNT),
        generateStarburst(PARTICLE_COUNT),
    ], []);

    const currentPositions = useMemo(() => new Float32Array(PARTICLE_COUNT * 3), []);
    const linePositions = useMemo(() => new Float32Array(600 * 2 * 3), []);

    const particleColors = useMemo(() => {
        const colors = new Float32Array(PARTICLE_COUNT * 3);
        const c = COLORS[0];
        for (let i = 0; i < PARTICLE_COUNT; i++) {
            colors[i * 3] = c.r;
            colors[i * 3 + 1] = c.g;
            colors[i * 3 + 2] = c.b;
        }
        return colors;
    }, []);

    useFrame((state, delta) => {
        if (!meshRef.current) return;

        const t = Math.max(0, Math.min(1, scrollProgress.current));
        const time = state.clock.elapsedTime;

        const segmentCount = shapes.length - 1;
        const segment = Math.min(Math.floor(t * segmentCount), segmentCount - 1);
        const localT = (t * segmentCount) - segment;
        const eased = localT * localT * (3 - 2 * localT);

        const fromShape = shapes[segment];
        const toShape = shapes[segment + 1];

        const fromColor = COLORS[segment];
        const toColor = COLORS[Math.min(segment + 1, COLORS.length - 1)];
        const currentColor = new THREE.Color().lerpColors(fromColor, toColor, eased);

        const breathe = 1 + Math.sin(time * 1.5) * 0.025;
        const mx = mousePos.current.x * 4;
        const my = mousePos.current.y * 4;

        const geo = meshRef.current.geometry;
        const posAttr = geo.attributes.position;
        const colAttr = geo.attributes.color;

        for (let i = 0; i < PARTICLE_COUNT; i++) {
            const i3 = i * 3;

            let tx = fromShape[i3] + (toShape[i3] - fromShape[i3]) * eased;
            let ty = fromShape[i3 + 1] + (toShape[i3 + 1] - fromShape[i3 + 1]) * eased;
            let tz = fromShape[i3 + 2] + (toShape[i3 + 2] - fromShape[i3 + 2]) * eased;

            tx *= breathe;
            ty *= breathe;
            tz *= breathe;

            // Mouse repulsion
            const dx = tx - mx;
            const dy = ty - my;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 1.5 && dist > 0.01) {
                const force = (1.5 - dist) / 1.5;
                tx += (dx / dist) * force * 0.8;
                ty += (dy / dist) * force * 0.8;
            }

            // Smooth spring approach
            const speed = 4.0 * delta;
            currentPositions[i3] += (tx - currentPositions[i3]) * Math.min(speed, 1);
            currentPositions[i3 + 1] += (ty - currentPositions[i3 + 1]) * Math.min(speed, 1);
            currentPositions[i3 + 2] += (tz - currentPositions[i3 + 2]) * Math.min(speed, 1);

            currentPositions[i3 + 1] += Math.sin(time * 0.8 + i * 0.01) * 0.002;

            posAttr.setXYZ(i, currentPositions[i3], currentPositions[i3 + 1], currentPositions[i3 + 2]);

            const colorVar = 0.85 + Math.sin(i * 0.5 + time * 0.3) * 0.15;
            colAttr.setXYZ(i, currentColor.r * colorVar, currentColor.g * colorVar, currentColor.b * colorVar);
        }

        posAttr.needsUpdate = true;
        colAttr.needsUpdate = true;

        // Neural connection lines
        if (linesRef.current) {
            const lineGeo = linesRef.current.geometry;
            const linePos = lineGeo.attributes.position;
            let lineIdx = 0;
            const maxLines = 300;
            const connectionDist = 0.55;

            for (let i = 0; i < PARTICLE_COUNT && lineIdx < maxLines; i += 3) {
                for (let j = i + 3; j < PARTICLE_COUNT && lineIdx < maxLines; j += 3) {
                    const dx = currentPositions[i * 3] - currentPositions[j * 3];
                    const dy = currentPositions[i * 3 + 1] - currentPositions[j * 3 + 1];
                    const dz = currentPositions[i * 3 + 2] - currentPositions[j * 3 + 2];
                    const d = dx * dx + dy * dy + dz * dz;
                    if (d < connectionDist * connectionDist) {
                        const li = lineIdx * 6;
                        linePositions[li] = currentPositions[i * 3];
                        linePositions[li + 1] = currentPositions[i * 3 + 1];
                        linePositions[li + 2] = currentPositions[i * 3 + 2];
                        linePositions[li + 3] = currentPositions[j * 3];
                        linePositions[li + 4] = currentPositions[j * 3 + 1];
                        linePositions[li + 5] = currentPositions[j * 3 + 2];
                        lineIdx++;
                    }
                }
            }

            for (let i = lineIdx * 6; i < linePositions.length; i++) {
                linePositions[i] = 0;
            }

            linePos.set(linePositions);
            linePos.needsUpdate = true;
            lineGeo.setDrawRange(0, lineIdx * 2);
            linesRef.current.material.color.copy(currentColor);
        }

        // No continuous rotation — keep shapes facing the camera
    });

    const initPositions = useMemo(() => {
        const arr = new Float32Array(PARTICLE_COUNT * 3);
        const sphere = shapes[0];
        for (let i = 0; i < PARTICLE_COUNT * 3; i++) {
            arr[i] = sphere[i];
            currentPositions[i] = sphere[i];
        }
        return arr;
    }, [shapes, currentPositions]);

    return (
        <>
            <points ref={meshRef}>
                <bufferGeometry>
                    <bufferAttribute
                        attach="attributes-position"
                        count={PARTICLE_COUNT}
                        array={initPositions}
                        itemSize={3}
                    />
                    <bufferAttribute
                        attach="attributes-color"
                        count={PARTICLE_COUNT}
                        array={particleColors}
                        itemSize={3}
                    />
                </bufferGeometry>
                <PointMaterial
                    vertexColors
                    size={0.05}
                    sizeAttenuation
                    transparent
                    opacity={0.9}
                    depthWrite={false}
                />
            </points>

            <lineSegments ref={linesRef}>
                <bufferGeometry>
                    <bufferAttribute
                        attach="attributes-position"
                        count={600 * 2}
                        array={linePositions}
                        itemSize={3}
                    />
                </bufferGeometry>
                <lineBasicMaterial
                    color="#2D3436"
                    transparent
                    opacity={0.08}
                />
            </lineSegments>
        </>
    );
}

// ─── Scene Mouse Tracker ────────────────────────────────
function MouseTracker({ mousePos }) {
    const { viewport } = useThree();

    useEffect(() => {
        const handleMove = (e) => {
            mousePos.current.x = ((e.clientX / window.innerWidth) * 2 - 1) * (viewport.width / 2);
            mousePos.current.y = (-(e.clientY / window.innerHeight) * 2 + 1) * (viewport.height / 2);
        };
        window.addEventListener('mousemove', handleMove);
        return () => window.removeEventListener('mousemove', handleMove);
    }, [viewport, mousePos]);

    return null;
}

// ─── Main Export (LIGHT THEME) ──────────────────────────
export default function NeuralScene({ scrollProgress }) {
    const mousePos = useRef({ x: 0, y: 0 });

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            zIndex: 0,
            background: 'linear-gradient(135deg, #F8F9FE 0%, #E8E4FF 50%, #F0FDFC 100%)',
        }}>
            <Canvas
                camera={{ position: [0, 0, 6], fov: 55 }}
                dpr={[1, 2]}
                gl={{ antialias: true, alpha: true }}
                style={{ background: 'transparent' }}
            >
                <MouseTracker mousePos={mousePos} />
                <Particles scrollProgress={scrollProgress} mousePos={mousePos} />
            </Canvas>
        </div>
    );
}

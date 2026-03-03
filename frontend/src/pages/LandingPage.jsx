/**
 * LandingPage — Neural Connection 3D Landing Page (Light Theme)
 * 
 * Sections: Hero → Empathy → Features → CTA
 * (Safety section removed per user request)
 */

import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import NeuralScene from '../components/NeuralScene';
import LandingNavbar from '../components/LandingNavbar';
import './landing.css';

gsap.registerPlugin(ScrollTrigger);

export default function LandingPage() {
    const containerRef = useRef(null);
    const scrollProgress = useRef(0);
    const navigate = useNavigate();

    useEffect(() => {
        const ctx = gsap.context(() => {
            // ── Master scroll progress for 3D scene ──
            ScrollTrigger.create({
                trigger: containerRef.current,
                start: 'top top',
                end: 'bottom bottom',
                onUpdate: (self) => {
                    scrollProgress.current = self.progress;
                },
            });

            // ── Hero Animations (auto-play on load) ──
            gsap.set(['.hero-title', '.hero-subtitle'], { y: 30 });
            gsap.to('.hero-title', { opacity: 1, y: 0, delay: 0.3, duration: 0.9, ease: 'power3.out' });
            gsap.to('.hero-subtitle', { opacity: 1, y: 0, delay: 0.6, duration: 0.7, ease: 'power3.out' });

            // ── Empathy Section ──
            gsap.set('.empathy-section .section-label, .empathy-section .section-title, .empathy-section .section-subtitle', { y: 30 });
            const empathyTl = gsap.timeline({
                scrollTrigger: {
                    trigger: '.empathy-section',
                    start: 'top 75%',
                    end: 'top 25%',
                    toggleActions: 'play none none reverse',
                },
            });

            empathyTl
                .to('.empathy-section .section-label', { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' })
                .to('.empathy-section .section-title', { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }, '-=0.3')
                .to('.empathy-section .section-subtitle', { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }, '-=0.3')
                .to('.mood-card', {
                    opacity: 1, y: 0, duration: 0.6, stagger: 0.15, ease: 'power3.out'
                }, '-=0.2');

            // ── Features Section ──
            gsap.set('.features-section .section-label, .features-section .section-title, .features-section .section-subtitle', { y: 30 });
            const featuresTl = gsap.timeline({
                scrollTrigger: {
                    trigger: '.features-section',
                    start: 'top 75%',
                    end: 'top 25%',
                    toggleActions: 'play none none reverse',
                },
            });

            featuresTl
                .to('.features-section .section-label', { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' })
                .to('.features-section .section-title', { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }, '-=0.3')
                .to('.features-section .section-subtitle', { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }, '-=0.3')
                .to('.feature-card', {
                    opacity: 1, y: 0, duration: 0.7, stagger: 0.12, ease: 'power3.out'
                }, '-=0.2');

            // ── CTA Section ──
            gsap.set('.cta-title, .cta-subtitle', { y: 40 });
            gsap.set('.cta-button', { y: 30, scale: 0.9 });
            const ctaTl = gsap.timeline({
                scrollTrigger: {
                    trigger: '.cta-section',
                    start: 'top 75%',
                    end: 'top 30%',
                    toggleActions: 'play none none reverse',
                },
            });

            ctaTl
                .to('.cta-title', { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' })
                .to('.cta-subtitle', { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }, '-=0.3')
                .to('.cta-button', { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: 'back.out(1.7)' }, '-=0.2');

        }, containerRef);

        return () => ctx.revert();
    }, []);

    return (
        <div ref={containerRef} className="landing-page landing-page--light">
            {/* 3D Particle Scene (fixed background) */}
            <NeuralScene scrollProgress={scrollProgress} />

            {/* Navbar */}
            <LandingNavbar />

            {/* ═══ Section 1: Hero ═══ */}
            <section className="hero-section">
                <h1 className="hero-title">
                    <span className="hero-title__gradient--light">
                        Param Mitra
                    </span>
                </h1>

                <p className="hero-subtitle hero-subtitle--light">
                    Your AI best friend who truly listens, understands your emotions,
                    and gives advice that actually helps.
                </p>



                <div className="scroll-indicator">
                    <span className="scroll-indicator__text scroll-indicator__text--light">Scroll</span>
                    <div className="scroll-indicator__arrow scroll-indicator__arrow--light"></div>
                </div>
            </section>

            {/* ═══ Section 2: Empathy ═══ */}
            <section className="landing-section empathy-section">
                <div className="landing-section__inner">
                    <p className="section-label">Emotional Intelligence</p>
                    <h2 className="section-title section-title--light">
                        I Feel What You Feel
                    </h2>
                    <p className="section-subtitle section-subtitle--light">
                        Param Mitra detects your emotions in real-time using advanced AI —
                        in English, Hindi, or Hinglish. No mood goes unnoticed.
                    </p>

                    <div className="mood-cards">
                        <div className="mood-card mood-card--light">
                            <span className="mood-card__emoji">😊</span>
                            <div className="mood-card__label">Happy</div>
                            <div className="mood-card__desc">Celebrates your wins and remembers what made you smile</div>
                        </div>
                        <div className="mood-card mood-card--light">
                            <span className="mood-card__emoji">😰</span>
                            <div className="mood-card__label">Anxious</div>
                            <div className="mood-card__desc">Detects stress patterns and suggests real actions</div>
                        </div>
                        <div className="mood-card mood-card--light">
                            <span className="mood-card__emoji">😢</span>
                            <div className="mood-card__label">Sad</div>
                            <div className="mood-card__desc">Connects you with people who care when you need it most</div>
                        </div>
                        <div className="mood-card mood-card--light">
                            <span className="mood-card__emoji">😡</span>
                            <div className="mood-card__label">Angry</div>
                            <div className="mood-card__desc">Channels frustration into productive action steps</div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ═══ Section 3: Features ═══ */}
            <section className="landing-section features-section">
                <div className="landing-section__inner">
                    <p className="section-label">Everything You Need</p>
                    <h2 className="section-title section-title--light">
                        More Than Just a Chatbot
                    </h2>
                    <p className="section-subtitle section-subtitle--light">
                        A complete ecosystem designed around your wellbeing, growth, and daily life.
                    </p>

                    <div className="features-row">
                        <div className="feature-card feature-card--light">
                            <span className="feature-card__icon">💬</span>
                            <div className="feature-card__title">True Friend Chat</div>
                            <div className="feature-card__desc">
                                Remembers your name, fears & goals to give specific, actionable advice.
                            </div>
                        </div>
                        <div className="feature-card feature-card--light">
                            <span className="feature-card__icon">💪</span>
                            <div className="feature-card__title">Rage Mode</div>
                            <div className="feature-card__desc">
                                Channel anger into action with daily challenges and streak tracking.
                            </div>
                        </div>
                        <div className="feature-card feature-card--light">
                            <span className="feature-card__icon">🍔</span>
                            <div className="feature-card__title">FoodyBuddy</div>
                            <div className="feature-card__desc">
                                Snap a meal photo for instant calorie estimates and healthier alternatives.
                            </div>
                        </div>
                        <div className="feature-card feature-card--light">
                            <span className="feature-card__icon">📊</span>
                            <div className="feature-card__title">Wellness Dashboard</div>
                            <div className="feature-card__desc">
                                Track mood trends, burnout risk, and get personalized life advice.
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ═══ Section 4: CTA ═══ */}
            <section className="landing-section cta-section">
                <div className="landing-section__inner" style={{ textAlign: 'center' }}>
                    <h2 className="cta-title">
                        <span className="hero-title__gradient--light">
                            Ready to Meet Your New Best Friend?
                        </span>
                    </h2>

                    <button
                        className="cta-button"
                        onClick={() => navigate('/onboarding')}
                    >
                        Get Started 🚀
                    </button>
                </div>
            </section>

            {/* Footer */}
            <footer className="landing-footer landing-footer--light">
                <p>Built with 💜 by the Param Mitra Team • 2026</p>
            </footer>
        </div>
    );
}

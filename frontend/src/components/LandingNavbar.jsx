/**
 * LandingNavbar — Sticky transparent navbar (light theme)
 * Includes profile avatar with dropdown showing user details.
 */

import { useState, useEffect, useRef } from 'react';
import api from '../api/client';

export default function LandingNavbar() {
    const [scrolled, setScrolled] = useState(false);
    const [profile, setProfile] = useState(null);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 50);
        };
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Fetch profile on mount
    useEffect(() => {
        api.get('/profile/')
            .then((res) => setProfile(res.data))
            .catch(() => setProfile(null));
    }, []);

    // Close dropdown on outside click
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const initial = profile?.full_name
        ? profile.full_name.charAt(0).toUpperCase()
        : '👤';

    const formatList = (items) => {
        if (!items || items.length === 0) return '—';
        return items.join(', ');
    };

    return (
        <nav className={`landing-nav ${scrolled ? 'landing-nav--scrolled' : ''}`}>
            <div className="landing-nav__inner">
                <div className="landing-nav__logo">
                    <span className="landing-nav__logo-icon">🧠</span>
                    <span className="landing-nav__logo-text">Param Mitra</span>
                </div>

                <div className="landing-nav__actions">
                    <a href="/chat" className="landing-nav__cta">
                        Get Started 🚀
                    </a>

                    {/* Profile Avatar */}
                    <div className="landing-nav__profile-wrapper" ref={dropdownRef}>
                        <button
                            className="landing-nav__profile-btn"
                            onClick={() => setDropdownOpen((prev) => !prev)}
                            aria-label="View profile"
                        >
                            {initial}
                        </button>

                        {dropdownOpen && profile && (
                            <div className="landing-nav__profile-dropdown">
                                <div className="profile-dropdown__header">
                                    <div className="profile-dropdown__avatar">{initial}</div>
                                    <div>
                                        <div className="profile-dropdown__name">
                                            {profile.full_name || 'User'}
                                        </div>
                                        {profile.age > 0 && (
                                            <div className="profile-dropdown__age">
                                                {profile.age} years old
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="profile-dropdown__divider" />

                                {profile.interests?.length > 0 && (
                                    <div className="profile-dropdown__section">
                                        <div className="profile-dropdown__label">🔥 Interests</div>
                                        <div className="profile-dropdown__tags">
                                            {profile.interests.map((item, i) => (
                                                <span key={i} className="profile-dropdown__tag">{item}</span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {profile.goals?.length > 0 && (
                                    <div className="profile-dropdown__section">
                                        <div className="profile-dropdown__label">🎯 Goals</div>
                                        <div className="profile-dropdown__tags">
                                            {profile.goals.map((item, i) => (
                                                <span key={i} className="profile-dropdown__tag profile-dropdown__tag--goal">{item}</span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {profile.fears?.length > 0 && (
                                    <div className="profile-dropdown__section">
                                        <div className="profile-dropdown__label">🫣 Fears</div>
                                        <div className="profile-dropdown__tags">
                                            {profile.fears.map((item, i) => (
                                                <span key={i} className="profile-dropdown__tag profile-dropdown__tag--fear">{item}</span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {profile.close_people?.length > 0 && (
                                    <div className="profile-dropdown__section">
                                        <div className="profile-dropdown__label">👥 Close People</div>
                                        <div className="profile-dropdown__people">
                                            {profile.close_people.map((p, i) => (
                                                <div key={i} className="profile-dropdown__person">
                                                    <span>{p.name}</span>
                                                    <span className="profile-dropdown__relation">{p.relation}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div className="profile-dropdown__divider" />
                                <a href="/onboarding" className="profile-dropdown__edit-btn">
                                    ✏️ Edit Profile
                                </a>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    );
}

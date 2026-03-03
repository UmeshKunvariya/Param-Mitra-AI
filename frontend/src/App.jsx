import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Onboarding from './pages/Onboarding';
import Chat from './pages/Chat';
import RageMode from './pages/RageMode';
import PersonalStatus from './pages/PersonalStatus';
import FoodyBuddy from './pages/FoodyBuddy';
import LandingPage from './pages/LandingPage';
import FloatingParticles from './components/FloatingParticles';

export default function App() {
    const location = useLocation();
    const isLanding = location.pathname === '/';

    // Force light mode on non-landing pages
    useEffect(() => {
        if (!isLanding) {
            document.documentElement.setAttribute('data-theme', 'light');
        } else {
            document.documentElement.removeAttribute('data-theme');
        }
    }, [isLanding]);

    return (
        <div className={`app-container ${isLanding ? '' : 'light'}`}>
            {!isLanding && <FloatingParticles />}
            <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/onboarding" element={<Onboarding />} />
                <Route path="/chat" element={<Chat />} />
                <Route path="/rage-mode" element={<RageMode />} />
                <Route path="/personal-status" element={<PersonalStatus />} />
                <Route path="/foody-buddy" element={<FoodyBuddy />} />
                <Route path="*" element={<Navigate to="/" />} />
            </Routes>
        </div>
    );
}

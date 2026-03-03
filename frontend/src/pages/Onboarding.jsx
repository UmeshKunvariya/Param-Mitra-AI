import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../api/client';
import Mascot from '../components/Mascot';

const STEPS = [
    {
        key: 'name',
        title: 'What should I call you?',
        subtitle: "Let's start with the basics 😊",
        mascot: 'hello',
        mascotMsg: "Hi there! I'm Param Mitra!",
        fields: [
            { name: 'full_name', label: 'Your Full Name', type: 'text', placeholder: 'e.g. Umesh Kumar' },
            { name: 'age', label: 'Your Age', type: 'number', placeholder: 'e.g. 22' },
        ],
    },
    {
        key: 'interests',
        title: 'What lights you up? 🔥',
        subtitle: 'Tell me your passions & interests',
        mascot: 'cool',
        mascotMsg: "This is going to be fun!",
        fields: [
            { name: 'interests', label: 'Interests (comma separated)', type: 'tags', placeholder: 'e.g. coding, music, gaming, cricket' },
        ],
    },
    {
        key: 'goals',
        title: "What's the dream? 🎯",
        subtitle: 'Share your goals — I\'ll help you crush them',
        mascot: 'celebrate',
        mascotMsg: "Dream big! 🚀",
        fields: [
            { name: 'goals', label: 'Your Goals (comma separated)', type: 'tags', placeholder: 'e.g. get fit, learn AI, build a startup' },
        ],
    },
    {
        key: 'fears',
        title: 'What scares you? 🫣',
        subtitle: "It's okay — real friends share fears too",
        mascot: 'love',
        mascotMsg: "I've got your back 💜",
        fields: [
            { name: 'fears', label: 'Your Fears (comma separated)', type: 'tags', placeholder: 'e.g. public speaking, failure, spiders' },
        ],
    },
    {
        key: 'people',
        title: 'Who matters most? 👥',
        subtitle: 'Your close people — so I can suggest "Call Mom!" when needed',
        mascot: 'happy',
        mascotMsg: "Family & friends matter!",
        fields: [
            { name: 'person_name', label: 'Name', type: 'text', placeholder: 'e.g. Mom' },
            { name: 'person_relation', label: 'Relation', type: 'text', placeholder: 'e.g. Mother' },
            { name: 'person_phone', label: 'Phone', type: 'tel', placeholder: 'e.g. +91 98765 43210' },
        ],
        isRepeatable: true,
    },
    {
        key: 'medical',
        title: 'Any health stuff I should know? 🏥',
        subtitle: 'Totally optional — helps me give better advice',
        mascot: 'thinking',
        mascotMsg: "Your privacy is sacred 🔒",
        fields: [
            { name: 'medical_info', label: 'Medical Info (optional)', type: 'textarea', placeholder: 'e.g. allergic to peanuts, mild asthma...' },
        ],
    },
];

export default function Onboarding() {
    const [step, setStep] = useState(0);
    const [formData, setFormData] = useState({
        full_name: '', age: '', interests: '', goals: '', fears: '',
        medical_info: '', close_people: [],
    });
    const [personName, setPersonName] = useState('');
    const [personRelation, setPersonRelation] = useState('');
    const [personPhone, setPersonPhone] = useState('');
    const [saving, setSaving] = useState(false);
    const navigate = useNavigate();

    const current = STEPS[step];
    const progress = ((step + 1) / STEPS.length) * 100;

    const handleChange = (name, value) => {
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const addPerson = () => {
        if (personName.trim()) {
            setFormData((prev) => ({
                ...prev,
                close_people: [...prev.close_people, { name: personName, relation: personRelation, phone: personPhone }],
            }));
            setPersonName('');
            setPersonRelation('');
            setPersonPhone('');
        }
    };

    const next = () => {
        if (step < STEPS.length - 1) setStep(step + 1);
        else saveProfile();
    };

    const back = () => {
        if (step > 0) setStep(step - 1);
    };

    const saveProfile = async () => {
        setSaving(true);
        try {
            const payload = {
                full_name: formData.full_name,
                age: parseInt(formData.age) || 0,
                interests: formData.interests ? formData.interests.split(',').map((s) => s.trim()).filter(Boolean) : [],
                goals: formData.goals ? formData.goals.split(',').map((s) => s.trim()).filter(Boolean) : [],
                fears: formData.fears ? formData.fears.split(',').map((s) => s.trim()).filter(Boolean) : [],
                medical_info: formData.medical_info,
                close_people: formData.close_people,
            };
            await api.put('/profile/', payload);
            navigate('/chat');
        } catch (err) {
            console.error('Failed to save profile:', err);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            position: 'relative',
            zIndex: 1,
        }}>
            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-strong"
                style={{
                    width: '100%',
                    maxWidth: 500,
                    borderRadius: 'var(--radius-xl)',
                    padding: '36px 32px',
                    boxShadow: 'var(--shadow-glow)',
                }}
            >
                {/* Progress */}
                <div style={{ marginBottom: 24 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--primary)' }}>
                            Step {step + 1} of {STEPS.length}
                        </span>
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {Math.round(progress)}%
                        </span>
                    </div>
                    <div className="progress-bar">
                        <motion.div
                            className="progress-fill"
                            animate={{ width: `${progress}%` }}
                            transition={{ duration: 0.5, ease: 'easeOut' }}
                        />
                    </div>
                </div>

                {/* Mascot */}
                <div style={{ textAlign: 'center', marginBottom: 20 }}>
                    <Mascot state={current.mascot} size={50} message={current.mascotMsg} />
                </div>

                {/* Step Content */}
                <AnimatePresence mode="wait">
                    <motion.div
                        key={current.key}
                        initial={{ opacity: 0, x: 30 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -30 }}
                        transition={{ duration: 0.3 }}
                    >
                        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>
                            {current.title}
                        </h2>
                        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 24 }}>
                            {current.subtitle}
                        </p>

                        {current.isRepeatable ? (
                            /* Close People repeatable section */
                            <div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                                    <input
                                        className="input-field"
                                        type="text"
                                        placeholder="Name"
                                        value={personName}
                                        onChange={(e) => setPersonName(e.target.value)}
                                        style={{ flex: '1 1 120px' }}
                                    />
                                    <input
                                        className="input-field"
                                        type="text"
                                        placeholder="Relation"
                                        value={personRelation}
                                        onChange={(e) => setPersonRelation(e.target.value)}
                                        style={{ flex: '1 1 120px' }}
                                    />
                                    <input
                                        className="input-field"
                                        type="tel"
                                        placeholder="Phone"
                                        value={personPhone}
                                        onChange={(e) => setPersonPhone(e.target.value)}
                                        style={{ flex: '1 1 140px' }}
                                    />
                                    <motion.button
                                        type="button"
                                        onClick={addPerson}
                                        className="btn-primary"
                                        style={{ padding: '10px 16px', fontSize: 18 }}
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                    >
                                        +
                                    </motion.button>
                                </div>
                                {formData.close_people.length > 0 && (
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                                        {formData.close_people.map((p, i) => (
                                            <motion.span
                                                key={i}
                                                initial={{ scale: 0 }}
                                                animate={{ scale: 1 }}
                                                style={{
                                                    padding: '6px 14px',
                                                    background: 'var(--gradient-primary)',
                                                    color: 'white',
                                                    borderRadius: 20,
                                                    fontSize: 13,
                                                    fontWeight: 500,
                                                }}
                                            >
                                                {p.name} ({p.relation}){p.phone ? ` 📞 ${p.phone}` : ''}
                                            </motion.span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ) : (
                            /* Regular fields */
                            current.fields.map((field) => (
                                <div key={field.name} style={{ marginBottom: 16 }}>
                                    <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                                        {field.label}
                                    </label>
                                    {field.type === 'textarea' ? (
                                        <textarea
                                            className="input-field"
                                            placeholder={field.placeholder}
                                            value={formData[field.name] || ''}
                                            onChange={(e) => handleChange(field.name, e.target.value)}
                                            rows={3}
                                            style={{ resize: 'vertical' }}
                                        />
                                    ) : (
                                        <input
                                            className="input-field"
                                            type={field.type === 'tags' ? 'text' : field.type}
                                            placeholder={field.placeholder}
                                            value={formData[field.name] || ''}
                                            onChange={(e) => handleChange(field.name, e.target.value)}
                                        />
                                    )}
                                </div>
                            ))
                        )}
                    </motion.div>
                </AnimatePresence>

                {/* Navigation */}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 28 }}>
                    <motion.button
                        type="button"
                        className="btn-ghost"
                        onClick={back}
                        disabled={step === 0}
                        style={{ opacity: step === 0 ? 0.3 : 1 }}
                        whileHover={step > 0 ? { scale: 1.03 } : {}}
                        whileTap={step > 0 ? { scale: 0.97 } : {}}
                    >
                        ← Back
                    </motion.button>
                    <motion.button
                        type="button"
                        className="btn-primary"
                        onClick={next}
                        disabled={saving}
                        style={{ minWidth: 140 }}
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                    >
                        {saving ? (
                            <span style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                                <span className="typing-dot" style={{ width: 5, height: 5 }}></span>
                                <span className="typing-dot" style={{ width: 5, height: 5 }}></span>
                                <span className="typing-dot" style={{ width: 5, height: 5 }}></span>
                            </span>
                        ) : step === STEPS.length - 1 ? (
                            "Start Chatting! 🎉"
                        ) : (
                            "Next →"
                        )}
                    </motion.button>
                </div>
            </motion.div>
        </div>
    );
}

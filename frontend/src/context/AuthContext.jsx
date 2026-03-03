import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

/**
 * No-auth provider — always authenticated as the default user (id=1).
 * Login / signup / logout are no-ops so components that reference them won't crash.
 */
export function AuthProvider({ children }) {
    const [user] = useState({ id: 1, username: 'Param', has_profile: true });

    const login = async () => user;
    const signup = async () => user;
    const logout = () => { };

    return (
        <AuthContext.Provider value={{
            user,
            token: 'no-auth',
            loading: false,
            login,
            signup,
            logout,
            isAuthenticated: true,
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
}

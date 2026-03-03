import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ReactLenis } from 'lenis/react'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <BrowserRouter>
            <ReactLenis root options={{ lerp: 0.08, duration: 1.2, smoothWheel: true }}>
                <AuthProvider>
                    <App />
                </AuthProvider>
            </ReactLenis>
        </BrowserRouter>
    </React.StrictMode>,
)


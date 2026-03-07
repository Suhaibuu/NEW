import { createContext, useContext, useState, useCallback } from 'react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([])

    const addToast = useCallback((msg, type = 'success', duration = 3500) => {
        const id = Date.now() + Math.random()
        setToasts(prev => [...prev, { id, msg, type }])
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), duration)
    }, [])

    const dismiss = useCallback((id) => {
        setToasts(prev => prev.filter(t => t.id !== id))
    }, [])

    return (
        <ToastContext.Provider value={{ toast: addToast }}>
            {children}
            <div style={{
                position: 'fixed', bottom: '24px', right: '24px',
                display: 'flex', flexDirection: 'column', gap: '10px',
                zIndex: 9999, maxWidth: '360px', width: '90vw',
            }}>
                {toasts.map(t => (
                    <div
                        key={t.id}
                        onClick={() => dismiss(t.id)}
                        style={{
                            padding: '12px 16px',
                            borderRadius: '10px',
                            cursor: 'pointer',
                            fontFamily: 'Arial, sans-serif',
                            fontSize: '14px',
                            fontWeight: 500,
                            boxShadow: '0 4px 20px rgba(0,0,0,0.25)',
                            animation: 'slideInToast 0.25s ease',
                            display: 'flex', alignItems: 'center', gap: '10px',
                            background:
                                t.type === 'error' ? '#1a0a0a' :
                                t.type === 'warn'  ? '#1a1400' : '#0a1a0f',
                            border: `1px solid ${
                                t.type === 'error' ? '#ef4444' :
                                t.type === 'warn'  ? '#f59e0b' : '#22c55e'
                            }`,
                            color:
                                t.type === 'error' ? '#fca5a5' :
                                t.type === 'warn'  ? '#fde68a' : '#86efac',
                        }}
                    >
                        <span style={{ fontSize: '16px' }}>
                            {t.type === 'error' ? '✕' : t.type === 'warn' ? '⚠' : '✓'}
                        </span>
                        <span style={{ flex: 1 }}>{t.msg}</span>
                    </div>
                ))}
            </div>
            <style>{`@keyframes slideInToast { from { opacity:0; transform:translateX(40px) } to { opacity:1; transform:translateX(0) } }`}</style>
        </ToastContext.Provider>
    )
}

export const useToast = () => useContext(ToastContext)

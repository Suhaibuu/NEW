import { createContext, useContext, useState, useCallback } from 'react'

/**
 * Toast Notification System
 * Provides a global toast context for displaying success, error,
 * and warning messages across the application.
 * 
 * Usage:
 *   const { toast } = useToast()
 *   toast('Profile saved!', 'success')
 *   toast('Something went wrong', 'error')
 *   toast('Connection slow', 'warn')
 */
const ToastContext = createContext(null)

/**
 * ToastProvider — wraps the app to provide toast notifications.
 * Manages a queue of toast messages with auto-dismiss.
 * Supports three types: 'success' (default), 'error', and 'warn'.
 */
export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([])

    /**
     * Add a new toast message
     * @param {string} msg - The message to display
     * @param {'success'|'error'|'warn'} type - Toast type (affects color/icon)
     * @param {number} duration - Auto-dismiss delay in ms (default: 3500ms)
     */
    const addToast = useCallback((msg, type = 'success', duration = 3500) => {
        const id = Date.now() + Math.random()
        setToasts(prev => [...prev, { id, msg, type }])
        // Auto-dismiss after duration
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), duration)
    }, [])

    /** Manually dismiss a toast by its ID */
    const dismiss = useCallback((id) => {
        setToasts(prev => prev.filter(t => t.id !== id))
    }, [])

    // Icon mapping for each toast type
    const getIcon = (type) => {
        if (type === 'error') return '✕'
        if (type === 'warn') return '⚠'
        return '✓'
    }

    // Background color mapping for each toast type
    const getStyles = (type) => ({
        background: type === 'error' ? '#1a0a0a' : type === 'warn' ? '#1a1400' : '#0a1a0f',
        border: `1px solid ${type === 'error' ? '#ef4444' : type === 'warn' ? '#f59e0b' : '#22c55e'}`,
        color: type === 'error' ? '#fca5a5' : type === 'warn' ? '#fde68a' : '#86efac',
    })

    return (
        <ToastContext.Provider value={{ toast: addToast }}>
            {children}

            {/* Toast container — fixed to bottom-right corner */}
            <div style={{
                position: 'fixed', bottom: '24px', right: '24px',
                display: 'flex', flexDirection: 'column', gap: '10px',
                zIndex: 9999, maxWidth: '360px', width: '90vw',
            }}>
                {toasts.map(t => (
                    <div
                        key={t.id}
                        onClick={() => dismiss(t.id)}
                        role="alert"
                        aria-live="polite"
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
                            ...getStyles(t.type),
                        }}
                    >
                        {/* Toast icon */}
                        <span style={{ fontSize: '16px' }}>
                            {getIcon(t.type)}
                        </span>
                        {/* Toast message */}
                        <span style={{ flex: 1 }}>{t.msg}</span>
                    </div>
                ))}
            </div>

            {/* Toast slide-in animation */}
            <style>{`@keyframes slideInToast { from { opacity:0; transform:translateX(40px) } to { opacity:1; transform:translateX(0) } }`}</style>
        </ToastContext.Provider>
    )
}

/**
 * Custom hook to access the toast function.
 * Must be used within a ToastProvider.
 * @returns {{ toast: Function }} toast function to show notifications
 */
export const useToast = () => useContext(ToastContext)

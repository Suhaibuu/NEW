import { Component } from 'react'

export default class ErrorBoundary extends Component {
    state = { hasError: false, error: null }

    static getDerivedStateFromError(error) {
        return { hasError: true, error }
    }

    render() {
        if (!this.state.hasError) return this.props.children
        return (
            <div style={{
                minHeight: '100vh', display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                background: '#0f172a', color: '#f1f5f9',
                fontFamily: 'Arial, sans-serif', textAlign: 'center', padding: '24px',
            }}>
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>🛑</div>
                <h2 style={{ color: '#ef4444', marginBottom: '8px' }}>Something went wrong</h2>
                <p style={{ color: '#94a3b8', marginBottom: '24px', maxWidth: '400px' }}>
                    {this.state.error?.message || 'An unexpected error occurred.'}
                </p>
                <button
                    onClick={() => window.location.reload()}
                    style={{
                        padding: '10px 24px', borderRadius: '8px', border: 'none',
                        background: '#3b82f6', color: '#fff', cursor: 'pointer', fontSize: '14px',
                    }}
                >
                    Reload Page
                </button>
            </div>
        )
    }
}

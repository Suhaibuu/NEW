import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useAuth, getToken } from '../context/AuthContext'
import '../styles/MyRequests.css'

const api = axios.create()
api.interceptors.request.use(cfg => {
    cfg.headers.Authorization = `Bearer ${getToken()}`
    return cfg
})

const STATUS_COLORS = {
    pending: { bg: 'rgba(245,158,11,0.12)', border: '#f59e0b', color: '#f59e0b' },
    accepted: { bg: 'rgba(34,197,94,0.12)', border: '#22c55e', color: '#22c55e' },
    rejected: { bg: 'rgba(239,68,68,0.12)', border: '#ef4444', color: '#f87171' },
    completed: { bg: 'rgba(59,130,246,0.12)', border: '#3b82f6', color: '#60a5fa' },
}
const STATUS_ICONS = { pending: '⏳', accepted: '✅', rejected: '❌', completed: '🏁' }

export default function MyRequests() {
    const { user, logout } = useAuth()
    const navigate = useNavigate()
    const [requests, setRequests] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    // feedbackMap: { [requestId]: feedbackDoc | null }
    const [feedbackMap, setFeedbackMap] = useState({})
    // Feedback modal state
    const [fbModal, setFbModal] = useState(null) // { requestId }
    const [fbRating, setFbRating] = useState(5)
    const [fbComment, setFbComment] = useState('')
    const [fbLoading, setFbLoading] = useState(false)

    useEffect(() => { fetchRequests() }, [])

    const fetchRequests = async () => {
        setLoading(true)
        try {
            const res = await api.get('/api/requests/my')
            setRequests(res.data)
            // Check feedback for all completed requests
            const completed = res.data.filter(r => r.status === 'completed')
            const fmap = {}
            await Promise.all(completed.map(async r => {
                try {
                    const fb = await api.get(`/api/feedback/request/${r._id}`)
                    fmap[r._id] = fb.data
                } catch { fmap[r._id] = null }
            }))
            setFeedbackMap(fmap)
        } catch { setError('Failed to load requests.') }
        finally { setLoading(false) }
    }

    const openFbModal = (requestId) => {
        setFbModal({ requestId })
        setFbRating(5)
        setFbComment('')
    }
    const closeFbModal = () => setFbModal(null)

    const submitFeedback = async (e) => {
        e.preventDefault()
        setFbLoading(true)
        try {
            const res = await api.post('/api/feedback', {
                requestId: fbModal.requestId,
                rating: fbRating,
                comment: fbComment,
            })
            setFeedbackMap(m => ({ ...m, [fbModal.requestId]: res.data.feedback }))
            closeFbModal()
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to submit feedback')
        } finally { setFbLoading(false) }
    }

    const handleLogout = () => { logout(); navigate('/login') }

    return (
        <div className="mreq-page">
            {/* Header */}
            <header className="mreq-header">
                <div className="mreq-brand">
                    <button className="back-btn" onClick={() => navigate('/map')}>← Map</button>
                    <span>📋 My Requests</span>
                </div>
                <div className="mreq-right">
                    <span className="mreq-user">👤 {user?.name}</span>
                    <button className="mreq-logout" onClick={handleLogout}>Sign Out</button>
                </div>
            </header>

            <main className="mreq-main">
                {loading && <div className="mreq-loading">Loading your requests…</div>}
                {error && <div className="mreq-error">{error}</div>}

                {!loading && requests.length === 0 && (
                    <div className="mreq-empty">
                        <div className="mreq-empty-icon">📭</div>
                        <p>No requests yet.</p>
                        <p>Go to the map and click a marker to request fuel or mechanic help.</p>
                        <button className="mreq-go-map" onClick={() => navigate('/map')}>📍 Go to Map</button>
                    </div>
                )}

                <div className="mreq-list">
                    {requests.map(r => {
                        const s = STATUS_COLORS[r.status] || STATUS_COLORS.pending
                        const alreadyRated = feedbackMap[r._id]
                        return (
                            <div key={r._id} className="mreq-card" style={{ borderLeftColor: s.border }}>
                                <div className="mreq-card-top">
                                    <div className="mreq-type">
                                        {r.type === 'fuel' ? '⛽ Fuel Delivery' : '🔧 Mechanic Help'}
                                    </div>
                                    <span className="mreq-status" style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}` }}>
                                        {STATUS_ICONS[r.status]} {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                                    </span>
                                </div>

                                <div className="mreq-provider">Provider: <strong>{r.providerName}</strong></div>

                                {r.type === 'fuel' && (
                                    <div className="mreq-detail">
                                        {r.fuelType} · {r.fuelQuantity} litres
                                    </div>
                                )}
                                {r.type === 'mechanic' && r.problem && (
                                    <div className="mreq-detail">"{r.problem}"</div>
                                )}

                                {r.note && (
                                    <div className="mreq-note">💬 {r.note}</div>
                                )}

                                <div className="mreq-time">
                                    {new Date(r.createdAt).toLocaleString()}
                                </div>

                                {/* Feedback area */}
                                {r.status === 'completed' && (
                                    <div className="mreq-feedback-row">
                                        {alreadyRated ? (
                                            <span className="feedback-submitted-badge">
                                                ⭐ You rated: {'★'.repeat(alreadyRated.rating)} ({alreadyRated.rating}/5)
                                            </span>
                                        ) : (
                                            <button className="btn-rate" onClick={() => openFbModal(r._id)}>
                                                ⭐ Rate this service
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
            </main>

            {/* ── Feedback Modal ── */}
            {fbModal && (
                <div className="fb-overlay" onClick={closeFbModal}>
                    <div className="fb-modal" onClick={e => e.stopPropagation()}>
                        <h3 className="fb-title">Rate Your Experience</h3>
                        <form onSubmit={submitFeedback}>
                            {/* Star rating */}
                            <div className="fb-stars">
                                {[1, 2, 3, 4, 5].map(n => (
                                    <button
                                        key={n} type="button"
                                        className={`fb-star ${fbRating >= n ? 'filled' : ''}`}
                                        onClick={() => setFbRating(n)}
                                    >★</button>
                                ))}
                            </div>
                            <p className="fb-rating-label">
                                {['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'][fbRating]}
                            </p>

                            <textarea
                                className="fb-comment"
                                placeholder="Leave a comment (optional)…"
                                value={fbComment}
                                onChange={e => setFbComment(e.target.value)}
                                rows={3}
                            />

                            <div className="fb-actions">
                                <button type="submit" className="fb-submit" disabled={fbLoading}>
                                    {fbLoading ? 'Submitting…' : 'Submit Feedback'}
                                </button>
                                <button type="button" className="fb-cancel" onClick={closeFbModal}>Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

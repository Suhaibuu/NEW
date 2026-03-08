import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import '../styles/ProviderDashboard.css'

const TABS = ['Requests', 'Feedback', 'Profile']

export default function MechanicDashboard() {
    const { user, logout } = useAuth()
    const navigate = useNavigate()

    const [activeTab, setActiveTab] = useState('Requests')
    const [profile, setProfile] = useState(null)
    const [requests, setRequests] = useState([])
    const [feedbacks, setFeedbacks] = useState([])
    const [filter, setFilter] = useState('all')
    const [loading, setLoading] = useState(false)
    const [toast, setToast] = useState(null)

    // Profile edit state
    const [editProfile, setEditProfile] = useState(null)
    const [newSkill, setNewSkill] = useState('')
    const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirm: '' })

    const showToast = (msg, type = 'success') => {
        setToast({ msg, type })
        setTimeout(() => setToast(null), 3000)
    }

    const handleLogout = () => { logout(); navigate('/login') }

    // Load profile once
    useEffect(() => { fetchProfile() }, [])

    // Load requests/feedback when tab changes + 30s poll when on Requests tab
    const pollRef = useRef(null)
    useEffect(() => {
        clearInterval(pollRef.current)
        if (activeTab === 'Requests') {
            fetchRequests()
            pollRef.current = setInterval(fetchRequests, 30000)
        }
        if (activeTab === 'Feedback') fetchFeedback()
        return () => clearInterval(pollRef.current)
    }, [activeTab, filter])

    const fetchProfile = async () => {
        try {
            const res = await api.get('/api/profile')
            setProfile(res.data)
            setEditProfile({ ...res.data })
        } catch { showToast('Failed to load profile', 'error') }
    }

    const fetchRequests = async () => {
        setLoading(true)
        try {
            // Server derives provider identity from JWT — no providerId param needed
            const res = await api.get('/api/requests/incoming')
            let data = res.data
            if (filter !== 'all') data = data.filter(r => r.status === filter)
            setRequests(data)
        } catch { showToast('Failed to load requests', 'error') }
        finally { setLoading(false) }
    }

    const fetchFeedback = async () => {
        if (!profile?._id) return
        setLoading(true)
        try {
            const res = await api.get(`/api/feedback/provider/${profile._id}`)
            setFeedbacks(res.data)
        } catch { showToast('Failed to load feedback', 'error') }
        finally { setLoading(false) }
    }

    const acceptRequest = async (id) => {
        try {
            await api.patch(`/api/requests/${id}/accept`)
            showToast('Request accepted ✓')
            fetchRequests()
        } catch (err) {
            showToast(err.response?.data?.message || err.response?.data?.error || 'Failed to accept request', 'error')
        }
    }

    const rejectRequest = async (id) => {
        try {
            await api.patch(`/api/requests/${id}/reject`)
            showToast('Request rejected', 'warn')
            fetchRequests()
        } catch (err) {
            showToast(err.response?.data?.message || err.response?.data?.error || 'Failed to reject request', 'error')
        }
    }

    const completeRequest = async (id) => {
        try {
            await api.patch(`/api/requests/${id}/complete`)
            showToast('Marked as completed ✓')
            fetchRequests()
        } catch (err) {
            showToast(err.response?.data?.message || err.response?.data?.error || 'Failed to complete request', 'error')
        }
    }

    const toggleAvailability = async () => {
        if (!profile) return
        try {
            const res = await api.patch('/api/profile', { isAvailable: !profile.isAvailable })
            setProfile(res.data)
            showToast(res.data.isAvailable ? 'You are now Available' : 'You are now Unavailable', 'warn')
        } catch { showToast('Failed to update availability', 'error') }
    }

    const saveProfile = async (e) => {
        e.preventDefault()
        try {
            const res = await api.patch('/api/profile', {
                name: editProfile.name,
                phone: editProfile.phone,
                skills: editProfile.skills,
                serviceArea: editProfile.serviceArea,
                experience: Number(editProfile.experience),
                isAvailable: editProfile.isAvailable,
            })
            setProfile(res.data)
            showToast('Profile updated ✓')
        } catch { showToast('Failed to save profile', 'error') }
    }

    const changePassword = async (e) => {
        e.preventDefault()
        if (pwForm.newPassword !== pwForm.confirm)
            return showToast('Passwords do not match', 'error')
        try {
            await api.patch('/api/profile/password', {
                currentPassword: pwForm.currentPassword,
                newPassword: pwForm.newPassword,
            })
            showToast('Password changed ✓')
            setPwForm({ currentPassword: '', newPassword: '', confirm: '' })
        } catch (err) {
            showToast(err.response?.data?.message || 'Failed to change password', 'error')
        }
    }

    const addSkill = () => {
        if (!newSkill.trim()) return
        setEditProfile(p => ({ ...p, skills: [...(p.skills || []), newSkill.trim()] }))
        setNewSkill('')
    }
    const removeSkill = (idx) => {
        setEditProfile(p => ({ ...p, skills: p.skills.filter((_, i) => i !== idx) }))
    }

    const pendingCount = requests.filter(r => r.status === 'pending').length

    return (
        <div className="provider-page">

            {/* ── Header ── */}
            <header className="provider-header">
                <div className="provider-brand">
                    <span>🔧</span>
                    <span>Mechanic Dashboard</span>
                </div>
                <div className="provider-header-right">
                    <div className="avail-toggle" onClick={toggleAvailability}>
                        <button
                            className={`toggle-switch ${profile?.isAvailable ? 'on' : ''}`}
                            title="Toggle availability"
                        />
                        <span>{profile?.isAvailable ? 'Available' : 'Unavailable'}</span>
                    </div>
                    <span className="provider-badge">🔧 {user?.name}</span>
                    <button className="provider-logout" onClick={handleLogout}>Sign Out</button>
                </div>
            </header>

            {/* ── Tabs ── */}
            <nav
                className="provider-tabs"
                style={{ '--tab-index': TABS.indexOf(activeTab), '--tab-count': TABS.length }}
            >
                {TABS.map(tab => (
                    <button
                        key={tab}
                        className={`provider-tab ${activeTab === tab ? 'active' : ''}`}
                        onClick={() => { setActiveTab(tab); setFilter('all') }}
                    >
                        {tab}
                        {tab === 'Requests' && pendingCount > 0 && (
                            <span className="req-badge">{pendingCount}</span>
                        )}
                    </button>
                ))}
            </nav>

            {/* ── Toast ── */}
            {toast && <div className={`provider-toast ${toast.type}`}>{toast.msg}</div>}

            <main className="provider-main"><div className="provider-main-inner">

                {/* ══ REQUESTS ══ */}
                {activeTab === 'Requests' && (
                    <div>
                        {/* Stats row */}
                        <div className="prov-stats-grid" style={{ marginBottom: '24px' }}>
                            <div className="prov-stat-card">
                                <div className="prov-stat-icon">⏳</div>
                                <div className="prov-stat-value">{requests.filter(r => r.status === 'pending').length}</div>
                                <div className="prov-stat-label">Pending</div>
                            </div>
                            <div className="prov-stat-card">
                                <div className="prov-stat-icon">✅</div>
                                <div className="prov-stat-value">{requests.filter(r => r.status === 'accepted').length}</div>
                                <div className="prov-stat-label">Accepted</div>
                            </div>
                            <div className="prov-stat-card">
                                <div className="prov-stat-icon">🏁</div>
                                <div className="prov-stat-value">{requests.filter(r => r.status === 'completed').length}</div>
                                <div className="prov-stat-label">Completed</div>
                            </div>
                            <div className="prov-stat-card">
                                <div className="prov-stat-icon">⭐</div>
                                <div className="prov-stat-value">{profile?.rating?.toFixed(1) ?? '—'}</div>
                                <div className="prov-stat-label">Rating</div>
                            </div>
                        </div>

                        <div className="section-header">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <h2 className="section-title">Service Requests</h2>
                                <button className="refresh-btn" onClick={fetchRequests} title="Refresh">↻</button>
                            </div>
                            <div className="filter-bar">
                                {['all', 'pending', 'accepted', 'completed', 'rejected'].map(f => (
                                    <button
                                        key={f}
                                        className={`filter-btn ${filter === f ? 'active' : ''}`}
                                        onClick={() => setFilter(f)}
                                    >
                                        {f.charAt(0).toUpperCase() + f.slice(1)}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {loading ? <div className="spinner">Loading…</div> : (
                            requests.length === 0
                                ? <div className="empty-state">📭 No requests found.</div>
                                : <div className="req-list">
                                    {requests.map(r => (
                                        <div key={r._id} className="req-card">
                                            <div className="req-card-top">
                                                <div style={{ display: 'flex', alignItems: 'flex-start' }}>
                                                    <div className="req-type-icon">🔧</div>
                                                    <div className="req-info">
                                                        <div className="req-customer">👤 {r.customerName}</div>
                                                        <div className="req-detail">📞 {r.customerPhone} &nbsp;·&nbsp; 🕒 {new Date(r.createdAt).toLocaleString()}</div>
                                                        {r.problem && <div className="req-problem">"{r.problem}"</div>}
                                                    </div>
                                                </div>
                                                <span className={`status-pill ${r.status}`}>{r.status}</span>
                                            </div>
                                            <div className="req-card-actions">
                                                {r.status === 'pending' && (
                                                    <>
                                                        <button className="btn-accept" onClick={() => acceptRequest(r._id)}>✓ Accept</button>
                                                        <button className="btn-reject" onClick={() => rejectRequest(r._id)}>✗ Reject</button>
                                                    </>
                                                )}
                                                {r.status === 'accepted' && (
                                                    <button className="btn-complete" onClick={() => completeRequest(r._id)}>🏁 Mark Completed</button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                        )}
                    </div>
                )}

                {/* ══ FEEDBACK ══ */}
                {activeTab === 'Feedback' && (
                    <div>
                        {profile?.rating > 0 && (
                            <div className="avg-rating-banner">
                                <div className="avg-num">⭐ {profile.rating.toFixed(1)}</div>
                                <div>
                                    <div style={{ fontWeight: 600 }}>Average Rating</div>
                                    <div className="avg-label">From {feedbacks.length} review{feedbacks.length !== 1 ? 's' : ''}</div>
                                </div>
                            </div>
                        )}
                        <h2 className="section-title">Customer Feedback</h2>
                        {loading ? <div className="spinner">Loading…</div> : (
                            feedbacks.length === 0
                                ? <div className="empty-state">⭐ No feedback yet.</div>
                                : <div className="feedback-list">
                                    {feedbacks.map(f => (
                                        <div key={f._id} className="feedback-card">
                                            <div className="feedback-header">
                                                <span className="feedback-customer">👤 {f.customerName}</span>
                                                <span className="feedback-date">{new Date(f.createdAt).toLocaleDateString()}</span>
                                            </div>
                                            <div className="star-row">{'★'.repeat(f.rating)}{'☆'.repeat(5 - f.rating)}</div>
                                            {f.comment && <div className="feedback-comment">"{f.comment}"</div>}
                                        </div>
                                    ))}
                                </div>
                        )}
                    </div>
                )}

                {/* ══ PROFILE ══ */}
                {activeTab === 'Profile' && editProfile && (
                    <div>
                        <h2 className="section-title">My Profile</h2>
                        <form className="profile-form" onSubmit={saveProfile}>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Full Name</label>
                                    <input
                                        value={editProfile.name || ''}
                                        onChange={e => setEditProfile(p => ({ ...p, name: e.target.value }))}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Phone</label>
                                    <input
                                        value={editProfile.phone || ''}
                                        onChange={e => setEditProfile(p => ({ ...p, phone: e.target.value }))}
                                    />
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Service Area</label>
                                    <input
                                        value={editProfile.serviceArea || ''}
                                        onChange={e => setEditProfile(p => ({ ...p, serviceArea: e.target.value }))}
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Experience (years)</label>
                                    <input
                                        type="number" min="0"
                                        value={editProfile.experience || 1}
                                        onChange={e => setEditProfile(p => ({ ...p, experience: e.target.value }))}
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label>Skills</label>
                                <div className="skills-input-row">
                                    <input
                                        placeholder="e.g. Tyre Change"
                                        value={newSkill}
                                        onChange={e => setNewSkill(e.target.value)}
                                        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill() } }}
                                    />
                                    <button type="button" className="btn-addskill" onClick={addSkill}>+ Add</button>
                                </div>
                                <div className="skills-tags">
                                    {(editProfile.skills || []).map((s, i) => (
                                        <span key={i} className="skill-tag">
                                            {s}
                                            <button type="button" onClick={() => removeSkill(i)}>✕</button>
                                        </span>
                                    ))}
                                </div>
                            </div>

                            <div className="form-actions">
                                <button type="submit" className="btn-save">Save Changes</button>
                            </div>
                        </form>

                        {/* Password change */}
                        <div className="profile-form" style={{ marginTop: '24px' }}>
                            <div className="password-section">
                                <h3>Change Password</h3>
                                <form onSubmit={changePassword}>
                                    <div className="form-group">
                                        <label>Current Password</label>
                                        <input type="password"
                                            value={pwForm.currentPassword}
                                            onChange={e => setPwForm(p => ({ ...p, currentPassword: e.target.value }))}
                                            required
                                        />
                                    </div>
                                    <div className="form-row">
                                        <div className="form-group">
                                            <label>New Password</label>
                                            <input type="password"
                                                value={pwForm.newPassword}
                                                onChange={e => setPwForm(p => ({ ...p, newPassword: e.target.value }))}
                                                required
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label>Confirm Password</label>
                                            <input type="password"
                                                value={pwForm.confirm}
                                                onChange={e => setPwForm(p => ({ ...p, confirm: e.target.value }))}
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div className="form-actions">
                                        <button type="submit" className="btn-save">Update Password</button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                )}
            </div></main>
        </div>
    )
}

import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import '../styles/ProviderDashboard.css'

const FUEL_TYPES = ['Petrol', 'Diesel', 'CNG', 'EV']
const TABS = ['Requests', 'Feedback', 'Profile']

export default function StationDashboard() {
    const { user, logout } = useAuth()
    const navigate = useNavigate()

    const [activeTab, setActiveTab] = useState('Requests')
    const [profile, setProfile] = useState(null)
    const [requests, setRequests] = useState([])
    const [feedbacks, setFeedbacks] = useState([])
    const [filter, setFilter] = useState('all')
    const [loading, setLoading] = useState(false)
    const [toast, setToast] = useState(null)

    // Profile edit
    const [editProfile, setEditProfile] = useState(null)
    const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirm: '' })

    const showToast = (msg, type = 'success') => {
        setToast({ msg, type })
        setTimeout(() => setToast(null), 3000)
    }

    const handleLogout = () => { logout(); navigate('/login') }

    useEffect(() => { fetchProfile() }, [])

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
            setEditProfile({ ...res.data, pricePerLitre: { ...res.data.pricePerLitre } })
        } catch { showToast('Failed to load profile', 'error') }
    }

    const fetchRequests = async () => {
        setLoading(true)
        try {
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
            showToast('Order completed ✓')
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
            showToast(res.data.isAvailable ? 'Station is now Open' : 'Station is now Closed', 'warn')
        } catch { showToast('Failed to update', 'error') }
    }

    const toggleFuelType = (ft) => {
        setEditProfile(p => {
            const has = (p.fuelTypes || []).includes(ft)
            return { ...p, fuelTypes: has ? p.fuelTypes.filter(x => x !== ft) : [...(p.fuelTypes || []), ft] }
        })
    }

    const saveProfile = async (e) => {
        e.preventDefault()
        try {
            const res = await api.patch('/api/profile', {
                name: editProfile.name,
                phone: editProfile.phone,
                address: editProfile.address,
                fuelTypes: editProfile.fuelTypes,
                pricePerLitre: editProfile.pricePerLitre,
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

    const pendingCount = requests.filter(r => r.status === 'pending').length

    return (
        <div className="provider-page">

            {/* ── Header ── */}
            <header className="provider-header">
                <div className="provider-brand">
                    <span>⛽</span>
                    <span>Station Dashboard</span>
                </div>
                <div className="provider-header-right">
                    <div className="avail-toggle" onClick={toggleAvailability}>
                        <button
                            className={`toggle-switch ${profile?.isAvailable ? 'on' : ''}`}
                            title="Toggle open/closed"
                        />
                        <span>{profile?.isAvailable ? 'Open' : 'Closed'}</span>
                    </div>
                    <span className="provider-badge">⛽ {user?.name}</span>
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
                        <div className="prov-stats-grid" style={{ marginBottom: '24px' }}>
                            <div className="prov-stat-card">
                                <div className="prov-stat-icon">⏳</div>
                                <div className="prov-stat-value">{requests.filter(r => r.status === 'pending').length}</div>
                                <div className="prov-stat-label">Pending</div>
                            </div>
                            <div className="prov-stat-card">
                                <div className="prov-stat-icon">🚛</div>
                                <div className="prov-stat-value">{requests.filter(r => r.status === 'accepted').length}</div>
                                <div className="prov-stat-label">Processing</div>
                            </div>
                            <div className="prov-stat-card">
                                <div className="prov-stat-icon">✅</div>
                                <div className="prov-stat-value">{requests.filter(r => r.status === 'completed').length}</div>
                                <div className="prov-stat-label">Delivered</div>
                            </div>
                            <div className="prov-stat-card">
                                <div className="prov-stat-icon">⭐</div>
                                <div className="prov-stat-value">{profile?.rating?.toFixed(1) ?? '—'}</div>
                                <div className="prov-stat-label">Rating</div>
                            </div>
                        </div>

                        <div className="section-header">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <h2 className="section-title">Fuel Delivery Requests</h2>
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
                                                    <div className="req-type-icon">⛽</div>
                                                    <div className="req-info">
                                                        <div className="req-customer">👤 {r.customerName}</div>
                                                        <div className="req-detail">
                                                            📞 {r.customerPhone} &nbsp;·&nbsp;
                                                            ⛽ {r.fuelType} – {r.fuelQuantity}L &nbsp;·&nbsp;
                                                            🕒 {new Date(r.createdAt).toLocaleString()}
                                                        </div>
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
                                                    <button className="btn-complete" onClick={() => completeRequest(r._id)}>✅ Mark Delivered</button>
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
                        <h2 className="section-title">Station Profile</h2>
                        <form className="profile-form" onSubmit={saveProfile}>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Station Name</label>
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
                            <div className="form-group">
                                <label>Address</label>
                                <input
                                    value={editProfile.address || ''}
                                    onChange={e => setEditProfile(p => ({ ...p, address: e.target.value }))}
                                />
                            </div>

                            {/* Fuel types */}
                            <div className="form-group">
                                <label>Fuel Types Available</label>
                                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '6px' }}>
                                    {FUEL_TYPES.map(ft => (
                                        <label key={ft} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', color: 'var(--text)' }}>
                                            <input
                                                type="checkbox"
                                                checked={(editProfile.fuelTypes || []).includes(ft)}
                                                onChange={() => toggleFuelType(ft)}
                                                style={{ width: 'auto' }}
                                            />
                                            {ft}
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {/* Prices */}
                            <div className="form-group">
                                <label>Price per Litre (₹)</label>
                                <div className="price-grid">
                                    {['Petrol', 'Diesel', 'CNG'].map(ft => (
                                        (editProfile.fuelTypes || []).includes(ft) && (
                                            <div key={ft} className="price-item">
                                                <label>{ft}</label>
                                                <input
                                                    type="number" min="0" step="0.01"
                                                    value={editProfile.pricePerLitre?.[ft] ?? 0}
                                                    onChange={e => setEditProfile(p => ({
                                                        ...p,
                                                        pricePerLitre: { ...p.pricePerLitre, [ft]: Number(e.target.value) }
                                                    }))}
                                                />
                                            </div>
                                        )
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

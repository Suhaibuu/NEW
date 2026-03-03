import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useAuth, getToken } from '../context/AuthContext'
import '../styles/AdminDashboard.css'

// axios instance that always sends the JWT
const api = axios.create()
api.interceptors.request.use(cfg => {
    cfg.headers.Authorization = `Bearer ${getToken()}`
    return cfg
})

const TABS = ['Overview', 'Mechanics', 'Fuel Stations', 'Users']

export default function AdminDashboard() {
    const { user, logout } = useAuth()
    const navigate = useNavigate()

    const [activeTab, setActiveTab] = useState('Overview')
    const [stats, setStats] = useState(null)
    const [mechanics, setMechanics] = useState([])
    const [stations, setStations] = useState([])
    const [users, setUsers] = useState([])
    const [filter, setFilter] = useState('all')   // "all" | "pending" | "approved"
    const [loading, setLoading] = useState(false)
    const [toast, setToast] = useState(null)

    const showToast = (msg, type = 'success') => {
        setToast({ msg, type })
        setTimeout(() => setToast(null), 3000)
    }

    const handleLogout = () => { logout(); navigate('/login') }

    // Fetch stats on mount
    useEffect(() => { fetchStats() }, [])

    // Fetch data whenever tab or filter changes
    useEffect(() => {
        if (activeTab === 'Mechanics') fetchMechanics()
        if (activeTab === 'Fuel Stations') fetchStations()
        if (activeTab === 'Users') fetchUsers()
    }, [activeTab, filter])

    const fetchStats = async () => {
        try {
            const res = await api.get('/api/admin/stats')
            setStats(res.data)
        } catch { showToast('Failed to load stats', 'error') }
    }

    const fetchMechanics = async () => {
        setLoading(true)
        try {
            const res = await api.get('/api/admin/mechanics', { params: { status: filter === 'all' ? undefined : filter } })
            setMechanics(res.data)
        } catch { showToast('Failed to load mechanics', 'error') }
        finally { setLoading(false) }
    }

    const fetchStations = async () => {
        setLoading(true)
        try {
            const res = await api.get('/api/admin/stations', { params: { status: filter === 'all' ? undefined : filter } })
            setStations(res.data)
        } catch { showToast('Failed to load stations', 'error') }
        finally { setLoading(false) }
    }

    const fetchUsers = async () => {
        setLoading(true)
        try {
            const res = await api.get('/api/admin/users')
            setUsers(res.data)
        } catch { showToast('Failed to load users', 'error') }
        finally { setLoading(false) }
    }

    const approveMechanic = async (id) => {
        await api.patch(`/api/admin/mechanics/${id}/approve`)
        showToast('Mechanic approved ✓')
        fetchMechanics(); fetchStats()
    }
    const rejectMechanic = async (id) => {
        await api.patch(`/api/admin/mechanics/${id}/reject`)
        showToast('Mechanic rejected', 'warn')
        fetchMechanics(); fetchStats()
    }
    const deleteMechanic = async (id) => {
        if (!confirm('Delete this mechanic?')) return
        await api.delete(`/api/admin/mechanics/${id}`)
        showToast('Mechanic deleted', 'warn')
        fetchMechanics(); fetchStats()
    }

    const approveStation = async (id) => {
        await api.patch(`/api/admin/stations/${id}/approve`)
        showToast('Fuel station approved ✓')
        fetchStations(); fetchStats()
    }
    const rejectStation = async (id) => {
        await api.patch(`/api/admin/stations/${id}/reject`)
        showToast('Fuel station rejected', 'warn')
        fetchStations(); fetchStats()
    }
    const deleteStation = async (id) => {
        if (!confirm('Delete this station?')) return
        await api.delete(`/api/admin/stations/${id}`)
        showToast('Station deleted', 'warn')
        fetchStations(); fetchStats()
    }
    const deleteUser = async (id) => {
        if (!confirm('Delete this user?')) return
        await api.delete(`/api/admin/users/${id}`)
        showToast('User deleted', 'warn')
        fetchUsers()
    }

    return (
        <div className="admin-page">

            {/* ── Header ── */}
            <header className="admin-header">
                <div className="admin-brand">
                    <span>🛣️</span>
                    <span>OnRoad Admin</span>
                </div>
                <div className="admin-header-right">
                    <span className="admin-badge">🔑 {user?.name}</span>
                    <button className="admin-logout" onClick={handleLogout}>Sign Out</button>
                </div>
            </header>

            {/* ── Tabs ── */}
            <nav
                className="admin-tabs"
                style={{ '--tab-index': TABS.indexOf(activeTab), '--tab-count': TABS.length }}
            >
                {TABS.map(tab => (
                    <button
                        key={tab}
                        className={`admin-tab ${activeTab === tab ? 'active' : ''}`}
                        onClick={() => { setActiveTab(tab); setFilter('all') }}
                    >
                        {tab}
                        {tab === 'Mechanics' && stats?.pendingMechanics > 0 && <span className="pending-badge">{stats.pendingMechanics}</span>}
                        {tab === 'Fuel Stations' && stats?.pendingStations > 0 && <span className="pending-badge">{stats.pendingStations}</span>}
                    </button>
                ))}
            </nav>

            {/* ── Toast ── */}
            {toast && <div className={`admin-toast ${toast.type}`}>{toast.msg}</div>}

            <main className="admin-main">

                {/* ══ OVERVIEW ══ */}
                {activeTab === 'Overview' && (
                    <div>
                        <h2 className="section-title">Dashboard Overview</h2>
                        <div className="stats-grid">
                            <StatCard icon="🔧" label="Total Mechanics" value={stats?.mechanics ?? '…'} />
                            <StatCard icon="⛽" label="Total Fuel Stations" value={stats?.stations ?? '…'} />
                            <StatCard icon="👥" label="Total Users" value={stats?.users ?? '…'} />
                            <StatCard icon="⏳" label="Pending Mechanics" value={stats?.pendingMechanics ?? '…'} highlight />
                            <StatCard icon="⏳" label="Pending Stations" value={stats?.pendingStations ?? '…'} highlight />
                        </div>

                        <div className="overview-actions">
                            <h3>Quick Actions</h3>
                            <div className="action-btns">
                                <button className="act-btn" onClick={() => { setActiveTab('Mechanics'); setFilter('pending') }}>
                                    Review Pending Mechanics ({stats?.pendingMechanics ?? 0})
                                </button>
                                <button className="act-btn" onClick={() => { setActiveTab('Fuel Stations'); setFilter('pending') }}>
                                    Review Pending Stations ({stats?.pendingStations ?? 0})
                                </button>
                                <button className="act-btn secondary" onClick={() => navigate('/map')}>
                                    📍 View Map
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* ══ MECHANICS ══ */}
                {activeTab === 'Mechanics' && (
                    <div>
                        <div className="section-header">
                            <h2 className="section-title">Mechanics</h2>
                            <FilterBar filter={filter} setFilter={setFilter} />
                        </div>
                        {loading ? <Spinner /> : (
                            mechanics.length === 0
                                ? <Empty msg="No mechanics found." />
                                : <div className="cards-grid">
                                    {mechanics.map(m => (
                                        <div key={m._id} className={`provider-card ${m.isApproved ? 'approved' : 'pending'}`}>
                                            <div className="card-top">
                                                <span className="card-icon">🔧</span>
                                                <div>
                                                    <div className="card-name">{m.name}</div>
                                                    <div className="card-meta">📍 {m.serviceArea} · ⏱ {m.experience} yrs · ⭐ {m.rating}</div>
                                                    <div className="card-skills">{m.skills?.join(' · ')}</div>
                                                </div>
                                                <span className={`status-pill ${m.isApproved ? 'approved' : 'pending'}`}>
                                                    {m.isApproved ? 'Approved' : 'Pending'}
                                                </span>
                                            </div>
                                            <div className="card-actions">
                                                {!m.isApproved && <button className="btn-approve" onClick={() => approveMechanic(m._id)}>✓ Approve</button>}
                                                {m.isApproved && <button className="btn-reject" onClick={() => rejectMechanic(m._id)}>✗ Revoke</button>}
                                                <button className="btn-delete" onClick={() => deleteMechanic(m._id)}>🗑 Delete</button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                        )}
                    </div>
                )}

                {/* ══ FUEL STATIONS ══ */}
                {activeTab === 'Fuel Stations' && (
                    <div>
                        <div className="section-header">
                            <h2 className="section-title">Fuel Stations</h2>
                            <FilterBar filter={filter} setFilter={setFilter} />
                        </div>
                        {loading ? <Spinner /> : (
                            stations.length === 0
                                ? <Empty msg="No fuel stations found." />
                                : <div className="cards-grid">
                                    {stations.map(s => (
                                        <div key={s._id} className={`provider-card ${s.isApproved ? 'approved' : 'pending'}`}>
                                            <div className="card-top">
                                                <span className="card-icon">⛽</span>
                                                <div>
                                                    <div className="card-name">{s.name}</div>
                                                    <div className="card-meta">📍 {s.address} · ☎ {s.phone}</div>
                                                    <div className="card-skills">{s.fuelTypes?.join(' · ')} · ₹{s.pricePerLitre?.Petrol}/L Petrol</div>
                                                </div>
                                                <span className={`status-pill ${s.isApproved ? 'approved' : 'pending'}`}>
                                                    {s.isApproved ? 'Approved' : 'Pending'}
                                                </span>
                                            </div>
                                            <div className="card-actions">
                                                {!s.isApproved && <button className="btn-approve" onClick={() => approveStation(s._id)}>✓ Approve</button>}
                                                {s.isApproved && <button className="btn-reject" onClick={() => rejectStation(s._id)}>✗ Revoke</button>}
                                                <button className="btn-delete" onClick={() => deleteStation(s._id)}>🗑 Delete</button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                        )}
                    </div>
                )}

                {/* ══ USERS ══ */}
                {activeTab === 'Users' && (
                    <div>
                        <h2 className="section-title">Registered Users</h2>
                        {loading ? <Spinner /> : (
                            <div className="users-table-wrap">
                                <table className="users-table">
                                    <thead>
                                        <tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Joined</th><th>Action</th></tr>
                                    </thead>
                                    <tbody>
                                        {users.map(u => (
                                            <tr key={u._id} className={u.role === 'admin' ? 'admin-row' : ''}>
                                                <td>{u.name}</td>
                                                <td>{u.email}</td>
                                                <td>{u.phone || '—'}</td>
                                                <td><span className={`role-tag ${u.role}`}>{u.role}</span></td>
                                                <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                                                <td>
                                                    {u.role !== 'admin'
                                                        ? <button className="btn-delete sm" onClick={() => deleteUser(u._id)}>🗑</button>
                                                        : <span className="protected-label">Protected</span>
                                                    }
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}
            </main>
        </div>
    )
}

/* ── Small reusable components ── */
function StatCard({ icon, label, value, highlight }) {
    return (
        <div className={`stat-card ${highlight ? 'highlight' : ''}`}>
            <div className="stat-icon">{icon}</div>
            <div className="stat-value">{value}</div>
            <div className="stat-label">{label}</div>
        </div>
    )
}
function FilterBar({ filter, setFilter }) {
    return (
        <div className="filter-bar">
            {['all', 'pending', 'approved'].map(f => (
                <button key={f} className={`filter-btn ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
            ))}
        </div>
    )
}
function Spinner() { return <div className="spinner">Loading…</div> }
function Empty({ msg }) { return <div className="empty-state">{msg}</div> }

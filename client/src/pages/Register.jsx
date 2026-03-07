import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'
import api from '../api/axios'
import LocationPicker from '../components/LocationPicker'
import '../styles/Auth.css'

const ROLES = [
    { value: 'customer', label: '🧑 Customer', desc: 'Find fuel & mechanics' },
    { value: 'mechanic', label: '🔧 Mechanic', desc: 'Offer roadside assistance' },
    { value: 'fuelstation', label: '⛽ Fuel Station', desc: 'Manage fuel delivery orders' },
]

export default function Register() {
    const { login } = useAuth()
    const { toast } = useToast()
    const navigate = useNavigate()

    const [role, setRole] = useState('customer')
    const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' })

    // Mechanic extras
    const [skills, setSkills] = useState('')
    const [serviceArea, setServiceArea] = useState('')
    const [experience, setExperience] = useState(1)

    // Station extras
    const [address, setAddress] = useState('')

    // Shared location (mechanic + station)
    const [coordinates, setCoordinates] = useState(null)   // { lat, lng } or null

    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

    const isProvider = role === 'mechanic' || role === 'fuelstation'

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')

        if (form.password !== form.confirmPassword) {
            setError('Passwords do not match.')
            return
        }
        if (isProvider && !coordinates) {
            setError('Please pin your location on the map.')
            return
        }

        setLoading(true)
        try {
            const payload = {
                name: form.name,
                email: form.email,
                phone: form.phone,
                password: form.password,
                role,
            }
            if (role === 'mechanic') {
                payload.skills = skills.split(',').map(s => s.trim()).filter(Boolean)
                payload.serviceArea = serviceArea
                payload.experience = Number(experience)
            }
            if (role === 'fuelstation') {
                payload.address = address
                payload.fuelTypes = ['Petrol']
            }
            if (isProvider && coordinates) {
                // GeoJSON expects [lng, lat]
                payload.coordinates = [coordinates.lng, coordinates.lat]
            }

            await api.post('/api/auth/register', payload)

            // Auto-login
            const loginRes = await api.post('/api/auth/login', {
                email: form.email,
                password: form.password,
            })
            const { token, user } = loginRes.data
            login(user, token)

            const routes = {
                customer: '/map',
                mechanic: '/mechanic/dashboard',
                fuelstation: '/station/dashboard',
            }
            navigate(routes[user.role] || '/map')
        } catch (err) {
            setError(err.response?.data?.message || 'Registration failed. Try again.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="auth-page">
            <div className="auth-card wide">
                <div className="auth-logo">🛣️</div>
                <h1 className="auth-title">Create account</h1>
                <p className="auth-subtitle">Join OnRoad Assist</p>

                {/* Role Selector */}
                <div className="role-selector">
                    {ROLES.map((r) => (
                        <button
                            key={r.value}
                            type="button"
                            className={`role-card ${role === r.value ? 'selected' : ''}`}
                            onClick={() => { setRole(r.value); setCoordinates(null); setError('') }}
                        >
                            <span className="role-icon">{r.label.split(' ')[0]}</span>
                            <span className="role-name">{r.label.split(' ').slice(1).join(' ')}</span>
                            <span className="role-desc">{r.desc}</span>
                        </button>
                    ))}
                </div>

                <form onSubmit={handleSubmit} className="auth-form">

                    {/* ── Basic fields ── */}
                    <div className="form-row">
                        <div className="form-group">
                            <label>{role === 'fuelstation' ? 'Station Name' : 'Full Name'}</label>
                            <input
                                type="text" name="name"
                                placeholder={role === 'fuelstation' ? 'HP Petrol Bunk, Mananthavady' : 'Your full name'}
                                value={form.name} onChange={handleChange} required
                            />
                        </div>
                        <div className="form-group">
                            <label>Phone</label>
                            <input
                                type="tel" name="phone" placeholder="9447xxxxxx"
                                value={form.phone} onChange={handleChange} required
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Email</label>
                        <input
                            type="email" name="email" placeholder="you@example.com"
                            value={form.email} onChange={handleChange} required
                        />
                    </div>

                    {/* ── Mechanic extras ── */}
                    {role === 'mechanic' && (
                        <>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Skills (comma-separated)</label>
                                    <input
                                        type="text" placeholder="Tyre Change, Engine Repair, Battery"
                                        value={skills} onChange={e => setSkills(e.target.value)}
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Experience (years)</label>
                                    <input
                                        type="number" min="0"
                                        value={experience} onChange={e => setExperience(e.target.value)}
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Service Area / City</label>
                                <input
                                    type="text" placeholder="e.g. Mananthavady, Kalpetta"
                                    value={serviceArea} onChange={e => setServiceArea(e.target.value)}
                                />
                            </div>
                        </>
                    )}

                    {/* ── Station extras ── */}
                    {role === 'fuelstation' && (
                        <div className="form-group">
                            <label>Station Address</label>
                            <input
                                type="text" placeholder="NH 766, near Panamaram Junction"
                                value={address} onChange={e => setAddress(e.target.value)}
                            />
                        </div>
                    )}

                    {/* ── Map picker (providers only) ── */}
                    {isProvider && (
                        <div className="form-group">
                            <label>Your Location on Map <span style={{ color: '#ef4444' }}>*</span></label>
                            <LocationPicker
                                onPick={(lat, lng) => setCoordinates({ lat, lng })}
                                value={coordinates}
                            />
                        </div>
                    )}

                    {/* ── Passwords ── */}
                    <div className="form-row">
                        <div className="form-group">
                            <label>Password</label>
                            <input
                                type="password" name="password" placeholder="••••••••"
                                value={form.password} onChange={handleChange} required
                            />
                        </div>
                        <div className="form-group">
                            <label>Confirm Password</label>
                            <input
                                type="password" name="confirmPassword" placeholder="••••••••"
                                value={form.confirmPassword} onChange={handleChange} required
                            />
                        </div>
                    </div>

                    {isProvider && (
                        <p className="auth-note">
                            ℹ️ {role === 'mechanic' ? 'Mechanic' : 'Station'} accounts require admin approval before going live on the map.
                        </p>
                    )}

                    {error && <div className="auth-error">⚠ {error}</div>}

                    <button type="submit" className="auth-btn" disabled={loading}>
                        {loading ? 'Creating account…' : `Register as ${ROLES.find(r => r.value === role)?.label}`}
                    </button>
                </form>

                <p className="auth-switch">
                    Already have an account? <Link to="/login">Sign in</Link>
                </p>
            </div>
        </div>
    )
}

import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import '../styles/Auth.css'

const ROLES = [
    { value: 'customer', label: '🧑 Customer', desc: 'Find fuel & mechanics' },
    { value: 'mechanic', label: '🔧 Mechanic', desc: 'Offer roadside assistance' },
    { value: 'fuelstation', label: '⛽ Fuel Station', desc: 'Manage fuel delivery orders' },
]

export default function Register() {
    const { login } = useAuth()
    const navigate = useNavigate()

    const [role, setRole] = useState('customer')
    const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' })
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        if (form.password !== form.confirmPassword) {
            setError('Passwords do not match.')
            return
        }
        setLoading(true)
        try {
            // Register the user
            await axios.post('/api/auth/register', {
                name: form.name,
                email: form.email,
                phone: form.phone,
                password: form.password,
                role,
            })
            // Auto-login after registration
            const loginRes = await axios.post('/api/auth/login', {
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
                            onClick={() => setRole(r.value)}
                        >
                            <span className="role-icon">{r.label.split(' ')[0]}</span>
                            <span className="role-name">{r.label.split(' ').slice(1).join(' ')}</span>
                            <span className="role-desc">{r.desc}</span>
                        </button>
                    ))}
                </div>

                <form onSubmit={handleSubmit} className="auth-form">
                    <div className="form-row">
                        <div className="form-group">
                            <label>{role === 'fuelstation' ? 'Station Name' : 'Full Name'}</label>
                            <input
                                type="text"
                                name="name"
                                placeholder={role === 'fuelstation' ? 'HP Petrol Bunk, Mananthavady' : 'Your full name'}
                                value={form.name}
                                onChange={handleChange}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Phone</label>
                            <input
                                type="tel"
                                name="phone"
                                placeholder="9447xxxxxx"
                                value={form.phone}
                                onChange={handleChange}
                                required
                            />
                        </div>
                    </div>
                    <div className="form-group">
                        <label>Email</label>
                        <input
                            type="email"
                            name="email"
                            placeholder="you@example.com"
                            value={form.email}
                            onChange={handleChange}
                            required
                        />
                    </div>
                    <div className="form-row">
                        <div className="form-group">
                            <label>Password</label>
                            <input
                                type="password"
                                name="password"
                                placeholder="••••••••"
                                value={form.password}
                                onChange={handleChange}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Confirm Password</label>
                            <input
                                type="password"
                                name="confirmPassword"
                                placeholder="••••••••"
                                value={form.confirmPassword}
                                onChange={handleChange}
                                required
                            />
                        </div>
                    </div>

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

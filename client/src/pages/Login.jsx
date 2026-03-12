import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'
import api from '../api/axios'
import '../styles/Auth.css'

/**
 * Login Page Component
 * Handles user authentication with real-time form validation.
 * Validates email format and password length before submission.
 * Redirects to the appropriate dashboard based on user role.
 */
export default function Login() {
    const { login } = useAuth()
    const { toast } = useToast()
    const navigate = useNavigate()

    // Form state: tracks email and password input values
    const [form, setForm] = useState({ email: '', password: '' })
    // Validation errors: field-level error messages
    const [errors, setErrors] = useState({})
    // Loading state: prevents double submission
    const [loading, setLoading] = useState(false)
    // Track which fields have been touched for real-time validation
    const [touched, setTouched] = useState({})

    /**
     * Handle input change — update form state and
     * clear any existing validation error for the changed field
     */
    const handleChange = (e) => {
        const { name, value } = e.target
        setForm(prev => ({ ...prev, [name]: value }))
        // Clear error for this field as user types
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }))
        }
    }

    /**
     * Handle field blur — mark field as touched and validate it
     * This provides real-time feedback as users tab between fields
     */
    const handleBlur = (e) => {
        const { name } = e.target
        setTouched(prev => ({ ...prev, [name]: true }))
        // Validate just this field on blur
        const fieldError = validateField(name, form[name])
        if (fieldError) {
            setErrors(prev => ({ ...prev, [name]: fieldError }))
        }
    }

    /**
     * Validate a single field — used for real-time (on-blur) validation
     * @param {string} name - field name ('email' or 'password')
     * @param {string} value - current field value
     * @returns {string|null} error message or null if valid
     */
    const validateField = (name, value) => {
        if (name === 'email') {
            if (!value.trim()) return 'Email is required'
            if (!/\S+@\S+\.\S+/.test(value)) return 'Enter a valid email address'
        }
        if (name === 'password') {
            if (!value) return 'Password is required'
            if (value.length < 6) return 'Password must be at least 6 characters'
        }
        return null
    }

    /**
     * Validate all fields — used before form submission
     * @returns {Object} errors object with field names as keys
     */
    const validate = () => {
        const errs = {}
        const emailErr = validateField('email', form.email)
        const passErr = validateField('password', form.password)
        if (emailErr) errs.email = emailErr
        if (passErr) errs.password = passErr
        return errs
    }

    /**
     * Handle form submission
     * 1. Validates all fields
     * 2. Sends login request to the API
     * 3. Stores token and user data on success
     * 4. Redirects to the appropriate dashboard based on role
     */
    const handleSubmit = async (e) => {
        e.preventDefault()

        // Mark all fields as touched on submit attempt
        setTouched({ email: true, password: true })

        // Run full validation
        const errs = validate()
        if (Object.keys(errs).length) {
            setErrors(errs)
            return
        }

        setLoading(true)
        try {
            const res = await api.post('/api/auth/login', form)
            const { token, user } = res.data

            // Store credentials and update auth context
            login(user, token)
            toast(`Welcome back, ${user.name}! 👋`)

            // Role-based redirect mapping
            const routes = {
                customer: '/map',
                mechanic: '/mechanic/dashboard',
                fuelstation: '/station/dashboard',
                admin: '/admin/dashboard',
            }
            navigate(routes[user.role] || '/map')
        } catch (err) {
            // Display API error message or fallback
            const msg = err.response?.data?.message || 'Login failed. Please check your credentials.'
            toast(msg, 'error')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="auth-page">
            <div className="auth-card">
                <div className="auth-logo">🛣️</div>
                <h1 className="auth-title">Welcome back</h1>
                <p className="auth-subtitle">Sign in to OnRoad Assist</p>

                <form onSubmit={handleSubmit} className="auth-form" noValidate>
                    {/* Email Field */}
                    <div className="form-group">
                        <label htmlFor="login-email">Email</label>
                        <input
                            id="login-email"
                            type="email"
                            name="email"
                            placeholder="you@example.com"
                            value={form.email}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            className={errors.email && touched.email ? 'input-error' : ''}
                            autoComplete="email"
                        />
                        {errors.email && touched.email && (
                            <span className="field-error">{errors.email}</span>
                        )}
                    </div>

                    {/* Password Field */}
                    <div className="form-group">
                        <label htmlFor="login-password">Password</label>
                        <input
                            id="login-password"
                            type="password"
                            name="password"
                            placeholder="••••••••"
                            value={form.password}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            className={errors.password && touched.password ? 'input-error' : ''}
                            autoComplete="current-password"
                        />
                        {errors.password && touched.password && (
                            <span className="field-error">{errors.password}</span>
                        )}
                    </div>

                    {/* Submit Button */}
                    <button type="submit" className="auth-btn" disabled={loading}>
                        {loading ? 'Signing in…' : 'Sign In'}
                    </button>
                </form>

                <p className="auth-switch">
                    Don&apos;t have an account? <Link to="/register">Register here</Link>
                </p>
            </div>
        </div>
    )
}

import axios from 'axios'

const API_BASE = import.meta.env.PROD
    ? 'https://on-road-assistance.onrender.com'
    : '/'

const api = axios.create({
    baseURL: API_BASE,
    timeout: 15000,
})

// Attach JWT to every request automatically
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('onroad_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

// On 401 — clear session and redirect to login
api.interceptors.response.use(
    (res) => res,
    (err) => {
        if (err.response?.status === 401) {
            localStorage.removeItem('onroad_token')
            localStorage.removeItem('onroad_user')
            window.location.href = '/login'
        }
        return Promise.reject(err)
    }
)

export default api

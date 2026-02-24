import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => {
        try {
            const stored = localStorage.getItem('onroad_user')
            return stored ? JSON.parse(stored) : null
        } catch { return null }
    })

    const login = (userData, token) => {
        localStorage.setItem('onroad_token', token)
        localStorage.setItem('onroad_user', JSON.stringify(userData))
        setUser(userData)
    }

    const logout = () => {
        localStorage.removeItem('onroad_token')
        localStorage.removeItem('onroad_user')
        setUser(null)
    }

    return (
        <AuthContext.Provider value={{ user, login, logout }}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => useContext(AuthContext)

// Helper: get stored token for API calls
export const getToken = () => localStorage.getItem('onroad_token')

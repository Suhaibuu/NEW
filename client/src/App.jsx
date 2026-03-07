import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ToastProvider } from './components/Toast'
import ErrorBoundary from './components/ErrorBoundary'
import MapView from './pages/MapView'
import Login from './pages/Login'
import Register from './pages/Register'
import AdminDashboard from './pages/AdminDashboard'
import MyRequests from './pages/MyRequests'
import MechanicDashboard from './pages/MechanicDashboard'
import StationDashboard from './pages/StationDashboard'

function getHomeRoute(role) {
  if (role === 'admin') return '/admin/dashboard'
  if (role === 'mechanic') return '/mechanic/dashboard'
  if (role === 'fuelstation') return '/station/dashboard'
  return '/map'
}

function PrivateRoute({ children, allowedRoles }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (allowedRoles && !allowedRoles.includes(user.role))
    return <Navigate to={getHomeRoute(user.role)} replace />
  return children
}

function AppRoutes() {
  const { user } = useAuth()

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={getHomeRoute(user.role)} replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to={getHomeRoute(user.role)} replace /> : <Register />} />

      <Route path="/map" element={
        <PrivateRoute allowedRoles={['customer', 'mechanic', 'fuelstation', 'admin']}>
          <MapView />
        </PrivateRoute>
      } />

      <Route path="/mechanic/dashboard" element={<PrivateRoute allowedRoles={['mechanic']}><MechanicDashboard /></PrivateRoute>} />
      <Route path="/station/dashboard" element={<PrivateRoute allowedRoles={['fuelstation']}><StationDashboard /></PrivateRoute>} />
      <Route path="/admin/dashboard" element={<PrivateRoute allowedRoles={['admin']}><AdminDashboard /></PrivateRoute>} />
      <Route path="/my-requests" element={<PrivateRoute allowedRoles={['customer']}><MyRequests /></PrivateRoute>} />

      <Route path="*" element={<Navigate to={user ? '/map' : '/login'} replace />} />
    </Routes>
  )
}

// ErrorBoundary is INSIDE AuthProvider + ToastProvider so their contexts are
// available if a child component crashes and the boundary's fallback UI needs them.
export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <ErrorBoundary>
          <AppRoutes />
        </ErrorBoundary>
      </ToastProvider>
    </AuthProvider>
  )
}

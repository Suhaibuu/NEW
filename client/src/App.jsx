import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import MapView from './pages/MapView'
import Login from './pages/Login'
import Register from './pages/Register'
import AdminDashboard from './pages/AdminDashboard'
import MyRequests from './pages/MyRequests'


// Role-aware home route
function getHomeRoute(role) {
  if (role === 'admin') return '/admin/dashboard'
  if (role === 'mechanic') return '/mechanic/dashboard'
  if (role === 'fuelstation') return '/station/dashboard'
  return '/map'
}

// Protect routes — redirect to /login if not authenticated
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
      {/* Public — already logged-in users go to their dashboard */}
      <Route path="/login" element={user ? <Navigate to={getHomeRoute(user.role)} replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to={getHomeRoute(user.role)} replace /> : <Register />} />


      {/* Map — accessible to all logged-in users */}
      <Route
        path="/map"
        element={
          <PrivateRoute allowedRoles={['customer', 'mechanic', 'fuelstation', 'admin']}>
            <MapView />
          </PrivateRoute>
        }
      />

      {/* Placeholders for dashboards (built in next phases) */}
      <Route path="/mechanic/dashboard" element={<PrivateRoute allowedRoles={['mechanic']}><div style={{ color: '#fff', padding: '40px' }}>Mechanic Dashboard — Coming Soon</div></PrivateRoute>} />
      <Route path="/station/dashboard" element={<PrivateRoute allowedRoles={['fuelstation']}><div style={{ color: '#fff', padding: '40px' }}>Fuel Station Dashboard — Coming Soon</div></PrivateRoute>} />
      <Route path="/admin/dashboard" element={<PrivateRoute allowedRoles={['admin']}><AdminDashboard /></PrivateRoute>} />
      <Route path="/my-requests" element={<PrivateRoute allowedRoles={['customer']}><MyRequests /></PrivateRoute>} />


      {/* Default */}
      <Route path="*" element={<Navigate to={user ? '/map' : '/login'} replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}

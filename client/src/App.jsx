import { Routes, Route, Navigate } from 'react-router-dom'
import MapView from './pages/MapView'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/map" replace />} />
      <Route path="/map" element={<MapView />} />
    </Routes>
  )
}

export default App

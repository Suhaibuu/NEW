import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import RequestModal from '../components/RequestModal'
import '../styles/MapView.css'

// Fix Leaflet default icon issue with Vite
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

const fuelIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
})
const mechanicIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
})
const userIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
})

// Data is seeded around Mananthavady — always search from here for demo
const DEMO_CENTER = [11.8013, 76.0053]   // [lat, lng] Mananthavady
const SEARCH_RADIUS = 200000             // 200 km — covers all seeded data

function RecenterMap({ position }) {
    const map = useMap()
    useEffect(() => { if (position) map.setView(position, 13) }, [position, map])
    return null
}

export default function MapView() {
    const { user, logout } = useAuth()
    const navigate = useNavigate()

    const handleLogout = () => { logout(); navigate('/login') }

    const [userPos, setUserPos] = useState(null)
    const [fuelResults, setFuelResults] = useState([])
    const [mechanicResults, setMechanicResults] = useState([])
    const [activeTab, setActiveTab] = useState('fuel')
    const [loading, setLoading] = useState(false)
    const [locationStatus, setLocationStatus] = useState('Fetching your location…')
    const [selectedId, setSelectedId] = useState(null)
    const [modal, setModal] = useState(null)  // { item, type }
    const [successMsg, setSuccessMsg] = useState('')
    const mapRef = useRef(null)

    // Try GPS on mount but don't block the search
    useEffect(() => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    setUserPos([pos.coords.latitude, pos.coords.longitude])
                    setLocationStatus('Your location found ✓')
                },
                () => {
                    setUserPos(DEMO_CENTER)
                    setLocationStatus('Showing Mananthavady, Wayanad')
                }
            )
        } else {
            setUserPos(DEMO_CENTER)
            setLocationStatus('Showing Mananthavady, Wayanad')
        }
    }, [])

    // Auto-load BOTH fuel stations AND mechanics on first render
    useEffect(() => {
        loadAll()
    }, [])

    const loadAll = async () => {
        setLoading(true)
        const [lat, lng] = DEMO_CENTER
        try {
            const [fuelRes, mechRes] = await Promise.all([
                axios.get('/api/search/nearby', { params: { lat, lng, type: 'fuel', radius: SEARCH_RADIUS } }),
                axios.get('/api/search/nearby', { params: { lat, lng, type: 'mechanic', radius: SEARCH_RADIUS } }),
            ])
            setFuelResults(fuelRes.data.results || [])
            setMechanicResults(mechRes.data.results || [])
        } catch (err) {
            console.error('Load error:', err)
        } finally {
            setLoading(false)
        }
    }

    const flyToItem = (item) => {
        const [lng, lat] = item.location.coordinates
        setSelectedId(item._id)
        if (mapRef.current) {
            mapRef.current.flyTo([lat, lng], 15, { duration: 1 })
        }
    }

    const openModal = (item, type) => {
        if (user?.role !== 'customer') return // only customers can request
        setModal({ item, type })
    }

    const handleRequestSuccess = () => {
        setModal(null)
        setSuccessMsg('✓ Request sent! Track it in My Requests.')
        setTimeout(() => setSuccessMsg(''), 5000)
    }

    // Sidebar list is whichever tab is active
    const sidebarItems = activeTab === 'fuel' ? fuelResults : mechanicResults

    return (
        <div className="map-page">

            {/* ── Header ── */}
            <header className="map-header">
                <div className="header-brand">
                    <span className="header-icon">🛣️</span>
                    <span className="header-title">OnRoad Assist</span>
                    <span className="header-region">📌 Mananthavady / Thalappuzha, Wayanad</span>
                </div>
                <div className="header-right">
                    <div className="header-status">{locationStatus}</div>
                    {user && (
                        <div className="header-user">
                            <span className="user-name">👤 {user.name}</span>
                            <span className="user-role">{user.role}</span>
                            {user.role === 'customer' && (
                                <button className="admin-panel-btn" onClick={() => navigate('/my-requests')}>
                                    📋 My Requests
                                </button>
                            )}
                            {user.role === 'admin' && (
                                <button className="admin-panel-btn" onClick={() => navigate('/admin/dashboard')}>
                                    🔑 Admin Panel
                                </button>
                            )}
                            <button className="logout-btn" onClick={handleLogout}>Sign Out</button>
                        </div>
                    )}
                </div>
            </header>

            <div className="map-body">

                {/* ── Sidebar ── */}
                <aside className="sidebar">
                    <div className="sidebar-controls">
                        <div className="tab-group">
                            <button
                                className={`tab-btn ${activeTab === 'fuel' ? 'active green' : ''}`}
                                onClick={() => setActiveTab('fuel')}
                            >
                                ⛽ Fuel Stations
                                <span className="tab-count">{fuelResults.length}</span>
                            </button>
                            <button
                                className={`tab-btn ${activeTab === 'mechanic' ? 'active blue' : ''}`}
                                onClick={() => setActiveTab('mechanic')}
                            >
                                🔧 Mechanics
                                <span className="tab-count">{mechanicResults.length}</span>
                            </button>
                        </div>
                    </div>

                    {loading && <div className="loading-spin">Loading nearby services…</div>}

                    {!loading && sidebarItems.length === 0 && (
                        <div className="sidebar-empty">
                            <p>No results found.<br />Make sure the backend server is running.</p>
                        </div>
                    )}

                    <div className="results-list">
                        {sidebarItems.map((item) => (
                            <div
                                key={item._id}
                                className={`result-card ${selectedId === item._id ? 'selected' : ''} ${activeTab}`}
                                onClick={() => flyToItem(item)}
                            >
                                <div className="result-name">
                                    {activeTab === 'fuel' ? '⛽' : '🔧'} {item.name}
                                </div>
                                <div className="result-meta">📍 {item.distanceKm} km from Mananthavady</div>
                                {activeTab === 'fuel' ? (
                                    <div className="result-detail">
                                        {item.fuelTypes?.join(' · ')}
                                        {item.pricePerLitre?.Petrol ? ` · ₹${item.pricePerLitre.Petrol}/L` : ''}
                                    </div>
                                ) : (
                                    <div className="result-detail">{item.skills?.slice(0, 3).join(' · ')}</div>
                                )}
                                <div className={`result-badge ${item.isAvailable ? 'available' : 'unavailable'}`}>
                                    {item.isAvailable ? '● Available' : '○ Unavailable'}
                                </div>
                                <div className="result-rating">
                                    {'★'.repeat(Math.round(item.rating))}{'☆'.repeat(5 - Math.round(item.rating))} {item.rating}/5
                                </div>
                            </div>
                        ))}
                    </div>
                </aside>

                {/* ── Map ── */}
                <div className="map-container">
                    <MapContainer
                        center={DEMO_CENTER}
                        zoom={12}
                        style={{ height: '100%', width: '100%' }}
                        ref={mapRef}
                    >
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />

                        {/* Recenter if GPS is found */}
                        {userPos && userPos !== DEMO_CENTER && <RecenterMap position={userPos} />}

                        {/* User pin (only if GPS found and different from demo center) */}
                        {userPos && (
                            <Marker position={userPos} icon={userIcon}>
                                <Popup>📍 <strong>You are here</strong></Popup>
                            </Marker>
                        )}

                        {/* Fuel station markers */}
                        {fuelResults.map((item) => {
                            const [lng, lat] = item.location.coordinates
                            return (
                                <Marker
                                    key={item._id}
                                    position={[lat, lng]}
                                    icon={fuelIcon}
                                    eventHandlers={{ click: () => { setSelectedId(item._id); setActiveTab('fuel') } }}
                                >
                                    <Popup>
                                        <div className="popup-content">
                                            <strong>⛽ {item.name}</strong><br />
                                            📍 {item.distanceKm} km from Mananthavady<br />
                                            {item.fuelTypes?.join(', ')}<br />
                                            💰 Petrol: ₹{item.pricePerLitre?.Petrol}/L | Diesel: ₹{item.pricePerLitre?.Diesel}/L<br />
                                            {item.fuelTypes?.includes('CNG') && <>🔵 CNG: ₹{item.pricePerLitre?.CNG}/L<br /></>}
                                            <span className={item.isAvailable ? 'popup-available' : 'popup-unavailable'}>
                                                {item.isAvailable ? '● Available' : '○ Unavailable'}
                                            </span>
                                            <br />⭐ {item.rating}/5
                                            {user?.role === 'customer' && (
                                                <div style={{ marginTop: '8px' }}>
                                                    <button className="popup-request-btn" onClick={() => openModal(item, 'fuel')}>
                                                        ⛽ Request Fuel
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </Popup>
                                </Marker>
                            )
                        })}

                        {/* Mechanic markers */}
                        {mechanicResults.map((item) => {
                            const [lng, lat] = item.location.coordinates
                            return (
                                <Marker
                                    key={item._id}
                                    position={[lat, lng]}
                                    icon={mechanicIcon}
                                    eventHandlers={{ click: () => { setSelectedId(item._id); setActiveTab('mechanic') } }}
                                >
                                    <Popup>
                                        <div className="popup-content">
                                            <strong>🔧 {item.name}</strong><br />
                                            📍 {item.distanceKm} km from Mananthavady<br />
                                            {item.skills?.join(', ')}<br />
                                            ⏱ {item.experience} yrs experience<br />
                                            <span className={item.isAvailable ? 'popup-available' : 'popup-unavailable'}>
                                                {item.isAvailable ? '● Available' : '○ Unavailable'}
                                            </span>
                                            <br />⭐ {item.rating}/5
                                            {user?.role === 'customer' && (
                                                <div style={{ marginTop: '8px' }}>
                                                    <button className="popup-request-btn mechanic" onClick={() => openModal(item, 'mechanic')}>
                                                        🔧 Request Help
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </Popup>
                                </Marker>
                            )
                        })}
                    </MapContainer>

                    {/* Legend */}
                    <div className="map-legend">
                        <div className="legend-item"><span className="dot red"></span> You</div>
                        <div className="legend-item"><span className="dot green"></span> Fuel Station ({fuelResults.length})</div>
                        <div className="legend-item"><span className="dot blue"></span> Mechanic ({mechanicResults.length})</div>
                    </div>
                </div>
            </div>

            {/* ── Request Modal ── */}
            {modal && (
                <RequestModal
                    item={modal.item}
                    type={modal.type}
                    userPos={userPos}
                    onClose={() => setModal(null)}
                    onSuccess={handleRequestSuccess}
                />
            )}

            {/* ── Success Toast ── */}
            {successMsg && (
                <div className="map-success-toast">{successMsg}</div>
            )}
        </div>
    )
}

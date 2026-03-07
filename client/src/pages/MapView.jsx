import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import api from '../api/axios'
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

// Fallback centre — only used if GPS is denied
const DEMO_CENTER = [11.8013, 76.0053]  // Mananthavady
const SEARCH_RADIUS = 200000            // 200 km

function RecenterMap({ position }) {
    const map = useMap()
    useEffect(() => { if (position) map.setView(position, 13) }, [position, map])
    return null
}

export default function MapView() {
    const { user, logout } = useAuth()
    const navigate = useNavigate()

    const handleLogout = () => { logout(); navigate('/login') }

    // userPos is [lat, lng] — null until GPS resolves
    const [userPos, setUserPos] = useState(null)
    const [locationStatus, setLocationStatus] = useState('Fetching your location…')
    const [usingFallback, setUsingFallback] = useState(false)

    const [fuelResults, setFuelResults] = useState([])
    const [mechanicResults, setMechanicResults] = useState([])
    const [activeTab, setActiveTab] = useState('fuel')
    const [loading, setLoading] = useState(false)
    const [selectedId, setSelectedId] = useState(null)
    const [modal, setModal] = useState(null)
    const [successMsg, setSuccessMsg] = useState('')
    const mapRef = useRef(null)

    // loadAll accepts the position directly so it always uses the latest coords
    const loadAll = useCallback(async (lat, lng) => {
        setLoading(true)
        try {
            const [fuelRes, mechRes] = await Promise.all([
                api.get('/api/search/nearby', { params: { lat, lng, type: 'fuel', radius: SEARCH_RADIUS } }),
                api.get('/api/search/nearby', { params: { lat, lng, type: 'mechanic', radius: SEARCH_RADIUS } }),
            ])
            setFuelResults(fuelRes.data.results || [])
            setMechanicResults(mechRes.data.results || [])
        } catch (err) {
            console.error('Load error:', err)
        } finally {
            setLoading(false)
        }
    }, [])

    // Get GPS first, THEN load nearby results using real coordinates
    useEffect(() => {
        if (!navigator.geolocation) {
            const [lat, lng] = DEMO_CENTER
            setUserPos(DEMO_CENTER)
            setLocationStatus('GPS not supported — showing Mananthavady')
            setUsingFallback(true)
            loadAll(lat, lng)
            return
        }

        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const lat = pos.coords.latitude
                const lng = pos.coords.longitude
                setUserPos([lat, lng])
                setLocationStatus('Your location found ✓')
                setUsingFallback(false)
                loadAll(lat, lng)   // ← real GPS coords
            },
            () => {
                // GPS denied or unavailable — fall back to demo area
                const [lat, lng] = DEMO_CENTER
                setUserPos(DEMO_CENTER)
                setLocationStatus('Location unavailable — showing Mananthavady')
                setUsingFallback(true)
                loadAll(lat, lng)   // ← fallback coords
            },
            { timeout: 8000, maximumAge: 60000 }
        )
    }, [loadAll])

    const flyToItem = (item) => {
        const [lng, lat] = item.location.coordinates
        setSelectedId(item._id)
        if (mapRef.current) {
            mapRef.current.flyTo([lat, lng], 15, { duration: 1 })
        }
    }

    const openModal = (item, type) => {
        if (user?.role !== 'customer') return
        setModal({ item, type })
    }

    const handleRequestSuccess = () => {
        setModal(null)
        setSuccessMsg('✓ Request sent! Track it in My Requests.')
        setTimeout(() => setSuccessMsg(''), 5000)
    }

    const sidebarItems = activeTab === 'fuel' ? fuelResults : mechanicResults

    // Label shown next to distance — "from you" vs "from Mananthavady"
    const distanceLabel = usingFallback ? 'from Mananthavady' : 'from you'

    return (
        <div className="map-page">

            {/* ── Header ── */}
            <header className="map-header">
                <div className="header-brand">
                    <span className="header-icon">🛣️</span>
                    <span className="header-title">OnRoad Assist</span>
                    {usingFallback && (
                        <span className="header-region">📌 Mananthavady / Thalappuzha, Wayanad</span>
                    )}
                </div>
                <div className="header-right">
                    <div className={`header-status ${usingFallback ? 'status-warn' : 'status-ok'}`}>
                        {locationStatus}
                    </div>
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

                    {/* Show spinner while GPS is still resolving */}
                    {!userPos && (
                        <div className="loading-spin">📍 Getting your location…</div>
                    )}

                    {loading && <div className="loading-spin">Loading nearby services…</div>}

                    {!loading && userPos && sidebarItems.length === 0 && (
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
                                {/* Distance is now always relative to the search origin (user's real position or fallback) */}
                                <div className="result-meta">📍 {item.distanceKm} km {distanceLabel}</div>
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

                        {/* Recenter map once GPS resolves */}
                        {userPos && <RecenterMap position={userPos} />}

                        {/* User's position pin */}
                        {userPos && (
                            <Marker position={userPos} icon={userIcon}>
                                <Popup>
                                    📍 <strong>{usingFallback ? 'Demo Location (Mananthavady)' : 'You are here'}</strong>
                                    {usingFallback && <><br /><small>GPS unavailable — grant location access for accurate distances</small></>}
                                </Popup>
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
                                            📍 {item.distanceKm} km {distanceLabel}<br />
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
                                            📍 {item.distanceKm} km {distanceLabel}<br />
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

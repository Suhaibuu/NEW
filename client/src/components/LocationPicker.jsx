import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import '../styles/LocationPicker.css'

// Fix Leaflet default marker icon paths (broken in Vite/webpack)
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

// Default center: Mananthavady, Wayanad
const DEFAULT_CENTER = [11.8013, 76.0053]
const DEFAULT_ZOOM = 13

/**
 * LocationPicker
 * Props:
 *   onPick(lat, lng) — called whenever the marker moves
 *   value { lat, lng } — optional controlled value
 */
export default function LocationPicker({ onPick, value }) {
    const mapRef = useRef(null)   // DOM element
    const leaflet = useRef(null)   // L.Map instance
    const markerRef = useRef(null)   // L.Marker instance
    const [picked, setPicked] = useState(value || null)

    useEffect(() => {
        if (leaflet.current) return   // already initialised

        const map = L.map(mapRef.current, {
            center: DEFAULT_CENTER,
            zoom: DEFAULT_ZOOM,
        })

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
        }).addTo(map)

        // Click on map → place / move marker
        map.on('click', (e) => {
            placeMarker(map, e.latlng.lat, e.latlng.lng)
        })

        leaflet.current = map

        // If a value was pre-supplied, place the marker
        if (value) {
            placeMarker(map, value.lat, value.lng)
        }

        return () => {
            map.remove()
            leaflet.current = null
        }
    }, [])

    function placeMarker(map, lat, lng) {
        if (markerRef.current) {
            markerRef.current.setLatLng([lat, lng])
        } else {
            markerRef.current = L.marker([lat, lng], { draggable: true })
                .addTo(map)

            markerRef.current.on('dragend', (e) => {
                const { lat, lng } = e.target.getLatLng()
                updatePick(lat, lng)
            })
        }
        updatePick(lat, lng)
        map.panTo([lat, lng])
    }

    function updatePick(lat, lng) {
        const rounded = { lat: +lat.toFixed(6), lng: +lng.toFixed(6) }
        setPicked(rounded)
        onPick(rounded.lat, rounded.lng)
    }

    return (
        <div className="lp-wrapper">
            <div className="lp-label">
                📍 Pin Your Location
                <span className="lp-hint">Click on the map to drop a marker, then drag to fine-tune</span>
            </div>

            <div ref={mapRef} className="lp-map" />

            {picked ? (
                <div className="lp-coords">
                    <span>🟢 Location selected</span>
                    <code>{picked.lat}, {picked.lng}</code>
                </div>
            ) : (
                <div className="lp-coords lp-coords--empty">
                    ⚠ No location selected — click the map above
                </div>
            )}
        </div>
    )
}

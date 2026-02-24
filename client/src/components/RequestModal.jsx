import { useState } from 'react'
import axios from 'axios'
import { getToken } from '../context/AuthContext'
import '../styles/RequestModal.css'

const api = axios.create()
api.interceptors.request.use(cfg => {
    cfg.headers.Authorization = `Bearer ${getToken()}`
    return cfg
})

export default function RequestModal({ item, type, userPos, onClose, onSuccess }) {
    const [fuelType, setFuelType] = useState(item.fuelTypes?.[0] || 'Petrol')
    const [fuelQuantity, setFuelQuantity] = useState(5)
    const [problem, setProblem] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setLoading(true)
        try {
            const [lng, lat] = item.location.coordinates
            const payload = {
                type,
                providerId: item._id,
                providerName: item.name,
                // Use user's GPS; fallback to provider location
                coordinates: userPos ? [userPos[1], userPos[0]] : [lng, lat],
                ...(type === 'fuel' && { fuelType, fuelQuantity: Number(fuelQuantity) }),
                ...(type === 'mechanic' && { problem }),
            }
            await api.post('/api/requests', payload)
            onSuccess()
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to send request.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-card" onClick={e => e.stopPropagation()}>

                <div className="modal-header">
                    <div className="modal-title">
                        {type === 'fuel' ? '⛽' : '🔧'}
                        {type === 'fuel' ? ' Request Fuel Delivery' : ' Request Mechanic Help'}
                    </div>
                    <button className="modal-close" onClick={onClose}>✕</button>
                </div>

                <div className="modal-provider">
                    <span className="provider-label">Provider:</span>
                    <span className="provider-name">{item.name}</span>
                    <span className={`provider-status ${item.isAvailable ? 'available' : 'unavailable'}`}>
                        {item.isAvailable ? '● Available' : '○ Unavailable'}
                    </span>
                </div>

                <form onSubmit={handleSubmit} className="modal-form">
                    {type === 'fuel' ? (
                        <>
                            <div className="form-group">
                                <label>Fuel Type</label>
                                <div className="fuel-type-btns">
                                    {item.fuelTypes?.map(ft => (
                                        <button
                                            key={ft} type="button"
                                            className={`fuel-btn ${fuelType === ft ? 'active' : ''}`}
                                            onClick={() => setFuelType(ft)}
                                        >
                                            {ft}
                                            {item.pricePerLitre?.[ft] ? ` ₹${item.pricePerLitre[ft]}/L` : ''}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Quantity (litres)</label>
                                <div className="qty-row">
                                    <button type="button" className="qty-btn" onClick={() => setFuelQuantity(q => Math.max(1, q - 1))}>−</button>
                                    <input
                                        type="number" min="1" max="100"
                                        value={fuelQuantity}
                                        onChange={e => setFuelQuantity(e.target.value)}
                                        className="qty-input"
                                    />
                                    <button type="button" className="qty-btn" onClick={() => setFuelQuantity(q => Math.min(100, q + 1))}>+</button>
                                </div>
                                {item.pricePerLitre?.[fuelType] && (
                                    <div className="estimate">
                                        Estimated cost: ₹{(fuelQuantity * item.pricePerLitre[fuelType]).toFixed(0)}
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <div className="form-group">
                            <label>Describe your problem</label>
                            <textarea
                                placeholder="e.g. Flat tyre on front left wheel, car won't start…"
                                value={problem}
                                onChange={e => setProblem(e.target.value)}
                                rows={4}
                                required
                                className="problem-textarea"
                            />
                            <div className="skills-hint">
                                <span>This mechanic can help with:</span>
                                {item.skills?.map(s => <span key={s} className="skill-tag">{s}</span>)}
                            </div>
                        </div>
                    )}

                    {error && <div className="modal-error">⚠ {error}</div>}

                    <div className="modal-actions">
                        <button type="button" className="btn-cancel" onClick={onClose}>Cancel</button>
                        <button type="submit" className="btn-confirm" disabled={loading || !item.isAvailable}>
                            {loading ? 'Sending…' : `Send Request`}
                        </button>
                    </div>

                    {!item.isAvailable && (
                        <p className="unavailable-note">⚠ This provider is currently unavailable. You can still send a request.</p>
                    )}
                </form>
            </div>
        </div>
    )
}

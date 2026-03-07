import mongoose from "mongoose";

const fuelStationSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // linked auth user
    name: { type: String, required: true },
    address: { type: String, required: true },
    phone: { type: String, required: true },
    fuelTypes: [{ type: String, enum: ["Petrol", "Diesel", "CNG", "EV"] }],
    pricePerLitre: {
        Petrol: { type: Number, default: 0 },
        Diesel: { type: Number, default: 0 },
        CNG: { type: Number, default: 0 },
    },
    isAvailable: { type: Boolean, default: true },
    isApproved: { type: Boolean, default: false }, // admin can toggle
    rating: { type: Number, default: 0 },
    location: {
        type: { type: String, default: "Point" },
        coordinates: { type: [Number], required: true }, // [lng, lat]
    },
}, { timestamps: true });

fuelStationSchema.index({ location: "2dsphere" });

export default mongoose.model("FuelStation", fuelStationSchema);

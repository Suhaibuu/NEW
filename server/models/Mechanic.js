import mongoose from "mongoose";

const mechanicSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // linked auth user
    name: { type: String, required: true },
    phone: { type: String, required: true },
    skills: [{ type: String }], // e.g. ["Tyre Change", "Engine Repair"]
    serviceArea: { type: String },
    experience: { type: Number, default: 1 }, // years
    isAvailable: { type: Boolean, default: true },
    isApproved: { type: Boolean, default: false }, // admin approval
    rating: { type: Number, default: 0 },
    location: {
        type: { type: String, default: "Point" },
        coordinates: { type: [Number], required: true }, // [lng, lat]
    },
}, { timestamps: true });

mechanicSchema.index({ location: "2dsphere" });

export default mongoose.model("Mechanic", mechanicSchema);

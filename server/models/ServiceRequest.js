import mongoose from "mongoose";

const serviceRequestSchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ["fuel", "mechanic"],
        required: true,
    },
    status: {
        type: String,
        enum: ["pending", "accepted", "rejected", "completed"],
        default: "pending",
    },

    // Customer who made the request
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    customerName: { type: String },
    customerPhone: { type: String },

    // Provider assigned (FuelStation or Mechanic document id)
    providerId: { type: mongoose.Schema.Types.ObjectId, required: true },
    providerName: { type: String },

    // Customer's location at time of request
    location: {
        type: { type: String, default: "Point" },
        coordinates: { type: [Number], required: true }, // [lng, lat]
    },

    // Fuel-specific
    fuelType: { type: String },
    fuelQuantity: { type: Number }, // litres

    // Mechanic-specific
    problem: { type: String },

    // Admin-level notes or provider message
    note: { type: String },

}, { timestamps: true });

serviceRequestSchema.index({ location: "2dsphere" });

export default mongoose.model("ServiceRequest", serviceRequestSchema);

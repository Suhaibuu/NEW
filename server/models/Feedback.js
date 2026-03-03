import mongoose from "mongoose";

const feedbackSchema = new mongoose.Schema({
    requestId:    { type: mongoose.Schema.Types.ObjectId, ref: "ServiceRequest", required: true, unique: true },
    customerId:   { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    customerName: { type: String },
    providerId:   { type: mongoose.Schema.Types.ObjectId, required: true },
    providerType: { type: String, enum: ["mechanic", "fuelstation"], required: true },
    rating:       { type: Number, min: 1, max: 5, required: true },
    comment:      { type: String, default: "" },
}, { timestamps: true });

export default mongoose.model("Feedback", feedbackSchema);

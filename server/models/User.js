import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, unique: true, required: true },
    phone: { type: String, default: "" },
    password: { type: String, required: true },
    role: {
        type: String,
        enum: ["customer", "mechanic", "fuelstation", "admin"],
        default: "customer"
    }
}, { timestamps: true });

export default mongoose.model("User", userSchema);

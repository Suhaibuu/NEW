import express from "express";
import bcrypt from "bcryptjs";
import Mechanic from "../models/Mechanic.js";
import FuelStation from "../models/FuelStation.js";
import User from "../models/User.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(authMiddleware);

/* ─────────────────────────────────────────────────────────────
   GET /api/profile
   Returns the full profile of the logged-in user/mechanic/station
───────────────────────────────────────────────────────────── */
router.get("/", async (req, res) => {
    try {
        const { id, role } = req.user;

        if (role === "mechanic") {
            // Find mechanic by userId link
            const mechanic = await Mechanic.findOne({ userId: id });
            if (!mechanic) return res.status(404).json({ message: "Mechanic profile not found" });
            return res.json(mechanic);
        }

        if (role === "fuelstation") {
            const station = await FuelStation.findOne({ userId: id });
            if (!station) return res.status(404).json({ message: "Station profile not found" });
            return res.json(station);
        }

        // customer / admin — return user record
        const user = await User.findById(id, "-password");
        if (!user) return res.status(404).json({ message: "User not found" });
        return res.json(user);

    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

/* ─────────────────────────────────────────────────────────────
   PATCH /api/profile
   Update own profile
───────────────────────────────────────────────────────────── */
router.patch("/", async (req, res) => {
    try {
        const { id, role } = req.user;

        if (role === "mechanic") {
            const allowed = ["name", "phone", "skills", "serviceArea", "experience", "isAvailable"];
            const updates = {};
            allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });
            const mechanic = await Mechanic.findOneAndUpdate(
                { userId: id },
                updates,
                { new: true }
            );
            if (!mechanic) return res.status(404).json({ message: "Mechanic profile not found" });
            return res.json(mechanic);
        }

        if (role === "fuelstation") {
            const allowed = ["name", "phone", "address", "fuelTypes", "pricePerLitre", "isAvailable"];
            const updates = {};
            allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });
            const station = await FuelStation.findOneAndUpdate(
                { userId: id },
                updates,
                { new: true }
            );
            if (!station) return res.status(404).json({ message: "Station profile not found" });
            return res.json(station);
        }

        // customer
        const allowed = ["name", "phone"];
        const updates = {};
        allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });
        const user = await User.findByIdAndUpdate(id, updates, { new: true, select: "-password" });
        return res.json(user);

    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

/* ─────────────────────────────────────────────────────────────
   PATCH /api/profile/password
   Change own password
───────────────────────────────────────────────────────────── */
router.patch("/password", async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword)
            return res.status(400).json({ message: "Both currentPassword and newPassword required" });

        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: "User not found" });

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) return res.status(400).json({ message: "Current password is incorrect" });

        user.password = await bcrypt.hash(newPassword, 10);
        await user.save();
        res.json({ message: "Password updated successfully" });

    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

export default router;

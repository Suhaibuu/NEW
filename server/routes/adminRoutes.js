import express from "express";
import Mechanic from "../models/Mechanic.js";
import FuelStation from "../models/FuelStation.js";
import User from "../models/User.js";
import ServiceRequest from "../models/ServiceRequest.js";
import authMiddleware, { allowRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

// All admin routes require a valid JWT with role="admin"
router.use(authMiddleware);
router.use(allowRoles("admin"));

/* ── STATS ─────────────────────────────────────── */
router.get("/stats", async (req, res) => {
    try {
        const [mechanics, stations, users, totalRequests, pendingMechanics, pendingStations] = await Promise.all([
            Mechanic.countDocuments(),
            FuelStation.countDocuments(),
            User.countDocuments(),
            ServiceRequest.countDocuments(),
            Mechanic.countDocuments({ isApproved: false }),
            FuelStation.countDocuments({ isApproved: false }),
        ]);
        res.json({ mechanics, stations, users, totalRequests, pendingMechanics, pendingStations });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

/* ── MECHANICS ──────────────────────────────────── */
router.get("/mechanics", async (req, res) => {
    try {
        const { status } = req.query; // "pending" | "approved" | all
        const filter = status === "pending" ? { isApproved: false }
            : status === "approved" ? { isApproved: true }
                : {};
        const mechanics = await Mechanic.find(filter).sort({ createdAt: -1 });
        res.json(mechanics);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.patch("/mechanics/:id/approve", async (req, res) => {
    try {
        const m = await Mechanic.findByIdAndUpdate(req.params.id, { isApproved: true }, { new: true });
        if (!m) return res.status(404).json({ message: "Mechanic not found" });
        res.json({ message: "Mechanic approved", mechanic: m });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.patch("/mechanics/:id/reject", async (req, res) => {
    try {
        const m = await Mechanic.findByIdAndUpdate(req.params.id, { isApproved: false }, { new: true });
        if (!m) return res.status(404).json({ message: "Mechanic not found" });
        res.json({ message: "Mechanic rejected", mechanic: m });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.delete("/mechanics/:id", async (req, res) => {
    try {
        await Mechanic.findByIdAndDelete(req.params.id);
        res.json({ message: "Mechanic deleted" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

/* ── FUEL STATIONS ──────────────────────────────── */
router.get("/stations", async (req, res) => {
    try {
        const { status } = req.query;
        const filter = status === "pending" ? { isApproved: false }
            : status === "approved" ? { isApproved: true }
                : {};
        const stations = await FuelStation.find(filter).sort({ createdAt: -1 });
        res.json(stations);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.patch("/stations/:id/approve", async (req, res) => {
    try {
        const s = await FuelStation.findByIdAndUpdate(req.params.id, { isApproved: true }, { new: true });
        if (!s) return res.status(404).json({ message: "Station not found" });
        res.json({ message: "Station approved", station: s });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.patch("/stations/:id/reject", async (req, res) => {
    try {
        const s = await FuelStation.findByIdAndUpdate(req.params.id, { isApproved: false }, { new: true });
        if (!s) return res.status(404).json({ message: "Station not found" });
        res.json({ message: "Station rejected", station: s });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.delete("/stations/:id", async (req, res) => {
    try {
        await FuelStation.findByIdAndDelete(req.params.id);
        res.json({ message: "Station deleted" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

/* ── USERS ──────────────────────────────────────── */
router.get("/users", async (req, res) => {
    try {
        const users = await User.find({}, "-password").sort({ createdAt: -1 });
        res.json(users);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.delete("/users/:id", async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (user?.role === "admin") return res.status(403).json({ message: "Cannot delete admin." });
        await User.findByIdAndDelete(req.params.id);
        res.json({ message: "User deleted" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

export default router;

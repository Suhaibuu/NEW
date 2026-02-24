import express from "express";
import ServiceRequest from "../models/ServiceRequest.js";
import User from "../models/User.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(authMiddleware); // all request routes need a logged-in user

/* ─────────────────────────────────────────────────────────────
   POST /api/requests
   Customer creates a new service request
───────────────────────────────────────────────────────────── */
router.post("/", async (req, res) => {
    try {
        const { type, providerId, providerName, coordinates,
            fuelType, fuelQuantity, problem } = req.body;

        if (!["fuel", "mechanic"].includes(type))
            return res.status(400).json({ message: "type must be 'fuel' or 'mechanic'" });
        if (!coordinates || coordinates.length !== 2)
            return res.status(400).json({ message: "coordinates [lng, lat] required" });

        const customer = await User.findById(req.user.id);

        const request = new ServiceRequest({
            type,
            providerId,
            providerName,
            customerId: req.user.id,
            customerName: customer?.name,
            customerPhone: customer?.phone,
            location: { type: "Point", coordinates },
            fuelType,
            fuelQuantity,
            problem,
        });

        await request.save();
        res.status(201).json(request);

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/* ─────────────────────────────────────────────────────────────
   GET /api/requests/my
   Customer views their own requests
───────────────────────────────────────────────────────────── */
router.get("/my", async (req, res) => {
    try {
        const requests = await ServiceRequest.find({ customerId: req.user.id })
            .sort({ createdAt: -1 });
        res.json(requests);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/* ─────────────────────────────────────────────────────────────
   GET /api/requests/incoming
   Mechanic or FuelStation views requests addressed to them (by providerId)
───────────────────────────────────────────────────────────── */
router.get("/incoming", async (req, res) => {
    try {
        // providerId is passed as query param (the mechanic/station's _id)
        const { providerId } = req.query;
        if (!providerId)
            return res.status(400).json({ message: "providerId query param required" });

        const requests = await ServiceRequest.find({ providerId })
            .sort({ createdAt: -1 });
        res.json(requests);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/* ─────────────────────────────────────────────────────────────
   PATCH /api/requests/:id/accept
───────────────────────────────────────────────────────────── */
router.patch("/:id/accept", async (req, res) => {
    try {
        const reqDoc = await ServiceRequest.findByIdAndUpdate(
            req.params.id,
            { status: "accepted", note: req.body.note },
            { new: true }
        );
        if (!reqDoc) return res.status(404).json({ message: "Request not found" });
        res.json(reqDoc);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/* ─────────────────────────────────────────────────────────────
   PATCH /api/requests/:id/reject
───────────────────────────────────────────────────────────── */
router.patch("/:id/reject", async (req, res) => {
    try {
        const reqDoc = await ServiceRequest.findByIdAndUpdate(
            req.params.id,
            { status: "rejected", note: req.body.note },
            { new: true }
        );
        if (!reqDoc) return res.status(404).json({ message: "Request not found" });
        res.json(reqDoc);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/* ─────────────────────────────────────────────────────────────
   PATCH /api/requests/:id/complete
───────────────────────────────────────────────────────────── */
router.patch("/:id/complete", async (req, res) => {
    try {
        const reqDoc = await ServiceRequest.findByIdAndUpdate(
            req.params.id,
            { status: "completed" },
            { new: true }
        );
        if (!reqDoc) return res.status(404).json({ message: "Request not found" });
        res.json(reqDoc);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

/* ─────────────────────────────────────────────────────────────
   GET /api/requests/all  (admin only — for overview)
───────────────────────────────────────────────────────────── */
router.get("/all", async (req, res) => {
    try {
        if (req.user.role !== "admin")
            return res.status(403).json({ message: "Admin only" });
        const requests = await ServiceRequest.find().sort({ createdAt: -1 }).limit(100);
        res.json(requests);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;

import express from "express";
import ServiceRequest from "../models/ServiceRequest.js";
import Mechanic from "../models/Mechanic.js";
import FuelStation from "../models/FuelStation.js";
import User from "../models/User.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(authMiddleware);

// Helper: resolve provider document for the logged-in user
async function getProviderDoc(userId, role) {
    if (role === "mechanic") return Mechanic.findOne({ userId });
    if (role === "fuelstation") return FuelStation.findOne({ userId });
    return null;
}

// Middleware: confirm caller owns the request as provider (or is admin)
async function requireProviderOwnership(req, res, next) {
    try {
        const { role, id } = req.user;
        if (role === "admin") return next();

        // Verify provider profile exists for this user
        const providerDoc = await getProviderDoc(id, role);
        if (!providerDoc) {
            return res.status(404).json({ message: "Provider profile not found" });
        }

        // Fetch the service request
        const reqDoc = await ServiceRequest.findById(req.params.id);
        if (!reqDoc) {
            return res.status(404).json({ message: "Request not found" });
        }

        // Verify this provider owns this request
        console.log("[ownership] providerDoc._id:", providerDoc._id.toString(), "| reqDoc.providerId:", reqDoc.providerId.toString(), "| match:", providerDoc._id.toString() === reqDoc.providerId.toString());
        if (providerDoc._id.toString() !== reqDoc.providerId.toString()) {
            return res.status(403).json({ message: `Not authorised: provider ${providerDoc._id.toString().slice(-6)} vs request ${reqDoc.providerId.toString().slice(-6)}` });
        }

        req.serviceRequest = reqDoc;
        req.providerDoc = providerDoc;
        next();
    } catch (err) {
        console.error("[requireProviderOwnership] error:", err);
        res.status(500).json({ message: err.message });
    }
}

// POST /api/requests — customer submits a request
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
            type, providerId, providerName,
            customerId: req.user.id,
            customerName: customer?.name,
            customerPhone: customer?.phone,
            location: { type: "Point", coordinates },
            fuelType, fuelQuantity, problem,
        });

        await request.save();
        res.status(201).json(request);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/requests/my — customer's own requests
router.get("/my", async (req, res) => {
    try {
        const requests = await ServiceRequest.find({ customerId: req.user.id })
            .sort({ createdAt: -1 });
        res.json(requests);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/requests/incoming
// Provider's received requests — identity always derived from JWT
router.get("/incoming", async (req, res) => {
    try {
        const { id, role } = req.user;

        if (!["mechanic", "fuelstation"].includes(role))
            return res.status(403).json({ message: "Only providers can view incoming requests" });

        const providerDoc = await getProviderDoc(id, role);
        if (!providerDoc)
            return res.status(404).json({ message: "Provider profile not found. Contact admin." });

        const requests = await ServiceRequest.find({ providerId: providerDoc._id })
            .sort({ createdAt: -1 });

        res.json(requests);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// PATCH /:id/accept
router.patch("/:id/accept", requireProviderOwnership, async (req, res) => {
    try {
        const { status } = req.serviceRequest;
        if (status !== "pending")
            return res.status(400).json({ message: `Cannot accept a request with status '${status}'` });

        const reqDoc = await ServiceRequest.findByIdAndUpdate(
            req.params.id,
            { status: "accepted", note: req.body?.note },
            { new: true }
        );
        res.json(reqDoc);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// PATCH /:id/reject
router.patch("/:id/reject", requireProviderOwnership, async (req, res) => {
    try {
        const { status } = req.serviceRequest;
        if (status !== "pending")
            return res.status(400).json({ message: `Cannot reject a request with status '${status}'` });

        const reqDoc = await ServiceRequest.findByIdAndUpdate(
            req.params.id,
            { status: "rejected", note: req.body?.note },
            { new: true }
        );
        res.json(reqDoc);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// PATCH /:id/complete
router.patch("/:id/complete", requireProviderOwnership, async (req, res) => {
    try {
        const { status } = req.serviceRequest;
        if (status !== "accepted")
            return res.status(400).json({ message: `Cannot complete a request with status '${status}'` });

        const reqDoc = await ServiceRequest.findByIdAndUpdate(
            req.params.id,
            { status: "completed" },
            { new: true }
        );
        res.json(reqDoc);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/requests/all — admin only, paginated
router.get("/all", async (req, res) => {
    try {
        if (req.user.role !== "admin")
            return res.status(403).json({ message: "Admin only" });
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(100, parseInt(req.query.limit) || 20);
        const skip = (page - 1) * limit;
        const [requests, total] = await Promise.all([
            ServiceRequest.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
            ServiceRequest.countDocuments(),
        ]);
        res.json({ requests, total, page, pages: Math.ceil(total / limit) });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

export default router;

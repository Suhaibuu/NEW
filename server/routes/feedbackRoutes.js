import express from "express";
import Feedback from "../models/Feedback.js";
import ServiceRequest from "../models/ServiceRequest.js";
import Mechanic from "../models/Mechanic.js";
import FuelStation from "../models/FuelStation.js";
import User from "../models/User.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(authMiddleware);

/* ─────────────────────────────────────────────────────────────
   POST /api/feedback
   Customer submits rating & comment for a completed request
───────────────────────────────────────────────────────────── */
router.post("/", async (req, res) => {
    try {
        const { requestId, rating, comment } = req.body;

        if (!requestId || !rating)
            return res.status(400).json({ message: "requestId and rating are required" });

        // Verify the request belongs to this customer and is completed
        const serviceReq = await ServiceRequest.findById(requestId);
        if (!serviceReq)
            return res.status(404).json({ message: "Request not found" });
        if (serviceReq.customerId.toString() !== req.user.id)
            return res.status(403).json({ message: "Not your request" });
        if (serviceReq.status !== "completed")
            return res.status(400).json({ message: "Can only rate completed requests" });

        // Prevent duplicate feedback for same request
        const existing = await Feedback.findOne({ requestId });
        if (existing)
            return res.status(409).json({ message: "Feedback already submitted for this request" });

        const customer = await User.findById(req.user.id);

        const feedback = new Feedback({
            requestId,
            customerId: req.user.id,
            customerName: customer?.name,
            providerId: serviceReq.providerId,
            providerType: serviceReq.type === "fuel" ? "fuelstation" : "mechanic",
            rating: Number(rating),
            comment: comment || "",
        });
        await feedback.save();

        // Update provider's average rating
        const allFeedback = await Feedback.find({ providerId: serviceReq.providerId });
        const avgRating = allFeedback.reduce((sum, f) => sum + f.rating, 0) / allFeedback.length;

        if (serviceReq.type === "fuel") {
            await FuelStation.findByIdAndUpdate(serviceReq.providerId, { rating: parseFloat(avgRating.toFixed(1)) });
        } else {
            await Mechanic.findByIdAndUpdate(serviceReq.providerId, { rating: parseFloat(avgRating.toFixed(1)) });
        }

        res.status(201).json({ message: "Feedback submitted", feedback });

    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

/* ─────────────────────────────────────────────────────────────
   GET /api/feedback/provider/:providerId
   Mechanic or FuelStation views their own feedback
───────────────────────────────────────────────────────────── */
router.get("/provider/:providerId", async (req, res) => {
    try {
        const feedbacks = await Feedback.find({ providerId: req.params.providerId })
            .sort({ createdAt: -1 })
            .limit(50);
        res.json(feedbacks);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

/* ─────────────────────────────────────────────────────────────
   GET /api/feedback/request/:requestId
   Check if feedback was already submitted for a request
───────────────────────────────────────────────────────────── */
router.get("/request/:requestId", async (req, res) => {
    try {
        const feedback = await Feedback.findOne({ requestId: req.params.requestId });
        res.json(feedback || null);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

export default router;

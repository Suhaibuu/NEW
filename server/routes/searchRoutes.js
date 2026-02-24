import express from "express";
import FuelStation from "../models/FuelStation.js";
import Mechanic from "../models/Mechanic.js";

const router = express.Router();

/*
 * GET /api/search/nearby
 * Query params:
 *   lat      - user latitude
 *   lng      - user longitude
 *   type     - "fuel" | "mechanic"
 *   radius   - search radius in metres (default: 10000 = 10km)
 */
router.get("/nearby", async (req, res) => {
    try {
        const { lat, lng, type, radius = 10000 } = req.query;

        if (!lat || !lng || !type) {
            return res.status(400).json({ message: "lat, lng, and type are required" });
        }

        const userLng = parseFloat(lng);
        const userLat = parseFloat(lat);
        const maxDist = parseInt(radius);

        const geoQuery = {
            isApproved: true,
            location: {
                $near: {
                    $geometry: { type: "Point", coordinates: [userLng, userLat] },
                    $maxDistance: maxDist,
                },
            },
        };

        let results = [];

        if (type === "fuel") {
            results = await FuelStation.find(geoQuery).limit(20);
        } else if (type === "mechanic") {
            results = await Mechanic.find(geoQuery).limit(20);
        } else {
            return res.status(400).json({ message: "type must be 'fuel' or 'mechanic'" });
        }

        // Calculate straight-line distance in km for each result
        const withDistance = results.map((item) => {
            const [rLng, rLat] = item.location.coordinates;
            const R = 6371; // Earth radius in km
            const dLat = ((rLat - userLat) * Math.PI) / 180;
            const dLng = ((rLng - userLng) * Math.PI) / 180;
            const a =
                Math.sin(dLat / 2) ** 2 +
                Math.cos((userLat * Math.PI) / 180) *
                Math.cos((rLat * Math.PI) / 180) *
                Math.sin(dLng / 2) ** 2;
            const distanceKm = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
            return { ...item.toObject(), distanceKm: parseFloat(distanceKm.toFixed(2)) };
        });

        res.json({ count: withDistance.length, results: withDistance });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;

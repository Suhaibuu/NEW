import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Mechanic from "../models/Mechanic.js";
import FuelStation from "../models/FuelStation.js";

const router = express.Router();

/* REGISTER */
router.post("/register", async (req, res) => {
    try {
        const { name, email, phone, password, role,
            // mechanic extras
            skills, serviceArea, experience,
            // fuel station extras
            address, fuelTypes, pricePerLitre,
            // shared location
            coordinates } = req.body;

        // Admin accounts cannot be self-registered
        const allowedRoles = ["customer", "mechanic", "fuelstation"];
        if (role && !allowedRoles.includes(role))
            return res.status(403).json({ message: "Cannot register as admin." });

        const existingUser = await User.findOne({ email });
        if (existingUser)
            return res.status(400).json({ message: "User already exists" });

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ name, email, phone, password: hashedPassword, role: role || "customer" });
        await newUser.save();

        // Create provider profile linked to user
        const loc = Array.isArray(coordinates) && coordinates.length === 2
            ? { type: "Point", coordinates }
            : { type: "Point", coordinates: [0, 0] };

        if (role === "mechanic") {
            await Mechanic.create({
                userId: newUser._id,
                name, phone,
                skills: skills || [],
                serviceArea: serviceArea || "",
                experience: experience || 1,
                isApproved: false, // requires admin approval
                location: loc,
            });
        }

        if (role === "fuelstation") {
            await FuelStation.create({
                userId: newUser._id,
                name, phone,
                address: address || "",
                fuelTypes: fuelTypes || ["Petrol"],
                pricePerLitre: pricePerLitre || {},
                isApproved: false, // requires admin approval
                location: loc,
            });
        }

        res.status(201).json({ message: "User registered successfully" });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});




/* LOGIN */
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password)
            return res.status(400).json({ message: "Email and password are required" });

        const user = await User.findOne({ email });
        if (!user)
            return res.status(400).json({ message: "User not found" });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch)
            return res.status(400).json({ message: "Invalid credentials" });

        const token = jwt.sign(
            { id: user._id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        // Strip password hash before sending
        const { password: _pw, ...safeUser } = user.toObject();

        res.json({ token, user: safeUser });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
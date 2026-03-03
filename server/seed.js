import dns from "dns";
dns.setDefaultResultOrder("ipv4first");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

import mongoose from "mongoose";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import FuelStation from "./models/FuelStation.js";
import Mechanic from "./models/Mechanic.js";
import User from "./models/User.js";

dotenv.config();

/* ─────────────────── Station Data ─────────────────── */
const stationData = [
    { name: "HP Petrol Bunk – Mananthavady", email: "hp.mananthavady@onroad.com", phone: "9447012301", address: "Mananthavady Town, Wayanad, Kerala", fuelTypes: ["Petrol", "Diesel"], pricePerLitre: { Petrol: 104.5, Diesel: 92.2 }, isAvailable: true, rating: 4.3, location: { type: "Point", coordinates: [76.0053, 11.8013] } },
    { name: "Indian Oil – Thalappuzha", email: "ioc.thalappuzha@onroad.com", phone: "9447012302", address: "Thalappuzha Junction, Wayanad, Kerala", fuelTypes: ["Petrol", "Diesel", "CNG"], pricePerLitre: { Petrol: 104.1, Diesel: 91.8, CNG: 78 }, isAvailable: true, rating: 4.5, location: { type: "Point", coordinates: [76.0730, 11.7818] } },
    { name: "BPCL – Padinharathara", email: "bpcl.padinhara@onroad.com", phone: "9447012303", address: "Padinharathara Road, Mananthavady, Wayanad", fuelTypes: ["Petrol", "Diesel"], pricePerLitre: { Petrol: 104.3, Diesel: 92.0 }, isAvailable: true, rating: 4.0, location: { type: "Point", coordinates: [76.0210, 11.8220] } },
    { name: "Reliance Fuel – Edavaka", email: "reliance.edavaka@onroad.com", phone: "9447012304", address: "Edavaka, Mananthavady Taluk, Wayanad", fuelTypes: ["Petrol", "Diesel"], pricePerLitre: { Petrol: 104.0, Diesel: 91.5 }, isAvailable: false, rating: 3.8, location: { type: "Point", coordinates: [76.0150, 11.7750] } },
    { name: "Nayara Energy – Periya", email: "nayara.periya@onroad.com", phone: "9447012305", address: "Periya, Wayanad, Kerala", fuelTypes: ["Petrol", "Diesel"], pricePerLitre: { Petrol: 103.9, Diesel: 91.3 }, isAvailable: true, rating: 4.1, location: { type: "Point", coordinates: [75.9520, 11.8700] } },
    { name: "HP Petrol Bunk – Kolayad", email: "hp.kolayad@onroad.com", phone: "9447012306", address: "Kolayad, Near Mananthavady, Wayanad", fuelTypes: ["Petrol", "Diesel"], pricePerLitre: { Petrol: 104.2, Diesel: 91.9 }, isAvailable: true, rating: 4.2, location: { type: "Point", coordinates: [76.0340, 11.8430] } },
    { name: "Indian Oil – Thirunelly Road", email: "ioc.thirunelly@onroad.com", phone: "9447012307", address: "Thirunelly Road, Mananthavady, Wayanad", fuelTypes: ["Petrol", "Diesel"], pricePerLitre: { Petrol: 104.4, Diesel: 92.1 }, isAvailable: true, rating: 4.4, location: { type: "Point", coordinates: [75.9900, 11.8560] } },
    { name: "BPCL – Nadavayal", email: "bpcl.nadavayal@onroad.com", phone: "9447012308", address: "Nadavayal Junction, Wayanad, Kerala", fuelTypes: ["Petrol", "Diesel"], pricePerLitre: { Petrol: 104.0, Diesel: 91.6 }, isAvailable: true, rating: 3.9, location: { type: "Point", coordinates: [76.0620, 11.8150] } },
    { name: "Shell – Cheenkannipuzha Road", email: "shell.cheenkan@onroad.com", phone: "9447012309", address: "Cheenkannipuzha, Thalappuzha Area, Wayanad", fuelTypes: ["Petrol", "Diesel", "EV"], pricePerLitre: { Petrol: 105.0, Diesel: 92.5 }, isAvailable: true, rating: 4.6, location: { type: "Point", coordinates: [76.0890, 11.7650] } },
    { name: "Nayara Energy – Kottathara", email: "nayara.kottathara@onroad.com", phone: "9447012310", address: "Kottathara, Near Thalappuzha, Wayanad", fuelTypes: ["Petrol", "Diesel"], pricePerLitre: { Petrol: 103.8, Diesel: 91.4 }, isAvailable: true, rating: 4.0, location: { type: "Point", coordinates: [76.0500, 11.7950] } },
];

/* ─────────────────── Mechanic Data ─────────────────── */
const mechanicData = [
    { name: "Rajan Auto Workshop – Mananthavady", email: "rajan@onroad.com", phone: "9447112201", skills: ["Tyre Change", "Engine Repair", "Battery Replacement"], serviceArea: "Mananthavady", experience: 9, isAvailable: true, rating: 4.6, location: { type: "Point", coordinates: [76.0070, 11.8000] } },
    { name: "Sudheer Motors – Thalappuzha", email: "sudheer@onroad.com", phone: "9447112202", skills: ["Fuel Delivery Assist", "Tyre Change", "Jump Start"], serviceArea: "Thalappuzha", experience: 6, isAvailable: true, rating: 4.3, location: { type: "Point", coordinates: [76.0750, 11.7800] } },
    { name: "Biju Road Rescue – Edavaka", email: "biju@onroad.com", phone: "9447112203", skills: ["Towing", "Engine Repair", "AC Repair"], serviceArea: "Edavaka", experience: 11, isAvailable: false, rating: 4.7, location: { type: "Point", coordinates: [76.0170, 11.7730] } },
    { name: "Saji Auto Care – Padinharathara", email: "saji@onroad.com", phone: "9447112204", skills: ["Battery Replacement", "Jump Start", "Oil Change"], serviceArea: "Padinharathara", experience: 7, isAvailable: true, rating: 4.1, location: { type: "Point", coordinates: [76.0230, 11.8210] } },
    { name: "Vinod Garage – Periya", email: "vinod@onroad.com", phone: "9447112205", skills: ["Engine Repair", "Tyre Change", "Suspension Fix"], serviceArea: "Periya", experience: 13, isAvailable: true, rating: 4.8, location: { type: "Point", coordinates: [75.9540, 11.8680] } },
    { name: "Santhosh Road Aid – Kolayad", email: "santhosh@onroad.com", phone: "9447112206", skills: ["Towing", "Fuel Delivery Assist", "Jump Start"], serviceArea: "Kolayad", experience: 5, isAvailable: true, rating: 4.0, location: { type: "Point", coordinates: [76.0360, 11.8410] } },
    { name: "Manoj Quick Fix – Thirunelly Road", email: "manoj@onroad.com", phone: "9447112207", skills: ["Tyre Change", "Oil Change", "Brake Repair"], serviceArea: "Thirunelly Road", experience: 8, isAvailable: true, rating: 4.2, location: { type: "Point", coordinates: [75.9920, 11.8540] } },
    { name: "Abin Mobile Mechanic – Nadavayal", email: "abin@onroad.com", phone: "9447112208", skills: ["Engine Repair", "Battery Replacement", "AC Repair"], serviceArea: "Nadavayal", experience: 10, isAvailable: true, rating: 4.5, location: { type: "Point", coordinates: [76.0600, 11.8130] } },
    { name: "Shibu Auto Fix – Cheenkannipuzha", email: "shibu@onroad.com", phone: "9447112209", skills: ["Towing", "Tyre Change", "Fuel Delivery Assist"], serviceArea: "Cheenkannipuzha", experience: 4, isAvailable: false, rating: 3.8, location: { type: "Point", coordinates: [76.0870, 11.7670] } },
    { name: "Deepu Quick Rescue – Kottathara", email: "deepu@onroad.com", phone: "9447112210", skills: ["Jump Start", "Battery Replacement", "Brake Repair"], serviceArea: "Kottathara", experience: 6, isAvailable: true, rating: 4.2, location: { type: "Point", coordinates: [76.0520, 11.7930] } },
];

async function seedDB() {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");

    // Clear all provider docs and their user accounts
    await FuelStation.deleteMany({});
    await Mechanic.deleteMany({});
    await User.deleteMany({ role: { $in: ["fuelstation", "mechanic"] } });
    console.log("Cleared existing provider data\n");

    // All providers share one hashed password for demo convenience
    const hashedPw = await bcrypt.hash("Pass@1234", 10);

    // ── Fuel Stations ──────────────────────────────────────────
    console.log("Seeding Fuel Stations…");
    for (const s of stationData) {
        const user = await User.create({
            name: s.name, email: s.email, phone: s.phone,
            password: hashedPw, role: "fuelstation",
        });
        await FuelStation.create({
            userId: user._id,
            name: s.name, address: s.address, phone: s.phone,
            fuelTypes: s.fuelTypes, pricePerLitre: s.pricePerLitre,
            isAvailable: s.isAvailable, isApproved: true,
            rating: s.rating, location: s.location,
        });
        console.log(`  ⛽  ${s.name}  →  ${s.email}`);
    }

    // ── Mechanics ──────────────────────────────────────────────
    console.log("\nSeeding Mechanics…");
    for (const m of mechanicData) {
        const user = await User.create({
            name: m.name, email: m.email, phone: m.phone,
            password: hashedPw, role: "mechanic",
        });
        await Mechanic.create({
            userId: user._id,
            name: m.name, phone: m.phone,
            skills: m.skills, serviceArea: m.serviceArea,
            experience: m.experience, isAvailable: m.isAvailable,
            isApproved: true, rating: m.rating, location: m.location,
        });
        console.log(`  🔧  ${m.name}  →  ${m.email}`);
    }

    // ── Demo Customer ──────────────────────────────────────────
    const customerEmail = "customer@onroad.com";
    if (!await User.findOne({ email: customerEmail })) {
        await User.create({
            name: "Demo Customer", email: customerEmail,
            phone: "9000000001", password: hashedPw, role: "customer",
        });
        console.log("\n  👤  Demo Customer  →  customer@onroad.com");
    }

    // ── Admin ──────────────────────────────────────────────────
    const adminEmail = "admin@onroad.com";
    if (!await User.findOne({ email: adminEmail })) {
        const adminPw = await bcrypt.hash("Admin@1234", 10);
        await User.create({
            name: "OnRoad Admin", email: adminEmail,
            phone: "0000000000", password: adminPw, role: "admin",
        });
        console.log("  🔑  Admin  →  admin@onroad.com");
    } else {
        console.log("\n  ℹ️   Admin already exists — skipped.");
    }

    console.log("\n✅ Seed complete!");
    console.log("───────────────────────────────────────");
    console.log("  Provider password : Pass@1234");
    console.log("  Customer password : Pass@1234  (customer@onroad.com)");
    console.log("  Admin password    : Admin@1234 (admin@onroad.com)");
    console.log("───────────────────────────────────────");
    process.exit(0);
}

seedDB().catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
});

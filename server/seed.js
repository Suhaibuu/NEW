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

const fuelStations = [
    {
        name: "HP Petrol Bunk – Mananthavady",
        address: "Mananthavady Town, Wayanad, Kerala",
        phone: "9447012301",
        fuelTypes: ["Petrol", "Diesel"],
        pricePerLitre: { Petrol: 104.5, Diesel: 92.2 },
        isAvailable: true,
        rating: 4.3,
        location: { type: "Point", coordinates: [76.0053, 11.8013] },
    },
    {
        name: "Indian Oil – Thalappuzha",
        address: "Thalappuzha Junction, Wayanad, Kerala",
        phone: "9447012302",
        fuelTypes: ["Petrol", "Diesel", "CNG"],
        pricePerLitre: { Petrol: 104.1, Diesel: 91.8, CNG: 78.0 },
        isAvailable: true,
        rating: 4.5,
        location: { type: "Point", coordinates: [76.0730, 11.7818] },
    },
    {
        name: "BPCL – Padinharathara",
        address: "Padinharathara Road, Mananthavady, Wayanad",
        phone: "9447012303",
        fuelTypes: ["Petrol", "Diesel"],
        pricePerLitre: { Petrol: 104.3, Diesel: 92.0 },
        isAvailable: true,
        rating: 4.0,
        location: { type: "Point", coordinates: [76.0210, 11.8220] },
    },
    {
        name: "Reliance Fuel – Edavaka",
        address: "Edavaka, Mananthavady Taluk, Wayanad",
        phone: "9447012304",
        fuelTypes: ["Petrol", "Diesel"],
        pricePerLitre: { Petrol: 104.0, Diesel: 91.5 },
        isAvailable: false,
        rating: 3.8,
        location: { type: "Point", coordinates: [76.0150, 11.7750] },
    },
    {
        name: "Nayara Energy – Periya",
        address: "Periya, Wayanad, Kerala",
        phone: "9447012305",
        fuelTypes: ["Petrol", "Diesel"],
        pricePerLitre: { Petrol: 103.9, Diesel: 91.3 },
        isAvailable: true,
        rating: 4.1,
        location: { type: "Point", coordinates: [75.9520, 11.8700] },
    },
    {
        name: "HP Petrol Bunk – Kolayad",
        address: "Kolayad, Near Mananthavady, Wayanad",
        phone: "9447012306",
        fuelTypes: ["Petrol", "Diesel"],
        pricePerLitre: { Petrol: 104.2, Diesel: 91.9 },
        isAvailable: true,
        rating: 4.2,
        location: { type: "Point", coordinates: [76.0340, 11.8430] },
    },
    {
        name: "Indian Oil – Thirunelly Road",
        address: "Thirunelly Road, Mananthavady, Wayanad",
        phone: "9447012307",
        fuelTypes: ["Petrol", "Diesel"],
        pricePerLitre: { Petrol: 104.4, Diesel: 92.1 },
        isAvailable: true,
        rating: 4.4,
        location: { type: "Point", coordinates: [75.9900, 11.8560] },
    },
    {
        name: "BPCL – Nadavayal",
        address: "Nadavayal Junction, Wayanad, Kerala",
        phone: "9447012308",
        fuelTypes: ["Petrol", "Diesel"],
        pricePerLitre: { Petrol: 104.0, Diesel: 91.6 },
        isAvailable: true,
        rating: 3.9,
        location: { type: "Point", coordinates: [76.0620, 11.8150] },
    },
    {
        name: "Shell – Cheenkannipuzha Road",
        address: "Cheenkannipuzha, Thalappuzha Area, Wayanad",
        phone: "9447012309",
        fuelTypes: ["Petrol", "Diesel", "EV"],
        pricePerLitre: { Petrol: 105.0, Diesel: 92.5 },
        isAvailable: true,
        rating: 4.6,
        location: { type: "Point", coordinates: [76.0890, 11.7650] },
    },
    {
        name: "Nayara Energy – Kottathara",
        address: "Kottathara, Near Thalappuzha, Wayanad",
        phone: "9447012310",
        fuelTypes: ["Petrol", "Diesel"],
        pricePerLitre: { Petrol: 103.8, Diesel: 91.4 },
        isAvailable: true,
        rating: 4.0,
        location: { type: "Point", coordinates: [76.0500, 11.7950] },
    },
];

const mechanics = [
    {
        name: "Rajan Auto Workshop – Mananthavady",
        phone: "9447112201",
        skills: ["Tyre Change", "Engine Repair", "Battery Replacement"],
        serviceArea: "Mananthavady",
        experience: 9,
        isAvailable: true,
        rating: 4.6,
        location: { type: "Point", coordinates: [76.0070, 11.8000] },
    },
    {
        name: "Sudheer Motors – Thalappuzha",
        phone: "9447112202",
        skills: ["Fuel Delivery Assist", "Tyre Change", "Jump Start"],
        serviceArea: "Thalappuzha",
        experience: 6,
        isAvailable: true,
        rating: 4.3,
        location: { type: "Point", coordinates: [76.0750, 11.7800] },
    },
    {
        name: "Biju Road Rescue – Edavaka",
        phone: "9447112203",
        skills: ["Towing", "Engine Repair", "AC Repair"],
        serviceArea: "Edavaka",
        experience: 11,
        isAvailable: false,
        rating: 4.7,
        location: { type: "Point", coordinates: [76.0170, 11.7730] },
    },
    {
        name: "Saji Auto Care – Padinharathara",
        phone: "9447112204",
        skills: ["Battery Replacement", "Jump Start", "Oil Change"],
        serviceArea: "Padinharathara",
        experience: 7,
        isAvailable: true,
        rating: 4.1,
        location: { type: "Point", coordinates: [76.0230, 11.8210] },
    },
    {
        name: "Vinod Garage – Periya",
        phone: "9447112205",
        skills: ["Engine Repair", "Tyre Change", "Suspension Fix"],
        serviceArea: "Periya",
        experience: 13,
        isAvailable: true,
        rating: 4.8,
        location: { type: "Point", coordinates: [75.9540, 11.8680] },
    },
    {
        name: "Santhosh Road Aid – Kolayad",
        phone: "9447112206",
        skills: ["Towing", "Fuel Delivery Assist", "Jump Start"],
        serviceArea: "Kolayad",
        experience: 5,
        isAvailable: true,
        rating: 4.0,
        location: { type: "Point", coordinates: [76.0360, 11.8410] },
    },
    {
        name: "Manoj Quick Fix – Thirunelly Road",
        phone: "9447112207",
        skills: ["Tyre Change", "Oil Change", "Brake Repair"],
        serviceArea: "Thirunelly Road",
        experience: 8,
        isAvailable: true,
        rating: 4.2,
        location: { type: "Point", coordinates: [75.9920, 11.8540] },
    },
    {
        name: "Abin Mobile Mechanic – Nadavayal",
        phone: "9447112208",
        skills: ["Engine Repair", "Battery Replacement", "AC Repair"],
        serviceArea: "Nadavayal",
        experience: 10,
        isAvailable: true,
        rating: 4.5,
        location: { type: "Point", coordinates: [76.0600, 11.8130] },
    },
    {
        name: "Shibu Auto Fix – Cheenkannipuzha",
        phone: "9447112209",
        skills: ["Towing", "Tyre Change", "Fuel Delivery Assist"],
        serviceArea: "Cheenkannipuzha",
        experience: 4,
        isAvailable: false,
        rating: 3.8,
        location: { type: "Point", coordinates: [76.0870, 11.7670] },
    },
    {
        name: "Deepu Quick Rescue – Kottathara",
        phone: "9447112210",
        skills: ["Jump Start", "Battery Replacement", "Brake Repair"],
        serviceArea: "Kottathara",
        experience: 6,
        isAvailable: true,
        rating: 4.2,
        location: { type: "Point", coordinates: [76.0520, 11.7930] },
    },
];

async function seedDB() {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");

    await FuelStation.deleteMany({});
    await Mechanic.deleteMany({});
    console.log("Cleared existing data");

    await FuelStation.insertMany(fuelStations);
    await Mechanic.insertMany(mechanics);

    // Seed admin user (only if not already present)
    const adminEmail = "admin@onroad.com";
    const existing = await User.findOne({ email: adminEmail });
    if (!existing) {
        const hashed = await bcrypt.hash("Admin@1234", 10);
        await User.create({
            name: "OnRoad Admin",
            email: adminEmail,
            phone: "0000000000",
            password: hashed,
            role: "admin",
        });
        console.log("✅ Admin user created → admin@onroad.com / Admin@1234");
    } else {
        console.log("ℹ️  Admin already exists — skipped.");
    }

    console.log("✅ Seeded 10 fuel stations and 10 mechanics successfully!");
    process.exit(0);
}

seedDB().catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
});

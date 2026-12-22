
require("dotenv").config();

const bcrypt = require("bcrypt");
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const dns = require("dns");

dns.setServers(["1.1.1.1", "8.8.8.8"]);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Schema
const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    }
});

// Explicit database collection name
const User = mongoose.model(
    "User",
    userSchema,
);

// Registration API
app.post("/api/register", async (req, res) => {

    try {

        const { name, email, password } = req.body;

        // 1. Validate fields
        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please fill all the fields"
            });
        }

        // 2. Normalize email
        const normalizedEmail = email.trim().toLowerCase();

        // 3. Check existing email
        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "User already exists"
            });
        }

        // Hash Password
        
        const hashedPassword = await bcrypt.hash(password, 12);
        

        // 4. Create new user
        const newUser = new User({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword
        });

        // 5. Save in MongoDB Atlas
        await newUser.save();

        // 6. Successful response
        return res.status(201).json({
            success: true,
            message: "Registration successful!"
        });

    } catch (error) {

        console.log("Registration Error:", error);

        // Handle duplicate email errors
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "User already exists"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Server error. Please try again."
        });
    }
});

// Connect database before starting server
async function startServer() {

    try {

        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing in .env file");
        }

        await mongoose.connect(process.env.MONGO_URI)
          
        

        console.log("MongoDB Atlas connected successfully");

        app.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });

    } catch (error) {

        console.error("Database Connection Error:", error.message);
        process.exit(1);

    }
}

startServer();

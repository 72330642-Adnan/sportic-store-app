import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import "dotenv/config";
import db from "../db.js";
import { validText } from "../utils/validation.js";
import {
    loginLimiter,
    registerLimiter
} from "../middleware/rateLimitMiddleware.js";

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
    throw new Error("JWT_SECRET is required");
}

// Validate email
function validEmail(email) {
    return validText(email, 100) &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

// Validate password
function validPassword(password) {
    return typeof password === "string" &&
        password.length >= 8 &&
        Buffer.byteLength(password, "utf8") <= 72;
}

// Register a new customer
router.post("/register", registerLimiter, async (req, res) => {
    const { full_name, email, password } = req.body || {};

    if (
        !validText(full_name, 100) ||
        !validEmail(email) ||
        !validPassword(password)
    ) {
        return res.status(400).json({
            message: "Invalid registration data"
        });
    }

    try {
        const passwordHash = await bcrypt.hash(password, 12);

        const q = `INSERT INTO users
            (full_name, email, password_hash, role)
            VALUES (?, ?, ?, 'customer')`;

        const values = [
            full_name.trim(),
            email.trim().toLowerCase(),
            passwordHash
        ];

        db.query(q, values, (err, data) => {
            if (err) {
                if (err.code === "ER_DUP_ENTRY") {
                    return res.status(409).json({
                        message: "Email already exists"
                    });
                }

                return res.status(500).json({
                    message: "Registration failed"
                });
            }

            return res.status(201).json({
                message: "User registered successfully",
                id: data.insertId
            });
        });

    } catch (err) {
        return res.status(500).json({
            message: "Registration failed"
        });
    }
});

     // Login
  router.post("/login", loginLimiter, async (req, res) => {
    const { email, password } = req.body || {};

    if (!validEmail(email) || !validPassword(password)) {
        return res.status(400).json({
            message: "Invalid login data"
        });
    }

    const q = "SELECT * FROM users WHERE email = ?";

    db.query(q, [email.trim().toLowerCase()], async (err, data) => {
        if (err) {
            return res.status(500).json({
                message: "Login failed"
            });
        }

        if (data.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        try {
            const user = data[0];

            const isMatch = await bcrypt.compare(
                password,
                user.password_hash
            );

            if (!isMatch) {
                return res.status(401).json({
                    message: "Invalid email or password"
                });
            }

            const token = jwt.sign(
                { userId: user.id, role: user.role },
                JWT_SECRET,
                { expiresIn: "1h", algorithm: "HS256" }
            );

            return res.status(200).json({
                message: "Login successful",
                token: token,
                user: {
                    id: user.id,
                    full_name: user.full_name,
                    email: user.email,
                    role: user.role
                }
            });

        } catch (err) {
            return res.status(500).json({
                message: "Login failed"
            });
        }
    });
});

export default router;
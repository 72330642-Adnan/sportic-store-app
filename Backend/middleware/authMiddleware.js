import jwt from "jsonwebtoken";
import "dotenv/config";
import db from "../db.js";
import { validId } from "../utils/validation.js";

// Verify user token
export function authenticate(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Access denied. Token required"
        });
    }

    const token = authHeader.split(" ")[1];

    let decoded;

    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ["HS256"]
        });
    } catch (err) {
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }

    if (!decoded || !validId(decoded.userId)) {
        return res.status(401).json({
            message: "Invalid token"
        });
    }

    // Get current user from database
    const q = `SELECT id, full_name, email, role
        FROM users WHERE id = ?`;

    db.query(q, [decoded.userId], (err, data) => {
        if (err) {
            return res.status(500).json({
                message: "Authentication failed"
            });
        }

        if (data.length === 0) {
            return res.status(401).json({
                message: "User not found"
            });
        }

        req.user = data[0];
        next();
    });
}

// Allow only admin users
export function requireAdmin(req, res, next) {
    if (req.user?.role !== "admin") {
        return res.status(403).json({
            message: "Admin access required"
        });
    }

    next();
}
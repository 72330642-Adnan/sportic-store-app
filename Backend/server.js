import express from "express";
import cors from "cors";
import "dotenv/config";

import productRoutes from "./routes/productRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";

const app = express();

// Hide Express information
app.disable("x-powered-by");

// Configure allowed frontend origins
const allowedOrigins = (
    process.env.FRONTEND_ORIGINS ||
    "http://localhost:3000,http://127.0.0.1:3000"
).split(",").map((origin) => origin.trim());

// Middleware
app.use(cors({
    origin: allowedOrigins
}));

app.use(express.json({ limit: "100kb" }));

// Test the server
app.get("/", (req, res) => {
    res.send("Sportic Store Backend is running");
});

// Product routes
app.use("/products", productRoutes);

// Authentication routes
app.use("/auth", authRoutes);

// Order routes
app.use("/orders", orderRoutes);

// Dashboard routes
app.use("/dashboard", dashboardRoutes);

// Handle unknown routes
app.use((req, res) => {
    res.status(404).json({
        message: "Route not found"
    });
});

// Global error handler
app.use((err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    if (err.type === "entity.parse.failed") {
        return res.status(400).json({
            message: "Invalid JSON data"
        });
    }

    if (err.type === "entity.too.large") {
        return res.status(413).json({
            message: "Request body is too large"
        });
    }

    console.error("Server error:", err.name);

    return res.status(500).json({
        message: "Internal server error"
    });
});

// Start the server
const PORT = process.env.PORT || 5001;
const HOST = process.env.HOST || "127.0.0.1";

app.listen(PORT, HOST, () => {
    console.log(`Server running on port ${PORT}`);
});
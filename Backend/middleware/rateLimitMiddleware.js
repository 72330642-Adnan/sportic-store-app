import { rateLimit } from "express-rate-limit";

// Limit failed login attempts
export const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
        message: "Too many login attempts. Try again later."
    }
});

// Limit registration attempts
export const registerLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
        message: "Too many registration attempts. Try again later."
    }
});

// Limit order creation attempts per user
export const orderLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    keyGenerator: (req) => String(req.user.id),
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
        message: "Too many order requests. Try again later."
    }
});
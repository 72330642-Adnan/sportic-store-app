import express from "express";
import db from "../db.js";
import {
    authenticate,
    requireAdmin
} from "../middleware/authMiddleware.js";

const router = express.Router();
const pool = db.promise();

// Order statistics query
const statsQuery = `
    SELECT
        COUNT(*) AS total_orders,
        COUNT(CASE WHEN status = 'pending'
            THEN 1 END) AS pending_orders,
        COUNT(CASE WHEN status = 'completed'
            THEN 1 END) AS completed_orders,
        COUNT(CASE WHEN status = 'cancelled'
            THEN 1 END) AS cancelled_orders,
        COALESCE(SUM(CASE WHEN status = 'completed'
            THEN total_price ELSE 0 END), 0)
            AS completed_total
    FROM orders
`;

// Recent orders query
const recentQuery = `
    SELECT o.id, o.user_id, o.order_date,
           o.total_price, o.status,
           u.full_name AS customer_name
    FROM orders o
    JOIN users u ON o.user_id = u.id
`;

// Admin dashboard
router.get(
    "/admin",
    authenticate,
    requireAdmin,
    async (req, res) => {
        try {
            const [[catalog]] = await pool.query(`
                SELECT
                    (SELECT COUNT(*) FROM products)
                        AS total_products,
                    (SELECT COUNT(*) FROM users
                     WHERE role = 'customer')
                        AS total_customers
            `);

            const [[stats]] = await pool.query(statsQuery);

            const [recentOrders] = await pool.query(
                recentQuery +
                " ORDER BY o.order_date DESC, o.id DESC LIMIT 5"
            );

            return res.status(200).json({
                total_products: catalog.total_products,
                total_customers: catalog.total_customers,
                total_orders: stats.total_orders,
                pending_orders: stats.pending_orders,
                completed_orders: stats.completed_orders,
                cancelled_orders: stats.cancelled_orders,
                total_revenue: stats.completed_total,
                recent_orders: recentOrders
            });

        } catch (err) {
            return res.status(500).json({
                message: "Failed to fetch admin dashboard"
            });
        }
    }
);

// Customer dashboard
router.get("/customer", authenticate, async (req, res) => {
    if (req.user.role !== "customer") {
        return res.status(403).json({
            message: "Customer access required"
        });
    }

    try {
        const [[stats]] = await pool.query(
            statsQuery + " WHERE user_id = ?",
            [req.user.id]
        );

        const [recentOrders] = await pool.query(
            recentQuery +
            ` WHERE o.user_id = ?
              ORDER BY o.order_date DESC, o.id DESC
              LIMIT 5`,
            [req.user.id]
        );

        return res.status(200).json({
            total_orders: stats.total_orders,
            pending_orders: stats.pending_orders,
            completed_orders: stats.completed_orders,
            cancelled_orders: stats.cancelled_orders,
            total_spent: stats.completed_total,
            recent_orders: recentOrders
        });

    } catch (err) {
        return res.status(500).json({
            message: "Failed to fetch customer dashboard"
        });
    }
});

export default router;
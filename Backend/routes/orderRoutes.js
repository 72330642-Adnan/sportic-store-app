import express from "express";
import db from "../db.js";
import { validId, validOrderItems } from "../utils/validation.js";
import {
    authenticate,
    requireAdmin
} from "../middleware/authMiddleware.js";

import { orderLimiter } from "../middleware/rateLimitMiddleware.js";
import { sendOrderEmail } from "../services/emailService.js";

const router = express.Router();
const pool = db.promise();

// Order validation error
class OrderError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

// Base query for order details
const orderQuery = `
    SELECT o.id, o.user_id, o.order_date,
           o.total_price, o.status,
           u.full_name AS customer_name
    FROM orders o
    JOIN users u ON o.user_id = u.id
`;

// CREATE a new order
router.post("/", authenticate, orderLimiter, async (req, res) => {
    if (req.user.role !== "customer") {
        return res.status(403).json({
            message: "Customer access required"
        });
    }

    const { items } = req.body || {};

    if (!validOrderItems(items)) {
        return res.status(400).json({
            message: "Invalid order items"
        });
    }

    let connection;
    let transactionStarted = false;
    let orderId;
    let totalPrice;

    try {
        connection = await pool.getConnection();

        // Start database transaction
        await connection.beginTransaction();
        transactionStarted = true;

        let totalCents = 0;
        const orderItems = [];

        // Get products from database
        const productIds = [...new Set(
            items.map((item) => item.product_id)
        )].sort((a, b) => a - b);

        const [products] = await connection.query(
            `SELECT id, price, sizes
             FROM products
             WHERE id IN (?)
             ORDER BY id
             FOR UPDATE`,
            [productIds]
        );

        // Validate products and calculate total price
        for (const item of items) {
            const product = products.find(
                (p) => p.id === item.product_id
            );

            if (!product) {
                throw new OrderError(
                    404,
                    "Product not found"
                );
            }

            const sizes = typeof product.sizes === "string"
                ? JSON.parse(product.sizes)
                : product.sizes;

            const selectedSize = String(
                item.selected_size
            ).trim();

            const sizeExists = sizes.some(
                (size) => String(size).trim() === selectedSize
            );

            if (!sizeExists) {
                throw new OrderError(
                    400,
                    "Invalid product size"
                );
            }

            // Use database price, not frontend price
            const unitCents = Math.round(
                Number(product.price) * 100
            );

            if (!Number.isSafeInteger(unitCents) ||
                unitCents <= 0) {
                throw new Error("Invalid database price");
            }

            totalCents += unitCents * item.quantity;

            if (totalCents > 9999999999) {
                throw new OrderError(
                    400,
                    "Order total is too large"
                );
            }

            orderItems.push({
                product_id: item.product_id,
                quantity: item.quantity,
                unit_price: (unitCents / 100).toFixed(2),
                selected_size: selectedSize
            });
        }

        totalPrice = (totalCents / 100).toFixed(2);

        // Insert order
        const [order] = await connection.query(
            `INSERT INTO orders
             (user_id, total_price, status)
             VALUES (?, ?, 'pending')`,
            [req.user.id, totalPrice]
        );

        orderId = order.insertId;

        // Insert order items
        for (const item of orderItems) {
            await connection.query(
                `INSERT INTO order_items
                 (order_id, product_id, quantity,
                  unit_price, selected_size)
                 VALUES (?, ?, ?, ?, ?)`,
                [
                    orderId,
                    item.product_id,
                    item.quantity,
                    item.unit_price,
                    item.selected_size
                ]
            );
        }

        // Save the complete order
        await connection.commit();
        transactionStarted = false;

    } catch (err) {

        // Cancel transaction if any operation fails
        if (connection && transactionStarted) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error(
                    "Rollback failed:",
                    rollbackError.message
                );

                connection.destroy();
                connection = null;

                return res.status(500).json({
                    message: "Failed to create order"
                });
            }
        }

        if (err instanceof OrderError) {
            return res.status(err.status).json({
                message: err.message
            });
        }

        console.error(
            "Order creation failed:",
            err.message
        );

        return res.status(500).json({
            message: "Failed to create order"
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }

    // Send email after the order is saved
    let notificationStatus = "failed";

    try {
        notificationStatus = await sendOrderEmail({
            email: req.user.email,
            customerName: req.user.full_name,
            orderId: orderId,
            totalPrice: totalPrice,
            status: "pending",
            event: "confirmation"
        });

    } catch (err) {
        console.error(
            "Order confirmation notification failed:",
            err.name
        );
    }

    return res.status(201).json({
        message: "Order created successfully",
        id: orderId,
        total_price: totalPrice,
        status: "pending",
        notification_status: notificationStatus
    });
});

// GET all orders based on user role
router.get("/", authenticate, async (req, res) => {
    try {
        let q = orderQuery;
        const values = [];

        // Customers can only see their own orders
        if (req.user.role !== "admin") {
            q += " WHERE o.user_id = ?";
            values.push(req.user.id);
        }

        q += " ORDER BY o.order_date DESC, o.id DESC";

        const [orders] = await pool.query(q, values);

        return res.status(200).json(orders);

    } catch (err) {
        return res.status(500).json({
            message: "Failed to fetch orders"
        });
    }
});

// GET order by ID
router.get("/:id", authenticate, async (req, res) => {
    const id = Number(req.params.id);

    if (!validId(id)) {
        return res.status(400).json({
            message: "Invalid order ID"
        });
    }

    try {
        let q = orderQuery + " WHERE o.id = ?";
        const values = [id];

        // Protect customer order details
        if (req.user.role !== "admin") {
            q += " AND o.user_id = ?";
            values.push(req.user.id);
        }

        const [orders] = await pool.query(q, values);

        if (orders.length === 0) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        const [items] = await pool.query(
            `SELECT oi.product_id,
                    p.name AS product_name,
                    oi.quantity,
                    oi.unit_price,
                    oi.selected_size
             FROM order_items oi
             JOIN products p ON oi.product_id = p.id
             WHERE oi.order_id = ?
             ORDER BY oi.id`,
            [id]
        );

        return res.status(200).json({
            ...orders[0],
            items: items
        });

    } catch (err) {
        return res.status(500).json({
            message: "Failed to fetch order"
        });
    }
});

// UPDATE order status (Admin only)
router.put(
    "/:id/status",
    authenticate,
    requireAdmin,
    async (req, res) => {
        const id = Number(req.params.id);
        const { status } = req.body || {};

        if (!validId(id)) {
            return res.status(400).json({
                message: "Invalid order ID"
            });
        }

        if (!["completed", "cancelled"].includes(status)) {
            return res.status(400).json({
                message: "Invalid order status"
            });
        }

        try {
            // Only pending orders can change status
            const [result] = await pool.query(
                `UPDATE orders
                 SET status = ?
                 WHERE id = ? AND status = 'pending'`,
                [status, id]
            );

            if (result.affectedRows === 0) {
                const [orders] = await pool.query(
                    "SELECT status FROM orders WHERE id = ?",
                    [id]
                );

                if (orders.length === 0) {
                    return res.status(404).json({
                        message: "Order not found"
                    });
                }

                if (orders[0].status !== status) {
                    return res.status(409).json({
                        message: "Order status cannot be changed"
                    });
                }
            }

            let notificationStatus = "skipped";

            // Send email only when the status changes
            if (result.affectedRows > 0) {
                notificationStatus = "failed";

                try {
                    // Get customer and order information
                    const [orders] = await pool.query(
                        `SELECT o.id, o.total_price, o.status,
                                u.full_name AS customer_name,
                                u.email
                         FROM orders o
                         JOIN users u ON o.user_id = u.id
                         WHERE o.id = ?`,
                        [id]
                    );

                    if (orders.length > 0) {
                        const order = orders[0];

                        // Send order status update email
                        notificationStatus =
                            await sendOrderEmail({
                                email: order.email,
                                customerName: order.customer_name,
                                orderId: order.id,
                                totalPrice: order.total_price,
                                status: order.status,
                                event: "status_update"
                            });

                    } else {
                        console.error(
                            "Order notification data not found"
                        );
                    }

                } catch (err) {
                    console.error(
                        "Order status notification failed:",
                        err.name
                    );
                }
            }

            return res.status(200).json({
                message: "Order status updated successfully",
                notification_status: notificationStatus
            });

        } catch (err) {
            return res.status(500).json({
                message: "Failed to update order status"
            });
        }
    }
);

export default router;

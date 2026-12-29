import express from "express";
import db from "../db.js";
import { validId, validProduct } from "../utils/validation.js";
import { authenticate, requireAdmin } from "../middleware/authMiddleware.js";

const router = express.Router();

// GET all products
router.get("/", (req, res) => {
    const q = "SELECT * FROM products ORDER BY id";

    db.query(q, (err, data) => {
        if (err) {
            return res.status(500).json({
                message: "Failed to fetch products"
            });
        }

        return res.status(200).json(data);
    });
});

// GET product by ID
router.get("/:id", (req, res) => {
    const id = Number(req.params.id);

    if (!validId(id)) {
        return res.status(400).json({
            message: "Invalid product ID"
        });
    }

    const q = "SELECT * FROM products WHERE id = ?";

    db.query(q, [id], (err, data) => {
        if (err) {
            return res.status(500).json({
                message: "Failed to fetch product"
            });
        }

        if (data.length === 0) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        return res.status(200).json(data[0]);
    });
});

// POST new product
router.post("/", authenticate, requireAdmin, (req, res) => {
    const product = req.body || {};

    if (!validProduct(product)) {
        return res.status(400).json({
            message: "Invalid product data"
        });
    }

    const {
        name, category, price,
        sizes, image, description
    } = product;

    const q = `INSERT INTO products
        (name, category, price, sizes, image, description)
        VALUES (?, ?, ?, ?, ?, ?)`;

    const values = [
        name,
        category,
        price,
        JSON.stringify(sizes),
        image,
        description
    ];

    db.query(q, values, (err, data) => {
        if (err) {
            return res.status(500).json({
                message: "Failed to add product"
            });
        }

        return res.status(201).json({
            message: "Product added successfully",
            id: data.insertId
        });
    });
});

// PUT update product
router.put("/:id", authenticate, requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const product = req.body || {};

    if (!validId(id)) {
        return res.status(400).json({
            message: "Invalid product ID"
        });
    }

    if (!validProduct(product)) {
        return res.status(400).json({
            message: "Invalid product data"
        });
    }

    const {
        name, category, price,
        sizes, image, description
    } = product;

    const q = `UPDATE products SET
        name = ?,
        category = ?,
        price = ?,
        sizes = ?,
        image = ?,
        description = ?
        WHERE id = ?`;

    const values = [
        name,
        category,
        price,
        JSON.stringify(sizes),
        image,
        description,
        id
    ];

    db.query(q, values, (err, data) => {
        if (err) {
            return res.status(500).json({
                message: "Failed to update product"
            });
        }

        if (data.affectedRows === 0) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        return res.status(200).json({
            message: "Product updated successfully"
        });
    });
});

// DELETE product
router.delete("/:id", authenticate, requireAdmin, (req, res) => {
    const id = Number(req.params.id);

    if (!validId(id)) {
        return res.status(400).json({
            message: "Invalid product ID"
        });
    }

    const q = "DELETE FROM products WHERE id = ?";

    db.query(q, [id], (err, data) => {
        if (err) {
            if (err.code === "ER_ROW_IS_REFERENCED_2") {
                return res.status(409).json({
                    message: "Product is linked to an order"
                });
            }

            return res.status(500).json({
                message: "Failed to delete product"
            });
        }

        if (data.affectedRows === 0) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        return res.status(200).json({
            message: "Product deleted successfully"
        });
    });
});

export default router;
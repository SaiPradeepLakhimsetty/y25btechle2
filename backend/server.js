import express from "express";
import cors from "cors";
import db from "./db.js";

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// GET all products (supports optional ?category=Electronics)
app.get("/api/products", async (req, res) => {
  try {
    const { category } = req.query;
    let sql = "SELECT * FROM products ORDER BY id DESC";
    const params = [];

    if (category && category !== "All") {
      sql = "SELECT * FROM products WHERE category = ? ORDER BY id DESC";
      params.push(category);
    }

    const rows = await db.all(sql, params);
    res.json(rows);
  } catch (err) {
    console.error("GET /api/products error:", err);
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

// POST add a new product
app.post("/api/products", async (req, res) => {
  try {
    const { product_id, product_name, category, unit_price, quantity } = req.body;

    if (!product_id || !product_name || !category || unit_price == null || quantity == null) {
      return res.status(400).json({ error: "All product fields are required" });
    }

    const priceNum = Number(unit_price);
    const qtyNum = Number(quantity);

    if (Number.isNaN(priceNum) || priceNum < 0 || !Number.isInteger(qtyNum) || qtyNum < 0) {
      return res.status(400).json({ error: "Enter a valid price (>= 0) and integer quantity (>= 0)" });
    }

    const result = await db.run(
      `INSERT INTO products (product_id, product_name, category, unit_price, quantity)
       VALUES (?, ?, ?, ?, ?)`,
      [product_id.trim(), product_name.trim(), category.trim(), priceNum, qtyNum]
    );

    const created = await db.get("SELECT * FROM products WHERE id = ?", [result.lastID]);
    res.status(201).json(created);
  } catch (err) {
    if (err.message && err.message.includes("UNIQUE constraint failed")) {
      return res.status(409).json({ error: "Product ID already exists" });
    }
    console.error("POST /api/products error:", err);
    res.status(500).json({ error: "Failed to add product" });
  }
});

// PUT update a product by id
app.put("/api/products/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { product_id, product_name, category, unit_price, quantity } = req.body;

    if (!product_id || !product_name || !category || unit_price == null || quantity == null) {
      return res.status(400).json({ error: "All product fields are required" });
    }

    const priceNum = Number(unit_price);
    const qtyNum = Number(quantity);

    if (Number.isNaN(priceNum) || priceNum < 0 || !Number.isInteger(qtyNum) || qtyNum < 0) {
      return res.status(400).json({ error: "Enter a valid price (>= 0) and integer quantity (>= 0)" });
    }

    const result = await db.run(
      `UPDATE products
       SET product_id = ?, product_name = ?, category = ?, unit_price = ?, quantity = ?
       WHERE id = ?`,
      [product_id.trim(), product_name.trim(), category.trim(), priceNum, qtyNum, id]
    );

    if (result.changes === 0) {
      return res.status(404).json({ error: "Product not found" });
    }

    const updated = await db.get("SELECT * FROM products WHERE id = ?", [id]);
    res.json(updated);
  } catch (err) {
    if (err.message && err.message.includes("UNIQUE constraint failed")) {
      return res.status(409).json({ error: "Product ID already exists" });
    }
    console.error("PUT /api/products/:id error:", err);
    res.status(500).json({ error: "Failed to update product" });
  }
});

// DELETE a product by id
app.delete("/api/products/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.run("DELETE FROM products WHERE id = ?", [id]);

    if (result.changes === 0) {
      return res.status(404).json({ error: "Product not found" });
    }

    res.json({ message: "Product deleted successfully" });
  } catch (err) {
    console.error("DELETE /api/products/:id error:", err);
    res.status(500).json({ error: "Failed to delete product" });
  }
});

app.listen(PORT, () => {
  console.log(`Backend server running at http://localhost:${PORT}`);
});
import express from "express";
import { Product, Category } from "./model.js";

const app = express.Router();

// =======================
// CATEGORY ROUTES
// =======================

app.post("/categories", async (req, res) => {
    try {
        const { name, description, slug } = req.body;
        const category = new Category({ name, description, slug });
        await category.save();
        res.status(201).json({ message: "Category created successfully", category });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error creating category", error: error.message });
    }
});

app.get("/categories", async (req, res) => {
    try {
        const categories = await Category.find();
        res.status(200).json({ message: "Categories fetched successfully", categories });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error fetching categories", error: error.message });
    }
});

// =======================
// PRODUCT ROUTES
// =======================

// GET Products with Filtering, Search, and Pagination
app.get("/", async (req, res) => {
    try {
        const { category, search, minPrice, maxPrice, page = 1, limit = 10 } = req.query;
        let query = {};

        // Filtering by category ID
        if (category) {
            query.category = category;
        }

        // Search by name or description
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } }
            ];
        }

        // Price range filtering
        if (minPrice || maxPrice) {
            query.price = {};
            if (minPrice) query.price.$gte = Number(minPrice);
            if (maxPrice) query.price.$lte = Number(maxPrice);
        }

        const skip = (page - 1) * limit;

        const products = await Product.find(query)
            .populate('category', 'name slug')
            .skip(skip)
            .limit(Number(limit));
        
        const total = await Product.countDocuments(query);

        res.status(200).json({
            message: "Products fetched successfully",
            products,
            totalPages: Math.ceil(total / limit),
            currentPage: Number(page)
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error fetching products", error: error.message });
    }
});

// CREATE Product
app.post("/", async (req, res) => {
    try {
        const { name, description, price, category, sku, stockQuantity } = req.body;
        const product = new Product({
            name,
            description,
            price,
            category,
            sku,
            stockQuantity
        });
        await product.save();
        res.status(201).json({ message: "Product created successfully", product });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error creating product", error: error.message });
    }
});

// GET Product by ID
app.get("/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const product = await Product.findById(id).populate('category', 'name slug');
        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }
        res.status(200).json({ message: "Product fetched successfully", product });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error fetching product", error: error.message });
    }
});

// DELETE Product
app.delete("/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const product = await Product.findByIdAndDelete(id);
        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }
        res.status(200).json({ message: "Product deleted successfully", product });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error deleting product", error: error.message });
    }
});

// UPDATE Product
app.put("/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, price, category, sku, stockQuantity } = req.body;
        const product = await Product.findByIdAndUpdate(id, {
            name,
            description,
            price,
            category,
            sku,
            stockQuantity
        }, { new: true });
        
        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }
        res.status(200).json({ message: "Product updated successfully", product });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error updating product", error: error.message });
    }
});

// UPDATE Inventory specifically
app.patch("/:id/inventory", async (req, res) => {
    try {
        const { id } = req.params;
        const { quantityChange } = req.body; // e.g. -1 for a sale, +10 for restocking

        if (typeof quantityChange !== 'number') {
            return res.status(400).json({ message: "quantityChange must be a number" });
        }

        const product = await Product.findByIdAndUpdate(
            id,
            { $inc: { stockQuantity: quantityChange } },
            { new: true }
        );

        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }
        
        if (product.stockQuantity < 0) {
            product.stockQuantity = 0;
            await product.save();
        }

        res.status(200).json({ message: "Inventory updated successfully", product });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error updating inventory", error: error.message });
    }
});

export default app;
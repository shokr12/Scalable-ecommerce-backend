import express from "express";
import { Cart } from "./models.js";

const app = express.Router();

// GET Cart
app.get("/", async (req, res) => {
    try {
        const { userId } = req.query; // Assuming userId is passed as query param for now
        if (!userId) {
            return res.status(400).json({ message: "userId query parameter is required" });
        }
        
        let cart = await Cart.findOne({ user: userId }).populate("items.product");
        
        if (!cart) {
            // Return an empty cart structure if none exists
            return res.status(200).json({ message: "Cart fetched successfully", cart: { user: userId, items: [] } });
        }
        
        res.status(200).json({ message: "Cart fetched successfully", cart });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error fetching cart", error: error.message });
    }
});

// POST Add to Cart
app.post("/", async (req, res) => {
    try {
        const { userId, productId, quantity = 1 } = req.body;
        
        if (!userId || !productId) {
            return res.status(400).json({ message: "userId and productId are required" });
        }

        let cart = await Cart.findOne({ user: userId });

        if (!cart) {
            // Create a new cart if one doesn't exist
            cart = new Cart({
                user: userId,
                items: [{ product: productId, quantity }]
            });
            await cart.save();
            return res.status(201).json({ message: "Cart created and item added", cart });
        }

        // Cart exists, check if product is already in the cart
        const itemIndex = cart.items.findIndex(item => item.product.toString() === productId);

        if (itemIndex > -1) {
            // Product exists, increment quantity
            cart.items[itemIndex].quantity += quantity;
        } else {
            // Product doesn't exist, push to items array
            cart.items.push({ product: productId, quantity });
        }

        await cart.save();
        res.status(200).json({ message: "Item added to cart", cart });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error adding item to cart", error: error.message });
    }
});

// PATCH Update Quantity
app.patch("/:productId", async (req, res) => {
    try {
        const { productId } = req.params;
        const { userId, quantity } = req.body;

        if (!userId || quantity === undefined) {
            return res.status(400).json({ message: "userId and quantity are required" });
        }

        let cart = await Cart.findOne({ user: userId });
        if (!cart) {
            return res.status(404).json({ message: "Cart not found" });
        }

        const itemIndex = cart.items.findIndex(item => item.product.toString() === productId);

        if (itemIndex > -1) {
            if (quantity <= 0) {
                // Remove item if quantity is 0 or less
                cart.items.splice(itemIndex, 1);
            } else {
                cart.items[itemIndex].quantity = quantity;
            }
            await cart.save();
            return res.status(200).json({ message: "Cart quantity updated", cart });
        } else {
            return res.status(404).json({ message: "Item not found in cart" });
        }

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error updating cart", error: error.message });
    }
});

// DELETE Remove Item
app.delete("/:productId", async (req, res) => {
    try {
        const { productId } = req.params;
        const { userId } = req.body; // or req.query

        if (!userId) {
            return res.status(400).json({ message: "userId is required" });
        }

        let cart = await Cart.findOne({ user: userId });
        if (!cart) {
            return res.status(404).json({ message: "Cart not found" });
        }

        cart.items = cart.items.filter(item => item.product.toString() !== productId);
        await cart.save();

        res.status(200).json({ message: "Item removed from cart", cart });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error removing item from cart", error: error.message });
    }
});

export default app;
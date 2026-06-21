import express from "express";
import { Order } from "./model.js";
import { sendOrderNotification } from "../notification/utils.js";

const app = express.Router();

// Create Order
app.post("/", async (req, res) => {
  try {
    const { user, items, total } = req.body;
    
    if (!user || !items || !total) {
      return res.status(400).json({ message: "user, items, and total are required" });
    }

    const order = new Order({ user, items, total });
    await order.save();
    
    // Trigger asynchronous order confirmation notification
    sendOrderNotification(order, "created");

    res.status(201).json({ message: "Order created successfully", order });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error creating order", error: error.message });
  }
});

// Get Order by ID
app.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const order = await Order.findById(id).populate("user", "firstName lastName email").populate("items.product");
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    res.status(200).json({ message: "Order fetched successfully", order });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error fetching order", error: error.message });
  }
});

// Get Order History for a User
app.get("/user/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const orders = await Order.find({ user: userId }).populate("items.product").sort({ createdAt: -1 });
    res.status(200).json({ message: "Order history fetched successfully", orders });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error fetching order history", error: error.message });
  }
});

// Update Order Status
app.patch("/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    if (!status) {
      return res.status(400).json({ message: "status is required" });
    }

    const order = await Order.findByIdAndUpdate(
      id,
      { status, updatedAt: Date.now() },
      { new: true }
    );
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // Trigger asynchronous status update notification
    sendOrderNotification(order, "status_update");

    res.status(200).json({ message: "Order status updated successfully", order });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error updating order status", error: error.message });
  }
});

export default app;
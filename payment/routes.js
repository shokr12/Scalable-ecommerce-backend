import express from "express";
import { Payment } from "./model.js";
import { sendPaymentNotification } from "../notification/utils.js";
import Stripe from "stripe";
import dotenv from "dotenv";

dotenv.config();

// Ensure you set STRIPE_SECRET_KEY in your .env file
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "sk_test_mockkey123");
const app = express.Router();

app.post("/", async (req, res) => {
    try {
        const { orderId, userId, paymentMethod = "card", amount, currency = "usd", metadata } = req.body;

        if (!amount) {
            return res.status(400).json({ message: "Amount is required" });
        }

        // Create a PaymentIntent with Stripe
        const paymentIntent = await stripe.paymentIntents.create({
            amount, // Assumes amount is passed in smallest currency unit (e.g., cents)
            currency,
            payment_method_types: [paymentMethod],
            metadata: {
                orderId: orderId?.toString(),
                userId: userId?.toString(),
                ...metadata
            }
        });

        // Save the Payment record with 'pending' status and the Stripe transaction ID
        const payment = new Payment({
            paymentId: paymentIntent.id,
            orderId,
            userId,
            paymentMethod,
            status: "pending",
            amount,
            currency,
            transactionId: paymentIntent.id,
            metadata
        });

        await payment.save();

        // Return the client secret to the frontend so it can complete the payment
        res.status(201).json({ 
            message: "PaymentIntent created successfully", 
            payment, 
            clientSecret: paymentIntent.client_secret 
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error processing payment", error: error.message });
    }
});

app.get("/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const payment = await Payment.findById(id);
        if (!payment) {
            return res.status(404).json({ message: "Payment not found" });
        }
        res.status(200).json({ message: "Payment fetched successfully", payment });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error fetching payment", error: error.message });
    }
});

// Manual override or webhook fallback for updating status
app.patch("/:id/status", async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        
        if (!status) {
            return res.status(400).json({ message: "status is required" });
        }

        const payment = await Payment.findByIdAndUpdate(
            id, 
            { status, updatedAt: Date.now() }, 
            { new: true }
        );

        if (!payment) {
            return res.status(404).json({ message: "Payment not found" });
        }

        // Trigger asynchronous payment notification
        sendPaymentNotification(payment);

        res.status(200).json({ message: "Payment status updated successfully", payment });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error updating payment status", error: error.message });
    }
});

export default app;
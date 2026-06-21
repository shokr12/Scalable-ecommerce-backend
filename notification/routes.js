import express from "express";
import { Notification } from "./model.js";
import { sendEmail, sendSMS } from "./utils.js";

const app = express.Router();

// Get notification history
app.get("/", async (req, res) => {
  try {
    const notifications = await Notification.find().sort({ createdAt: -1 });
    res.status(200).json({ message: "Notification history fetched successfully", notifications });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error fetching notification history", error: error.message });
  }
});

// Get notifications for a user
app.get("/user/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const notifications = await Notification.find({ userId }).sort({ createdAt: -1 });
    res.status(200).json({ message: "User notification history fetched successfully", notifications });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error fetching user notifications", error: error.message });
  }
});

// Test Email notification
app.post("/test-email", async (req, res) => {
  try {
    const { to, subject = "Test Email Notification", text = "This is a test notification email!" } = req.body;
    
    if (!to) {
      return res.status(400).json({ message: "Recipient email 'to' is required" });
    }

    const result = await sendEmail({ to, subject, text });
    if (result.success) {
      return res.status(200).json({ message: "Test email processed successfully", result });
    } else {
      return res.status(500).json({ message: "Test email processing failed", result });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error sending test email", error: error.message });
  }
});

// Test SMS notification
app.post("/test-sms", async (req, res) => {
  try {
    const { to, body = "This is a test notification SMS!" } = req.body;

    if (!to) {
      return res.status(400).json({ message: "Recipient phone number 'to' is required" });
    }

    const result = await sendSMS({ to, body });
    if (result.success) {
      return res.status(200).json({ message: "Test SMS processed successfully", result });
    } else {
      return res.status(500).json({ message: "Test SMS processing failed", result });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error sending test SMS", error: error.message });
  }
});

export default app;

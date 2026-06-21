import sgMail from "@sendgrid/mail";
import twilio from "twilio";
import dotenv from "dotenv";
import { Notification } from "./model.js";
import { User } from "../userService/model.js";

dotenv.config();

// Initialize SendGrid
const sendgridApiKey = process.env.SENDGRID_API_KEY;
const fromEmail = process.env.SENDGRID_FROM_EMAIL || "no-reply@example.com";
if (sendgridApiKey) {
  sgMail.setApiKey(sendgridApiKey);
} else {
  console.log("SendGrid API Key not found. Email notifications will run in SIMULATOR mode.");
}

// Initialize Twilio
const twilioSid = process.env.TWILIO_ACCOUNT_SID;
const twilioAuthToken = process.env.TWILIO_AUTH_TOKEN;
const twilioFromPhone = process.env.TWILIO_PHONE_NUMBER || "+15005550006"; // Default Twilio mock sender
let twilioClient = null;
if (twilioSid && twilioAuthToken) {
  twilioClient = twilio(twilioSid, twilioAuthToken);
} else {
  console.log("Twilio credentials not found. SMS notifications will run in SIMULATOR mode.");
}

/**
 * Send an email notification and log it to the database
 */
export async function sendEmail({ userId, to, subject, text, html }) {
  if (!to) {
    throw new Error("Recipient email is required");
  }

  let status = "sent";
  let errorMsg = null;
  const emailHtml = html || text;

  if (sendgridApiKey) {
    try {
      await sgMail.send({
        to,
        from: fromEmail,
        subject,
        text,
        html: emailHtml,
      });
    } catch (err) {
      console.error("Failed to send email via SendGrid:", err);
      status = "failed";
      errorMsg = err.message;
    }
  } else {
    // Simulator Mode
    console.log(`\n--- [NOTIFICATION EMAIL SIMULATOR] ---`);
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Text: ${text}`);
    console.log(`---------------------------------------\n`);
  }

  // Save notification log to DB
  try {
    const log = new Notification({
      userId,
      recipient: to,
      type: "email",
      status,
      subject,
      body: text || emailHtml,
      error: errorMsg,
    });
    await log.save();
  } catch (dbErr) {
    console.error("Failed to save email notification log to DB:", dbErr);
  }

  return { success: status === "sent", error: errorMsg };
}

/**
 * Send an SMS notification and log it to the database
 */
export async function sendSMS({ userId, to, body }) {
  if (!to) {
    throw new Error("Recipient phone number is required");
  }

  let status = "sent";
  let errorMsg = null;

  if (twilioClient) {
    try {
      await twilioClient.messages.create({
        body,
        from: twilioFromPhone,
        to,
      });
    } catch (err) {
      console.error("Failed to send SMS via Twilio:", err);
      status = "failed";
      errorMsg = err.message;
    }
  } else {
    // Simulator Mode
    console.log(`\n--- [NOTIFICATION SMS SIMULATOR] ---`);
    console.log(`To: ${to}`);
    console.log(`Body: ${body}`);
    console.log(`-------------------------------------\n`);
  }

  // Save notification log to DB
  try {
    const log = new Notification({
      userId,
      recipient: to,
      type: "sms",
      status,
      body,
      error: errorMsg,
    });
    await log.save();
  } catch (dbErr) {
    console.error("Failed to save SMS notification log to DB:", dbErr);
  }

  return { success: status === "sent", error: errorMsg };
}

/**
 * Helper to construct and send order confirmation or status update notifications
 */
export async function sendOrderNotification(order, eventType) {
  try {
    // Ensure user information is loaded
    let user = order.user;
    if (user && typeof user === "object" && !user.email) {
      // It's populated but maybe only partially? Let's check
      user = await User.findById(user._id);
    } else if (user && typeof user === "string") {
      user = await User.findById(user);
    }

    if (!user) {
      console.warn(`Cannot send order notification: No user found for order ${order._id}`);
      return;
    }

    const { email, firstName, phoneNumber } = user;
    let subject = "";
    let emailText = "";
    let smsBody = "";

    if (eventType === "created") {
      subject = `Order Confirmed - #${order._id}`;
      emailText = `Hi ${firstName},\n\nThank you for your order! We've received it and are processing it.\n\nOrder ID: ${order._id}\nTotal: $${order.total}\n\nWe will notify you when it ships!`;
      smsBody = `Hi ${firstName}, your order #${order._id} for $${order.total} has been confirmed. Thank you for shopping with us!`;
    } else if (eventType === "status_update") {
      subject = `Order Status Updated - #${order._id}`;
      emailText = `Hi ${firstName},\n\nYour order #${order._id} status has been updated to: ${order.status.toUpperCase()}.\n\nThank you for shopping with us!`;
      smsBody = `Hi ${firstName}, your order #${order._id} status has been updated to: ${order.status.toUpperCase()}.`;
    }

    // Send Email
    if (email) {
      await sendEmail({
        userId: user._id,
        to: email,
        subject,
        text: emailText,
      });
    }

    // Send SMS if phone number exists
    if (phoneNumber) {
      await sendSMS({
        userId: user._id,
        to: phoneNumber,
        body: smsBody,
      });
    }
  } catch (err) {
    console.error(`Error sending order notification:`, err);
  }
}

/**
 * Helper to construct and send payment confirmation notifications
 */
export async function sendPaymentNotification(payment) {
  try {
    const userId = payment.userId;
    if (!userId) return;

    const user = await User.findById(userId);
    if (!user) {
      console.warn(`Cannot send payment notification: No user found for ID ${userId}`);
      return;
    }

    const { email, firstName, phoneNumber } = user;
    const isSuccess = payment.status === "succeeded" || payment.status === "completed";
    
    let subject = isSuccess ? `Payment Successful` : `Payment Failed`;
    let emailText = `Hi ${firstName},\n\n`;
    let smsBody = `Hi ${firstName}, `;

    if (isSuccess) {
      emailText += `Your payment of $${payment.amount / 100} has been processed successfully.\n\nTransaction ID: ${payment.transactionId}\nOrder ID: ${payment.orderId}`;
      smsBody += `your payment of $${payment.amount / 100} was successful. Transaction ID: ${payment.transactionId}`;
    } else {
      emailText += `Your payment of $${payment.amount / 100} for Order #${payment.orderId} failed or is pending.\n\nPlease update your payment details or contact support.`;
      smsBody += `your payment of $${payment.amount / 100} failed. Please try again.`;
    }

    // Send Email
    if (email) {
      await sendEmail({
        userId: user._id,
        to: email,
        subject,
        text: emailText,
      });
    }

    // Send SMS if phone number exists
    if (phoneNumber) {
      await sendSMS({
        userId: user._id,
        to: phoneNumber,
        body: smsBody,
      });
    }
  } catch (err) {
    console.error(`Error sending payment notification:`, err);
  }
}

import express from "express";
import dotenv from "dotenv";
import mongoose from "mongoose";

// Import Routes
import productRoutes from "./products/routes.js";
import userRoutes from "./userService/routes.js";
import cartRoutes from "./shoppingCart/routes.js";
import orderRoutes from "./orders/routes.js";
import paymentRoutes from "./payment/routes.js";
import notificationRoutes from "./notification/routes.js";

dotenv.config();

const app = express();

// Middleware
app.use(express.json());

// Mount Routers
app.use("/api/products", productRoutes);
app.use("/api/users", userRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/notifications", notificationRoutes);

// Database Connection & Server Start
const PORT = process.env.PORT || 3000;

mongoose.connect(process.env.MONGODB_URI)
    .then(() => {
        console.log("Connected to MongoDB successfully");
        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    })
    .catch((error) => {
        console.error("Error connecting to MongoDB:", error);
    });

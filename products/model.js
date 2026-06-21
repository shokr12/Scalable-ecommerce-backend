import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String },
    slug: { type: String, required: true, unique: true, trim: true },
  },
  { timestamps: true },
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    sku: { type: String, unique: true, sparse: true, trim: true },
    stockQuantity: { type: Number, required: true, min: 0, default: 0 },
  },
  { timestamps: true },
);

export const Category = mongoose.model("Category", categorySchema);
export const Product = mongoose.model("Product", productSchema);

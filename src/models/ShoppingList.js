const mongoose = require("mongoose");

const ItemSchema = new mongoose.Schema(
  {
    productId: { type: String, default: null },
    productName: { type: String, required: true, trim: true },
    quantity: { type: Number, default: null },
    unit: { type: String, default: null },
    notes: { type: String, default: null },
    tags: { type: [String], default: [] },
    isCompleted: { type: Boolean, default: false },
    addedBy: { type: String, required: true },
    completedBy: { type: String, default: null }
  },
  { timestamps: true }
);

const MemberSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    role: {
      type: String,
      enum: ["owner", "editor", "viewer"],
      required: true
    }
  },
  { _id: false }
);

const ShoppingListSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    ownerId: { type: String, required: true },
    archived: { type: Boolean, default: false },
    members: { type: [MemberSchema], default: [] },
    items: { type: [ItemSchema], default: [] }
  },
  { timestamps: true }
);

ShoppingListSchema.index({ ownerId: 1, updatedAt: -1 });

module.exports = mongoose.model("ShoppingList", ShoppingListSchema);

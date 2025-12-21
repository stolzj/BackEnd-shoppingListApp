const mongoose = require("mongoose");

const InvitationSchema = new mongoose.Schema(
  {
    listId: { type: mongoose.Schema.Types.ObjectId, ref: "ShoppingList", required: true },
    invitedUserId: { type: String, default: null },
    email: { type: String, required: true, trim: true, lowercase: true },
    role: {
      type: String,
      enum: ["editor", "viewer"],
      required: true
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "expired"],
      default: "pending"
    },
    message: { type: String, default: "You have been invited to join a shopping list" },
    token: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true }
  },
  { timestamps: true }
);

InvitationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("Invitation", InvitationSchema);

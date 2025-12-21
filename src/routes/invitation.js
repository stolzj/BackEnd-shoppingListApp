const express = require("express");
const crypto = require("crypto");
const mongoose = require("mongoose");
const { z } = require("zod");
const auth = require("../middlewares/auth");
const Invitation = require("../models/Invitation");
const ShoppingList = require("../models/ShoppingList");
const { ok, fail, ApiError } = require("../utils/api");
const { validate } = require("../utils/validate");

const router = express.Router();

function assertObjectId(id) {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError("invitation/common/invalidId", "Invalid id", 400);
  }
}

const SendDtoInSchema = z.object({
  listId: z.string().min(1),
  email: z.string().email().transform((v) => v.trim().toLowerCase()),
  role: z.enum(["editor", "viewer"]),
  message: z.string().trim().min(1).optional()
});

const AcceptDtoInSchema = z.object({
  token: z.string().min(1)
});

function toDtoOut(invDoc) {
  const o = invDoc.toObject({ virtuals: false });
  return {
    id: String(o._id),
    listId: String(o.listId),
    invitedUserId: o.invitedUserId,
    email: o.email,
    role: o.role,
    status: o.status,
    message: o.message,
    token: o.token,
    expiresAt: o.expiresAt?.toISOString?.() ?? o.expiresAt,
    createdAt: o.createdAt?.toISOString?.() ?? o.createdAt,
    updatedAt: o.updatedAt?.toISOString?.() ?? o.updatedAt
  };
}

// invitation/send (HTTP POST)
router.post("/send", auth(["Users", "Authorities"]), async (req, res) => {
  try {
    const dtoIn = validate(SendDtoInSchema, req.body, "invitation/send");
    assertObjectId(dtoIn.listId);

    const list = await ShoppingList.findById(dtoIn.listId);
    if (!list) {
      throw new ApiError(
        "invitation/send/listNotFound",
        "Shopping list not found",
        404
      );
    }

    if (list.ownerId !== req.user.id) {
      throw new ApiError(
        "invitation/send/forbidden",
        "Only owner can invite",
        403
      );
    }

    const token = crypto.randomBytes(24).toString("hex");
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30); // 30 days

    const invitation = await Invitation.create({
      listId: dtoIn.listId,
      invitedUserId: null,
      email: dtoIn.email,
      role: dtoIn.role,
      status: "pending",
      message: dtoIn.message || undefined,
      token,
      expiresAt
    });

    return ok(res, toDtoOut(invitation));
  } catch (e) {
    return fail(res, e);
  }
});

// invitation/accept (HTTP POST)
router.post("/accept", auth(["Users", "Authorities"]), async (req, res) => {
  try {
    const dtoIn = validate(AcceptDtoInSchema, req.body, "invitation/accept");

    const inv = await Invitation.findOne({ token: dtoIn.token });
    if (!inv) {
      throw new ApiError(
        "invitation/accept/notFound",
        "Invitation not found",
        404
      );
    }

    if (inv.status !== "pending") {
      throw new ApiError(
        "invitation/accept/invalidState",
        `Invitation is ${inv.status}`,
        400
      );
    }
    if (inv.expiresAt.getTime() < Date.now()) {
      inv.status = "expired";
      await inv.save();
      throw new ApiError(
        "invitation/accept/expired",
        "Invitation expired",
        400
      );
    }

    const list = await ShoppingList.findById(inv.listId);
    if (!list) {
      throw new ApiError(
        "invitation/accept/listNotFound",
        "Shopping list not found",
        404
      );
    }

    const userId = req.user.id;
    inv.invitedUserId = userId;
    inv.status = "accepted";
    await inv.save();

    // Add as member if not already
    const already = (list.members || []).some((m) => m.userId === userId);
    if (!already) {
      list.members.push({ userId, role: inv.role });
      await list.save();
    }

    return ok(res, {
      id: String(inv._id),
      listId: String(inv.listId),
      invitedUserId: inv.invitedUserId,
      role: inv.role,
      status: inv.status
    });
  } catch (e) {
    return fail(res, e);
  }
});

module.exports = router;

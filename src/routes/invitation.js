const express = require("express");
const auth = require("../middlewares/auth");

const router = express.Router();


// invitation/send (HTTP POST)
router.post("/send", auth(["Users", "Authorities"]), (req, res) => {
  const { listId, email, role, message } = req.body;

  if (!listId || !email || !role) {
    return res
      .status(400)
      .json({ error: "listId, email and role are required" });
  }

  const dtoOut = {
    id: "invitation1",
    listId: "6345f341ae23s33",
    invitedUserId: null,
    email: "pepanovak@domain.com",
    role: "editor",
    status: "pending",
    message:
      message || "You have been invited to join a shopping list",
    expiresAt: "2025-12-29T20:10:00Z",
    createdAt: "2025-11-29T20:10:00Z",
    updatedAt: "2025-11-29T20:10:00Z"
  };

  res.json(dtoOut);
});

// invitation/accept (HTTP POST)
router.post("/accept", auth(["Users", "Authorities"]), (req, res) => {
  const { token } = req.body;

  if (!token) {
    return res.status(400).json({ error: "token is required" });
  }

  const dtoOut = {
    id: "invitation1",
    listId: "6345f341ae23s33",
    invitedUserId: "789",
    role: "editor",
    status: "accepted"
  };

  res.json(dtoOut);
});

module.exports = router;

const express = require("express");
const auth = require("../middlewares/auth");

const router = express.Router();


// shoppingList/create (HTTP POST)
router.post("/create", auth(["Users", "Authorities"]), (req, res) => {
  const { title } = req.body;

  if (!title || typeof title !== "string" || !title.trim()) {
    return res.status(400).json({ error: "Invalid title" });
  }

  const dtoOut = {
    id: "6345f341ae23s33",
    title: "Saturday groceries",
    ownerId: "123",
    archived: false,
    members: [
      { userId: "123", role: "owner" }
    ],
    items: [],
    createdAt: "2025-11-29T19:30:00Z",
    updatedAt: "2025-11-29T19:30:00Z"
  };

  res.json(dtoOut);
});

// shoppingList/get (HTTP GET)
router.get("/get", auth(["Users", "Authorities"]), (req, res) => {
  const { id } = req.query;

  if (!id) {
    return res.status(400).json({ error: "Missing id" });
  }

  const dtoOut = {
    id: "6345f341ae23s33",
    title: "Saturday groceries",
    ownerId: "123",
    archived: false,
    members: [
      { userId: "123", role: "owner" },
      { userId: "456", role: "editor" }
    ],
    items: [
      {
        id: "item1",
        productId: "product1",
        productName: "Apple",
        quantity: 6,
        unit: "pcs",
        notes: "red",
        tags: ["fruit"],
        isCompleted: false,
        addedBy: "456",
        completedBy: null,
        createdAt: "2025-11-29T19:45:00Z",
        updatedAt: "2025-11-29T19:45:00Z"
      }
    ],
    createdAt: "2025-11-29T19:40:00Z",
    updatedAt: "2025-11-29T19:40:00Z"
  };

  res.json(dtoOut);
});

// shoppingList/list (HTTP GET)
router.get("/list", auth(["Users", "Authorities"]), (req, res) => {
  const dtoOut = {
    itemList: [
      {
        id: "6345f341ae23s33",
        title: "Saturday groceries",
        ownerId: "123",
        archived: false,
        updatedAt: "2025-11-29T19:30:00Z"
      }
    ],
    pageInfo: {
      pageIndex: 0,
      pageSize: 20,
      total: 1
    }
  };

  res.json(dtoOut);
});

// shoppingList/addItem (HTTP POST)
router.post("/addItem", auth(["Users", "Authorities"]), (req, res) => {
  const { listId, productId, productName, quantity, unit, notes } = req.body;

  if (!listId || !productName) {
    return res
      .status(400)
      .json({ error: "listId and productName are required" });
  }

  const dtoOut = {
    listId: "6345f341ae23s33",
    item: {
      id: "item1",
      productId: "product1",
      productName: "Apple",
      quantity: 6,
      unit: "pcs",
      notes: "red",
      tags: ["fruit"],
      isCompleted: false,
      addedBy: "123",
      completedBy: null,
      createdAt: "2025-11-29T19:45:00Z",
        updatedAt: "2025-11-29T19:45:00Z"
    }
  };

  res.json(dtoOut);
});

module.exports = router;

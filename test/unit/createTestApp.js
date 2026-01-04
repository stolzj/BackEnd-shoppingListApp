const express = require("express");
const shoppingListRoutes = require("../../src/routes/shoppingList");
const invitationRoutes = require("../../src/routes/invitation");

function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use("/shoppingList", shoppingListRoutes);
  app.use("/invitation", invitationRoutes);
  return app;
}

module.exports = { createTestApp };
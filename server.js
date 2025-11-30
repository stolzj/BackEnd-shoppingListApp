const express = require("express");
const shoppingListRoutes = require("./src/routes/shoppingList");
const invitationRoutes = require("./src/routes/invitation");

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
  res.send("Shopping List API is running");
});

app.use("/shoppingList", shoppingListRoutes);
app.use("/invitation", invitationRoutes);

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

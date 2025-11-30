const express = require("express");
const shoppingListRoutes = require("./routes/shoppingList");
const invitationRoutes = require("./routes/invitation");

const app = express();

app.use(express.json());

app.use("/shoppingList", shoppingListRoutes);
app.use("/invitation", invitationRoutes);

const PORT = 3000;
app.listen(PORT, () => {
  console.log("API running at http://localhost:" + PORT);
});

require("dotenv").config();

const express = require("express");
const shoppingListRoutes = require("./src/routes/shoppingList");
const invitationRoutes = require("./src/routes/invitation");
const { connectDb } = require("./src/db");

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
  res.send("Shopping List API is running");
});

app.use("/shoppingList", shoppingListRoutes);
app.use("/invitation", invitationRoutes);

const PORT = Number(process.env.PORT || 3000);

(async () => {
  try {
    await connectDb();

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to connect to MongoDB:", err.message);
    process.exit(1);
  }
})();

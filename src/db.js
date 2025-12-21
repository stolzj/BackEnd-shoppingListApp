const mongoose = require("mongoose");

/**
 * Connects to MongoDB.
 *
 * Env vars:
 *  - MONGO_URI (default: mongodb://127.0.0.1:27017/backend-shopping)
 */
async function connectDb() {
  const uri =
    process.env.MONGO_URI || "mongodb://127.0.0.1:27017/backend-shopping";

  mongoose.set("bufferCommands", false);
  mongoose.set("strictQuery", true);

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });

  console.log("Connected to MongoDB:", uri);
}

module.exports = { connectDb };


require("dotenv").config({ path: ".env.local" });

const dns = require("node:dns");
const mongoose = require("mongoose");

dns.setServers(["8.8.8.8", "1.1.1.1"]);

async function testConnection() {
  try {
    console.log("MongoDB connection test started...");

    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing from .env.local");
    }

    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });

    console.log("MongoDB connected successfully!");
  } catch (error) {
    console.error("MongoDB connection failed:");
    console.error("Message:", error.message);
    console.error("Code:", error.code);
    console.error("Name:", error.name);
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
}

testConnection();

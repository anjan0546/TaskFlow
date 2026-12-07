
import mongoose from "mongoose";


// Use public DNS resolvers for MongoDB SRV lookups
import dns from "node:dns";

dns.setServers(["8.8.8.8"]);

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error("Please define MONGODB_URI in .env.local");
}

// Reuse connection during Next.js hot reloads
const cached = globalThis as typeof globalThis & {
  mongoose?: {
    conn: typeof mongoose | null;
    promise: Promise<typeof mongoose> | null;
  };
};

if (!cached.mongoose) {
  cached.mongoose = {
    conn: null,
    promise: null,
  };
}

export async function connectDB() {
  if (cached.mongoose!.conn) {
    return cached.mongoose!.conn;
  }

  if (!cached.mongoose!.promise) {
    cached.mongoose!.promise = mongoose.connect(MONGODB_URI!);
  }

  try {
    cached.mongoose!.conn = await cached.mongoose!.promise;
    return cached.mongoose!.conn;
  } catch (error) {
    cached.mongoose!.promise = null;
    throw error;
  }
}

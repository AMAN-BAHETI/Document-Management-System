import mongoose from "mongoose";

let isConnected = false;

export async function connectDB() {
  if (isConnected) {
    console.log("Already connected to MongoDB");
    return mongoose.connection;
  }

  try {
    // Get MongoDB URI from environment variables
    const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/dochub";

    await mongoose.connect(mongoUri);

    isConnected = true;
    console.log("Successfully connected to MongoDB");
    return mongoose.connection;
  } catch (error) {
    console.error("Failed to connect to MongoDB:", error);
    throw error;
  }
}

export async function disconnectDB() {
  if (isConnected) {
    await mongoose.disconnect();
    isConnected = false;
    console.log("Disconnected from MongoDB");
  }
}

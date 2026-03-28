import mongoose from "mongoose";

let isConnected = false;

const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME = process.env.DB_NAME;
if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not defined in the environment variables.");
}
if (!process.env.DB_NAME) {
    throw new Error("DB_NAME is not defined in the environment variables.");
}

export async function connectDB() {
    try {
        if (mongoose.connection.readyState === 1) {
            isConnected = true;
            return;
        }

        if (isConnected) return;

        const connectionInstance = await mongoose.connect(MONGODB_URI, {
            dbName: DB_NAME,
        });

        isConnected = true;
        console.log("MongoDB connected");
        console.log("Connection Host:", connectionInstance.connection.host);
    } catch (error) {
        console.error("Error connecting to MongoDB:", error);
        process.exit(1);
    }

}

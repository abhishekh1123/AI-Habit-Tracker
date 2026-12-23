import mongoose from "mongoose";

let cached = globalThis._mongooseCache;
if (!cached) {
    cached = globalThis._mongooseCache = { conn: null, promise: null };
}

export const connectDB = async () => {
    if (cached.conn && mongoose.connection.readyState === 1) {
        return cached.conn;
    }

    const uri = process.env.MONGO_URI;
    if (!uri) {
        throw new Error("MONGO_URI is not defined");
    }

    if (!cached.promise) {
        cached.promise = mongoose
            .connect(uri, {
                bufferCommands: false,
                serverSelectionTimeoutMS: 8000,
            })
            .then((mongooseInstance) => {
                console.log(
                    `MongoDB connected: ${mongooseInstance.connection.host}`
                );
                return mongooseInstance;
            })
            .catch((err) => {
                cached.promise = null;
                throw err;
            });
    }

    cached.conn = await cached.promise;
    return cached.conn;
};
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
        const hasDbInUri = /^mongodb(\+srv)?:\/\/[^/]+\/[^/?]+/.test(uri);
        const options = {
            bufferCommands: false,
            serverSelectionTimeoutMS: 8000,
        };
        if (process.env.MONGO_DB_NAME) {
            options.dbName = process.env.MONGO_DB_NAME;
        } else if (!hasDbInUri) {
            options.dbName = "ai_habit_tracker";
        }

        cached.promise = mongoose
            .connect(uri, options)
            .then((mongooseInstance) => {
                console.log(
                    `MongoDB connected: ${mongooseInstance.connection.host}/${mongooseInstance.connection.name}`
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
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const signToken = (id) => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is not configured on the server");
    }
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || "30d",
    });
};

export const register = async (req, res) => {
    try {
        const { name, email, password } = req.body || {};
        const cleanName = typeof name === "string" ? name.trim() : "";
        const cleanEmail =
            typeof email === "string" ? email.trim().toLowerCase() : "";

        if (
            !cleanName ||
            !cleanEmail ||
            typeof password !== "string" ||
            !password
        ) {
            return res
                .status(400)
                .json({ message: "Name, email and password are required" });
        }

        if (password.length < 6) {
            return res
                .status(400)
                .json({ message: "Password must be at least 6 characters" });
        }

        const exists = await User.findOne({ email: cleanEmail });

        if (exists)
            return res.status(400).json({ message: "Email already registered" });

        const user = await User.create({
            name: cleanName,
            email: cleanEmail,
            password,
            avatar: cleanName.charAt(0).toUpperCase(),
        });

        const token = signToken(user._id);
        res.status(201).json({ user, token });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(400).json({ message: "Email already registered" });
        }
        res.status(500).json({ message: err.message });
    }
};

export const login = async (req, res) => {
    try {
        const { email, password } = req.body || {};
        const cleanEmail =
            typeof email === "string" ? email.trim().toLowerCase() : "";

        if (!cleanEmail || typeof password !== "string" || !password)
            return res.status(400).json({ message: "Email and password required" });

        const user = await User.findOne({ email: cleanEmail });

        if (!user || !(await user.matchPassword(password))) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        const token = signToken(user._id);
        res.json({ user, token });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

export const me = async (req, res) => {
    res.json({ user: req.user });
};

export const updateProfile = async (req, res) => {
    try {
        const { name, morningMotivation } = req.body || {};
        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        if (name !== undefined) {
            const cleanName = typeof name === "string" ? name.trim() : "";
            if (!cleanName) {
                return res.status(400).json({ message: "Name cannot be empty" });
            }
            user.name = cleanName;
            user.avatar = cleanName.charAt(0).toUpperCase();
        }

        if (morningMotivation !== undefined)
            user.morningMotivation = Boolean(morningMotivation);

        await user.save();
        res.json({ user });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};
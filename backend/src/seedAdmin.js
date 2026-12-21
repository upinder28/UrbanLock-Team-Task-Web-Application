
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/User.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, "../.env") });

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const existingAdmin = await User.findOne({
      role: "main_admin"
    });

    if (existingAdmin) {
      console.log("Main Admin already exists.");
      process.exit(0);
    }

    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
      throw new Error("Admin credentials missing in .env");
    }

    const password = await bcrypt.hash(
      process.env.ADMIN_PASSWORD,
      12
    );

    await User.create({
      name: process.env.ADMIN_NAME || "UrbanLock Admin",
      email: process.env.ADMIN_EMAIL,
      password,
      role: "main_admin",
      approvalStatus: "approved"
    });

    console.log("Main Admin created successfully!");
    process.exit(0);

  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
};

seedAdmin();

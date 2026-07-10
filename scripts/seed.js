/**
 * Seeds an initial Admin user so you can log in for the first time.
 * Usage: npm run seed
 * Reads MONGODB_URI, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, SEED_ADMIN_NAME from .env.local
 */
require("dotenv").config({ path: ".env.local" });
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const UserSchema = new mongoose.Schema(
  {
    name: String,
    email: { type: String, unique: true, lowercase: true },
    password: String,
    role: { type: String, enum: ["admin", "staff"], default: "staff" },
  },
  { timestamps: true }
);

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI is not set. Add it to .env.local first.");
    process.exit(1);
  }

  const email = (process.env.SEED_ADMIN_EMAIL || "admin@hms.com").toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || "Admin@12345";
  const name = process.env.SEED_ADMIN_NAME || "System Admin";

  await mongoose.connect(uri);
  const User = mongoose.models.User || mongoose.model("User", UserSchema);

  const hashed = await bcrypt.hash(password, 10);
  const existing = await User.findOne({ email });
  if (existing) {
    await User.updateOne(
      { _id: existing._id },
      { $set: { name, password: hashed, role: "admin" } }
    );
    console.log(`Updated admin user -> email: ${email}`);
  } else {
    await User.create({ name, email, password: hashed, role: "admin" });
    console.log(`Created admin user -> email: ${email}  password: ${password}`);
  }

  // Optionally create a sample staff user too
  const staffEmail = "staff@hms.com";
  const staffExisting = await User.findOne({ email: staffEmail });
  if (!staffExisting) {
    const hashed = await bcrypt.hash("Staff@12345", 10);
    await User.create({ name: "Front Desk Staff", email: staffEmail, password: hashed, role: "staff" });
    console.log("Created staff user -> email: staff@hms.com  password: Staff@12345");
  }

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

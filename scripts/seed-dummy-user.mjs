import bcrypt from "bcryptjs";
import { MongoClient } from "mongodb";

const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB = process.env.MONGODB_DB ?? "globlefx";

if (!MONGODB_URI) {
  console.error("MONGODB_URI is not set");
  process.exit(1);
}

const DUMMY_USERS = [
  {
    email: "demo@globlefx.com",
    password: "Demo@123",
    fullName: "Demo Trader",
    mobile: "9999999999",
    role: "user",
    status: "active",
  },
  {
    email: "admin@globlefx.com",
    password: "Admin@123",
    fullName: "Site Admin",
    mobile: "8888888888",
    role: "admin",
    status: "active",
  },
];

async function main() {
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db(MONGODB_DB);
  const users = db.collection("users");

  for (const dummy of DUMMY_USERS) {
    const passwordHash = await bcrypt.hash(dummy.password, 10);
    const existing = await users.findOne({ email: dummy.email });

    if (existing) {
      await users.updateOne(
        { email: dummy.email },
        {
          $set: {
            passwordHash,
            fullName: dummy.fullName,
            mobile: dummy.mobile,
            role: dummy.role,
            status: dummy.status,
          },
        }
      );
      console.log(`Updated: ${dummy.email} / ${dummy.password} (${dummy.role}, ${dummy.status})`);
    } else {
      await users.insertOne({
        email: dummy.email,
        passwordHash,
        fullName: dummy.fullName,
        mobile: dummy.mobile,
        role: dummy.role,
        status: dummy.status,
        createdAt: new Date(),
      });
      console.log(`Created: ${dummy.email} / ${dummy.password} (${dummy.role}, ${dummy.status})`);
    }
  }

  await client.close();
  console.log("Done.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

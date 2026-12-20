import bcrypt from "bcryptjs";
import { Pool } from "pg";
import dotenv from "dotenv";
dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

try {
  const result = await pool.query(
    "SELECT password_hash FROM users WHERE email = $1",
    ["owner@worksphere.dev"]
  );
  const password = await bcrypt.compare(
    process.env.CHECK_PASSWORD,
    result.rows[0].password_hash
  );
  console.log("Password matches:", password);
} finally {
  await pool.end();
}

import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

export const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || "worksphere",
  password: process.env.DB_PASSWORD || "worksphere_dev_password",
  database: process.env.DB_NAME || "worksphere",
});

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL error:", error);
});

import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

const connectionString = process.env.DATABASE_URL;

export const pool = connectionString
  ? new Pool({
      connectionString,
      ssl: process.env.NODE_ENV === "production"
        ? { rejectUnauthorized: false }
        : undefined,
      connectionTimeoutMillis: 10000,
    })
  : new Pool({
      host: process.env.DB_HOST || "localhost",
      port: Number(process.env.DB_PORT || 5432),
      user: process.env.DB_USER || "worksphere",
      password: process.env.DB_PASSWORD || "worksphere_dev_password",
      database: process.env.DB_NAME || "worksphere",
    });

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL error:", error.message);
});

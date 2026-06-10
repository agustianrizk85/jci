import mysql from "mysql2/promise";

const requiredEnv = ["MYSQL_HOST", "MYSQL_USER", "MYSQL_DATABASE"];

for (const key of requiredEnv) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

export const pool = mysql.createPool({
  host: process.env.MYSQL_HOST,
  port: Number(process.env.MYSQL_PORT ?? 3306),
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD ?? "",
  database: process.env.MYSQL_DATABASE,
  waitForConnections: true,
  connectionLimit: Number(process.env.MYSQL_CONNECTION_LIMIT ?? 10),
  namedPlaceholders: true,
  // Return DATE columns as plain "YYYY-MM-DD" strings to avoid timezone shift
  // (Date objects + .toISOString() converts via local TZ → off-by-one).
  // TIMESTAMP / DATETIME columns still return as Date objects which we
  // normalize to UTC ISO strings at the API layer.
  dateStrings: ["DATE"],
  // Force UTC for TIMESTAMP/DATETIME so .toISOString() round-trips cleanly.
  timezone: "Z",
});

// Enforce strict mode per-connection so invalid ENUM values, bad dates,
// and out-of-range numbers raise errors (and roll back transactions)
// instead of silently coercing to '' / 0 / 0000-00-00. XAMPP's MariaDB
// default sql_mode is permissive — this lifts it to safer territory.
const STRICT_SQL_MODE =
  "STRICT_TRANS_TABLES,STRICT_ALL_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION";
pool.on("connection", (connection) => {
  connection.query(`SET SESSION sql_mode = ?`, [STRICT_SQL_MODE], (error) => {
    if (error) {
      console.warn("Failed to set strict sql_mode on connection:", error.message);
    }
  });
});

export async function pingDatabase() {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
  } finally {
    connection.release();
  }
}

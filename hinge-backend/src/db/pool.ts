import { Pool } from "pg";

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

export async function checkDatabaseConnection() {
  const result = await pool.query(`
    SELECT
      current_database() AS database,
      PostGIS_Full_Version() AS postgis_version
  `);

  console.log("Database connected:", result.rows[0].database);
  console.log("PostGIS:", result.rows[0].postgis_version);
}
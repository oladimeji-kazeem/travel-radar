import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const config = {
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: parseInt(process.env.MYSQL_PORT || '3306', 10),
  user: process.env.MYSQL_USER || 'dbadmin',
  password: process.env.MYSQL_PASSWORD || 'ywmCEipUXZ07284771uC',
  database: process.env.MYSQL_DATABASE || 'radardeskDB',
  waitForConnections: true,
  connectionLimit: 15,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0
};

// Create connection pool
export const pool = mysql.createPool(config);

export async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log(`[MySQL] Successfully connected to database: ${config.database} on ${config.host}:${config.port}`);
    connection.release();
    return true;
  } catch (error) {
    console.error('[MySQL] Database connection failed:', error.message);
    return false;
  }
}

export default pool;


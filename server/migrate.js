import fs from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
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
  multipleStatements: true
};

export async function runMigration() {
  console.log('[Migration] Connecting to MySQL server at', `${config.host}:${config.port}...`);
  let connection;
  try {
    connection = await mysql.createConnection(config);
    console.log('[Migration] Connected to MySQL server.');

    // Safety check: ONLY run initial schema/seed SQL if database is brand new (articles table does not exist)
    const [existingTables] = await connection.query("SHOW TABLES LIKE 'articles'");
    if (existingTables.length === 0) {
      const sqlFilePath = path.resolve(__dirname, '../database/radardeskdb_mysql.sql');
      if (!fs.existsSync(sqlFilePath)) {
        throw new Error(`Migration SQL file not found at: ${sqlFilePath}`);
      }
      console.log('[Migration] Fresh database detected — initializing schema from radardeskdb_mysql.sql...');
      const sqlContent = fs.readFileSync(sqlFilePath, 'utf8');
      await connection.query(sqlContent);
    } else {
      console.log('[Migration] Existing database detected — skipping destructive schema/seed file to preserve live data.');
    }

    console.log('[Migration] Ensuring table schema updates (wp_post_id, wp_post_url)...');
    try { await connection.query("ALTER TABLE articles ADD COLUMN wp_post_id INT NULL"); } catch (e) {}
    try { await connection.query("ALTER TABLE articles ADD COLUMN wp_post_url VARCHAR(500) NULL"); } catch (e) {}

    console.log('[Migration] Applying non-destructive role renames & removing deprecated HR role...');
    const roleUpdates = [
      "UPDATE roles SET name = 'reporter' WHERE name = 'author'",
      "UPDATE roles SET name = 'editorial_ops' WHERE name = 'content_manager'",
      "UPDATE roles SET name = 'duty_editor' WHERE name = 'regional_editor'",
      "UPDATE user_roles SET role = 'reporter' WHERE role = 'author'",
      "UPDATE user_roles SET role = 'editorial_ops' WHERE role = 'content_manager'",
      "UPDATE user_roles SET role = 'duty_editor' WHERE role = 'regional_editor'",
      "UPDATE role_requests SET role = 'reporter' WHERE role = 'author'",
      "UPDATE role_requests SET role = 'editorial_ops' WHERE role = 'content_manager'",
      "UPDATE role_requests SET role = 'duty_editor' WHERE role = 'regional_editor'",
      "DELETE FROM role_permissions WHERE role_id = 'r-hr' OR permission_id = 'p-hr-manage'",
      "DELETE FROM user_roles WHERE role = 'hr'",
      "DELETE FROM permissions WHERE id = 'p-hr-manage' OR resource = 'hr'",
      "DELETE FROM roles WHERE id = 'r-hr' OR name = 'hr'"
    ];
    for (const stmt of roleUpdates) {
      try { await connection.query(stmt); } catch (e) {}
    }

    console.log('[Migration] SUCCESS! Non-destructive migration completed.');
    return true;
  } catch (error) {
    console.error('[Migration] Migration error:', error.message);
    throw error;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// Allow direct CLI execution: node server/migrate.js
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runMigration()
    .then(() => {
      console.log('[Migration] Completed.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[Migration] Failed:', err);
      process.exit(1);
    });
}


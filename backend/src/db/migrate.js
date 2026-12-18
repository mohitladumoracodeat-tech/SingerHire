import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { getConfig, validateEnv } from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function migrate() {
  validateEnv();
  const { db } = getConfig();

  const connection = await mysql.createConnection({
    host: db.host,
    port: db.port,
    user: db.user,
    password: db.password,
    multipleStatements: true,
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${db.database.replace(/`/g, '')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await connection.changeUser({ database: db.database });

    const schemaSql = await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8');
    await connection.query(schemaSql);

    const ensureColumn = async (table, column, definition) => {
      const [cols] = await connection.query(
        `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
        [db.database, table, column]
      );
      if (cols.length === 0) {
        await connection.query(
          `ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`
        );
      }
    };

    await ensureColumn('users', 'failed_login_attempts', 'INT NOT NULL DEFAULT 0 AFTER account_status');
    await ensureColumn('users', 'locked_until', 'DATETIME NULL AFTER failed_login_attempts');
    await ensureColumn('users', 'password_changed_at', 'TIMESTAMP NULL AFTER locked_until');
    await ensureColumn('singer_profiles', 'review_reason', 'VARCHAR(500) NULL AFTER approval_status');
    await ensureColumn('singer_profiles', 'reviewed_by', 'BIGINT UNSIGNED NULL AFTER review_reason');
    await ensureColumn('singer_profiles', 'reviewed_at', 'TIMESTAMP NULL AFTER reviewed_by');
    await ensureColumn('singer_portfolio', 'is_featured', 'TINYINT(1) NOT NULL DEFAULT 0 AFTER description');
    await connection.query('ALTER TABLE user_settings MODIFY COLUMN photo_url MEDIUMTEXT NULL');

    console.log(`Migration completed safely for database "${db.database}".`);
  } finally {
    await connection.end();
  }
}

migrate().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});

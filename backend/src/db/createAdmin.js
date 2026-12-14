import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import bcrypt from 'bcrypt';
import { getConfig, validateEnv } from '../config/env.js';
import { closePool, getPool } from '../config/db.js';
import { normalizeEmail, normalizeMobile } from '../validators/authValidators.js';

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i];
    const val = argv[i + 1];
    if (key?.startsWith('--') && val !== undefined) {
      args[key.slice(2)] = val;
    }
  }
  return args;
}

async function run() {
  validateEnv();
  const { bcryptRounds } = getConfig();
  const cli = parseArgs(process.argv.slice(2));
  const rl = readline.createInterface({ input, output });

  try {
    const name = (cli.name || (await rl.question('Admin Name: '))).trim();
    const emailRaw = (cli.email || (await rl.question('Admin Email: '))).trim();
    const mobileRaw = (cli.mobile || (await rl.question('Admin Mobile (10 digits): '))).trim();
    const city = (cli.city || (await rl.question('Admin City: '))).trim();
    const password = cli.password || (await rl.question('Admin Password (min 8 chars): '));

    const email = normalizeEmail(emailRaw);
    const mobile = normalizeMobile(mobileRaw);

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{10}$/.test(mobile) || !city || password.length < 8) {
      throw new Error('Invalid admin details. Ensure name, valid email, 10-digit mobile, city, and password (min 8 chars).');
    }

    const pool = getPool();
    const [existing] = await pool.query(
      'SELECT id FROM users WHERE role = ? OR email = ? OR mobile = ? LIMIT 1',
      ['admin', email, mobile]
    );
    if (existing.length > 0) {
      throw new Error('An admin account or duplicate email/mobile already exists.');
    }

    const passwordHash = await bcrypt.hash(password, bcryptRounds);
    const [result] = await pool.query(
      `INSERT INTO users (name, email, mobile, password_hash, role, city, account_status)
       VALUES (?, ?, ?, ?, 'admin', ?, 'Active')`,
      [name, email, mobile, passwordHash, city]
    );

    console.log(`Admin account provisioned safely (id=${result.insertId}, role=admin).`);
  } finally {
    rl.close();
    await closePool();
  }
}

run().catch((err) => {
  console.error('Admin provisioning failed:', err.message);
  process.exit(1);
});

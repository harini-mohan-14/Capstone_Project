const path = require('node:path');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const User = require('../models/userModel');

const DEMO_DATABASE_NAME = 'smart_waste_demo';
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

class SeedConfigurationError extends Error {}

function validateSeedConfiguration(env = process.env) {
  if (env.NODE_ENV === 'production') {
    throw new SeedConfigurationError(
      'Admin seeding is disabled when NODE_ENV is production.'
    );
  }

  const { ADMIN_EMAIL, ADMIN_PASSWORD, MONGO_URI } = env;

  if (
    typeof ADMIN_EMAIL !== 'string' ||
    !emailPattern.test(ADMIN_EMAIL.trim().toLowerCase())
  ) {
    throw new SeedConfigurationError(
      'Set ADMIN_EMAIL to a valid email address.'
    );
  }

  if (
    typeof ADMIN_PASSWORD !== 'string' ||
    Buffer.byteLength(ADMIN_PASSWORD, 'utf8') < 12 ||
    Buffer.byteLength(ADMIN_PASSWORD, 'utf8') > 72
  ) {
    throw new SeedConfigurationError(
      'Set ADMIN_PASSWORD to 12-72 UTF-8 bytes.'
    );
  }

  if (typeof MONGO_URI !== 'string' || !MONGO_URI.trim()) {
    throw new SeedConfigurationError('Set MONGO_URI for the demo database.');
  }

  let parsedUri;
  try {
    parsedUri = new URL(MONGO_URI);
  } catch {
    throw new SeedConfigurationError('MONGO_URI must be a valid MongoDB URI.');
  }

  if (!['mongodb:', 'mongodb+srv:'].includes(parsedUri.protocol)) {
    throw new SeedConfigurationError('MONGO_URI must use MongoDB protocol.');
  }

  let databaseName;
  try {
    databaseName = decodeURIComponent(parsedUri.pathname.slice(1));
  } catch {
    throw new SeedConfigurationError(
      `MONGO_URI must target the ${DEMO_DATABASE_NAME} database.`
    );
  }

  const queryDatabaseNames = [];
  parsedUri.searchParams.forEach((value, key) => {
    if (key.toLowerCase() === 'dbname') {
      queryDatabaseNames.push(value);
    }
  });
  if (
    databaseName !== DEMO_DATABASE_NAME ||
    queryDatabaseNames.some((name) => name !== DEMO_DATABASE_NAME)
  ) {
    throw new SeedConfigurationError(
      `MONGO_URI must target only the ${DEMO_DATABASE_NAME} database.`
    );
  }

  const localHosts = ['localhost', '127.0.0.1', '[::1]'];
  if (
    !localHosts.includes(parsedUri.hostname) &&
    env.ALLOW_REMOTE_DATABASE !== 'true'
  ) {
    throw new SeedConfigurationError(
      'Remote MongoDB is disabled. Verify the isolated demo database, then explicitly set ALLOW_REMOTE_DATABASE=true.'
    );
  }

  return {
    email: ADMIN_EMAIL.trim().toLowerCase(),
    password: ADMIN_PASSWORD,
    mongoUri: MONGO_URI
  };
}

async function seedAdmin({ email, password, userModel = User }) {
  const existingUser = await userModel.findOne({ email });

  if (existingUser) {
    if (existingUser.role !== 'admin') {
      throw new SeedConfigurationError(
        'ADMIN_EMAIL already belongs to a non-admin account; no account was changed.'
      );
    }

    return false;
  }

  const existingAdmin = await userModel.findOne({ role: 'admin' });
  if (existingAdmin) {
    return false;
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    await userModel.create({
      name: 'Admin',
      email,
      password: hashedPassword,
      role: 'admin'
    });
    return true;
  } catch (error) {
    if (error?.code !== 11000) {
      throw error;
    }

    const accountAfterConflict = await userModel.findOne({ email });
    if (accountAfterConflict?.role === 'admin') {
      return false;
    }
    if (accountAfterConflict) {
      throw new SeedConfigurationError(
        'ADMIN_EMAIL conflicts with a non-admin account; no existing account was changed.'
      );
    }

    const adminAfterConflict = await userModel.findOne({ role: 'admin' });
    if (adminAfterConflict) {
      return false;
    }

    throw new SeedConfigurationError(
      'ADMIN_EMAIL conflicts with an existing account; no existing account was changed.'
    );
  }
}

async function main() {
  dotenv.config({
    path: path.resolve(__dirname, '..', '.env.local')
  });

  const config = validateSeedConfiguration();
  await mongoose.connect(config.mongoUri);

  try {
    if (mongoose.connection.name !== DEMO_DATABASE_NAME) {
      throw new SeedConfigurationError(
        `Connected database is not ${DEMO_DATABASE_NAME}; no account was created.`
      );
    }

    const created = await seedAdmin(config);
    console.log(
      created
        ? `Admin account created in ${DEMO_DATABASE_NAME}.`
        : `Admin account already exists in ${DEMO_DATABASE_NAME}; no changes made.`
    );
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  main().catch((error) => {
    if (error instanceof SeedConfigurationError) {
      console.error(error.message);
    } else {
      const errorType = error instanceof Error ? error.name : 'UnknownError';
      console.error(
        `Admin seeding failed (${errorType}). No accounts or reports were intentionally changed.`
      );
    }
    process.exitCode = 1;
  });
}

module.exports = {
  seedAdmin,
  validateSeedConfiguration
};

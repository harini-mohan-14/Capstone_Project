const assert = require('node:assert/strict');
const test = require('node:test');
const bcrypt = require('bcryptjs');
const {
  seedAdmin,
  validateSeedConfiguration
} = require('../scripts/seedAdmin');

function validEnvironment(overrides = {}) {
  return {
    ADMIN_EMAIL: 'admin@example.test',
    ADMIN_PASSWORD: 'local-demo-admin-password',
    MONGO_URI: 'mongodb://127.0.0.1:27017/smart_waste_demo',
    ...overrides
  };
}

test('seed configuration pins the demo database and normalizes the email', () => {
  const config = validateSeedConfiguration(validEnvironment({
    ADMIN_EMAIL: ' Admin@Example.Test '
  }));

  assert.equal(config.email, 'admin@example.test');
  assert.equal(config.mongoUri, validEnvironment().MONGO_URI);
  assert.equal(config.password, validEnvironment().ADMIN_PASSWORD);
});

test('seed configuration rejects production and non-demo database targets', () => {
  assert.throws(
    () => validateSeedConfiguration(validEnvironment({ NODE_ENV: 'production' })),
    /disabled/
  );
  assert.throws(
    () => validateSeedConfiguration(validEnvironment({
      MONGO_URI: 'mongodb://127.0.0.1:27017/production'
    })),
    /smart_waste_demo/
  );
  assert.throws(
    () => validateSeedConfiguration(validEnvironment({
      MONGO_URI: 'mongodb://127.0.0.1:27017/smart_waste_demo?DBNAME=production'
    })),
    /smart_waste_demo/
  );
  assert.throws(
    () => validateSeedConfiguration(validEnvironment({
      MONGO_URI: 'mongodb://127.0.0.1:27017/smart_waste_demo?dbName=smart_waste_demo&dbName=production'
    })),
    /smart_waste_demo/
  );
});

test('seed configuration enforces the Admin password length bounds', () => {
  assert.throws(
    () => validateSeedConfiguration(validEnvironment({
      ADMIN_PASSWORD: 'too-short'
    })),
    /12-72 UTF-8 bytes/
  );
  assert.throws(
    () => validateSeedConfiguration(validEnvironment({
      ADMIN_PASSWORD: 'a'.repeat(73)
    })),
    /12-72 UTF-8 bytes/
  );
});

test('seed configuration requires explicit opt-in for remote demo MongoDB', () => {
  const remoteEnvironment = validEnvironment({
    MONGO_URI: 'mongodb+srv://example.test/smart_waste_demo'
  });

  assert.throws(
    () => validateSeedConfiguration(remoteEnvironment),
    /Remote MongoDB is disabled/
  );
  assert.doesNotThrow(() => validateSeedConfiguration({
    ...remoteEnvironment,
    ALLOW_REMOTE_DATABASE: 'true'
  }));
});

test('seeding creates an admin with bcryptjs hashing and leaves reruns unchanged', async () => {
  const password = 'local-demo-admin-password';
  const users = new Map();
  const userModel = {
    async findOne({ email }) {
      return users.get(email) || null;
    },
    async create(document) {
      users.set(document.email, document);
      return document;
    }
  };

  assert.equal(await seedAdmin({
    email: 'admin@example.test',
    password,
    userModel
  }), true);
  const seededUser = users.get('admin@example.test');
  assert.equal(seededUser.role, 'admin');
  assert.notEqual(seededUser.password, password);
  assert.equal(await bcrypt.compare(password, seededUser.password), true);

  assert.equal(await seedAdmin({
    email: 'admin@example.test',
    password: 'a-different-demo-password',
    userModel
  }), false);
  assert.equal(users.size, 1);
  assert.equal(users.get('admin@example.test'), seededUser);
});

test('seeding refuses to promote an existing user account', async () => {
  const existingUser = {
    email: 'admin@example.test',
    password: 'existing-hash',
    role: 'user'
  };
  let createCalled = false;
  const userModel = {
    async findOne() {
      return existingUser;
    },
    async create() {
      createCalled = true;
    }
  };

  await assert.rejects(
    seedAdmin({
      email: existingUser.email,
      password: 'local-demo-admin-password',
      userModel
    }),
    /non-admin account/
  );
  assert.equal(createCalled, false);
  assert.equal(existingUser.role, 'user');
});

test('seeding leaves an Admin under a different email unchanged', async () => {
  const existingAdmin = {
    email: 'current-admin@example.test',
    password: 'existing-admin-hash',
    role: 'admin'
  };
  let createCalled = false;
  const userModel = {
    async findOne(query) {
      return query.role === 'admin' ? existingAdmin : null;
    },
    async create() {
      createCalled = true;
    }
  };

  assert.equal(await seedAdmin({
    email: 'new-admin@example.test',
    password: 'local-demo-admin-password',
    userModel
  }), false);
  assert.equal(createCalled, false);
  assert.deepEqual(existingAdmin, {
    email: 'current-admin@example.test',
    password: 'existing-admin-hash',
    role: 'admin'
  });
});

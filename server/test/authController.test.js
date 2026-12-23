const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const test = require('node:test');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const {
  loginUser,
  registerUser
} = require('../controllers/authController');

function createResponse() {
  return {
    statusCode: null,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
}

for (const role of ['user', 'admin']) {
  test(`login returns the existing ${role} role without changing its account`, async () => {
    const originalFindOne = User.findOne;
    const originalSecret = process.env.JWT_SECRET;
    const password = 'local-test-password';
    const account = {
      _id: `${role}-record-id`,
      name: `Existing ${role}`,
      email: `${role}@example.test`,
      password: await bcrypt.hash(password, 4),
      role
    };
    const originalAccount = { ...account };
    process.env.JWT_SECRET = randomBytes(32).toString('hex');
    User.findOne = async (query) => {
      assert.deepEqual(query, { email: account.email });
      return account;
    };

    try {
      const response = createResponse();
      await loginUser(
        {
          body: {
            email: account.email.toUpperCase(),
            password
          }
        },
        response
      );

      assert.equal(response.statusCode, 200);
      assert.equal(response.body.user.role, role);
      assert.equal(
        jwt.verify(response.body.token, process.env.JWT_SECRET).id,
        account._id
      );
      assert.equal(
        jwt.verify(response.body.token, process.env.JWT_SECRET).role,
        role
      );
      assert.deepEqual(account, originalAccount);
    } finally {
      User.findOne = originalFindOne;
      if (originalSecret === undefined) {
        delete process.env.JWT_SECRET;
      } else {
        process.env.JWT_SECRET = originalSecret;
      }
    }
  });
}

test('public registration ignores a requested admin role', async () => {
  const originalFindOne = User.findOne;
  const originalCreate = User.create;
  const originalSecret = process.env.JWT_SECRET;
  const password = 'local-test-password';
  const account = {
    _id: 'registered-user-id',
    name: 'Registered User',
    email: 'new-user@example.test',
    password: null,
    role: 'user'
  };
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  User.findOne = async () => null;
  User.create = async (document) => {
    assert.equal(document.role, 'user');
    assert.notEqual(document.password, password);
    assert.equal(await bcrypt.compare(password, document.password), true);
    account.password = document.password;
    return account;
  };

  try {
    const response = createResponse();
    await registerUser(
      {
        body: {
          name: account.name,
          email: account.email,
          password,
          role: 'admin'
        }
      },
      response
    );

    assert.equal(response.statusCode, 201);
    assert.equal(response.body.user.role, 'user');
    const tokenPayload = jwt.verify(response.body.token, process.env.JWT_SECRET);
    assert.equal(tokenPayload.id, account._id);
    assert.equal(tokenPayload.role, 'user');
  } finally {
    User.findOne = originalFindOne;
    User.create = originalCreate;
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
  }
});

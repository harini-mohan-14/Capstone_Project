const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const test = require('node:test');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const {
  loginAdmin,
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

test('User login returns an existing User account without changing it', async () => {
  const originalFindOne = User.findOne;
  const originalSecret = process.env.JWT_SECRET;
  const password = 'local-test-password';
  const account = {
    _id: 'user-record-id',
    name: 'Existing User',
    email: 'user@example.test',
    password: await bcrypt.hash(password, 4),
    role: 'user'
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
    assert.equal(response.body.user.role, 'user');
    assert.equal(
      jwt.verify(response.body.token, process.env.JWT_SECRET).id,
      account._id
    );
    assert.equal(
      jwt.verify(response.body.token, process.env.JWT_SECRET).role,
      'user'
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

test('Admin login accepts an Admin account and rejects a normal User', async () => {
  const originalFindOne = User.findOne;
  const originalSecret = process.env.JWT_SECRET;
  const password = 'local-test-password';
  const user = {
    _id: 'admin-login-record-id',
    name: 'Existing Admin',
    email: 'admin@example.test',
    password: await bcrypt.hash(password, 4),
    role: 'admin'
  };
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  User.findOne = async () => user;

  try {
    const adminResponse = createResponse();
    await loginAdmin({
      body: { email: user.email, password }
    }, adminResponse);

    assert.equal(adminResponse.statusCode, 200);
    assert.equal(adminResponse.body.user.role, 'admin');

    user.role = 'user';
    const userResponse = createResponse();
    await loginAdmin({
      body: { email: user.email, password }
    }, userResponse);

    assert.equal(userResponse.statusCode, 401);
    assert.equal(userResponse.body.message, 'Invalid email or password');
  } finally {
    User.findOne = originalFindOne;
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
  }
});

test('User login rejects an Admin account', async () => {
  const originalFindOne = User.findOne;
  const originalSecret = process.env.JWT_SECRET;
  const password = 'local-test-password';
  const account = {
    _id: 'admin-user-login-record-id',
    name: 'Existing Admin',
    email: 'admin@example.test',
    password: await bcrypt.hash(password, 4),
    role: 'admin'
  };
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  User.findOne = async () => account;

  try {
    const response = createResponse();
    await loginUser({
      body: { email: account.email, password }
    }, response);

    assert.equal(response.statusCode, 401);
    assert.equal(response.body.message, 'Invalid email or password');
  } finally {
    User.findOne = originalFindOne;
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
  }
});

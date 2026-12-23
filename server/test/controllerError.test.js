const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const test = require('node:test');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const { adminOnly, protect } = require('../middleware/authMiddleware');
const handleControllerError = require('../utils/controllerError');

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

test('duplicate records return a conflict response', () => {
  const response = createResponse();
  const originalError = console.error;
  console.error = () => {};

  try {
    handleControllerError(response, { code: 11000 }, 'Create record');
  } finally {
    console.error = originalError;
  }

  assert.equal(response.statusCode, 409);
  assert.equal(response.body.message, 'A record with these details already exists');
});

test('Mongoose validation errors return a client error response', () => {
  const response = createResponse();
  const originalError = console.error;
  console.error = () => {};

  try {
    handleControllerError(
      response,
      { name: 'ValidationError' },
      'Create record'
    );
  } finally {
    console.error = originalError;
  }

  assert.equal(response.statusCode, 400);
  assert.equal(response.body.message, 'Invalid request data');
});

test('unexpected errors remain generic server errors', () => {
  const response = createResponse();
  const originalError = console.error;
  console.error = () => {};

  try {
    handleControllerError(response, new Error('sensitive details'), 'Create record');
  } finally {
    console.error = originalError;
  }

  assert.equal(response.statusCode, 500);
  assert.equal(response.body.message, 'Internal server error');
});

test('protected routes reject requests without a token', async () => {
  const response = createResponse();
  let nextCalled = false;

  await protect(
    { headers: {} },
    response,
    () => {
      nextCalled = true;
    }
  );

  assert.equal(response.statusCode, 401);
  assert.equal(nextCalled, false);
});

test('database lookup errors are passed to Express error handling', async () => {
  const originalFindById = User.findById;
  const originalSecret = process.env.JWT_SECRET;
  const databaseError = new Error('test database failure');
  const nextErrors = [];
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  User.findById = () => ({
    select: async () => {
      throw databaseError;
    }
  });

  try {
    await protect(
      {
        headers: {
          authorization: `Bearer ${jwt.sign({ id: '507f1f77bcf86cd799439011' }, process.env.JWT_SECRET)}`
        }
      },
      createResponse(),
      (error) => nextErrors.push(error)
    );
  } finally {
    User.findById = originalFindById;
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
  }

  assert.deepEqual(nextErrors, [databaseError]);
});

test('admin access uses the database role rather than the JWT role', async () => {
  const originalFindById = User.findById;
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');

  try {
    for (const [databaseRole, tokenRole] of [
      ['user', 'admin'],
      ['admin', 'user']
    ]) {
      const account = {
        _id: '507f1f77bcf86cd799439011',
        role: databaseRole
      };
      User.findById = (id) => {
        assert.equal(id, account._id);
        return {
          select: async (projection) => {
            assert.equal(projection, '-password');
            return account;
          }
        };
      };

      const req = {
        headers: {
          authorization: `Bearer ${jwt.sign(
            { id: account._id, role: tokenRole },
            process.env.JWT_SECRET
          )}`
        }
      };
      const protectCalls = [];
      await protect(req, createResponse(), (error) => {
        protectCalls.push(error || 'authorized');
      });
      assert.deepEqual(protectCalls, ['authorized']);

      const response = createResponse();
      let authorized = false;
      adminOnly(req, response, () => {
        authorized = true;
      });

      assert.equal(authorized, databaseRole === 'admin');
      if (databaseRole !== 'admin') {
        assert.equal(response.statusCode, 403);
      }
    }
  } finally {
    User.findById = originalFindById;
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
  }
});

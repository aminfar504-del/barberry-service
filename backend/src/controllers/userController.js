const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const { HttpError, requireFields, oneOf } = require('../utils/validation');

const PUBLIC_USER_FIELDS = 'id, name, email, phone, user_type, rating, created_at';
// Admin accounts are created directly in the database, never through public sign-up
const SELF_REGISTER_TYPES = ['customer', 'driver'];

function signToken(user) {
  return jwt.sign({ id: user.id, user_type: user.user_type }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
}

const registerUser = asyncHandler(async (req, res) => {
  const body = req.body || {};
  requireFields(body, ['name', 'email', 'phone', 'password']);
  const userType = oneOf(body.user_type || 'customer', SELF_REGISTER_TYPES, 'user_type');
  const email = String(body.email).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Invalid email');
  if (String(body.password).length < 8) throw new HttpError(400, 'Password must be at least 8 characters');

  const passwordHash = await bcrypt.hash(String(body.password), 10);
  try {
    const { rows } = await db.query(
      `INSERT INTO users (name, email, phone, password_hash, user_type)
       VALUES ($1, $2, $3, $4, $5) RETURNING ${PUBLIC_USER_FIELDS}`,
      [String(body.name).trim(), email, String(body.phone).trim(), passwordHash, userType]
    );
    const user = rows[0];
    res.status(201).json({ message: 'User registered successfully', user, token: signToken(user) });
  } catch (err) {
    if (err.code === '23505') throw new HttpError(409, 'Email or phone is already registered');
    throw err;
  }
});

const loginUser = asyncHandler(async (req, res) => {
  const body = req.body || {};
  requireFields(body, ['email', 'password']);
  const email = String(body.email).trim().toLowerCase();

  const { rows } = await db.query(
    `SELECT ${PUBLIC_USER_FIELDS}, password_hash, is_active FROM users WHERE email = $1`,
    [email]
  );
  const found = rows[0];
  const ok = found && found.is_active && (await bcrypt.compare(String(body.password), found.password_hash));
  if (!ok) throw new HttpError(401, 'Invalid email or password');

  const { password_hash, is_active, ...user } = found;
  res.json({ message: 'Login successful', user, token: signToken(user) });
});

const getUserProfile = asyncHandler(async (req, res) => {
  const { rows } = await db.query(`SELECT ${PUBLIC_USER_FIELDS} FROM users WHERE id = $1`, [req.user.id]);
  if (!rows[0]) throw new HttpError(404, 'User not found');
  res.json(rows[0]);
});

module.exports = { registerUser, loginUser, getUserProfile };

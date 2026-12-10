const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');
const AppError = require('../utils/AppError');

const SALT_ROUNDS = 10;

/**
 * Registers a new user.
 * POST /api/auth/register
 */
async function register(req, res) {
  const userData = req.validatedBody;

  // Check karna ki user pehle se registered hai ya nahi. 
  const existingUser = await userModel.findByEmailOrPhone(
    userData.email,
    userData.phone_number
  );

  if (existingUser) {
    if (existingUser.email === userData.email) {
      throw new AppError('Email is already registered', 409, {
        email: 'Email is already registered',
      });
    }
    throw new AppError('Phone number is already registered', 409, {
      phone_number: 'Phone number is already registered',
    });
  }

  const hashedPassword = await bcrypt.hash(userData.password, SALT_ROUNDS);

  let insertId;
  try {
    insertId = await userModel.createUser({
      ...userData,
      password: hashedPassword,
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw new AppError('Email or phone number is already registered', 409);
    }
    throw error;
  }

  const user = await userModel.findById(insertId);

  return res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: {
      user,
    },
  });
}

/**
 * Authenticates a user with email and password and issues a JWT.
 * POST /api/auth/login
 */

async function login(req, res) {
  const { email, password } = req.validatedBody;

  const user = await userModel.findByEmailWithPassword(email);
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured in environment variables');
  }

  const token = jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );

  const { password: _, ...safeUser } = user;

  return res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      token,
      user: safeUser,
    },
  });
}

/**
 * Returns the authenticated user's profile.
 * GET /api/auth/profile
 */
async function getProfile(req, res) {
  const user = await userModel.findById(req.user.id);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  return res.status(200).json({
    success: true,
    message: 'Profile fetched successfully',
    data: {
      user,
    },
  });
}

module.exports = {
  register,
  login,
  getProfile,
};

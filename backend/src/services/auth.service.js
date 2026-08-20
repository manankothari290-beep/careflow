const jwt = require('jsonwebtoken');
const { User } = require('../models');
const env = require('../config/env');
const { BadRequestError, UnauthorizedError } = require('../utils/errors');

class AuthService {
  async register({ email, password, name, phone, role = 'PATIENT' }) {
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      throw new BadRequestError('An account with this email already exists.', 'EMAIL_EXISTS');
    }

    // Only admin can create DOCTOR/ADMIN accounts via admin routes
    const allowedRoles = ['PATIENT'];
    if (!allowedRoles.includes(role)) {
      throw new BadRequestError('Invalid role for registration');
    }

    const user = await User.create({
      email: email.toLowerCase(),
      passwordHash: password,
      name,
      phone,
      role,
    });

    const tokens = this.generateTokens(user);
    return { user, ...tokens };
  }

  async login({ email, password }) {
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const tokens = this.generateTokens(user);
    return { user, ...tokens };
  }

  async refreshToken(refreshToken) {
    try {
      const decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET);
      const user = await User.findById(decoded.userId);
      if (!user) {
        throw new UnauthorizedError('User not found');
      }
      const tokens = this.generateTokens(user);
      return { user, ...tokens };
    } catch (err) {
      throw new UnauthorizedError('Invalid refresh token');
    }
  }

  generateTokens(user) {
    const accessToken = jwt.sign(
      { userId: user._id, role: user.role },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN }
    );

    const refreshToken = jwt.sign(
      { userId: user._id },
      env.JWT_REFRESH_SECRET,
      { expiresIn: env.JWT_REFRESH_EXPIRES_IN }
    );

    return { accessToken, refreshToken };
  }
}

module.exports = new AuthService();

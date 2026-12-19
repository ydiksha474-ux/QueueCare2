import { env } from '../config/env.js';
import { User } from '../models/User.js';
import {
  loginUser,
  refreshAccessToken,
  registerPatient,
  sanitizeUser,
} from '../services/authService.js';
import { AppError } from '../utils/AppError.js';

const refreshCookieOptions = {
  httpOnly: true,
  sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
  secure: env.nodeEnv === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export async function register(req, res, next) {
  try {
    const result = await registerPatient(req.body);
    res.cookie('refreshToken', result.refreshToken, refreshCookieOptions);
    res.status(201).json({
      success: true,
      user: result.user,
      accessToken: result.accessToken,
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const result = await loginUser(req.body);
    res.cookie('refreshToken', result.refreshToken, refreshCookieOptions);
    res.json({
      success: true,
      user: result.user,
      accessToken: result.accessToken,
    });
  } catch (err) {
    next(err);
  }
}

export async function refresh(req, res, next) {
  try {
    const result = await refreshAccessToken(req.cookies?.refreshToken);
    res.json({
      success: true,
      user: result.user,
      accessToken: result.accessToken,
    });
  } catch (err) {
    next(err);
  }
}

export function logout(_req, res) {
  res.clearCookie('refreshToken', {
    httpOnly: true,
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    secure: env.nodeEnv === 'production',
  });
  res.json({ success: true, message: 'Logged out.' });
}

export async function me(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      throw new AppError('User not found.', 404);
    }
    res.json({ success: true, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
}

import { AppError } from '../utils/AppError.js';

export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  const details = err.details || null;

  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier for ${err.path}.`;
  } else if (err.code === 11000) {
    statusCode = 409;
    message = 'Duplicate resource conflict.';
  }

  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[QueueCare Error]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { details } : {}),
  });
}

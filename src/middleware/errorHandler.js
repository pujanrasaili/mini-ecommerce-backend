import { STATUS_CODES } from 'node:http';
import { AppError } from '../utils/errors.js';
import { sendError } from '../utils/response.js';

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err.type === 'entity.parse.failed') {
    return sendError(res, 'Malformed JSON request', 400);
  }

  if (err.type === 'entity.too.large') {
    return sendError(res, 'Request body is too large', 413);
  }

  if (err instanceof AppError && err.statusCode >= 400 && err.statusCode < 500) {
    return sendError(res, err.message, err.statusCode, err.errors);
  }

  if (err.name === 'ValidationError' && err.errors) {
    const errors = Object.values(err.errors).map(error => ({
      field: error.path,
      message: error.message,
    }));

    return sendError(res, 'Validation failed', 400, errors);
  }

  if (err.code === 11000) {
    return sendError(res, 'Record already exists', 409);
  }

  if (err.name === 'CastError') {
    return sendError(res, 'Invalid ID format', 400);
  }

  if (err.name === 'JsonWebTokenError') {
    return sendError(res, 'Invalid token', 401);
  }

  if (err.name === 'TokenExpiredError') {
    return sendError(res, 'Token expired', 401);
  }

  const status = Number(err.statusCode || err.status);

  if (Number.isInteger(status) && status >= 400 && status < 500) {
    return sendError(res, STATUS_CODES[status] || 'Request failed', status);
  }

  console.error('Unhandled server error');

  return sendError(res, 'Internal server error', 500);
}

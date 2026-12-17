export class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function notFound(req, res) {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';

  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier for ${err.path}`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    const firstErr = Object.values(err.errors || {})[0];
    message = firstErr?.message || 'Validation failed';
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'record';
    message =
      field === 'idempotencyKey'
        ? 'Duplicate payment submission detected.'
        : `A record with this ${field} already exists.`;
  }

  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('Unhandled server error:', err);
  }

  res.status(statusCode).json({
    message,
    ...(process.env.NODE_ENV === 'development' && !process.env.RENDER && statusCode >= 500
      ? { stack: err.stack }
      : {}),
  });
}

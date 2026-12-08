/**
 * 404 handler for unknown routes.
 */
const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

/**
 * Global error handler registered last in Express.
 * Maps Mongoose ValidationError, duplicate key (11000), and CastError to structured JSON.
 * Never exposes stack traces or raw database errors.
 */
const errorHandler = (err, req, res, _next) => {
  // Mongoose schema validation error -> 400
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((val) => val.message);
    return res.status(400).json({
      success: false,
      message: messages.join('; '),
      errors: messages,
    });
  }

  // MongoDB duplicate key error (e.g. email or appointmentNo already exists) -> 409
  if (err.code === 11000) {
    const duplicateField = err.keyValue ? Object.keys(err.keyValue)[0] : 'field';
    const message =
      duplicateField === 'email'
        ? 'An account with this email is already registered.'
        : `Duplicate value for ${duplicateField}.`;
    return res.status(409).json({
      success: false,
      message,
    });
  }

  // Mongoose invalid ObjectId / CastError -> 400
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path || 'ID'} format.`,
    });
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode >= 500 ? 'Internal server error' : err.message || 'Request failed';

  return res.status(statusCode).json({
    success: false,
    message,
  });
};

module.exports = { notFoundHandler, errorHandler };

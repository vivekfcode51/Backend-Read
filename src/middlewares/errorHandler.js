/**
 * Handles requests that do not match any defined route.
 */
function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Global Express error-handling middleware.
 */
function errorHandler(err, req, res, next) {
  // Handle malformed JSON request body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON payload',
    });
  }

  const statusCode = err.statusCode || 500;
  const response = {
    success: false,
    message: err.isOperational ? err.message : 'Internal Server Error',
  };

  if (err.errors) {
    response.errors = err.errors;
  }

  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
    if (!err.isOperational && err.message) {
      response.message = err.message;
    }
  }

  return res.status(statusCode).json(response);
}

module.exports = { notFound, errorHandler };

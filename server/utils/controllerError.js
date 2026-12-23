const handleControllerError = (res, error, context) => {
  const errorType = error instanceof Error ? error.name : 'UnknownError';
  console.error(`${context} failed (${errorType})`);

  if (error && error.code === 11000) {
    return res.status(409).json({
      message: 'A record with these details already exists'
    });
  }

  if (
    error &&
    ['ValidationError', 'CastError'].includes(error.name)
  ) {
    return res.status(400).json({
      message: 'Invalid request data'
    });
  }

  return res.status(500).json({
    message: 'Internal server error'
  });
};

module.exports = handleControllerError;

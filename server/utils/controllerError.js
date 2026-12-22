const handleControllerError = (res, error, context) => {
  const errorType = error instanceof Error ? error.name : 'UnknownError';
  console.error(`${context} failed (${errorType})`);
  return res.status(500).json({
    message: 'Internal server error'
  });
};

module.exports = handleControllerError;

const getErrorStatus = (error) => {
  if (error.statusCode) return error.statusCode;
  if (error.name === "ValidationError" || error.name === "CastError") return 400;
  if (error.code === 11000) return 409;
  return 500;
};

module.exports = { getErrorStatus };

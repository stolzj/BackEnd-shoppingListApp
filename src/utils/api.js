class ApiError extends Error {
  constructor(code, message, status = 400, params = {}) {
    super(message);
    this.code = code;
    this.status = status;
    this.params = params;
  }
}

function ok(res, dtoOut = {}, uuAppErrorMap = {}) {
  return res.status(200).json({ ...dtoOut, uuAppErrorMap });
}

function fail(res, err) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({
      uuAppErrorMap: {
        [err.code]: {
          type: err.status >= 500 ? "error" : "warning",
          message: err.message,
          params: err.params || {}
        }
      }
    });
  }

  console.error(err);
  return res.status(500).json({
    uuAppErrorMap: {
      "server/unexpectedError": {
        type: "error",
        message: "Unexpected server error.",
        params: {}
      }
    }
  });
}

module.exports = { ApiError, ok, fail };

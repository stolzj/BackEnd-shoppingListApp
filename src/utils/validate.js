const { ZodError } = require("zod");
const { ApiError } = require("./api");

function zodToDetails(zodError) {
  return (zodError.issues || []).map((i) => ({
    path: i.path.join("."),
    message: i.message
  }));
}

function validate(schema, data, codePrefix) {
  try {
    return schema.parse(data);
  } catch (e) {
    if (e instanceof ZodError) {
      throw new ApiError(
        `${codePrefix}/invalidDtoIn`,
        "DtoIn is not valid",
        400,
        { validationErrors: zodToDetails(e) }
      );
    }
    throw e;
  }
}

module.exports = { validate };

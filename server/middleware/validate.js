const AppError = require("../errors/AppError");

function validate(schema, source = "body") {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const issue = result.error.issues[0];
      const message =
        issue.code === "unrecognized_keys"
          ? "The request contains an unsupported field."
          : issue.message;
      throw new AppError("VALIDATION_ERROR", message, 400);
    }

    req.validated ??= {};
    req.validated[source] = result.data;
    next();
  };
}

module.exports = validate;

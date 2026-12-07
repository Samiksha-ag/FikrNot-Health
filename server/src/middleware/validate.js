import { validationResult } from 'express-validator';

// Runs after express-validator rules. If any rule failed, stop here with a 400
// and a simple list of { field, message } that the frontend can show next to inputs.
export const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
  return res.status(400).json({ message: errors[0].message, errors });
};

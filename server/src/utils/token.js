import jwt from 'jsonwebtoken';

const TOKEN_EXPIRY = '7d';

// Creates a signed login token. We only put the user id and role inside -
// never the password, email or anything private (a JWT is readable by anyone who has it).
export const signToken = (user) =>
  jwt.sign({ id: user._id.toString(), role: user.role }, process.env.JWT_SECRET, {
    expiresIn: TOKEN_EXPIRY,
  });

// Throws if the token is fake, changed or expired
export const verifyToken = (token) => jwt.verify(token, process.env.JWT_SECRET);

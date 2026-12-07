import jwt from 'jsonwebtoken';

export const getJwtSecret = () =>
  process.env.JWT_SECRET || 'tripora_fallback_jwt_secret_2026';

const generateToken = (userId, role, extra = {}) => {
  const secret = getJwtSecret();
  return jwt.sign({ id: userId, role, ...extra }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

export default generateToken;

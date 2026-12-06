import crypto from 'crypto';

const generateBookingRef = () => {
  const year = new Date().getFullYear();
  const code = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `TRP-${year}-${code}`;
};

const generateTransactionId = (prefix = 'SIM') => {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${stamp}-${rand}`;
};

export { generateBookingRef, generateTransactionId };

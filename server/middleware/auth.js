const jwt = require('jsonwebtoken');

const JWT_SECRET = 'schoollms-super-secret-key-2024';

module.exports = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Token topilmadi' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ message: 'Token noto\'g\'ri yoki muddati tugagan' });
  }
};

module.exports.JWT_SECRET = JWT_SECRET;

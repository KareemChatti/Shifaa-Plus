const jwt = require('jsonwebtoken');
require('dotenv').config();

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; 
  console.log('🟡 Authenticating token...', token);
  if (!token) return res.status(401).json({ message: 'No token provided' });

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'Invalid or expired token' });

    req.user = user; // payload: { sub, role, iat, exp }
    next();
  });
};

const authorizeRole = (...allowedRoles) => {
  return (req, res, next) => {
    console.log('authorizing role...');
    console.log('user role:', req.user ? req.user.role : 'No user attached');
    console.log('allowed roles:', allowedRoles);

    if (!req.user || !allowedRoles.includes(req.user.role)) {
      console.log('access denied: insufficient role');
      return res.status(403).json({ message: 'Access denied: insufficient role' });
    }
    console.log('role authorized.');
    next();
  };
};

module.exports = {
  authenticateToken,
  authorizeRole
};

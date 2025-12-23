const jwt = require('jsonwebtoken');

// 🔐 Token zorunlu doğrulama (üyelere özel anketler için)
function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Token bulunamadı' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) return res.status(403).json({ message: 'Token geçersiz' });

    req.user = {
      _id: decoded.userId,
      isAdmin: decoded.isAdmin
    };

    next();
  });
}

// 🔓 Token opsiyonel doğrulama (herkese açık anketler için)
function optionalAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token) {
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
      if (!err) {
        req.user = {
          _id: decoded.userId,
          isAdmin: decoded.isAdmin
        };
      } else {
        req.user = null;
      }
      next();
    });
  } else {
    req.user = null;
    next();
  }
}

module.exports = { verifyToken, optionalAuth };

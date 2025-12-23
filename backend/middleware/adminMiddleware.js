function adminMiddleware(req, res, next) {
  if (!req.user) return res.status(401).json({ message: 'Yetkilendirme gerekli' });
  if (!req.user.isAdmin) return res.status(403).json({ message: 'Erişim reddedildi' });
  next();
}

module.exports = adminMiddleware;

const getProtectedData = (req, res) => {
  res.json({ message: 'Bu veriye sadece giriş yapanlar erişebilir.' });
};

module.exports = { getProtectedData };

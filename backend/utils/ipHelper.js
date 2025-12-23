// utils/ipHelper.js

function getIpAdres(req) {
  // Gerçek IP adresini al (proxy varsa ona göre kontrol)
  return req.headers['x-forwarded-for']?.split(',')[0] || req.connection.remoteAddress;
}

module.exports = { getIpAdres };

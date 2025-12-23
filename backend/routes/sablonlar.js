const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const FormSablonu = require('../models/FormSablonu');

// JWT kontrolü
function authMiddleware(req, res, next) {
    const token = req.headers['authorization']?.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'Token bulunamadı' });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        res.status(403).json({ message: 'Token geçersiz' });
    }
}

// Şablon oluşturma
router.post('/olustur', authMiddleware, async (req, res) => {
    try {
        const { sablonAdi, sorular } = req.body;
        const yeni = new FormSablonu({
            sablonAdi,
            sorular,
            olusturanKullanici: req.user.id
        });
        const kayit = await yeni.save();
        res.status(201).json(kayit);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;

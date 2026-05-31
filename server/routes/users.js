const express = require('express');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
const DB_PATH = path.join(__dirname, '../../database');
const readDB = (file) => JSON.parse(fs.readFileSync(path.join(DB_PATH, file), 'utf8'));
const writeDB = (file, data) => fs.writeFileSync(path.join(DB_PATH, file), JSON.stringify(data, null, 2));

// Get all users (Admin only)
router.get('/', authMiddleware, (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Ruxsat yo\'q' });
  const users = readDB('users.json');
  const safe = users.map(({ password, ...u }) => u);
  res.json(safe);
});

// Get students list
router.get('/students', authMiddleware, (req, res) => {
  const users = readDB('users.json');
  const students = users.filter(u => u.role === 'student').map(({ password, ...u }) => u);
  res.json(students);
});

// Get teachers list
router.get('/teachers', authMiddleware, (req, res) => {
  const users = readDB('users.json');
  const teachers = users.filter(u => u.role === 'teacher').map(({ password, ...u }) => u);
  res.json(teachers);
});

// Get single user
router.get('/:id', authMiddleware, (req, res) => {
  const users = readDB('users.json');
  const user = users.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ message: 'Topilmadi' });
  const { password, ...safe } = user;
  res.json(safe);
});

// Update user
router.put('/:id', authMiddleware, async (req, res) => {
  if (req.user.role !== 'admin' && req.user.id !== req.params.id)
    return res.status(403).json({ message: 'Ruxsat yo\'q' });

  const users = readDB('users.json');
  const idx = users.findIndex(u => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: 'Topilmadi' });

  const { password, ...updates } = req.body;
  if (password) updates.password = await bcrypt.hash(password, 10);

  users[idx] = { ...users[idx], ...updates };
  writeDB('users.json', users);
  const { password: p, ...safe } = users[idx];
  res.json(safe);
});

// Toggle user active status (Admin)
router.patch('/:id/toggle', authMiddleware, (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Ruxsat yo\'q' });
  const users = readDB('users.json');
  const idx = users.findIndex(u => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: 'Topilmadi' });
  users[idx].isActive = !users[idx].isActive;
  writeDB('users.json', users);
  res.json({ isActive: users[idx].isActive });
});

// Delete user (Admin)
router.delete('/:id', authMiddleware, (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Ruxsat yo\'q' });
  const users = readDB('users.json');
  const filtered = users.filter(u => u.id !== req.params.id);
  writeDB('users.json', filtered);
  res.json({ message: 'O\'chirildi' });
});

module.exports = router;

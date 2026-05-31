const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();
const { JWT_SECRET } = require('../middleware/auth');
const DB_PATH = path.join(__dirname, '../../database');

const readDB = (file) => JSON.parse(fs.readFileSync(path.join(DB_PATH, file), 'utf8'));
const writeDB = (file, data) => fs.writeFileSync(path.join(DB_PATH, file), JSON.stringify(data, null, 2));

// Login
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password)
    return res.status(400).json({ message: 'Username va parol talab qilinadi' });

  const users = readDB('users.json');
  const user = users.find(u => u.username === username);
  if (!user) return res.status(401).json({ message: 'Foydalanuvchi topilmadi' });
  if (!user.isActive) return res.status(403).json({ message: 'Akkaunt bloklangan' });

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) return res.status(401).json({ message: 'Parol noto\'g\'ri' });

  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role, name: user.name },
    JWT_SECRET,
    { expiresIn: '24h' }
  );

  res.json({
    token,
    user: {
      id: user.id, name: user.name, username: user.username,
      email: user.email, role: user.role, avatar: user.avatar,
      grade: user.grade, subject: user.subject
    }
  });
});

// Register
router.post('/register', async (req, res) => {
  const { name, username, email, password, role, grade, subject } = req.body;
  if (!name || !username || !email || !password)
    return res.status(400).json({ message: 'Barcha maydonlarni to\'ldiring' });

  const users = readDB('users.json');
  if (users.find(u => u.username === username))
    return res.status(400).json({ message: 'Bu username band' });
  if (users.find(u => u.email === email))
    return res.status(400).json({ message: 'Bu email band' });

  const hashedPassword = await bcrypt.hash(password, 10);
  const newUser = {
    id: uuidv4(),
    username, name, email,
    password: hashedPassword,
    role: role || 'student',
    grade: grade || null,
    subject: subject || null,
    avatar: null,
    createdAt: new Date().toISOString(),
    isActive: true,
    enrolledCourses: []
  };

  users.push(newUser);
  writeDB('users.json', users);

  res.status(201).json({ message: 'Muvaffaqiyatli ro\'yxatdan o\'tildi' });
});

// Get current user profile
router.get('/me', require('../middleware/auth'), (req, res) => {
  const users = readDB('users.json');
  const user = users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ message: 'Foydalanuvchi topilmadi' });
  const { password, ...safeUser } = user;
  res.json(safeUser);
});

module.exports = router;

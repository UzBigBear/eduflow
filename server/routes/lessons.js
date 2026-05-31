const express = require('express');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
const DB_PATH = path.join(__dirname, '../../database');
const readDB = (file) => JSON.parse(fs.readFileSync(path.join(DB_PATH, file), 'utf8'));
const writeDB = (file, data) => fs.writeFileSync(path.join(DB_PATH, file), JSON.stringify(data, null, 2));

// Get lessons by course
router.get('/', authMiddleware, (req, res) => {
  const { courseId } = req.query;
  const lessons = readDB('lessons.json');
  if (courseId) return res.json(lessons.filter(l => l.courseId === courseId));
  res.json(lessons);
});

// Get single lesson
router.get('/:id', authMiddleware, (req, res) => {
  const lessons = readDB('lessons.json');
  const lesson = lessons.find(l => l.id === req.params.id);
  if (!lesson) return res.status(404).json({ message: 'Dars topilmadi' });
  res.json(lesson);
});

// Create lesson (Teacher/Admin)
router.post('/', authMiddleware, (req, res) => {
  if (!['teacher', 'admin'].includes(req.user.role))
    return res.status(403).json({ message: 'Ruxsat yo\'q' });

  const lessons = readDB('lessons.json');
  const newLesson = {
    id: uuidv4(),
    ...req.body,
    completedBy: [],
    isPublished: req.body.isPublished ?? true,
    createdAt: new Date().toISOString()
  };
  lessons.push(newLesson);
  writeDB('lessons.json', lessons);
  res.status(201).json(newLesson);
});

// Update lesson
router.put('/:id', authMiddleware, (req, res) => {
  if (!['teacher', 'admin'].includes(req.user.role))
    return res.status(403).json({ message: 'Ruxsat yo\'q' });

  const lessons = readDB('lessons.json');
  const idx = lessons.findIndex(l => l.id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: 'Topilmadi' });
  lessons[idx] = { ...lessons[idx], ...req.body };
  writeDB('lessons.json', lessons);
  res.json(lessons[idx]);
});

// Delete lesson
router.delete('/:id', authMiddleware, (req, res) => {
  if (!['teacher', 'admin'].includes(req.user.role))
    return res.status(403).json({ message: 'Ruxsat yo\'q' });
  const lessons = readDB('lessons.json');
  writeDB('lessons.json', lessons.filter(l => l.id !== req.params.id));
  res.json({ message: 'O\'chirildi' });
});

// Mark lesson as complete (Student)
router.post('/:id/complete', authMiddleware, (req, res) => {
  const lessons = readDB('lessons.json');
  const idx = lessons.findIndex(l => l.id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: 'Topilmadi' });

  if (!lessons[idx].completedBy.includes(req.user.id)) {
    lessons[idx].completedBy.push(req.user.id);
    writeDB('lessons.json', lessons);
  }
  res.json({ message: 'Tugallandi', completedBy: lessons[idx].completedBy });
});

module.exports = router;

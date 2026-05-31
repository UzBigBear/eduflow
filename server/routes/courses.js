const express = require('express');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
const DB_PATH = path.join(__dirname, '../../database');
const readDB = (file) => JSON.parse(fs.readFileSync(path.join(DB_PATH, file), 'utf8'));
const writeDB = (file, data) => fs.writeFileSync(path.join(DB_PATH, file), JSON.stringify(data, null, 2));

// Get all courses
router.get('/', authMiddleware, (req, res) => {
  const courses = readDB('courses.json');
  const { role, id } = req.user;
  if (role === 'student') {
    const users = readDB('users.json');
    const user = users.find(u => u.id === id);
    const enrolled = user?.enrolledCourses || [];
    return res.json(courses.filter(c => enrolled.includes(c.id)));
  }
  if (role === 'teacher') return res.json(courses.filter(c => c.teacherId === id));
  res.json(courses);
});

// Get single course
router.get('/:id', authMiddleware, (req, res) => {
  const courses = readDB('courses.json');
  const course = courses.find(c => c.id === req.params.id);
  if (!course) return res.status(404).json({ message: 'Kurs topilmadi' });
  res.json(course);
});

// Create course (Teacher/Admin)
router.post('/', authMiddleware, (req, res) => {
  if (!['teacher', 'admin'].includes(req.user.role))
    return res.status(403).json({ message: 'Ruxsat yo\'q' });

  const courses = readDB('courses.json');
  const users = readDB('users.json');
  const teacher = users.find(u => u.id === req.user.id);

  const newCourse = {
    id: uuidv4(),
    ...req.body,
    teacherId: req.user.id,
    teacherName: teacher?.name || req.user.name,
    enrolledStudents: [],
    isActive: true,
    createdAt: new Date().toISOString()
  };

  courses.push(newCourse);
  writeDB('courses.json', courses);
  res.status(201).json(newCourse);
});

// Update course
router.put('/:id', authMiddleware, (req, res) => {
  const courses = readDB('courses.json');
  const idx = courses.findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: 'Topilmadi' });

  if (req.user.role !== 'admin' && courses[idx].teacherId !== req.user.id)
    return res.status(403).json({ message: 'Ruxsat yo\'q' });

  courses[idx] = { ...courses[idx], ...req.body };
  writeDB('courses.json', courses);
  res.json(courses[idx]);
});

// Delete course (Admin/Teacher)
router.delete('/:id', authMiddleware, (req, res) => {
  const courses = readDB('courses.json');
  const course = courses.find(c => c.id === req.params.id);
  if (!course) return res.status(404).json({ message: 'Topilmadi' });
  if (req.user.role !== 'admin' && course.teacherId !== req.user.id)
    return res.status(403).json({ message: 'Ruxsat yo\'q' });

  writeDB('courses.json', courses.filter(c => c.id !== req.params.id));
  res.json({ message: 'O\'chirildi' });
});

// Enroll student into course
router.post('/:id/enroll', authMiddleware, (req, res) => {
  const { studentId } = req.body;
  const sid = studentId || req.user.id;

  const courses = readDB('courses.json');
  const users = readDB('users.json');
  const courseIdx = courses.findIndex(c => c.id === req.params.id);
  if (courseIdx === -1) return res.status(404).json({ message: 'Kurs topilmadi' });

  if (!courses[courseIdx].enrolledStudents.includes(sid)) {
    courses[courseIdx].enrolledStudents.push(sid);
    writeDB('courses.json', courses);
  }

  const userIdx = users.findIndex(u => u.id === sid);
  if (userIdx !== -1 && !users[userIdx].enrolledCourses?.includes(req.params.id)) {
    if (!users[userIdx].enrolledCourses) users[userIdx].enrolledCourses = [];
    users[userIdx].enrolledCourses.push(req.params.id);
    writeDB('users.json', users);
  }

  res.json({ message: 'Kursga qo\'shildi' });
});

// Unenroll student
router.post('/:id/unenroll', authMiddleware, (req, res) => {
  const { studentId } = req.body;
  const sid = studentId || req.user.id;

  const courses = readDB('courses.json');
  const users = readDB('users.json');
  const courseIdx = courses.findIndex(c => c.id === req.params.id);
  if (courseIdx === -1) return res.status(404).json({ message: 'Kurs topilmadi' });

  courses[courseIdx].enrolledStudents = courses[courseIdx].enrolledStudents.filter(s => s !== sid);
  writeDB('courses.json', courses);

  const userIdx = users.findIndex(u => u.id === sid);
  if (userIdx !== -1) {
    users[userIdx].enrolledCourses = (users[userIdx].enrolledCourses || []).filter(c => c !== req.params.id);
    writeDB('users.json', users);
  }

  res.json({ message: 'Kursdan chiqarildi' });
});

module.exports = router;

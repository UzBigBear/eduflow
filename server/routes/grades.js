const express = require('express');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
const { readDB, writeDB } = require('../middleware/db');

// Get grades
router.get('/', authMiddleware, (req, res) => {
  const { studentId, courseId } = req.query;
  let grades = readDB('grades.json');

  if (req.user.role === 'student') {
    grades = grades.filter(g => g.studentId === req.user.id);
  } else if (studentId) {
    grades = grades.filter(g => g.studentId === studentId);
  }

  if (courseId) grades = grades.filter(g => g.courseId === courseId);

  res.json(grades);
});

// Get grade summary for a student in a course
router.get('/summary/:studentId/:courseId', authMiddleware, (req, res) => {
  const grades = readDB('grades.json');
  const studentGrades = grades.filter(
    g => g.studentId === req.params.studentId && g.courseId === req.params.courseId
  );

  const avg = studentGrades.length > 0
    ? Math.round(studentGrades.reduce((s, g) => s + g.percentage, 0) / studentGrades.length)
    : 0;

  res.json({ grades: studentGrades, average: avg });
});

module.exports = router;

const express = require('express');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
const DB_PATH = path.join(__dirname, '../../database');
const readDB = (file) => JSON.parse(fs.readFileSync(path.join(DB_PATH, file), 'utf8'));
const writeDB = (file, data) => fs.writeFileSync(path.join(DB_PATH, file), JSON.stringify(data, null, 2));

// Get attendance
router.get('/', authMiddleware, (req, res) => {
  const { courseId, date } = req.query;
  let attendance = readDB('attendance.json');

  if (courseId) attendance = attendance.filter(a => a.courseId === courseId);
  if (date) attendance = attendance.filter(a => a.date === date);

  if (req.user.role === 'student') {
    attendance = attendance.map(a => ({
      ...a,
      records: a.records.filter(r => r.studentId === req.user.id)
    })).filter(a => a.records.length > 0);
  }

  res.json(attendance);
});

// Get student attendance stats
router.get('/stats/:studentId/:courseId', authMiddleware, (req, res) => {
  const attendance = readDB('attendance.json');
  const courseAttendance = attendance.filter(a => a.courseId === req.params.courseId);

  const total = courseAttendance.length;
  let present = 0, absent = 0, late = 0;

  courseAttendance.forEach(a => {
    const record = a.records.find(r => r.studentId === req.params.studentId);
    if (record) {
      if (record.status === 'present') present++;
      else if (record.status === 'absent') absent++;
      else if (record.status === 'late') late++;
    }
  });

  res.json({ total, present, absent, late, percentage: total > 0 ? Math.round((present / total) * 100) : 0 });
});

// Create/Update attendance (Teacher/Admin)
router.post('/', authMiddleware, (req, res) => {
  if (!['teacher', 'admin'].includes(req.user.role))
    return res.status(403).json({ message: 'Ruxsat yo\'q' });

  const { courseId, date, records } = req.body;
  const attendance = readDB('attendance.json');

  const existing = attendance.findIndex(a => a.courseId === courseId && a.date === date);
  const record = {
    id: existing !== -1 ? attendance[existing].id : uuidv4(),
    courseId, date,
    teacherId: req.user.id,
    records,
    createdAt: existing !== -1 ? attendance[existing].createdAt : new Date().toISOString()
  };

  if (existing !== -1) attendance[existing] = record;
  else attendance.push(record);

  writeDB('attendance.json', attendance);
  res.json(record);
});

// Delete attendance record
router.delete('/:id', authMiddleware, (req, res) => {
  if (!['teacher', 'admin'].includes(req.user.role))
    return res.status(403).json({ message: 'Ruxsat yo\'q' });
  const attendance = readDB('attendance.json');
  writeDB('attendance.json', attendance.filter(a => a.id !== req.params.id));
  res.json({ message: 'O\'chirildi' });
});

module.exports = router;

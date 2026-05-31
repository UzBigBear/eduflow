const express = require('express');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
const DB_PATH = path.join(__dirname, '../../database');
const readDB = (file) => JSON.parse(fs.readFileSync(path.join(DB_PATH, file), 'utf8'));
const writeDB = (file, data) => fs.writeFileSync(path.join(DB_PATH, file), JSON.stringify(data, null, 2));

// Get assignments
router.get('/', authMiddleware, (req, res) => {
  const { courseId } = req.query;
  let assignments = readDB('assignments.json');
  if (courseId) assignments = assignments.filter(a => a.courseId === courseId);

  // For students - don't show other students' submissions
  if (req.user.role === 'student') {
    assignments = assignments.map(a => ({
      ...a,
      submissions: a.submissions.filter(s => s.studentId === req.user.id)
    }));
  }

  res.json(assignments);
});

// Get single assignment
router.get('/:id', authMiddleware, (req, res) => {
  const assignments = readDB('assignments.json');
  let assignment = assignments.find(a => a.id === req.params.id);
  if (!assignment) return res.status(404).json({ message: 'Topilmadi' });

  if (req.user.role === 'student') {
    assignment = {
      ...assignment,
      submissions: assignment.submissions.filter(s => s.studentId === req.user.id)
    };
  }

  res.json(assignment);
});

// Create assignment (Teacher/Admin)
router.post('/', authMiddleware, (req, res) => {
  if (!['teacher', 'admin'].includes(req.user.role))
    return res.status(403).json({ message: 'Ruxsat yo\'q' });

  const assignments = readDB('assignments.json');
  const newAssignment = {
    id: uuidv4(),
    ...req.body,
    submissions: [],
    isPublished: true,
    createdAt: new Date().toISOString()
  };
  assignments.push(newAssignment);
  writeDB('assignments.json', assignments);
  res.status(201).json(newAssignment);
});

// Update assignment
router.put('/:id', authMiddleware, (req, res) => {
  if (!['teacher', 'admin'].includes(req.user.role))
    return res.status(403).json({ message: 'Ruxsat yo\'q' });

  const assignments = readDB('assignments.json');
  const idx = assignments.findIndex(a => a.id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: 'Topilmadi' });

  const { submissions, ...updates } = req.body;
  assignments[idx] = { ...assignments[idx], ...updates };
  writeDB('assignments.json', assignments);
  res.json(assignments[idx]);
});

// Delete assignment
router.delete('/:id', authMiddleware, (req, res) => {
  if (!['teacher', 'admin'].includes(req.user.role))
    return res.status(403).json({ message: 'Ruxsat yo\'q' });
  const assignments = readDB('assignments.json');
  writeDB('assignments.json', assignments.filter(a => a.id !== req.params.id));
  res.json({ message: 'O\'chirildi' });
});

// Submit assignment (Student)
router.post('/:id/submit', authMiddleware, (req, res) => {
  if (req.user.role !== 'student')
    return res.status(403).json({ message: 'Faqat o\'quvchilar topshira oladi' });

  const assignments = readDB('assignments.json');
  const idx = assignments.findIndex(a => a.id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: 'Topilmadi' });

  const existing = assignments[idx].submissions.findIndex(s => s.studentId === req.user.id);
  const submission = {
    studentId: req.user.id,
    studentName: req.user.name,
    submittedAt: new Date().toISOString(),
    answer: req.body.answer,
    score: null,
    feedback: null,
    status: 'submitted'
  };

  if (existing !== -1) {
    assignments[idx].submissions[existing] = { ...assignments[idx].submissions[existing], ...submission };
  } else {
    assignments[idx].submissions.push(submission);
  }

  writeDB('assignments.json', assignments);
  res.json({ message: 'Topshirildi', submission });
});

// Grade submission (Teacher)
router.post('/:id/grade/:studentId', authMiddleware, (req, res) => {
  if (!['teacher', 'admin'].includes(req.user.role))
    return res.status(403).json({ message: 'Ruxsat yo\'q' });

  const { score, feedback } = req.body;
  const assignments = readDB('assignments.json');
  const grades = readDB('grades.json');

  const aIdx = assignments.findIndex(a => a.id === req.params.id);
  if (aIdx === -1) return res.status(404).json({ message: 'Topilmadi' });

  const sIdx = assignments[aIdx].submissions.findIndex(s => s.studentId === req.params.studentId);
  if (sIdx === -1) return res.status(404).json({ message: 'Topshiriq topilmadi' });

  assignments[aIdx].submissions[sIdx].score = score;
  assignments[aIdx].submissions[sIdx].feedback = feedback;
  assignments[aIdx].submissions[sIdx].status = 'graded';
  writeDB('assignments.json', assignments);

  // Update grades
  const maxScore = assignments[aIdx].maxScore;
  const percentage = Math.round((score / maxScore) * 100);
  const gradeLetters = { 90: 'A', 75: 'B', 60: 'C', 45: 'D', 0: 'F' };
  const grade = Object.entries(gradeLetters).find(([min]) => percentage >= min)?.[1] || 'F';

  const existingGrade = grades.findIndex(g =>
    g.studentId === req.params.studentId && g.assignmentId === req.params.id
  );
  const gradeRecord = {
    id: uuidv4(),
    studentId: req.params.studentId,
    studentName: assignments[aIdx].submissions[sIdx].studentName,
    courseId: assignments[aIdx].courseId,
    assignmentId: req.params.id,
    assignmentTitle: assignments[aIdx].title,
    score, maxScore, percentage, grade,
    feedback,
    gradedBy: req.user.id,
    gradedAt: new Date().toISOString()
  };

  if (existingGrade !== -1) grades[existingGrade] = gradeRecord;
  else grades.push(gradeRecord);

  writeDB('grades.json', grades);
  res.json({ message: 'Baholandi', grade: gradeRecord });
});

module.exports = router;

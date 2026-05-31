const express = require('express');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');
const coursesRoutes = require('./routes/courses');
const lessonsRoutes = require('./routes/lessons');
const assignmentsRoutes = require('./routes/assignments');
const gradesRoutes = require('./routes/grades');
const attendanceRoutes = require('./routes/attendance');
const { readDB } = require('./middleware/db');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/courses', coursesRoutes);
app.use('/api/lessons', lessonsRoutes);
app.use('/api/assignments', assignmentsRoutes);
app.use('/api/grades', gradesRoutes);
app.use('/api/attendance', attendanceRoutes);

// Stats endpoint
app.get('/api/stats', require('./middleware/auth'), (req, res) => {
  try {
    const users = readDB('users.json');
    const courses = readDB('courses.json');
    const lessons = readDB('lessons.json');
    const assignments = readDB('assignments.json');
    const grades = readDB('grades.json');

    const stats = {
      totalStudents: users.filter(u => u.role === 'student').length,
      totalTeachers: users.filter(u => u.role === 'teacher').length,
      totalCourses: courses.length,
      totalLessons: lessons.length,
      totalAssignments: assignments.length,
      totalGrades: grades.length,
      activeCourses: courses.filter(c => c.isActive).length,
    };

    if (req.user.role === 'teacher') {
      const myCourses = courses.filter(c => c.teacherId === req.user.id);
      stats.myCourses = myCourses.length;
      stats.myStudents = [...new Set(myCourses.flatMap(c => c.enrolledStudents))].length;
    }

    if (req.user.role === 'student') {
      const myGrades = grades.filter(g => g.studentId === req.user.id);
      const avgScore = myGrades.length > 0
        ? Math.round(myGrades.reduce((sum, g) => sum + g.percentage, 0) / myGrades.length)
        : 0;
      stats.myGradeAvg = avgScore;
      stats.myEnrolledCourses = users.find(u => u.id === req.user.id)?.enrolledCourses?.length || 0;
    }

    res.json(stats);
  } catch (err) {
    res.status(500).json({ message: 'Statistikani olishda xato' });
  }
});

// Serve frontend for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Local development: start server normally
// Vercel: export app as serverless handler
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`\n🎓 School LMS Server ishga tushdi!`);
    console.log(`🌐 Manzil: http://localhost:${PORT}`);
    console.log(`\n📋 Demo foydalanuvchilar (parol: password123):`);
    console.log(`   👑 Admin    - username: admin`);
    console.log(`   📚 O'qituvchi - username: teacher1`);
    console.log(`   🎓 O'quvchi  - username: student1\n`);
  });
}

// Required for Vercel serverless
module.exports = app;

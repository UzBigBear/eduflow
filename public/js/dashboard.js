/* ============ DASHBOARD MODULE ============ */

async function loadDashboard() {
  document.getElementById('welcomeMsg').textContent =
    `Xush kelibsiz, ${currentUser.name}! 👋`;

  await Promise.all([loadStats(), loadDashboardCourses(), loadDashboardAssignments()]);
}

async function loadStats() {
  const grid = document.getElementById('statsGrid');
  try {
    const stats = await api('GET', '/stats');
    const cards = getStatsCards(stats);
    grid.innerHTML = cards.map((c, i) => `
      <div class="stat-card" style="--card-color: ${c.color}; animation-delay: ${i * 0.07}s">
        <span class="stat-icon">${c.icon}</span>
        <div class="stat-value">${c.value}</div>
        <div class="stat-label">${c.label}</div>
      </div>
    `).join('');
  } catch {
    grid.innerHTML = '<div class="empty-state"><p>Statistika yuklanmadi</p></div>';
  }
}

function getStatsCards(stats) {
  const role = currentUser.role;
  if (role === 'admin') {
    return [
      { icon: '🎓', value: stats.totalStudents, label: 'Jami o\'quvchilar', color: '#6c63ff' },
      { icon: '📚', value: stats.totalTeachers, label: 'O\'qituvchilar', color: '#f7b731' },
      { icon: '🏫', value: stats.totalCourses, label: 'Kurslar', color: '#43e97b' },
      { icon: '📖', value: stats.totalLessons, label: 'Darslar', color: '#0abde3' },
      { icon: '📝', value: stats.totalAssignments, label: 'Topshiriqlar', color: '#ff6584' },
      { icon: '🏆', value: stats.totalGrades, label: 'Baholar', color: '#a29bfe' },
    ];
  }
  if (role === 'teacher') {
    return [
      { icon: '🏫', value: stats.myCourses || 0, label: 'Mening kurslarim', color: '#6c63ff' },
      { icon: '🎓', value: stats.myStudents || 0, label: 'O\'quvchilarim', color: '#43e97b' },
      { icon: '📝', value: stats.totalAssignments, label: 'Topshiriqlar', color: '#f7b731' },
      { icon: '🏆', value: stats.totalGrades, label: 'Berilgan baholar', color: '#ff6584' },
    ];
  }
  // Student
  return [
    { icon: '📚', value: stats.myEnrolledCourses || 0, label: 'Kurslarim', color: '#6c63ff' },
    { icon: '📝', value: stats.totalAssignments, label: 'Topshiriqlar', color: '#f7b731' },
    { icon: '🏆', value: `${stats.myGradeAvg || 0}%`, label: 'O\'rtacha baho', color: '#43e97b' },
  ];
}

async function loadDashboardCourses() {
  const container = document.getElementById('dashboardCourses');
  try {
    const courses = await api('GET', '/courses');
    allCourses = courses;
    if (!courses.length) {
      container.innerHTML = '<div class="empty-state"><p>Kurslar yo\'q</p></div>';
      return;
    }
    container.innerHTML = courses.slice(0, 5).map((c, i) => `
      <div class="mini-item" onclick="navigateTo('courses')" style="cursor:pointer">
        <div class="mini-item-icon" style="background: ${getCourseColor(i)}22">
          ${getCourseEmoji(c.subject)}
        </div>
        <div class="mini-item-info">
          <div class="mini-item-title">${c.title}</div>
          <div class="mini-item-sub">${c.teacherName} • ${c.enrolledStudents?.length || 0} o'quvchi</div>
        </div>
      </div>
    `).join('');
  } catch {
    container.innerHTML = '<div class="empty-state"><p>Yuklanmadi</p></div>';
  }
}

async function loadDashboardAssignments() {
  const container = document.getElementById('dashboardAssignments');
  try {
    const assignments = await api('GET', '/assignments');
    if (!assignments.length) {
      container.innerHTML = '<div class="empty-state"><p>Topshiriqlar yo\'q</p></div>';
      return;
    }
    const recent = assignments.slice(-5).reverse();
    container.innerHTML = recent.map(a => {
      const due = new Date(a.dueDate);
      const overdue = due < new Date() && !a.submissions?.find(s => s.studentId === currentUser.id && s.status === 'graded');
      return `
        <div class="mini-item" onclick="navigateTo('assignments')" style="cursor:pointer">
          <div class="mini-item-icon" style="background: rgba(108,99,255,0.15)">📝</div>
          <div class="mini-item-info">
            <div class="mini-item-title">${a.title}</div>
            <div class="mini-item-sub" style="${overdue ? 'color:#ff8099' : ''}">
              Muddat: ${formatDate(a.dueDate)} ${overdue ? '⚠️' : ''}
            </div>
          </div>
          <span class="badge badge-pending">${a.maxScore} ball</span>
        </div>
      `;
    }).join('');
  } catch {
    container.innerHTML = '<div class="empty-state"><p>Yuklanmadi</p></div>';
  }
}

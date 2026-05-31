/* ============ GRADES MODULE ============ */

async function loadGrades() {
  const container = document.getElementById('gradesContainer');
  container.innerHTML = '<div class="loading-spinner">Yuklanmoqda... ⏳</div>';

  const courseId = document.getElementById('gradesCourseFilter').value;
  try {
    const url = courseId ? `/grades?courseId=${courseId}` : '/grades';
    const grades = await api('GET', url);
    renderGrades(grades);
  } catch {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🏆</div><p>Baholar yuklanmadi</p></div>';
  }
}

function renderGrades(grades) {
  const container = document.getElementById('gradesContainer');
  if (!grades.length) {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🏆</div><p>Baholar topilmadi</p></div>';
    return;
  }

  // Student: show own grades with chart
  if (currentUser.role === 'student') {
    const avg = Math.round(grades.reduce((s, g) => s + g.percentage, 0) / grades.length);
    container.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:16px;margin-bottom:24px">
        <div class="stat-card" style="--card-color:#6c63ff">
          <span class="stat-icon">🏆</span>
          <div class="stat-value">${grades.length}</div>
          <div class="stat-label">Jami baholar</div>
        </div>
        <div class="stat-card" style="--card-color:#43e97b">
          <span class="stat-icon">📊</span>
          <div class="stat-value">${avg}%</div>
          <div class="stat-label">O'rtacha ball</div>
        </div>
        <div class="stat-card" style="--card-color:#f7b731">
          <span class="stat-icon">🥇</span>
          <div class="stat-value">${Math.max(...grades.map(g => g.percentage))}%</div>
          <div class="stat-label">Eng yuqori</div>
        </div>
      </div>
      <div class="card">
        <div class="card-header"><h3>📋 Barchasi</h3></div>
        <div class="grades-table-wrap">
          <table class="grades-table">
            <thead><tr>
              <th>Topshiriq</th>
              <th>Ball</th>
              <th>Foiz</th>
              <th>Baho</th>
              <th>Izoh</th>
              <th>Sana</th>
            </tr></thead>
            <tbody>${grades.map(g => `
              <tr>
                <td><strong>${g.assignmentTitle || '—'}</strong></td>
                <td>${g.score}/${g.maxScore}</td>
                <td>
                  <div class="score-bar-wrap">
                    <div class="score-bar">
                      <div class="score-bar-fill" style="width:${g.percentage}%;background:${getScoreColor(g.percentage)}"></div>
                    </div>
                    <span style="font-size:13px;font-weight:700;min-width:35px">${g.percentage}%</span>
                  </div>
                </td>
                <td><span class="grade-pill grade-${g.grade}">${g.grade}</span></td>
                <td style="color:var(--text-secondary);font-size:13px">${g.feedback || '—'}</td>
                <td style="color:var(--text-muted);font-size:13px">${formatDate(g.gradedAt)}</td>
              </tr>
            `).join('')}</tbody>
          </table>
        </div>
      </div>
    `;
    return;
  }

  // Teacher/Admin: group by student
  const grouped = {};
  grades.forEach(g => {
    if (!grouped[g.studentId]) grouped[g.studentId] = { name: g.studentName, grades: [] };
    grouped[g.studentId].grades.push(g);
  });

  container.innerHTML = Object.entries(grouped).map(([sid, data]) => {
    const avg = Math.round(data.grades.reduce((s, g) => s + g.percentage, 0) / data.grades.length);
    return `
      <div class="card" style="margin-bottom:16px">
        <div class="card-header">
          <h3>🎓 ${data.name}</h3>
          <span style="font-size:14px;color:var(--text-muted)">O'rtacha: <strong style="color:${getScoreColor(avg)}">${avg}%</strong></span>
        </div>
        <div class="grades-table-wrap">
          <table class="grades-table">
            <thead><tr>
              <th>Topshiriq</th>
              <th>Ball</th>
              <th>Foiz</th>
              <th>Baho</th>
              <th>Izoh</th>
            </tr></thead>
            <tbody>${data.grades.map(g => `
              <tr>
                <td><strong>${g.assignmentTitle || '—'}</strong></td>
                <td>${g.score}/${g.maxScore}</td>
                <td>
                  <div class="score-bar-wrap">
                    <div class="score-bar">
                      <div class="score-bar-fill" style="width:${g.percentage}%;background:${getScoreColor(g.percentage)}"></div>
                    </div>
                    <span style="font-size:13px;font-weight:700;min-width:35px">${g.percentage}%</span>
                  </div>
                </td>
                <td><span class="grade-pill grade-${g.grade}">${g.grade}</span></td>
                <td style="color:var(--text-secondary);font-size:13px">${g.feedback || '—'}</td>
              </tr>
            `).join('')}</tbody>
          </table>
        </div>
      </div>
    `;
  }).join('');
}

function getScoreColor(percentage) {
  if (percentage >= 90) return 'var(--accent3)';
  if (percentage >= 75) return 'var(--accent5)';
  if (percentage >= 60) return 'var(--accent4)';
  return 'var(--accent2)';
}

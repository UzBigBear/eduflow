/* ============ ATTENDANCE MODULE ============ */

let attendanceData = [];

async function loadAttendance() {
  const container = document.getElementById('attendanceContainer');
  container.innerHTML = '<div class="loading-spinner">Yuklanmoqda... ⏳</div>';

  const courseId = document.getElementById('attendCourseFilter').value;
  try {
    const url = courseId ? `/attendance?courseId=${courseId}` : '/attendance';
    attendanceData = await api('GET', url);
    renderAttendance(attendanceData, courseId);
  } catch {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📅</div><p>Davomat yuklanmadi</p></div>';
  }
}

function renderAttendance(records, courseId) {
  const container = document.getElementById('attendanceContainer');

  if (!records.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📅</div>
        <p>Davomat yozuvlari topilmadi</p>
        ${['teacher','admin'].includes(currentUser.role) && courseId
          ? '<button class="btn-primary" style="margin-top:16px" onclick="openAttendanceModal()">+ Davomat belgilash</button>'
          : ''}
      </div>
    `;
    return;
  }

  // Student: show stats
  if (currentUser.role === 'student' && courseId) {
    let present = 0, absent = 0, late = 0;
    records.forEach(r => {
      const rec = r.records?.[0];
      if (rec?.status === 'present') present++;
      else if (rec?.status === 'absent') absent++;
      else if (rec?.status === 'late') late++;
    });
    const total = present + absent + late;
    const pct = total > 0 ? Math.round((present / total) * 100) : 0;

    container.innerHTML = `
      <div class="stats-grid" style="margin-bottom:24px">
        <div class="stat-card" style="--card-color:#43e97b">
          <span class="stat-icon">✅</span>
          <div class="stat-value">${present}</div>
          <div class="stat-label">Qatnashdi</div>
        </div>
        <div class="stat-card" style="--card-color:#ff6584">
          <span class="stat-icon">❌</span>
          <div class="stat-value">${absent}</div>
          <div class="stat-label">Kelmadi</div>
        </div>
        <div class="stat-card" style="--card-color:#f7b731">
          <span class="stat-icon">⏰</span>
          <div class="stat-value">${late}</div>
          <div class="stat-label">Kech keldi</div>
        </div>
        <div class="stat-card" style="--card-color:#6c63ff">
          <span class="stat-icon">📊</span>
          <div class="stat-value">${pct}%</div>
          <div class="stat-label">Davomat foizi</div>
        </div>
      </div>
      ${renderAttendanceRecords(records, false)}
    `;
    return;
  }

  container.innerHTML = renderAttendanceRecords(records, true);
}

function renderAttendanceRecords(records, showActions) {
  const sorted = [...records].sort((a, b) => new Date(b.date) - new Date(a.date));
  return sorted.map(r => `
    <div class="attendance-card">
      <div class="attendance-date-header">
        <span>📅 ${formatDate(r.date)}</span>
        <div style="display:flex;gap:12px;align-items:center">
          <span style="font-size:13px;color:var(--text-muted)">${r.records?.length || 0} o'quvchi</span>
          ${showActions ? `<button class="btn-danger btn-sm" onclick="deleteAttendance('${r.id}')">🗑️</button>` : ''}
        </div>
      </div>
      <div class="attendance-records">
        ${(r.records || []).map(rec => `
          <div class="attendance-record">
            <span style="font-size:18px">${rec.status === 'present' ? '✅' : rec.status === 'absent' ? '❌' : '⏰'}</span>
            <span style="font-weight:600">${rec.studentName}</span>
            ${rec.note ? `<span style="font-size:13px;color:var(--text-muted)">— ${rec.note}</span>` : ''}
            <span class="attend-status status-${rec.status}">
              ${rec.status === 'present' ? 'Keldi' : rec.status === 'absent' ? 'Kelmadi' : 'Kech keldi'}
            </span>
          </div>
        `).join('')}
      </div>
    </div>
  `).join('');
}

async function openAttendanceModal() {
  const courseId = document.getElementById('attendCourseFilter').value;
  if (!courseId) {
    showToast('Avval kurs tanlang!', 'error');
    return;
  }

  let students = [];
  try {
    const course = await api('GET', `/courses/${courseId}`);
    const allStudents = await api('GET', '/users/students');
    students = allStudents.filter(s => course.enrolledStudents?.includes(s.id));
  } catch {}

  const today = new Date().toISOString().slice(0, 10);

  openModal('📅 Davomat belgilash', `
    <form onsubmit="saveAttendance(event, '${courseId}')">
      <div class="form-group">
        <label>Sana</label>
        <div class="input-wrap"><span class="input-icon">📅</span>
          <input id="attDate" type="date" value="${today}" required />
        </div>
      </div>
      <div style="margin-bottom:16px">
        <label style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--text-muted);display:block;margin-bottom:12px">
          O'QUVCHILAR DAVOMATI
        </label>
        ${students.length ? students.map(s => `
          <div style="display:flex;align-items:center;gap:12px;padding:12px;background:var(--bg-glass);border:1px solid var(--border);border-radius:10px;margin-bottom:8px">
            <span style="flex:1;font-weight:600">${s.name}</span>
            <div style="display:flex;gap:6px">
              <label style="display:flex;align-items:center;gap:4px;cursor:pointer;font-size:13px">
                <input type="radio" name="att_${s.id}" value="present" checked /> ✅
              </label>
              <label style="display:flex;align-items:center;gap:4px;cursor:pointer;font-size:13px">
                <input type="radio" name="att_${s.id}" value="absent" /> ❌
              </label>
              <label style="display:flex;align-items:center;gap:4px;cursor:pointer;font-size:13px">
                <input type="radio" name="att_${s.id}" value="late" /> ⏰
              </label>
            </div>
            <input type="text" id="note_${s.id}" placeholder="Izoh..." style="background:rgba(255,255,255,0.05);border:1px solid var(--border);border-radius:6px;padding:6px 10px;font-size:12px;color:var(--text-primary);width:100px" />
          </div>
        `).join('') : `<p style="color:var(--text-muted);text-align:center;padding:20px">Kursda o'quvchi yo'q</p>`}
        <input type="hidden" id="attStudents" value='${JSON.stringify(students.map(s => s.id))}' />
        <input type="hidden" id="attStudentNames" value='${JSON.stringify(students.map(s => ({ id: s.id, name: s.name })))}' />
      </div>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" onclick="closeAllModals()">Bekor</button>
        <button type="submit" class="btn-primary" ${!students.length ? 'disabled' : ''}>💾 Saqlash</button>
      </div>
    </form>
  `);
}

async function saveAttendance(e, courseId) {
  e.preventDefault();
  const date = document.getElementById('attDate').value;
  const studentIds = JSON.parse(document.getElementById('attStudents').value);
  const studentNames = JSON.parse(document.getElementById('attStudentNames').value);

  const records = studentIds.map(id => {
    const radios = document.getElementsByName(`att_${id}`);
    let status = 'present';
    radios.forEach(r => { if (r.checked) status = r.value; });
    const note = document.getElementById(`note_${id}`)?.value || '';
    return { studentId: id, studentName: studentNames.find(s => s.id === id)?.name || '', status, note };
  });

  try {
    await api('POST', '/attendance', { courseId, date, records });
    showToast('Davomat saqlandi! 📅', 'success');
    closeAllModals();
    loadAttendance();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deleteAttendance(id) {
  if (!confirm('Davomat yozuvini o\'chirishni tasdiqlaysizmi?')) return;
  try {
    await api('DELETE', `/attendance/${id}`);
    showToast('O\'chirildi', 'info');
    loadAttendance();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

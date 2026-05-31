/* ============ COURSES MODULE ============ */

let coursesData = [];

async function loadCourses() {
  const grid = document.getElementById('coursesGrid');
  grid.innerHTML = '<div class="loading-spinner">Yuklanmoqda... ⏳</div>';
  try {
    coursesData = await api('GET', '/courses');
    allCourses = coursesData;
    // Populate lesson/assignment course filters
    populateCourseFilters();
    renderCourses(coursesData);
  } catch {
    grid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📚</div><p>Kurslar yuklanmadi</p></div>';
  }
}

function populateCourseFilters() {
  const selects = ['lessonCourseFilter', 'assignCourseFilter', 'gradesCourseFilter', 'attendCourseFilter'];
  selects.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    const current = el.value;
    const first = el.options[0];
    el.innerHTML = '';
    el.appendChild(first);
    coursesData.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.title;
      el.appendChild(opt);
    });
    if (current) el.value = current;
  });
}

function filterCourses() {
  const q = document.getElementById('courseSearch').value.toLowerCase();
  const filtered = coursesData.filter(c =>
    c.title.toLowerCase().includes(q) ||
    c.subject?.toLowerCase().includes(q) ||
    c.teacherName?.toLowerCase().includes(q)
  );
  renderCourses(filtered);
}

function renderCourses(courses) {
  const grid = document.getElementById('coursesGrid');
  if (!courses.length) {
    grid.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📚</div><p>Kurslar topilmadi</p></div>';
    return;
  }
  grid.innerHTML = courses.map((c, i) => {
    const color = getCourseColor(i);
    const emoji = getCourseEmoji(c.subject);
    const isTeacher = currentUser.role === 'teacher' && c.teacherId === currentUser.id;
    const isAdmin = currentUser.role === 'admin';
    const canEdit = isTeacher || isAdmin;
    const enrolled = c.enrolledStudents?.length || 0;

    return `
      <div class="course-card" onclick="viewCourse('${c.id}')">
        <div class="course-thumb" style="background: linear-gradient(135deg, ${color}22, ${color}44)">
          <span style="position:relative;z-index:1">${emoji}</span>
        </div>
        <div class="course-body">
          <div class="course-title">${c.title}</div>
          <div class="course-desc">${c.description || 'Tavsif yo\'q'}</div>
          <div class="course-meta">
            ${c.subject ? `<span class="course-tag">📋 ${c.subject}</span>` : ''}
            ${c.grade ? `<span class="course-tag">🎓 ${c.grade}-sinf</span>` : ''}
            ${c.duration ? `<span class="course-tag">⏱ ${c.duration}</span>` : ''}
            <span class="course-tag">👥 ${enrolled} o'quvchi</span>
          </div>
          <div class="course-footer">
            <span class="course-teacher">👨‍🏫 ${c.teacherName || '—'}</span>
            <div class="course-actions" onclick="event.stopPropagation()">
              ${canEdit ? `
                <button class="btn-secondary btn-sm" onclick="openCourseModal('${c.id}')">✏️</button>
                <button class="btn-danger btn-sm" onclick="deleteCourse('${c.id}')">🗑️</button>
              ` : ''}
              ${currentUser.role === 'admin' ? `
                <button class="btn-success btn-sm" onclick="openEnrollModal('${c.id}')">➕</button>
              ` : ''}
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function viewCourse(id) {
  const course = coursesData.find(c => c.id === id);
  if (!course) return;
  openModal(`📚 ${course.title}`, `
    <div style="space-y:16px">
      <p style="color:var(--text-secondary);margin-bottom:16px;line-height:1.7">${course.description || ''}</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px">
        <div style="background:var(--bg-glass);border:1px solid var(--border);border-radius:10px;padding:14px">
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:4px">O'QITUVCHI</div>
          <div style="font-weight:600">👨‍🏫 ${course.teacherName}</div>
        </div>
        <div style="background:var(--bg-glass);border:1px solid var(--border);border-radius:10px;padding:14px">
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:4px">O'QUVCHILAR</div>
          <div style="font-weight:600">👥 ${course.enrolledStudents?.length || 0} nafar</div>
        </div>
        <div style="background:var(--bg-glass);border:1px solid var(--border);border-radius:10px;padding:14px">
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:4px">SINF</div>
          <div style="font-weight:600">🎓 ${course.grade || '—'}-sinf</div>
        </div>
        <div style="background:var(--bg-glass);border:1px solid var(--border);border-radius:10px;padding:14px">
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:4px">DAVOMIYLIGI</div>
          <div style="font-weight:600">⏱ ${course.duration || '—'}</div>
        </div>
      </div>
      <button class="btn-primary btn-full" onclick="navigateTo('lessons');closeAllModals()">
        📖 Darslarga o'tish
      </button>
    </div>
  `);
}

function openCourseModal(id = null) {
  const course = id ? coursesData.find(c => c.id === id) : null;
  openModal(course ? '✏️ Kursni tahrirlash' : '➕ Yangi kurs', `
    <form onsubmit="saveCourse(event, ${id ? `'${id}'` : 'null'})">
      <div class="form-group">
        <label>Kurs nomi *</label>
        <div class="input-wrap"><span class="input-icon">📚</span>
          <input id="cTitle" placeholder="Kurs nomini kiriting" value="${course?.title || ''}" required />
        </div>
      </div>
      <div class="form-group">
        <label>Tavsif</label>
        <textarea id="cDesc" placeholder="Kurs haqida...">${course?.description || ''}</textarea>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div class="form-group">
          <label>Fan</label>
          <div class="input-wrap"><span class="input-icon">📋</span>
            <input id="cSubject" placeholder="Matematika..." value="${course?.subject || ''}" />
          </div>
        </div>
        <div class="form-group">
          <label>Sinf</label>
          <div class="input-wrap"><span class="input-icon">🎓</span>
            <input id="cGrade" placeholder="10" value="${course?.grade || ''}" />
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Davomiyligi</label>
        <div class="input-wrap"><span class="input-icon">⏱</span>
          <input id="cDuration" placeholder="3 oy" value="${course?.duration || ''}" />
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" onclick="closeAllModals()">Bekor</button>
        <button type="submit" class="btn-primary">💾 Saqlash</button>
      </div>
    </form>
  `);
}

async function saveCourse(e, id) {
  e.preventDefault();
  const body = {
    title: document.getElementById('cTitle').value,
    description: document.getElementById('cDesc').value,
    subject: document.getElementById('cSubject').value,
    grade: document.getElementById('cGrade').value,
    duration: document.getElementById('cDuration').value
  };
  try {
    if (id) await api('PUT', `/courses/${id}`, body);
    else await api('POST', '/courses', body);
    showToast(id ? 'Kurs yangilandi!' : 'Kurs yaratildi! 🎉', 'success');
    closeAllModals();
    loadCourses();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deleteCourse(id) {
  if (!confirm('Kursni o\'chirishni tasdiqlaysizmi?')) return;
  try {
    await api('DELETE', `/courses/${id}`);
    showToast('Kurs o\'chirildi', 'info');
    loadCourses();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openEnrollModal(courseId) {
  const course = coursesData.find(c => c.id === courseId);
  openModal('➕ O\'quvchi qo\'shish', `
    <form onsubmit="enrollStudent(event, '${courseId}')">
      <div class="form-group">
        <label>O'quvchi ID (yoki username)</label>
        <div class="input-wrap"><span class="input-icon">🎓</span>
          <input id="enrollStudentId" placeholder="O'quvchi ID..." required />
        </div>
      </div>
      <p style="font-size:13px;color:var(--text-muted);margin-bottom:16px">
        Kurs: <strong>${course?.title}</strong>
      </p>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" onclick="closeAllModals()">Bekor</button>
        <button type="submit" class="btn-primary">➕ Qo'shish</button>
      </div>
    </form>
  `);
}

async function enrollStudent(e, courseId) {
  e.preventDefault();
  const studentId = document.getElementById('enrollStudentId').value.trim();
  try {
    await api('POST', `/courses/${courseId}/enroll`, { studentId });
    showToast('O\'quvchi kursga qo\'shildi!', 'success');
    closeAllModals();
    loadCourses();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

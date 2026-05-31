/* ============ LESSONS MODULE ============ */

let lessonsData = [];

async function loadLessons() {
  const container = document.getElementById('lessonsContainer');
  container.innerHTML = '<div class="loading-spinner">Yuklanmoqda... ⏳</div>';

  const courseId = document.getElementById('lessonCourseFilter').value;

  // Populate filter if empty
  if (!document.getElementById('lessonCourseFilter').options.length > 1 && allCourses.length) {
    populateCourseFilters();
  }

  try {
    const url = courseId ? `/lessons?courseId=${courseId}` : '/lessons';
    lessonsData = await api('GET', url);
    renderLessons(lessonsData);
  } catch {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📖</div><p>Darslar yuklanmadi</p></div>';
  }
}

function renderLessons(lessons) {
  const container = document.getElementById('lessonsContainer');
  if (!lessons.length) {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📖</div><p>Darslar topilmadi</p></div>';
    return;
  }

  // Group by course
  const grouped = {};
  lessons.forEach(l => {
    if (!grouped[l.courseId]) grouped[l.courseId] = [];
    grouped[l.courseId].push(l);
  });

  container.innerHTML = Object.entries(grouped).map(([courseId, courseLessons]) => {
    const course = allCourses.find(c => c.id === courseId);
    const sorted = [...courseLessons].sort((a, b) => a.order - b.order);
    const canEdit = currentUser.role === 'admin' ||
      (currentUser.role === 'teacher' && course?.teacherId === currentUser.id);

    return `
      <div style="margin-bottom:24px">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px">
          <span style="font-size:20px">${getCourseEmoji(course?.subject)}</span>
          <h3 style="font-size:16px;font-weight:700">${course?.title || 'Kurs'}</h3>
          <span style="font-size:13px;color:var(--text-muted)">(${sorted.length} dars)</span>
        </div>
        <div class="lessons-list">
          ${sorted.map((l, i) => {
            const isCompleted = l.completedBy?.includes(currentUser.id);
            return `
              <div class="lesson-item" onclick="viewLesson('${l.id}')">
                <div class="lesson-num ${isCompleted ? 'completed' : ''}">${isCompleted ? '✓' : l.order || i + 1}</div>
                <div class="lesson-info">
                  <div class="lesson-title">${l.title}</div>
                  <div class="lesson-desc">${l.description || ''}</div>
                </div>
                <div class="lesson-meta">
                  <span class="lesson-duration">⏱ ${l.duration || '—'}</span>
                  ${isCompleted ? '<span class="completed-badge">✅ Tugallangan</span>' : ''}
                  ${canEdit ? `
                    <div onclick="event.stopPropagation()" style="display:flex;gap:6px">
                      <button class="btn-secondary btn-sm" onclick="openLessonModal('${l.id}')">✏️</button>
                      <button class="btn-danger btn-sm" onclick="deleteLesson('${l.id}')">🗑️</button>
                    </div>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }).join('');
}

function viewLesson(id) {
  const lesson = lessonsData.find(l => l.id === id);
  if (!lesson) return;
  const isCompleted = lesson.completedBy?.includes(currentUser.id);
  const isStudent = currentUser.role === 'student';

  openModal(`📖 ${lesson.title}`, `
    <div>
      <div style="display:flex;gap:12px;margin-bottom:16px;flex-wrap:wrap">
        <span class="course-tag">⏱ ${lesson.duration || '—'}</span>
        <span class="course-tag">📋 ${lesson.order || 1}-dars</span>
        ${isCompleted ? '<span class="completed-badge">✅ Tugallangan</span>' : ''}
      </div>
      <p style="color:var(--text-secondary);line-height:1.8;white-space:pre-line;margin-bottom:20px">${lesson.content || lesson.description || 'Kontent mavjud emas'}</p>
      ${isStudent && !isCompleted ? `
        <button class="btn-success btn-full" onclick="completeLesson('${id}')">
          ✅ Darsni tugatdim
        </button>
      ` : ''}
      ${isCompleted ? '<p style="text-align:center;color:var(--accent3);font-weight:600">🎉 Bu darsni tugatdingiz!</p>' : ''}
    </div>
  `);
}

async function completeLesson(id) {
  try {
    await api('POST', `/lessons/${id}/complete`);
    showToast('Dars tugallandi! 🎉', 'success');
    closeAllModals();
    loadLessons();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openLessonModal(id = null) {
  const lesson = id ? lessonsData.find(l => l.id === id) : null;

  const courseOpts = allCourses.map(c =>
    `<option value="${c.id}" ${lesson?.courseId === c.id ? 'selected' : ''}>${c.title}</option>`
  ).join('');

  openModal(lesson ? '✏️ Darsni tahrirlash' : '➕ Yangi dars', `
    <form onsubmit="saveLesson(event, ${id ? `'${id}'` : 'null'})">
      <div class="form-group">
        <label>Kurs *</label>
        <div class="input-wrap"><span class="input-icon">📚</span>
          <select id="lCourse" required><option value="">Kurs tanlang</option>${courseOpts}</select>
        </div>
      </div>
      <div class="form-group">
        <label>Dars nomi *</label>
        <div class="input-wrap"><span class="input-icon">📖</span>
          <input id="lTitle" placeholder="Dars nomini kiriting" value="${lesson?.title || ''}" required />
        </div>
      </div>
      <div class="form-group">
        <label>Qisqa tavsif</label>
        <div class="input-wrap"><span class="input-icon">📋</span>
          <input id="lDesc" placeholder="Dars haqida qisqacha..." value="${lesson?.description || ''}" />
        </div>
      </div>
      <div class="form-group">
        <label>Kontent (dars matni)</label>
        <textarea id="lContent" placeholder="Dars matni, tushuntirish...">${lesson?.content || ''}</textarea>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div class="form-group">
          <label>Davomiyligi</label>
          <div class="input-wrap"><span class="input-icon">⏱</span>
            <input id="lDuration" placeholder="45 daqiqa" value="${lesson?.duration || ''}" />
          </div>
        </div>
        <div class="form-group">
          <label>Tartib raqami</label>
          <div class="input-wrap"><span class="input-icon">#</span>
            <input id="lOrder" type="number" placeholder="1" value="${lesson?.order || ''}" min="1" />
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" onclick="closeAllModals()">Bekor</button>
        <button type="submit" class="btn-primary">💾 Saqlash</button>
      </div>
    </form>
  `);
}

async function saveLesson(e, id) {
  e.preventDefault();
  const body = {
    courseId: document.getElementById('lCourse').value,
    title: document.getElementById('lTitle').value,
    description: document.getElementById('lDesc').value,
    content: document.getElementById('lContent').value,
    duration: document.getElementById('lDuration').value,
    order: parseInt(document.getElementById('lOrder').value) || 1
  };
  try {
    if (id) await api('PUT', `/lessons/${id}`, body);
    else await api('POST', '/lessons', body);
    showToast(id ? 'Dars yangilandi!' : 'Dars yaratildi! 🎉', 'success');
    closeAllModals();
    loadLessons();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deleteLesson(id) {
  if (!confirm('Darsni o\'chirishni tasdiqlaysizmi?')) return;
  try {
    await api('DELETE', `/lessons/${id}`);
    showToast('Dars o\'chirildi', 'info');
    loadLessons();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

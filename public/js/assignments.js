/* ============ ASSIGNMENTS MODULE ============ */

let assignmentsData = [];

async function loadAssignments() {
  const container = document.getElementById('assignmentsContainer');
  container.innerHTML = '<div class="loading-spinner">Yuklanmoqda... ⏳</div>';

  const courseId = document.getElementById('assignCourseFilter').value;
  try {
    const url = courseId ? `/assignments?courseId=${courseId}` : '/assignments';
    assignmentsData = await api('GET', url);
    renderAssignments(assignmentsData);
  } catch {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📝</div><p>Topshiriqlar yuklanmadi</p></div>';
  }
}

function renderAssignments(assignments) {
  const container = document.getElementById('assignmentsContainer');
  if (!assignments.length) {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📝</div><p>Topshiriqlar topilmadi</p></div>';
    return;
  }

  container.innerHTML = `<div class="assignments-list">${assignments.map(a => {
    const due = new Date(a.dueDate);
    const isOverdue = due < new Date();
    const mySubmission = a.submissions?.find(s => s.studentId === currentUser.id);
    const canEdit = ['teacher', 'admin'].includes(currentUser.role);
    const totalSubmissions = a.submissions?.length || 0;

    let statusBadge = '';
    if (mySubmission) {
      if (mySubmission.status === 'graded') statusBadge = `<span class="badge badge-graded">✅ Baholandi: ${mySubmission.score}/${a.maxScore}</span>`;
      else statusBadge = '<span class="badge badge-submitted">📤 Topshirildi</span>';
    } else if (isOverdue && currentUser.role === 'student') {
      statusBadge = '<span class="badge badge-overdue">⚠️ Muddat o\'tdi</span>';
    } else {
      statusBadge = '<span class="badge badge-pending">⏳ Kutilmoqda</span>';
    }

    return `
      <div class="assignment-card">
        <div class="assignment-header">
          <div>
            <div class="assignment-title">${a.title}</div>
            <div class="assignment-meta-row">
              <span>📅 ${formatDate(a.dueDate)}</span>
              <span>🏆 ${a.maxScore} ball</span>
              ${canEdit ? `<span>📤 ${totalSubmissions} topshirilgan</span>` : ''}
            </div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px">
            ${statusBadge}
            ${canEdit ? `
              <div style="display:flex;gap:6px">
                <button class="btn-secondary btn-sm" onclick="openAssignModal('${a.id}')">✏️</button>
                <button class="btn-danger btn-sm" onclick="deleteAssignment('${a.id}')">🗑️</button>
              </div>
            ` : ''}
          </div>
        </div>
        <div class="assignment-body">
          <div class="assignment-content">${a.content || 'Topshiriq matni yo\'q'}</div>
          ${currentUser.role === 'student' ? renderStudentActions(a, mySubmission) : ''}
          ${canEdit && totalSubmissions > 0 ? renderSubmissionsList(a) : ''}
        </div>
      </div>
    `;
  }).join('')}</div>`;
}

function renderStudentActions(assignment, mySubmission) {
  if (mySubmission) {
    return `
      <div style="background:var(--bg-glass);border:1px solid var(--border);border-radius:12px;padding:16px">
        <p style="font-size:13px;color:var(--text-muted);margin-bottom:6px">MENING JAVOBIM:</p>
        <p style="font-size:14px;white-space:pre-line;margin-bottom:${mySubmission.feedback ? '12px' : '0'}">${mySubmission.answer}</p>
        ${mySubmission.feedback ? `
          <p style="font-size:13px;color:var(--text-muted);margin-bottom:4px">O'QITUVCHI IZOHI:</p>
          <p style="font-size:14px;color:var(--accent3)">${mySubmission.feedback}</p>
        ` : ''}
      </div>
    `;
  }
  return `
    <form onsubmit="submitAssignment(event, '${assignment.id}')">
      <div class="form-group" style="margin-bottom:12px">
        <label>Javobingiz</label>
        <textarea id="answer_${assignment.id}" placeholder="Javobingizni yozing..." required style="min-height:120px"></textarea>
      </div>
      <button type="submit" class="btn-primary">📤 Topshirish</button>
    </form>
  `;
}

function renderSubmissionsList(assignment) {
  return `
    <div style="margin-top:16px">
      <h4 style="font-size:14px;font-weight:700;margin-bottom:12px;color:var(--text-secondary)">
        📋 Topshirilgan ishlar (${assignment.submissions.length})
      </h4>
      ${assignment.submissions.map(s => `
        <div style="background:var(--bg-glass);border:1px solid var(--border);border-radius:10px;padding:14px;margin-bottom:8px">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;flex-wrap:wrap;gap:8px">
            <span style="font-weight:600">👤 ${s.studentName}</span>
            <span style="font-size:12px;color:var(--text-muted)">${formatDateTime(s.submittedAt)}</span>
            ${s.status === 'graded'
              ? `<span class="badge badge-graded">✅ ${s.score}/${assignment.maxScore}</span>`
              : `<button class="btn-primary btn-sm" onclick="openGradeModal('${assignment.id}','${s.studentId}',${assignment.maxScore})">✏️ Baholash</button>`
            }
          </div>
          <p style="font-size:13px;color:var(--text-secondary);white-space:pre-line">${s.answer}</p>
          ${s.feedback ? `<p style="font-size:13px;color:var(--accent3);margin-top:6px">💬 ${s.feedback}</p>` : ''}
        </div>
      `).join('')}
    </div>
  `;
}

async function submitAssignment(e, id) {
  e.preventDefault();
  const answer = document.getElementById(`answer_${id}`).value.trim();
  try {
    await api('POST', `/assignments/${id}/submit`, { answer });
    showToast('Topshiriq topshirildi! 📤', 'success');
    loadAssignments();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openGradeModal(assignmentId, studentId, maxScore) {
  openModal('✏️ Baholash', `
    <form onsubmit="gradeSubmission(event, '${assignmentId}', '${studentId}')">
      <div class="form-group">
        <label>Ball (0-${maxScore})</label>
        <div class="input-wrap"><span class="input-icon">🏆</span>
          <input id="gradeScore" type="number" min="0" max="${maxScore}" placeholder="0-${maxScore}" required />
        </div>
      </div>
      <div class="form-group">
        <label>Izoh (ixtiyoriy)</label>
        <textarea id="gradeFeedback" placeholder="O'quvchiga izoh..."></textarea>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" onclick="closeAllModals()">Bekor</button>
        <button type="submit" class="btn-primary">✅ Baholash</button>
      </div>
    </form>
  `);
}

async function gradeSubmission(e, assignmentId, studentId) {
  e.preventDefault();
  const score = parseInt(document.getElementById('gradeScore').value);
  const feedback = document.getElementById('gradeFeedback').value;
  try {
    await api('POST', `/assignments/${assignmentId}/grade/${studentId}`, { score, feedback });
    showToast('Baholandi! 🎉', 'success');
    closeAllModals();
    loadAssignments();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openAssignModal(id = null) {
  const assign = id ? assignmentsData.find(a => a.id === id) : null;
  const courseOpts = allCourses.map(c =>
    `<option value="${c.id}" ${assign?.courseId === c.id ? 'selected' : ''}>${c.title}</option>`
  ).join('');

  openModal(assign ? '✏️ Topshiriqni tahrirlash' : '➕ Yangi topshiriq', `
    <form onsubmit="saveAssignment(event, ${id ? `'${id}'` : 'null'})">
      <div class="form-group">
        <label>Kurs *</label>
        <div class="input-wrap"><span class="input-icon">📚</span>
          <select id="aCourse" required><option value="">Kurs tanlang</option>${courseOpts}</select>
        </div>
      </div>
      <div class="form-group">
        <label>Topshiriq nomi *</label>
        <div class="input-wrap"><span class="input-icon">📝</span>
          <input id="aTitle" placeholder="Topshiriq nomi" value="${assign?.title || ''}" required />
        </div>
      </div>
      <div class="form-group">
        <label>Topshiriq matni *</label>
        <textarea id="aContent" placeholder="Topshiriq mazmuni, savolar..." required>${assign?.content || ''}</textarea>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div class="form-group">
          <label>Topshirish muddati *</label>
          <div class="input-wrap"><span class="input-icon">📅</span>
            <input id="aDueDate" type="datetime-local" value="${assign?.dueDate ? new Date(assign.dueDate).toISOString().slice(0,16) : ''}" required />
          </div>
        </div>
        <div class="form-group">
          <label>Maksimal ball</label>
          <div class="input-wrap"><span class="input-icon">🏆</span>
            <input id="aMaxScore" type="number" placeholder="100" value="${assign?.maxScore || 100}" min="1" />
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

async function saveAssignment(e, id) {
  e.preventDefault();
  const body = {
    courseId: document.getElementById('aCourse').value,
    title: document.getElementById('aTitle').value,
    content: document.getElementById('aContent').value,
    dueDate: new Date(document.getElementById('aDueDate').value).toISOString(),
    maxScore: parseInt(document.getElementById('aMaxScore').value) || 100
  };
  try {
    if (id) await api('PUT', `/assignments/${id}`, body);
    else await api('POST', '/assignments', body);
    showToast(id ? 'Topshiriq yangilandi!' : 'Topshiriq yaratildi! 🎉', 'success');
    closeAllModals();
    loadAssignments();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deleteAssignment(id) {
  if (!confirm('Topshiriqni o\'chirishni tasdiqlaysizmi?')) return;
  try {
    await api('DELETE', `/assignments/${id}`);
    showToast('Topshiriq o\'chirildi', 'info');
    loadAssignments();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

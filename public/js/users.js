/* ============ USERS MODULE ============ */

let usersData = [];
let usersFilter = 'all';

async function loadUsers() {
  if (currentUser.role !== 'admin') {
    document.getElementById('usersContainer').innerHTML =
      '<div class="empty-state"><div class="empty-state-icon">🔒</div><p>Faqat adminlar ko\'ra oladi</p></div>';
    return;
  }
  const container = document.getElementById('usersContainer');
  container.innerHTML = '<div class="loading-spinner">Yuklanmoqda... ⏳</div>';
  try {
    usersData = await api('GET', '/users');
    renderUsers(usersData, usersFilter);
  } catch {
    container.innerHTML = '<div class="empty-state"><p>Foydalanuvchilar yuklanmadi</p></div>';
  }
}

function filterUsers(role, btn) {
  usersFilter = role;
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  const filtered = role === 'all' ? usersData : usersData.filter(u => u.role === role);
  renderUsers(filtered, role);
}

function renderUsers(users, filter) {
  const container = document.getElementById('usersContainer');
  if (!users.length) {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">👥</div><p>Topilmadi</p></div>';
    return;
  }

  container.innerHTML = `<div class="users-grid">${users.map(u => `
    <div class="user-card">
      <div class="user-card-top">
        <div class="user-card-avatar avatar-${u.role}">
          ${ u.role === 'admin' ? '👑' : u.role === 'teacher' ? '📚' : '🎓'}
        </div>
        <div class="user-card-info">
          <div class="user-card-name">${u.name}</div>
          <div class="user-card-username">@${u.username}</div>
          <div class="user-card-email" style="font-size:12px;color:var(--text-muted)">${u.email}</div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span class="role-tag role-${u.role}">${getRoleUz(u.role)}</span>
        ${u.grade ? `<span class="course-tag">🎓 ${u.grade}</span>` : ''}
        ${u.subject ? `<span class="course-tag">📋 ${u.subject}</span>` : ''}
        <span style="font-size:12px;padding:4px 10px;border-radius:20px;${u.isActive
          ? 'background:rgba(67,233,123,0.1);color:var(--accent3);border:1px solid rgba(67,233,123,0.3)'
          : 'background:rgba(255,101,132,0.1);color:#ff8099;border:1px solid rgba(255,101,132,0.3)'}">
          ${u.isActive ? '✅ Faol' : '❌ Bloklangan'}
        </span>
      </div>
      <div class="user-card-footer">
        <span style="font-size:12px;color:var(--text-muted)">${formatDate(u.createdAt)}</span>
        <div style="display:flex;gap:6px">
          <button class="btn-secondary btn-sm" onclick="openUserModal('${u.id}')">✏️</button>
          <button class="${u.isActive ? 'btn-danger' : 'btn-success'} btn-sm" onclick="toggleUser('${u.id}')">
            ${u.isActive ? '🚫' : '✅'}
          </button>
          ${u.id !== currentUser.id ? `<button class="btn-danger btn-sm" onclick="deleteUser('${u.id}')">🗑️</button>` : ''}
        </div>
      </div>
    </div>
  `).join('')}</div>`;
}

function openUserModal(id = null) {
  const user = id ? usersData.find(u => u.id === id) : null;
  openModal(user ? '✏️ Foydalanuvchini tahrirlash' : '➕ Yangi foydalanuvchi', `
    <form onsubmit="saveUser(event, ${id ? `'${id}'` : 'null'})">
      <div class="form-grid">
        <div class="form-group">
          <label>To'liq ism *</label>
          <div class="input-wrap"><span class="input-icon">👤</span>
            <input id="uName" value="${user?.name || ''}" placeholder="Ism Familiya" required />
          </div>
        </div>
        <div class="form-group">
          <label>Username *</label>
          <div class="input-wrap"><span class="input-icon">@</span>
            <input id="uUsername" value="${user?.username || ''}" placeholder="username" required />
          </div>
        </div>
      </div>
      <div class="form-group">
        <label>Email *</label>
        <div class="input-wrap"><span class="input-icon">✉️</span>
          <input id="uEmail" type="email" value="${user?.email || ''}" placeholder="email@example.com" required />
        </div>
      </div>
      ${!id ? `
        <div class="form-group">
          <label>Parol *</label>
          <div class="input-wrap"><span class="input-icon">🔒</span>
            <input id="uPassword" type="password" placeholder="kamida 6 ta belgi" required />
          </div>
        </div>
      ` : ''}
      <div class="form-grid">
        <div class="form-group">
          <label>Rol</label>
          <div class="input-wrap"><span class="input-icon">🎭</span>
            <select id="uRole">
              <option value="student" ${user?.role === 'student' ? 'selected' : ''}>O'quvchi</option>
              <option value="teacher" ${user?.role === 'teacher' ? 'selected' : ''}>O'qituvchi</option>
              <option value="admin" ${user?.role === 'admin' ? 'selected' : ''}>Admin</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label>Sinf (o'quvchi uchun)</label>
          <div class="input-wrap"><span class="input-icon">🎓</span>
            <input id="uGrade" value="${user?.grade || ''}" placeholder="10-A" />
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

async function saveUser(e, id) {
  e.preventDefault();
  const body = {
    name: document.getElementById('uName').value,
    username: document.getElementById('uUsername').value,
    email: document.getElementById('uEmail').value,
    role: document.getElementById('uRole').value,
    grade: document.getElementById('uGrade').value || null,
  };
  if (!id) {
    body.password = document.getElementById('uPassword').value;
  }
  try {
    if (id) await api('PUT', `/users/${id}`, body);
    else await api('POST', '/auth/register', body);
    showToast(id ? 'Yangilandi!' : 'Yaratildi! 🎉', 'success');
    closeAllModals();
    loadUsers();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function toggleUser(id) {
  try {
    const result = await api('PATCH', `/users/${id}/toggle`);
    showToast(result.isActive ? 'Faollashtirildi ✅' : 'Bloklandi 🚫', 'info');
    loadUsers();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deleteUser(id) {
  if (!confirm('Foydalanuvchini o\'chirishni tasdiqlaysizmi?')) return;
  try {
    await api('DELETE', `/users/${id}`);
    showToast('O\'chirildi', 'info');
    loadUsers();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

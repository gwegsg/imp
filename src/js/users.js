// ════════════════════════════════════════════
//  ADMIN / USERS
// ════════════════════════════════════════════
function renderAdmin() {
  if (currentUser?.role !== 'admin') return;
  const users = load('users', []);
  const props = load('properties', []);
  const statusMap = {
    active: ['Активен', 'status-active'],
    pending: ['Ожидает', 'status-pending'],
    blocked: ['Заблокирован', 'status-blocked']
  };
  document.getElementById('usersBody').innerHTML = users.map(u => {
    const cnt = props.filter(p => p.userId === u.id).length;
    const [label, cls] = statusMap[u.status] || ['?', ''];
    return `<tr>
      <td><strong>${u.name}</strong></td>
      <td style="color:var(--text3)">${u.login}</td>
      <td>${u.phone || '—'}</td>
      <td style="text-align:center;font-weight:700;color:var(--accent)">${cnt}</td>
      <td><span class="status-badge ${cls}">${label}</span></td>
      <td>
        <div style="display:flex;gap:4px;justify-content:flex-end">
          ${u.status === 'pending' ? `<button class="btn-approve" style="padding:4px 10px;font-size:11px" onclick="setUserStatus('${u.id}','active')">Одобрить</button>` : ''}
          ${u.status === 'active' ? `<button class="btn-danger" style="padding:4px 10px;font-size:11px" onclick="setUserStatus('${u.id}','blocked')">Блок.</button>` : ''}
          ${u.status === 'blocked' ? `<button class="btn-approve" style="padding:4px 10px;font-size:11px" onclick="setUserStatus('${u.id}','active')">Разблок.</button>` : ''}
          <div class="card-action edit" onclick="openEditUser('${u.id}')" title="Редактировать">✎</div>
          ${u.id !== currentUser.id ? `<div class="card-action del" onclick="deleteUser('${u.id}')" title="Удалить">✕</div>` : ''}
        </div>
      </td>
    </tr>`;
  }).join('');
}

function openAddUser() {
  document.getElementById('userId').value = '';
  document.getElementById('userModalTitle').textContent = 'Новый агент';
  ['uName','uLogin','uPass','uPhone'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('uStatus').value = 'active';
  openModal('userModal');
}

function openEditUser(id) {
  const u = load('users', []).find(x => x.id === id);
  if (!u) return;
  document.getElementById('userId').value = u.id;
  document.getElementById('userModalTitle').textContent = 'Редактировать агента';
  document.getElementById('uName').value = u.name;
  document.getElementById('uLogin').value = u.login;
  document.getElementById('uPass').value = u.pass || '';
  document.getElementById('uPhone').value = u.phone || '';
  document.getElementById('uStatus').value = u.status;
  openModal('userModal');
}

async function saveUser() {
  const name = document.getElementById('uName').value.trim();
  const login = document.getElementById('uLogin').value.trim();
  const pass = document.getElementById('uPass').value;
  if (!name || !login || !pass) { toast('Заполните ФИО, логин и пароль', 'error'); return; }
  const editId = document.getElementById('userId').value; // строка
  const data = { name, login, pass, phone: document.getElementById('uPhone').value, status: document.getElementById('uStatus').value, role: 'agent' };
  try {
    if (editId) {
      await window.pb.collection('users').update(editId, data);
      toast('Пользователь обновлён', 'success');
    } else {
      data.email = login + '@pb.local';
      data.password = pass;
      data.passwordConfirm = pass;
      await window.pb.collection('users').create(data);
      toast('Пользователь добавлен', 'success');
    }
    closeModal('userModal');
    await window.loadAllFromPB();
    renderAdmin();
  } catch (e) {
    console.error('Ошибка сохранения пользователя:', e);
    toast('Ошибка сохранения', 'error');
  }
}

async function deleteUser(id) {
  if (!confirm('Удалить этого агента?')) return;
  try {
    await window.pb.collection('users').delete(id);
    toast('Агент удалён');
    await window.loadAllFromPB();
    renderAdmin();
  } catch (e) {
    console.error('Ошибка удаления пользователя:', e);
    toast('Ошибка удаления', 'error');
  }
}

async function setUserStatus(id, status) {
  try {
    await window.pb.collection('users').update(id, { status });
    toast('Статус обновлён', 'success');
    await window.loadAllFromPB();
    renderAdmin();
  } catch (e) {
    console.error('Ошибка обновления статуса:', e);
    toast('Ошибка обновления статуса', 'error');
  }
}

window.renderAdmin = renderAdmin;
window.openAddUser = openAddUser;
window.openEditUser = openEditUser;
window.saveUser = saveUser;
window.deleteUser = deleteUser;
window.setUserStatus = setUserStatus;
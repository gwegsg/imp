window.currentUser = null;

async function doLogin() {
  const loginVal = document.getElementById('li').value.trim();
  const passVal = document.getElementById('lp').value;
  const err = document.getElementById('loginErr');
  const inp = document.getElementById('lp');
  err.textContent = '';

  console.log('🔐 Начинаю PocketBase авторизацию:');
  console.log('   - Логин:', loginVal);
  console.log('   - Пароль:', passVal);

  try {
    // Пробуем авторизоваться в PocketBase напрямую по логину
    const authData = await window.pb.authWithPassword(loginVal, passVal);
    
    // Устанавливаем текущего пользователя из PocketBase
    window.currentUser = {
      id: authData.record.id,
      pbId: authData.record.id,
      name: authData.record.name,
      login: authData.record.login,
      email: authData.record.email,
      phone: authData.record.phone,
      role: authData.record.role,
      status: authData.record.status
    };
    
    console.log('✅ Успешная PocketBase авторизация:');
    console.log('   - ID пользователя:', authData.record.id);
    console.log('   - Имя:', authData.record.name);
    console.log('   - Роль:', authData.record.role);
    console.log('   - Статус:', authData.record.status);
    console.log('   - Token:', authData.token ? 'получен' : 'отсутствует');
    
    // Проверяем статус пользователя
    if (authData.record.status === 'pending') {
      err.textContent = 'Ваш аккаунт ожидает одобрения администратора';
      window.pb.logout();
      return;
    }
    if (authData.record.status === 'blocked') {
      err.textContent = 'Ваш аккаунт заблокирован';
      window.pb.logout();
      return;
    }
    
    // Успешный вход
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('app').style.display = 'flex';
    window.initUI();
    window.showView('map');
    
  } catch (e) {
    console.error('❌ Ошибка PocketBase авторизации:', e.message);
    console.error('📋 Полная ошибка:', e);
    
    // Показываем ошибку пользователю
    err.textContent = `Ошибка авторизации: ${e.message}. Проверьте логин и пароль.`;
    inp.classList.add('error');
    setTimeout(() => inp.classList.remove('error'), 600);
    return;
  }
}

function doLogout() {
  window.currentUser = null;
  window.pb.logout();
  document.getElementById('app').style.display = 'none';
  document.getElementById('loginScreen').style.display = 'flex';
  document.getElementById('li').value = '';
  document.getElementById('lp').value = '';
  if (window.ymapInst) {
    window.ymapInst.destroy();
    window.ymapInst = null;
  }
}

window.doLogin = doLogin;
window.doLogout = doLogout;
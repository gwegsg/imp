async function renderProfile() {
  console.log('🔍 Начинаю renderProfile');
  
  if (!currentUser) {
    console.log('❌ Нет текущего пользователя');
    return;
  }
  
  console.log('👤 Текущий пользователь:', currentUser);
  
  try {
    // Используем существующую функцию загрузки данных
    if (typeof window.loadAllFromPB === 'function') {
      console.log('📥 Загружаю данные из PocketBase...');
      await window.loadAllFromPB();
      console.log('✅ Данные из PocketBase загружены');
    } else {
      console.log('⚠️ Функция loadAllFromPB не найдена');
    }
    
    // Загружаем свойства из кэша после загрузки
    const props = load('properties', []);
    console.log('📊 Загружено свойств из кэша:', props.length);
    console.log('📋 Первые 3 свойства:', props.slice(0, 3));
    
    // Фильтруем объекты текущего пользователя
    const mine = props.filter(p => p.userId === currentUser.id);
    console.log('🎯 Объекты текущего пользователя:', mine.length);
    console.log('👤 userId для фильтрации:', currentUser.id);
    console.log('📋 Объекты пользователя:', mine);
    
    const today = new Date().toISOString().split('T')[0];
    const todayMine = mine.filter(p => p.date === today).length;
    const initials = currentUser.name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
    
    console.log('📈 Статистика:', { total: mine.length, today: todayMine });
    
    document.getElementById('profAvatar').textContent = initials;
    document.getElementById('topAvatar').textContent = initials;
    document.getElementById('profName').textContent = currentUser.name;
    document.getElementById('profRole').textContent = currentUser.role === 'admin' ? 'Администратор' : 'Агент · Батайск';
    document.getElementById('profCount').textContent = mine.length;
    document.getElementById('profToday').textContent = todayMine;
    
    if (mine.length > 0) {
      console.log('🎨 Отрисовываю карточки объектов...');
      const cards = mine.map(p => window.makeCard(p, true)).join('');
      console.log('✅ Карточки созданы');
      document.getElementById('myGrid').innerHTML = cards;
    } else {
      console.log('📭 Нет объектов для отображения');
      document.getElementById('myGrid').innerHTML = '<div class="empty-state"><div class="empty-icon">🏠</div><p>Вы ещё не добавили ни одного объекта</p></div>';
    }
  } catch (error) {
    console.error('❌ Ошибка загрузки объектов для профиля:', error);
    // Если ошибка, пробуем загрузить из кэша
    const props = load('properties', []);
    const mine = props.filter(p => p.userId === currentUser.id);
    console.log('🔄 Fallback: объектов из кэша:', mine.length);
    
    const initials = currentUser.name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
    
    document.getElementById('profAvatar').textContent = initials;
    document.getElementById('topAvatar').textContent = initials;
    document.getElementById('profName').textContent = currentUser.name;
    document.getElementById('profRole').textContent = currentUser.role === 'admin' ? 'Администратор' : 'Агент · Батайск';
    document.getElementById('profCount').textContent = mine.length;
    document.getElementById('profToday').textContent = '0';
    document.getElementById('myGrid').innerHTML = mine.length
      ? mine.map(p => window.makeCard(p, true)).join('')
      : '<div class="empty-state"><div class="empty-icon">🏠</div><p>Ошибка загрузки объектов</p></div>';
  }
}

window.renderProfile = renderProfile;
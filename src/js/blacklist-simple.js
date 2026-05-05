// Простая версия функций черного списка для тестирования

function openAddBlacklist() {
  console.log('🧪 openAddBlacklist вызвана');
  
  // Очищаем форму
  document.getElementById('blacklistName').value = '';
  document.getElementById('blacklistPhone').value = '';
  document.getElementById('blacklistEmail').value = '';
  document.getElementById('blacklistReason').value = '';
  document.getElementById('blacklistNotes').value = '';
  
  // Открываем модальное окно используя существующую систему
  window.openModal('blacklistAddModal');
}

async function saveBlacklistHero() {
  console.log('🧪 saveBlacklistHero вызвана');
  
  const name = document.getElementById('blacklistName')?.value.trim() || '';
  const phone = document.getElementById('blacklistPhone')?.value.trim() || '';
  const email = document.getElementById('blacklistEmail')?.value.trim() || '';
  const reason = document.getElementById('blacklistReason')?.value.trim() || '';
  const notes = document.getElementById('blacklistNotes')?.value.trim() || '';
  
  if (!name) {
    if (window.toast) {
      window.toast('Имя клиента обязательно');
    } else {
      alert('Имя клиента обязательно');
    }
    return;
  }
  
  if (!reason) {
    if (window.toast) {
      window.toast('Причина добавления обязательна');
    } else {
      alert('Причина добавления обязательна');
    }
    return;
  }
  
  try {
    const record = {
      name,
      phone,
      email,
      reason,
      notes,
      date: new Date().toISOString()
    };
    
    console.log('🧪 Отправка записи:', record);
    
    const createdRecord = await window.pb.collection('blacklist').create(record);
    console.log('🧪 Запись создана:', createdRecord);
    
    // Обновляем глобальный массив blacklist
    if (!window.blacklist) {
      window.blacklist = [];
    }
    window.blacklist.push(createdRecord);
    
    // Закрываем модальное окно
    window.closeModal('blacklistAddModal');
    
    // Обновляем отображение
    await refreshBlacklist();
    
    if (window.toast) {
      window.toast('Клиент добавлен в черный список');
    } else {
      alert('Клиент добавлен в черный список');
    }
    
  } catch (error) {
    console.error('🧪 Ошибка добавления:', error);
    const errorMsg = 'Ошибка добавления: ' + error.message;
    if (window.toast) {
      window.toast(errorMsg);
    } else {
      alert(errorMsg);
    }
  }
}

// Функция просмотра деталей клиента
async function viewBlacklist(id) {
  console.log('🧪 viewBlacklist вызвана с ID:', id);
  
  try {
    // Загружаем актуальные данные из PocketBase
    const records = await window.pb.collection('blacklist').getFullList();
    console.log('🧪 Загружено записей:', records.length);
    
    // Ищем клиента в загруженных данных
    const person = records.find(p => p.id === id);
    if (!person) {
      console.error('🧪 Клиент не найден с ID:', id);
      console.log('🧪 Доступные ID:', records.map(p => p.id));
      if (window.toast) {
        window.toast('Клиент не найден');
      } else {
        alert('Клиент не найден');
      }
      return;
    }
    
    console.log('🧪 Найден клиент:', person);
    
    // Заполняем контент модального окна
    const content = document.getElementById('blacklistViewContent');
    
    if (content) {
      content.innerHTML = `
        <div class="form-group">
          <label>👤 Имя</label>
          <div style="padding: 10px; background: var(--surface2); border-radius: var(--radius);">${person.name || 'Без имени'}</div>
        </div>
        ${person.phone ? `
        <div class="form-group">
          <label>📱 Телефон</label>
          <div style="padding: 10px; background: var(--surface2); border-radius: var(--radius);">${person.phone}</div>
        </div>
        ` : ''}
        ${person.email ? `
        <div class="form-group">
          <label>📧 Email</label>
          <div style="padding: 10px; background: var(--surface2); border-radius: var(--radius);">${person.email}</div>
        </div>
        ` : ''}
        <div class="form-group">
          <label>🚫 Причина</label>
          <div style="padding: 10px; background: var(--red-bg); border-radius: var(--radius); border-left: 3px solid var(--red); color: var(--red);">${person.reason}</div>
        </div>
        ${person.notes ? `
        <div class="form-group">
          <label>📝 Примечания</label>
          <div style="padding: 10px; background: var(--surface2); border-radius: var(--radius);">${person.notes}</div>
        </div>
        ` : ''}
        <div class="form-group">
          <label>📅 Дата добавления</label>
          <div style="padding: 10px; background: var(--surface2); border-radius: var(--radius);">${new Date(person.date).toLocaleDateString('ru-RU')}</div>
        </div>
      `;
    }
    
    // Настраиваем кнопку удаления
    const deleteBtn = document.getElementById('blacklistViewDeleteBtn');
    if (DeleteBtn) {
      DeleteBtn.onclick = () => {
        removeFromBlacklist(person.id);
        window.closeModal('blacklistViewModal');
      };
    }
    
    // Открываем модальное окно
    window.openModal('blacklistViewModal');
    
  } catch (error) {
    console.error('🧪 Ошибка загрузки данных:', error);
    if (window.toast) {
      window.toast('Ошибка загрузки данных: ' + error.message);
    } else {
      alert('Ошибка загрузки данных: ' + error.message);
    }
  }
}

// Функция удаления из черного списка
async function removeFromBlacklist(id) {
  console.log('🧪 removeFromBlacklist вызвана с ID:', id);
  
  try {
    // Загружаем актуальные данные из PocketBase
    const records = await window.pb.collection('blacklist').getFullList();
    console.log('🧪 Загружено записей для удаления:', records.length);
    
    // Ищем клиента в загруженных данных
    const person = records.find(p => p.id === id);
    if (!person) {
      console.error('🧪 Клиент не найден с ID:', id);
      console.log('🧪 Доступные ID:', records.map(p => p.id));
      if (window.toast) {
        window.toast('Клиент не найден');
      } else {
        alert('Клиент не найден');
      }
      return;
    }
    
    console.log('🧪 Найден клиент для удаления:', person);
    
    if (confirm(`Удалить "${person.name}" из черного списка?`)) {
      try {
        await window.pb.collection('blacklist').delete(id);
        console.log('🧪 Запись удалена из PocketBase');
        
        // Обновляем отображение
        await refreshBlacklist();
        
        if (window.toast) {
          window.toast('Клиент удален из черного списка');
        } else {
          alert('Клиент удален из черного списка');
        }
        
      } catch (error) {
        console.error('🧪 Ошибка удаления:', error);
        const errorMsg = 'Ошибка удаления: ' + error.message;
        if (window.toast) {
          window.toast(errorMsg);
        } else {
          alert(errorMsg);
        }
      }
    }
    
  } catch (error) {
    console.error('🧪 Ошибка загрузки данных для удаления:', error);
    if (window.toast) {
      window.toast('Ошибка загрузки данных: ' + error.message);
    } else {
      alert('Ошибка загрузки данных: ' + error.message);
    }
  }
}

// Функция фильтрации черного списка
async function filterBlacklist() {
  const searchTerm = document.getElementById('blacklistSearch')?.value.toLowerCase().trim() || '';
  const filterCount = document.getElementById('blacklistFilterCount');
  const grid = document.getElementById('blacklistGrid');
  
  if (!grid) return;
  
  try {
    // Загружаем актуальные данные из PocketBase
    const records = await window.pb.collection('blacklist').getFullList();
    console.log('🧪 Загружено записей для фильтрации:', records.length);
    
    // Фильтруем записи
    const filteredRecords = records.filter(person => {
      if (!searchTerm) return true;
      
      const nameMatch = person.name?.toLowerCase().includes(searchTerm);
      const phoneMatch = person.phone?.toLowerCase().includes(searchTerm);
      const emailMatch = person.email?.toLowerCase().includes(searchTerm);
      const reasonMatch = person.reason?.toLowerCase().includes(searchTerm);
      
      return nameMatch || phoneMatch || emailMatch || reasonMatch;
    });
    
    console.log('🧪 Отфильтровано записей:', filteredRecords.length);
    
    // Обновляем счетчик
    if (filterCount) {
      filterCount.textContent = `Найдено: ${filteredRecords.length}`;
    }
    
    // Отображаем отфильтрованные записи
    if (filteredRecords.length === 0) {
      grid.innerHTML = `
        <div class="blacklist-empty">
          <div class="blacklist-empty-icon">🔍</div>
          <div class="blacklist-empty-title">Ничего не найдено</div>
          <div class="blacklist-empty-text">Попробуйте изменить поисковый запрос</div>
        </div>
      `;
    } else {
      grid.innerHTML = filteredRecords.map(person => `
        <div class="blacklist-card">
          <div class="blacklist-header">
            <div class="blacklist-name">${person.name || 'Без имени'}</div>
            ${person.phone ? `
            <div class="blacklist-phone">
              📱 ${person.phone}
            </div>
            ` : ''}
            ${person.email ? `
            <div class="blacklist-phone">
              📧 ${person.email}
            </div>
            ` : ''}
          </div>
          <div class="blacklist-reason">${person.reason}</div>
          <div class="blacklist-actions">
            <button class="blacklist-action" onclick="viewBlacklist('${person.id}')">Подробнее</button>
            <button class="blacklist-action danger" onclick="removeFromBlacklist('${person.id}')">Удалить</button>
          </div>
        </div>
      `).join('');
    }
    
  } catch (error) {
    console.error('🧪 Ошибка фильтрации:', error);
    if (window.toast) {
      window.toast('Ошибка фильтрации: ' + error.message);
    }
  }
}

// Функция для обновления отображения черного списка (вызывается после добавления/удаления)
async function refreshBlacklist() {
  const filterCount = document.getElementById('blacklistFilterCount');
  const grid = document.getElementById('blacklistGrid');
  
  if (!grid) return;
  
  try {
    // Загружаем актуальные данные
    const records = await window.pb.collection('blacklist').getFullList();
    
    // Обновляем глобальный массив
    window.blacklist = records;
    
    // Обновляем счетчик
    if (filterCount) {
      filterCount.textContent = `Всего: ${records.length}`;
    }
    
    // Вызываем фильтрацию для обновления отображения
    await filterBlacklist();
    
    // Обновляем счетчики в навигации
    if (window.updateBlacklistCount) {
      window.updateBlacklistCount();
    }
    
  } catch (error) {
    console.error('🧪 Ошибка обновления черного списка:', error);
  }
}

// Делаем функции доступными глобально
window.openAddBlacklist = openAddBlacklist;
window.saveBlacklistHero = saveBlacklistHero;
window.viewBlacklist = viewBlacklist;
window.removeFromBlacklist = removeFromBlacklist;
window.filterBlacklist = filterBlacklist;
window.refreshBlacklist = refreshBlacklist;

console.log('🧪 Простой модуль черного списка загружен');

// Управление клиентами и черным списком через PocketBase

let clients = [];
let blacklist = [];
let filteredClients = [];
let currentClient = null;
let clientInteractions = [];

// Функция форматирования телефона в формат +7 XXX XXX XX XX
function formatPhoneNumber(phone) {
  if (!phone) return 'Нет телефона';
  
  // Убираем все нецифровые символы
  const cleanPhone = phone.replace(/\D/g, '');
  
  // Форматируем в формат +7 XXX XXX XX XX
  if (cleanPhone.length === 11 && cleanPhone.startsWith('7')) {
    return `+7 ${cleanPhone.substring(1, 4)} ${cleanPhone.substring(4, 7)} ${cleanPhone.substring(7, 9)} ${cleanPhone.substring(9, 11)}`;
  } else if (cleanPhone.length === 10) {
    return `+7 ${cleanPhone.substring(0, 3)} ${cleanPhone.substring(3, 6)} ${cleanPhone.substring(6, 8)} ${cleanPhone.substring(8, 10)}`;
  } else if (cleanPhone.length === 9) {
    return `8 ${cleanPhone.substring(0, 3)} ${cleanPhone.substring(3, 6)} ${cleanPhone.substring(6, 8)} ${cleanPhone.substring(8, 10)}`;
  }
  
  return phone; // Возвращаем оригинал, если не удалось отформатировать
}

// Инициализация данных
async function initClientsData() {
  try {
    // Загружаем клиентов из PocketBase
    clients = await window.pb.collection('clients').getFullList();
    // Сохраняем клиентов в localStorage
    save('clients', clients);
    
    // Загружаем черный список из PocketBase
    blacklist = await window.pb.collection('blacklist').getFullList();
    // Сохраняем черный список в localStorage
    save('blacklist', blacklist);
    
    // Инициализируем отфильтрованный список
    filteredClients = [...clients];
    
    updateClientsCount();
    updateBlacklistCount();
    updateClientsStats();
    setupClientFilters();
  } catch (error) {
    console.error('Ошибка загрузки данных:', error);
    window.toast('Ошибка загрузки данных клиентов');
    clients = [];
    blacklist = [];
    filteredClients = [];
  }
}

// Обновление счетчиков
function updateClientsCount() {
  document.getElementById('badgeClients').textContent = clients.length;
}

function updateBlacklistCount() {
  document.getElementById('badgeBlacklist').textContent = blacklist.length;
}

// Обновление статистики клиентов (старая функция для совместимости)
function updateClientsStats() {
  // Вызываем новую функцию с безопасной обработкой
  updateClientStats();
}

// Настройка фильтров владельцев
function setupOwnerFilters() {
  const searchInput = document.getElementById('ownerSearch');
  const typeFilter = document.getElementById('ownerPropertyTypeFilter');
  const sortBy = document.getElementById('ownerSortBy');

  if (searchInput) {
    searchInput.addEventListener('input', () => filterOwners());
  }
  if (typeFilter) {
    typeFilter.addEventListener('change', () => filterOwners());
  }
  if (sortBy) {
    sortBy.addEventListener('change', () => filterOwners());
  }
}

// Настройка фильтров покупателей
function setupBuyerFilters() {
  const searchInput = document.getElementById('buyerSearch');
  const statusFilter = document.getElementById('buyerStatusFilter');
  const sortBy = document.getElementById('buyerSortBy');

  if (searchInput) {
    searchInput.addEventListener('input', () => filterBuyers());
  }
  if (statusFilter) {
    statusFilter.addEventListener('change', () => filterBuyers());
  }
  if (sortBy) {
    sortBy.addEventListener('change', () => filterBuyers());
  }
}

// Настройка фильтров (старая функция для совместимости)
function setupClientFilters() {
  setupOwnerFilters();
  setupBuyerFilters();
}

// Фильтрация клиентов
function filterClients() {
  const searchTerm = document.getElementById('clientSearch')?.value.toLowerCase() || '';
  const statusFilter = document.getElementById('clientStatusFilter')?.value || '';
  const typeFilter = document.getElementById('clientTypeFilter')?.value || '';
  const sortBy = document.getElementById('sortBy')?.value || 'date';

  filteredClients = clients.filter(client => {
    // Поиск по имени, телефону, адресу
    const matchesSearch = !searchTerm || 
      client.name.toLowerCase().includes(searchTerm) ||
      client.phone.toLowerCase().includes(searchTerm) ||
      client.propertyAddress.toLowerCase().includes(searchTerm);

    // Фильтр по статусу
    const matchesStatus = !statusFilter || client.status === statusFilter;

    // Фильтр по типу объекта
    const matchesType = !typeFilter || client.propertyType === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  // Сортировка
  filteredClients.sort((a, b) => {
    switch (sortBy) {
      case 'name':
        return a.name.localeCompare(b.name);
      case 'property':
        return a.propertyAddress.localeCompare(b.propertyAddress);
      case 'price':
        return (b.price || 0) - (a.price || 0);
      case 'date':
      default:
        return new Date(b.date) - new Date(a.date);
    }
  });

  renderClientsTable();
  renderClientsGrid();
}

// Фильтрация владельцев
function filterOwners() {
  const searchTerm = document.getElementById('ownerSearch')?.value.toLowerCase() || '';
  const typeFilter = document.getElementById('ownerPropertyTypeFilter')?.value || '';
  const sortBy = document.getElementById('ownerSortBy')?.value || 'date';

  const { owners } = getClientsByType();
  
  let filteredOwners = owners.filter(owner => {
    // Поиск по имени, телефону, адресу объекта
    const matchesSearch = !searchTerm || 
      owner.name.toLowerCase().includes(searchTerm) ||
      owner.phone.toLowerCase().includes(searchTerm) ||
      (owner.propertyAddress && owner.propertyAddress.toLowerCase().includes(searchTerm));

    // Фильтр по типу объекта
    const matchesType = !typeFilter || owner.propertyType === typeFilter;

    return matchesSearch && matchesType;
  });

  // Сортировка
  filteredOwners.sort((a, b) => {
    switch (sortBy) {
      case 'name':
        return a.name.localeCompare(b.name);
      case 'property':
        return (a.propertyAddress || '').localeCompare(b.propertyAddress || '');
      case 'price':
        return (b.price || 0) - (a.price || 0);
      case 'date':
      default:
        return new Date(b.created || b.date) - new Date(a.created || a.date);
    }
  });

  renderOwnersTable(filteredOwners);
  renderOwnersGrid(filteredOwners);
}

// Фильтрация покупателей
function filterBuyers() {
  const searchTerm = document.getElementById('buyerSearch')?.value.toLowerCase() || '';
  const sortBy = document.getElementById('buyerSortBy')?.value || 'date';

  const { buyers } = getClientsByType();
  
  let filteredBuyers = buyers.filter(buyer => {
    // Поиск по имени, телефону, бюджету
    const matchesSearch = !searchTerm || 
      buyer.name.toLowerCase().includes(searchTerm) ||
      buyer.phone.toLowerCase().includes(searchTerm) ||
      (buyer.price && buyer.price.toString().includes(searchTerm));

    return matchesSearch;
  });

  // Сортировка
  filteredBuyers.sort((a, b) => {
    switch (sortBy) {
      case 'name':
        return a.name.localeCompare(b.name);
      case 'budget':
        return (b.price || 0) - (a.price || 0);
      case 'date':
      default:
        return new Date(b.created || b.date) - new Date(a.created || a.date);
    }
  });

  renderBuyersTable(filteredBuyers);
  renderBuyersGrid(filteredBuyers);
}

// Автоматическое извлечение уникальных клиентов из объектов недвижимости
async function extractClientsFromProperties() {
  try {
    console.log('🔍 Начинаю извлечение клиентов из объектов недвижимости...');
    
    // Получаем все объекты из PocketBase
    const properties = await window.pb.collection('properties').getFullList();
    console.log(`📊 Найдено ${properties.length} объектов недвижимости`);
    
    const newClients = [];
    let skippedCount = 0;
    
    for (const prop of properties) {
      // Проверяем наличие данных о владельце из правильных полей
      const ownerName = prop.owner; // Правильное поле для имени владельца
      const ownerPhone = prop.ownerPhone; // Правильное поле для телефона владельца
      
      if (ownerName || ownerPhone) {
        // Используем только минимальный набор полей чтобы избежать ошибки 400
        const clientData = {
          name: ownerName || 'Неизвестный клиент',
          phone: ownerPhone || '',
          date: prop.date || new Date().toISOString()
        };
        
        // Добавляем дополнительные поля только если они существуют и работают
        if (prop.id) {
          clientData.property = prop.id;
        }
        if (prop.price) {
          clientData.price = prop.price;
        }
        if (prop.street && prop.house) {
          clientData.propertyAddress = `${prop.street}, ${prop.house}`;
        }
        if (prop.type) {
          clientData.propertyType = prop.type;
        }
        
        console.log(`👤 Найден клиент: ${clientData.name}, телефон: ${clientData.phone}`);
        
        // Проверяем, что клиент еще не существует
        const existingClient = clients.find(c => 
          (c.phone === clientData.phone && c.phone !== '') || 
          (c.name === clientData.name && c.propertyAddress === clientData.propertyAddress)
        );
        
        if (!existingClient) {
          // Создаем клиента в PocketBase
          console.log('💾 Сохраняю клиента в PocketBase:', clientData);
          console.log('📋 JSON для отправки:', JSON.stringify(clientData, null, 2));
          
          const result = await window.pb.collection('clients').create(clientData);
          console.log('✅ Клиент успешно создан:', result.id);
          
          newClients.push(result);
        } else {
          // Обновляем существующего клиента с привязкой к объекту
          console.log('🔄 Клиент уже существует, обновляю с привязкой к объекту');
          console.log('📋 Существующий клиент:', existingClient);
          console.log('📋 Данные для обновления:', clientData);
          
          try {
            // Проверяем что у клиента еще нет привязанного объекта
            if (existingClient.property) {
              console.log('ℹ️ У клиента уже есть привязанный объект, пропускаю');
              skippedCount++;
            } else {
              // Добавляем только поля привязки к объекту если их нет
              const updateData = {};
              if (clientData.property) {
                updateData.property = clientData.property;
              }
              if (clientData.propertyAddress) {
                updateData.propertyAddress = clientData.propertyAddress;
              }
              if (clientData.price) {
                updateData.price = clientData.price;
              }
              if (clientData.propertyType) {
                updateData.propertyType = clientData.propertyType;
              }
            
            if (Object.keys(updateData).length > 0) {
                console.log('📋 Обновляю поля:', updateData);
                const updatedClient = await window.pb.collection('clients').update(existingClient.id, updateData);
                console.log('✅ Клиент успешно обновлен:', updatedClient.id);
                newClients.push(updatedClient);
              } else {
                console.log('ℹ️ Клиент уже имеет все необходимые поля, пропускаю');
                skippedCount++;
              }
            }
          } catch (updateError) {
            console.error('❌ Ошибка обновления клиента:', updateError);
            skippedCount++;
          }
        }
      } else {
        console.log('⚠️ У объекта нет данных о владельце:', prop.id);
        skippedCount++;
      }
    }
    
    console.log(`📈 Результат: добавлено ${newClients.length}, пропущено ${skippedCount}`);
    
    if (newClients.length > 0) {
      console.log(`✅ Успешно импортировано ${newClients.length} клиентов`);
      window.toast(`Импортировано ${newClients.length} клиентов из объектов недвижимости`);
      
      // Обновляем список клиентов
      await initClientsData();
      
      // Перезагружаем данные из PocketBase чтобы получить актуальные данные
      console.log('🔄 Обновляю данные из PocketBase...');
      await window.loadAllFromPB();
      
      // Обновляем отображение клиентов
      renderClients();
    } else {
      console.log('ℹ️ Нет новых клиентов для импорта');
      window.toast('Нет новых клиентов для импорта');
    }
  } catch (error) {
    console.error('❌ Ошибка извлечения клиентов:', error);
    window.toast('Ошибка извлечения клиентов');
  }
}

// Отображение таблицы клиентов (десктоп)
function renderClientsTable() {
  const tbody = document.getElementById('clientsTableBody');
  if (!tbody) return;
  
  if (filteredClients.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align: center; padding: 40px; color: var(--text3);">
          <div style="font-size: 24px; margin-bottom: 8px;">👥</div>
          <div style="font-size: 14px;">Нет клиентов</div>
          <div style="font-size: 12px; margin-top: 4px;">Клиенты будут автоматически добавляться из объектов недвижимости</div>
        </td>
      </tr>
    `;
    return;
  }
  
  tbody.innerHTML = filteredClients.map(client => `
    <tr>
      <td>
        <div class="client-name-cell">
          <div class="client-avatar-sm">${(client.name || 'Клиент').charAt(0).toUpperCase()}</div>
          <div class="client-name-info">
            <h4>${client.name || 'Без имени'}</h4>
            <p>ID: ${client.id ? client.id.slice(-8) : 'нет ID'}</p>
          </div>
        </div>
      </td>
      <td>
        <div class="client-contact-info">
          <div class="client-contact-item">
            <span class="client-contact-icon">📱</span>
            <span>${client.phone || 'нет телефона'}</span>
          </div>
          ${client.email ? `
          <div class="client-contact-item">
            <span class="client-contact-icon">📧</span>
            <span>${client.email}</span>
          </div>
          ` : ''}
        </div>
      </td>
      <td>
        <div class="property-info">
          ${client.property || client.propertyAddress ? `
            ${client.property ? `
              <a href="#view-${client.property}" class="property-link" onclick="window.viewPropertyFromClients('${client.property}'); return false;">
                <div class="property-address">${client.propertyAddress || 'Объект #' + client.property.slice(-8)}</div>
                ${client.propertyType ? `<div class="property-type">${window.typeLabel ? window.typeLabel(client.propertyType) : client.propertyType}</div>` : ''}
                <div class="property-view-hint">👁️ Посмотреть объект</div>
              </a>
            ` : `
              <div class="property-address">${client.propertyAddress || 'Нет адреса'}</div>
              ${client.propertyType ? `<div class="property-type">${window.typeLabel ? window.typeLabel(client.propertyType) : client.propertyType}</div>` : ''}
            `}
          ` : '<div class="no-property">Нет объекта</div>'}
        </div>
      </td>
      <td>
        <div class="price-display">${client.price ? new Intl.NumberFormat('ru-RU').format(client.price) + ' ₽' : '0 ₽'}</div>
      </td>
      <td>
        <span class="status-badge ${client.status || 'active'}">${client.status === 'active' ? 'Активный' : (client.status || 'Активный')}</span>
      </td>
      <td>
        <div class="date-display">${client.date ? new Date(client.date).toLocaleDateString('ru-RU') : new Date().toLocaleDateString('ru-RU')}</div>
      </td>
      <td>
        <div class="client-actions">
          <button class="client-action-btn" onclick="viewClient('${client.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                  <circle cx="12" cy="12" r="3"/>
                </svg>
              </button>
              <button class="client-action-btn" onclick="editClient('${client.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
              </button>
              <button class="client-action-btn danger" onclick="deleteClient('${client.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                </svg>
              </button>
        </div>
      </td>
    </tr>
  `).join('');
}

// Отображение карточек клиентов (мобильная версия)
function renderClientsGrid() {
  const grid = document.getElementById('clientsGrid');
  if (!grid) return;
  
  if (filteredClients.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--text3);">
        <div style="font-size: 48px; margin-bottom: 16px;">👥</div>
        <div style="font-size: 16px; margin-bottom: 8px;">Нет клиентов</div>
        <div style="font-size: 13px;">Клиенты будут автоматически добавляться из объектов недвижимости</div>
      </div>
    `;
    return;
  }
  
  grid.innerHTML = filteredClients.map(client => `
    <div class="client-card">
      <div class="client-header">
        <div class="client-avatar">${client.name.charAt(0).toUpperCase()}</div>
        <div class="client-info">
          <h3>${client.name}</h3>
          <p>${client.phone}</p>
        </div>
      </div>
      <div class="client-details">
        <div class="client-detail">
          <div class="client-detail-icon">📍</div>
          <span>${client.propertyAddress}</span>
        </div>
        <div class="client-detail">
          <div class="client-detail-icon">🏠</div>
          <span>${window.typeLabel(client.propertyType)}</span>
        </div>
        <div class="client-detail">
          <div class="client-detail-icon">💰</div>
          <span>${new Intl.NumberFormat('ru-RU').format(client.price || 0)} ₽</span>
        </div>
        ${client.email ? `
        <div class="client-detail">
          <div class="client-detail-icon">📧</div>
          <span>${client.email}</span>
        </div>
        ` : ''}
      </div>
      <div class="client-actions">
        <button class="client-action" onclick="viewClient('${client.id}')">Подробнее</button>
        <button class="client-action" onclick="editClient('${client.id}')">Редактировать</button>
        <button class="client-action danger" onclick="deleteClient('${client.id}')">Удалить</button>
      </div>
    </div>
  `).join('');
}

// Обновленная функция отображения клиентов
function renderClients() {
  renderClientsTable();
  renderClientsGrid();
}

// Отображение черного списка (простое и логичное)
function renderBlacklist() {
  const grid = document.getElementById('blacklistGrid');
  if (!grid) return;
  
  if (blacklist.length === 0) {
    grid.innerHTML = `
      <div class="blacklist-empty">
        <div class="blacklist-empty-icon">🚫</div>
        <div class="blacklist-empty-title">Черный список пуст</div>
        <div class="blacklist-empty-text">Добавляйте проблемных клиентов в черный список</div>
      </div>
    `;
    return;
  }
  
  grid.innerHTML = blacklist.map(person => `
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

// Получение уровня позора
function getShameLevel(days) {
  if (days < 7) return 'Новичок';
  if (days < 30) return 'Опытный';
  if (days < 90) return 'Мастер';
  if (days < 180) return 'Легенда';
  return 'Бессмертный герой';
}

// Склонение слова "день"
function getDayWord(days) {
  days = Math.abs(days);
  if (days % 10 === 1 && days % 100 !== 11) return 'день';
  if (days % 10 >= 2 && days % 10 <= 4 && (days % 100 < 10 || days % 100 >= 20)) return 'дня';
  return 'дней';
}

// Обновление статистики черного списка
function updateBlacklistStats() {
  const stats = document.getElementById('blacklistStats');
  if (!stats) return;
  
  const total = blacklist.length;
  const thisMonth = blacklist.filter(p => {
    const added = new Date(p.date);
    const now = new Date();
    return added.getMonth() === now.getMonth() && added.getFullYear() === now.getFullYear();
  }).length;
  
  const longestShame = blacklist.reduce((max, person) => {
    const days = Math.floor((Date.now() - new Date(person.date)) / (1000 * 60 * 60 * 24));
    return days > max ? days : max;
  }, 0);
  
  stats.innerHTML = `
    <div class="blacklist-stat">
      <div class="blacklist-stat-value">${total}</div>
      <div class="blacklist-stat-label">Героев всего</div>
    </div>
    <div class="blacklist-stat">
      <div class="blacklist-stat-value">${thisMonth}</div>
      <div class="blacklist-stat-label">За этот месяц</div>
    </div>
    <div class="blacklist-stat">
      <div class="blacklist-stat-value">${longestShame}</div>
      <div class="blacklist-stat-label">Рекорд позора</div>
    </div>
    <div class="blacklist-stat">
      <div class="blacklist-stat-value">${total > 0 ? '🔥' : '😇'}</div>
      <div class="blacklist-stat-label">Статус зала</div>
    </div>
  `;
}

// Функции управления модальным окном клиентов
async function openAddClientModal() {
  // Определяем активную вкладку
  const activeTab = document.querySelector('.client-tab.active');
  if (!activeTab) return;
  
  if (activeTab.id === 'tab-owners') {
    await openAddSeller();
  } else if (activeTab.id === 'tab-buyers') {
    await openAddBuyer();
  } else {
    // Если активная вкладка не определена, открываем общее окно
    currentClient = null;
    document.getElementById('clientId').value = '';
    document.getElementById('clientModalTitle').textContent = 'Новый клиент';
    document.getElementById('clientName').value = '';
    document.getElementById('clientPhone').value = '';
    document.getElementById('clientEmail').value = '';
    document.getElementById('clientNotes').value = '';
    
    // Сбрасываем тип клиента на продавца
    document.querySelector('input[name="clientType"][value="seller"]').checked = true;
    toggleClientType();
    
    // Очищаем поля продавца
    document.getElementById('clientProperty').value = '';
    document.getElementById('clientPropertyAddress').value = '';
    document.getElementById('clientPrice').value = '';
    document.getElementById('clientStatus').value = 'active';
    
    // Очищаем поля покупателя
    document.getElementById('buyerBudget').value = '';
    document.getElementById('buyerPropertyType').value = '';
    document.getElementById('buyerStatus').value = 'active';
    document.getElementById('buyerRequirements').value = '';
    
    loadPropertiesForClient();
    renderInteractions();
    
    // Показываем модальное окно
    document.getElementById('clientModal').style.display = 'flex';
  }
}

async function loadPropertiesForClient() {
  try {
    const properties = await window.pb.collection('properties').getFullList();
    const select = document.getElementById('clientProperty');
    select.innerHTML = '<option value="">Выберите объект недвижимости</option>';
    
    properties.forEach(prop => {
      const option = document.createElement('option');
      option.value = prop.id;
      option.textContent = `${prop.street}, ${prop.house} - ${window.typeLabel(prop.type)}`;
      option.dataset.address = `${prop.street}, ${prop.house}`;
      option.dataset.price = prop.price || 0;
      option.dataset.type = prop.type;
      select.appendChild(option);
    });
    
    // Добавляем обработчик изменения
    select.onchange = function() {
      const selected = this.options[this.selectedIndex];
      document.getElementById('clientPropertyAddress').value = selected.dataset.address || '';
      document.getElementById('clientPrice').value = selected.dataset.price || '';
    };
  } catch (error) {
    console.error('Ошибка загрузки объектов:', error);
  }
}

function closeClientModal() {
  closeModal('clientModal');
}

// Функция добавления продавца
async function openAddSeller() {
  currentClient = null;
  document.getElementById('clientId').value = '';
  document.getElementById('clientModalTitle').textContent = 'Новый продавец';
  
  // Устанавливаем тип клиента - продавец
  document.querySelector('input[name="clientType"][value="seller"]').checked = true;
  toggleClientType();
  
  // Очищаем поля продавца
  document.getElementById('clientProperty').value = '';
  document.getElementById('clientPropertyAddress').value = '';
  document.getElementById('clientPrice').value = '';
  document.getElementById('clientStatus').value = 'active';
  
  // Очищаем поля покупателя
  document.getElementById('buyerBudget').value = '';
  document.getElementById('buyerPropertyType').value = '';
  document.getElementById('buyerStatus').value = 'active';
  document.getElementById('buyerRequirements').value = '';
  
  loadPropertiesForClient();
  renderInteractions();
  
  // Показываем модальное окно
  openModal('clientModal');
}

// Функция добавления покупателя
async function openAddBuyer() {
  currentClient = null;
  document.getElementById('clientId').value = '';
  document.getElementById('clientModalTitle').textContent = 'Новый покупатель';
  
  // Устанавливаем тип клиента - покупатель
  document.querySelector('input[name="clientType"][value="buyer"]').checked = true;
  toggleClientType();
  
  // Очищаем поля продавца
  document.getElementById('clientProperty').value = '';
  document.getElementById('clientPropertyAddress').value = '';
  document.getElementById('clientPrice').value = '';
  document.getElementById('clientStatus').value = 'active';
  
  // Очищаем поля покупателя
  document.getElementById('buyerBudget').value = '';
  document.getElementById('buyerPropertyType').value = '';
  document.getElementById('buyerStatus').value = 'active';
  document.getElementById('buyerRequirements').value = '';
  
  loadPropertiesForClient();
  renderInteractions();
  
  // Показываем модальное окно
  openModal('clientModal');
}

async function openAddClient() {
  await openAddClientModal();
}

async function editClient(id) {
  try {
    currentClient = clients.find(c => c.id === id);
    if (!currentClient) return;
    
    document.getElementById('clientModalTitle').textContent = 'Редактирование клиента';
    document.getElementById('clientId').value = currentClient.id;
    document.getElementById('clientName').value = currentClient.name;
    document.getElementById('clientPhone').value = currentClient.phone;
    document.getElementById('clientEmail').value = currentClient.email || '';
    document.getElementById('clientNotes').value = currentClient.notes || '';
    
    // Определяем тип клиента
    const clientType = currentClient.clientType || (currentClient.property ? 'seller' : 'buyer');
    
    // Устанавливаем переключатель типа клиента
    document.querySelector(`input[name="clientType"][value="${clientType}"]`).checked = true;
    toggleClientType();
    
    if (clientType === 'seller') {
      // Поля для продавца
      await loadPropertiesForClient();
      
      if (currentClient.property) {
        document.getElementById('clientProperty').value = currentClient.property;
        document.getElementById('clientPropertyAddress').value = currentClient.propertyAddress || '';
        document.getElementById('clientPrice').value = currentClient.price || '';
      }
      document.getElementById('clientStatus').value = currentClient.status || 'active';
      
    } else {
      // Поля для покупателя
      document.getElementById('buyerBudget').value = currentClient.price || '';
      document.getElementById('buyerPropertyType').value = currentClient.propertyType || '';
      document.getElementById('buyerStatus').value = currentClient.status || 'active';
      document.getElementById('buyerRequirements').value = currentClient.notes ? currentClient.notes.replace(/^.*?Требования:\s*/, '') : '';
    }
    
    // Загружаем взаимодействия (если есть)
    clientInteractions = currentClient.interactions || [];
    renderInteractions();
    
    // Показываем модальное окно
    document.getElementById('clientModal').style.display = 'flex';
  } catch (error) {
    console.error('Ошибка загрузки клиента:', error);
    window.toast('Ошибка загрузки клиента');
  }
}

// Переключение типа клиента
function toggleClientType() {
  const clientType = document.querySelector('input[name="clientType"]:checked').value;
  const sellerFields = document.getElementById('sellerFields');
  const buyerFields = document.getElementById('buyerFields');
  
  if (clientType === 'seller') {
    sellerFields.style.display = 'block';
    buyerFields.style.display = 'none';
  } else {
    sellerFields.style.display = 'none';
    buyerFields.style.display = 'block';
  }
}

// Сохранение клиента
async function saveClient() {
  let clientData = null; // Объявляем переменную в начале функции
  
  try {
    console.log('💾 Начинаю сохранение клиента...');
    
    const clientId = document.getElementById('clientId').value;
    console.log('📝 ID клиента:', clientId || 'новый клиент');
    
    // Собираем общие данные
    const name = document.getElementById('clientName').value.trim();
    const phone = document.getElementById('clientPhone').value.trim();
    const email = document.getElementById('clientEmail').value.trim();
    const notes = document.getElementById('clientNotes').value.trim();
    
    // Получаем тип клиента
    const clientTypeElement = document.querySelector('input[name="clientType"]:checked');
    const clientType = clientTypeElement ? clientTypeElement.value : 'seller';
    
    console.log('📋 Тип клиента:', clientType);
    
    // Валидация обязательных полей
    if (!name || !phone) {
      console.error('❌ Валидация не пройдена: пустые обязательные поля');
      window.toast('Заполните обязательные поля: имя и телефон');
      return;
    }
    
    // Базовые данные для всех клиентов
    clientData = {
      name: name,
      phone: phone,
      date: currentClient?.date || new Date().toISOString()
    };
    
    // Добавляем общие поля
    if (email) clientData.email = email;
    if (notes) clientData.notes = notes;
    
    if (clientType === 'seller') {
      // Данные для продавца
      const property = document.getElementById('clientProperty').value;
      const propertyAddress = document.getElementById('clientPropertyAddress').value.trim();
      const priceStr = document.getElementById('clientPrice').value;
      const status = document.getElementById('clientStatus').value;
      
      // Валидация для продавца
      if (!property) {
        window.toast('Выберите объект недвижимости для продавца');
        return;
      }
      
      if (property) clientData.property = property;
      if (propertyAddress) clientData.propertyAddress = propertyAddress;
      if (priceStr) clientData.price = parseFloat(priceStr) || 0;
      // Поле status вызывает ошибку 400, не используем его при сохранении
      
    } else {
      // Данные для покупателя
      const budgetStr = document.getElementById('buyerBudget').value;
      const propertyType = document.getElementById('buyerPropertyType').value;
      const status = document.getElementById('buyerStatus').value;
      const requirements = document.getElementById('buyerRequirements').value.trim();
      
      if (budgetStr) clientData.price = parseFloat(budgetStr) || 0;
      if (propertyType) clientData.propertyType = propertyType;
      // Поле status вызывает ошибку 400 при обновлении, не сохраняем его
      if (requirements) clientData.notes = (clientData.notes || '') + '\n\nТребования: ' + requirements;
    }
    
    // Сохраняем тип клиента
    if (clientType && clientType !== 'seller') clientData.clientType = clientType;
    
    console.log('📋 Собранные данные:', { name, phone, clientType, ...clientData });
    
    console.log('💾 Данные для сохранения:', clientData);
    console.log('📋 JSON для отправки:', JSON.stringify(clientData, null, 2));
    
    let savedClient;
    if (clientId) {
      // Редактирование существующего клиента
      console.log('✏️ Редактирую существующего клиента...');
      savedClient = await window.pb.collection('clients').update(clientId, clientData);
      console.log('✅ Клиент успешно обновлен:', savedClient.id);
      window.toast('Клиент обновлен');
    } else {
      // Создание нового клиента
      console.log('➕ Создаю нового клиента...');
      savedClient = await window.pb.collection('clients').create(clientData);
      console.log('✅ Клиент успешно создан:', savedClient.id);
      window.toast('Клиент добавлен');
    }

    // Закрываем модальное окно
    closeClientModal();
    
    // Перезагружаем данные
    console.log('🔄 Перезагружаю данные клиентов...');
    await initClientsData();
    
    // Принудительно обновляем отображение
    console.log('🔄 Обновляю отображение клиентов...');
    renderClients();
    updateClientStats();
    
    // Если мы в режиме просмотра клиентов, обновляем текущую вкладку
    const activeTab = document.querySelector('.client-tab.active')?.id?.replace('tab-', '') || 'owners';
    console.log('🔄 Обновляю вкладку:', activeTab);
    renderClientsByType(activeTab);
    
  } catch (error) {
    console.error('❌ Ошибка сохранения клиента:', error);
    if (clientData) {
      console.error('📋 Данные клиента:', clientData);
      console.error('📋 JSON данные:', JSON.stringify(clientData, null, 2));
    }
    console.error('🔍 Детали ошибки:', error.message);
    console.error('🔍 Стек ошибки:', error.stack);
    
    // Показываем детальную ошибку
    if (error.message.includes('400')) {
      window.toast('Ошибка 400: Проверьте правильность заполнения полей');
    } else if (error.message.includes('403')) {
      window.toast('Ошибка 403: Нет прав доступа');
    } else {
      window.toast(`Ошибка сохранения: ${error.message}`);
    }
  }
}

// Управление взаимодействиями
function renderInteractions() {
  const container = document.getElementById('clientInteractions');
  if (!container) return;
  
  if (clientInteractions.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div style="font-size: 24px; margin-bottom: 8px;">📝</div>
        <div style="font-size: 13px; color: var(--text3);">Нет записей о взаимодействиях</div>
      </div>
    `;
    return;
  }
  
  container.innerHTML = clientInteractions.map(interaction => `
    <div class="interaction-item">
      <div class="interaction-header">
        <span class="interaction-type">${getInteractionTypeLabel(interaction.type)}</span>
        <span class="interaction-date">${new Date(interaction.date).toLocaleDateString('ru-RU')}</span>
      </div>
      <div class="interaction-comment">${interaction.comment}</div>
    </div>
  `).join('');
}

function getInteractionTypeLabel(type) {
  const labels = {
    call: 'Звонок',
    meeting: 'Встреча',
    email: 'Email',
    viewing: 'Просмотр',
    offer: 'Предложение'
  };
  return labels[type] || type;
}

function addInteraction() {
  const type = document.getElementById('interactionType').value;
  const date = document.getElementById('interactionDate').value;
  const comment = document.getElementById('interactionComment').value.trim();
  
  if (!date || !comment) {
    window.toast('Заполните дату и комментарий');
    return;
  }
  
  clientInteractions.push({
    type,
    date,
    comment,
    createdAt: new Date().toISOString()
  });
  
  // Очищаем форму
  document.getElementById('interactionComment').value = '';
  
  // Перерисовываем список
  renderInteractions();
  
  window.toast('Взаимодействие добавлено');
}

// Экспорт клиентов
function exportClients() {
  try {
    const csvContent = [
      ['Имя', 'Телефон', 'Email', 'Объект', 'Цена', 'Статус', 'Дата'].join(','),
      ...clients.map(client => [
        client.name,
        client.phone,
        client.email || '',
        client.propertyAddress,
        client.price || 0,
        client.status,
        new Date(client.date).toLocaleDateString('ru-RU')
      ].join(','))
    ].join('\n');
    
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `клиенты_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    window.toast('Клиенты экспортированы');
  } catch (error) {
    console.error('Ошибка экспорта:', error);
    window.toast('Ошибка экспорта клиентов');
  }
}

function viewClient(id) {
  const client = clients.find(c => c.id === id);
  if (client) {
    window.toast(`Просмотр клиента: ${client.name}`);
    // TODO: Создать модальное окно для просмотра
  }
}

async function deleteClient(id) {
  if (confirm('Удалить клиента?')) {
    try {
      await window.pb.collection('clients').delete(id);
      clients = clients.filter(c => c.id !== id);
      updateClientsCount();
      renderClients();
      window.toast('Клиент удален');
    } catch (error) {
      console.error('Ошибка удаления клиента:', error);
      window.toast('Ошибка удаления клиента');
    }
  }
}

// Функции управления черным списком (простые)
function openAddBlacklist() {
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `
    <div class="modal-content" style="max-width: 500px;">
      <div class="modal-header">
        <h3>Добавить в черный список</h3>
        <button class="modal-close" onclick="this.closest('.modal').remove()">×</button>
      </div>
      <div class="modal-body">
        <div class="form-group">
          <label>Имя клиента</label>
          <input type="text" id="blacklistName" placeholder="Введите имя клиента" style="width: 100%; padding: 8px; border: 1px solid var(--border); border-radius: var(--radius);">
        </div>
        <div class="form-group">
          <label>Телефон</label>
          <input type="tel" id="blacklistPhone" placeholder="+7 (999) 123-45-67" style="width: 100%; padding: 8px; border: 1px solid var(--border); border-radius: var(--radius);">
        </div>
        <div class="form-group">
          <label>Email</label>
          <input type="email" id="blacklistEmail" placeholder="email@example.com" style="width: 100%; padding: 8px; border: 1px solid var(--border); border-radius: var(--radius);">
        </div>
        <div class="form-group">
          <label>Причина</label>
          <textarea id="blacklistReason" placeholder="Опишите причину добавления в черный список" style="width: 100%; padding: 8px; border: 1px solid var(--border); border-radius: var(--radius); min-height: 80px;"></textarea>
        </div>
        <div class="form-group">
          <label>Примечания</label>
          <textarea id="blacklistNotes" placeholder="Дополнительная информация (необязательно)" style="width: 100%; padding: 8px; border: 1px solid var(--border); border-radius: var(--radius); min-height: 60px;"></textarea>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn-cancel" onclick="this.closest('.modal').remove()">Отмена</button>
        <button class="btn-save" onclick="saveBlacklistHero()">Добавить</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  modal.style.display = 'flex';
}

function viewBlacklist(id) {
  const person = blacklist.find(p => p.id === id);
  if (!person) return;
  
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `
    <div class="modal-content" style="max-width: 500px;">
      <div class="modal-header">
        <h3>Информация о клиенте</h3>
        <button class="modal-close" onclick="this.closest('.modal').remove()">×</button>
      </div>
      <div class="modal-body">
        <div class="form-group">
          <label>Имя</label>
          <div style="padding: 8px; background: var(--surface2); border-radius: var(--radius);">${person.name || 'Без имени'}</div>
        </div>
        ${person.phone ? `
        <div class="form-group">
          <label>Телефон</label>
          <div style="padding: 8px; background: var(--surface2); border-radius: var(--radius);">${person.phone}</div>
        </div>
        ` : ''}
        ${person.email ? `
        <div class="form-group">
          <label>Email</label>
          <div style="padding: 8px; background: var(--surface2); border-radius: var(--radius);">${person.email}</div>
        </div>
        ` : ''}
        <div class="form-group">
          <label>Причина</label>
          <div style="padding: 8px; background: var(--red-bg); border-radius: var(--radius); border-left: 3px solid var(--red);">${person.reason}</div>
        </div>
        ${person.notes ? `
        <div class="form-group">
          <label>Примечания</label>
          <div style="padding: 8px; background: var(--surface2); border-radius: var(--radius);">${person.notes}</div>
        </div>
        ` : ''}
        <div class="form-group">
          <label>Дата добавления</label>
          <div style="padding: 8px; background: var(--surface2); border-radius: var(--radius);">${new Date(person.date).toLocaleDateString('ru-RU')}</div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn-cancel" onclick="this.closest('.modal').remove()">Закрыть</button>
        <button class="btn-save danger" onclick="removeFromBlacklist('${person.id}'); this.closest('.modal').remove()">Удалить из списка</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  modal.style.display = 'flex';
}

async function saveBlacklistHero() {
  const name = document.getElementById('blacklistName').value.trim();
  const phone = document.getElementById('blacklistPhone').value.trim();
  const email = document.getElementById('blacklistEmail')?.value.trim() || '';
  const reason = document.getElementById('blacklistReason').value.trim();
  const notes = document.getElementById('blacklistNotes')?.value.trim() || '';
  
  if (!name) {
    window.toast('Имя клиента обязательно');
    return;
  }
  
  if (!reason) {
    window.toast('Причина добавления обязательна');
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
    
    const createdRecord = await window.pb.collection('blacklist').create(record);
    blacklist.push(createdRecord);
    
    updateBlacklistCount();
    renderBlacklist();
    const modal = document.querySelector('.modal');
    if (modal) {
      modal.remove();
    }
    window.toast('Клиент добавлен в черный список');
  } catch (error) {
    console.error('Ошибка добавления в черный список:', error);
    window.toast('Ошибка добавления: ' + error.message);
  }
}

async function removeFromBlacklist(id) {
  const person = blacklist.find(p => p.id === id);
  if (!person) return;
  
  if (confirm(`Удалить "${person.name}" из черного списка?`)) {
    try {
      await window.pb.collection('blacklist').delete(id);
      blacklist = blacklist.filter(p => p.id !== id);
      updateBlacklistCount();
      renderBlacklist();
      window.toast('Клиент удален из черного списка');
    } catch (error) {
      console.error('Ошибка удаления из черного списка:', error);
      window.toast('Ошибка удаления');
    }
  }
}

// Новые функции для управления черным списком
async function clearBlacklist() {
  if (blacklist.length === 0) {
    window.toast('Черный список уже пуст');
    return;
  }
  
  if (confirm(`Очистить черный список?\n\n${blacklist.length} клиентов будут удалены.\nЭто действие нельзя отменить!`)) {
    try {
      for (const person of blacklist) {
        await window.pb.collection('blacklist').delete(person.id);
      }
      blacklist = [];
      updateBlacklistCount();
      renderBlacklist();
      window.toast('Черный список очищен');
    } catch (error) {
      console.error('Ошибка очистки черного списка:', error);
      window.toast('Ошибка очистки');
    }
  }
}

function exportBlacklist() {
  if (blacklist.length === 0) {
    window.toast('Черный список пуст');
    return;
  }
  
  const csvContent = [
    ['Имя', 'Телефон', 'Причина', 'Дата добавления'],
    ...blacklist.map(person => [
      person.name,
      person.phone || '',
      person.reason,
      new Date(person.date).toLocaleDateString('ru-RU')
    ])
  ].map(row => row.join(',')).join('\n');
  
  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `черный-список-${new Date().toLocaleDateString('ru-RU')}.csv`;
  link.click();
  
  window.toast('Черный список экспортирован');
}

// Простая функция для открытия карточки объекта из клиентов
function viewPropertyFromClients(propertyId) {
  try {
    console.log('🔍 Открываю карточку объекта из клиентов:', propertyId);
    
    // Проверяем что ID объекта предоставлен
    if (!propertyId) {
      console.error('❌ ID объекта не предоставлен');
      if (window.toast) window.toast('Ошибка: ID объекта не указан');
      return;
    }
    
    // Проверяем доступность функции openDetail
    if (window.openDetail && typeof window.openDetail === 'function') {
      console.log('✅ Использую существующую функцию openDetail');
      window.openDetail(propertyId);
      return;
    }
    
    // Если openDetail недоступна, пробуем найти объект и показать информацию
    console.log('⚠️ Функция openDetail недоступна, пробую альтернативный способ');
    
    const properties = load('properties', []);
    const property = properties.find(p => p.id === propertyId);
    
    if (!property) {
      console.error('❌ Объект не найден:', propertyId);
      if (window.toast) window.toast('Объект не найден');
      return;
    }
    
    // Показываем базовую информацию об объекте
    const propertyInfo = `
🏠 Объект недвижимости
📍 Адрес: ${property.street || ''}, ${property.house || ''}
💰 Цена: ${property.price ? new Intl.NumberFormat('ru-RU').format(property.price) + ' ₽' : 'Не указана'}
🏠 Тип: ${property.type || 'Не указан'}
📞 Владелец: ${property.owner || 'Не указан'}
📱 Телефон: ${property.ownerPhone || 'Не указан'}
    `;
    
    console.log('📋 Информация об объекте:', property);
    
    // Показываем информацию в toast или alert
    if (window.toast) {
      window.toast('Информация об объекте: ' + (property.street || '') + ', ' + (property.house || ''));
    } else {
      alert(propertyInfo.trim());
    }
    
  } catch (error) {
    console.error('❌ Ошибка открытия карточки объекта:', error);
    if (window.toast) {
      window.toast('Ошибка открытия карточки объекта');
    }
  }
}

// Функция для автоматического добавления клиента при создании объекта недвижимости
async function autoCreateClientFromProperty(propertyData) {
  try {
    console.log('🔄 Проверяю необходимость автоматического создания клиента...');
    
    // Проверяем наличие данных о владельце
    const ownerName = propertyData.owner;
    const ownerPhone = propertyData.ownerPhone;
    
    if (!ownerName && !ownerPhone) {
      console.log('ℹ️ Нет данных о владельце, клиент не создается');
      return null;
    }
    
    // Проверяем что клиент еще не существует
    try {
      const existingClients = await window.pb.collection('clients').getFullList({
        filter: `phone = "${ownerPhone || ''}"`
      });
      
      if (existingClients.length > 0) {
        console.log('ℹ️ Клиент с таким телефоном уже существует:', existingClients[0].id);
        return existingClients[0];
      }
    } catch (error) {
      console.log('ℹ️ Ошибка проверки существующего клиента, продолжаю создание...');
    }
    
    // Создаем нового клиента
    const clientData = {
      name: ownerName || 'Неизвестный клиент',
      phone: ownerPhone || '',
      date: new Date().toISOString()
    };
    
    // Добавляем привязку к объекту
    if (propertyData.id) {
      clientData.property = propertyData.id;
    }
    if (propertyData.price) {
      clientData.price = propertyData.price;
    }
    if (propertyData.street && propertyData.house) {
      clientData.propertyAddress = `${propertyData.street}, ${propertyData.house}`;
    }
    if (propertyData.type) {
      clientData.propertyType = propertyData.type;
    }
    
    console.log('👤 Создаю клиента из нового объекта недвижимости:', clientData);
    
    const newClient = await window.pb.collection('clients').create(clientData);
    console.log('✅ Клиент автоматически создан:', newClient.id);
    
    // Показываем уведомление
    if (window.toast) {
      window.toast(`Клиент "${newClient.name}" автоматически добавлен`);
    }
    
    return newClient;
    
  } catch (error) {
    console.error('❌ Ошибка автоматического создания клиента:', error);
    if (window.toast) {
      window.toast('Ошибка автоматического создания клиента');
    }
    return null;
  }
}

// Импорт клиентов
function importClients() {
  extractClientsFromProperties();
}

// Тестовая функция для проверки коллекции clients
async function testClientsCollection() {
  try {
    console.log('🔍 Проверка коллекции clients...');
    
    // 1. Проверяем получение списка клиентов (это покажет существует ли коллекция)
    try {
      const existingClients = await window.pb.collection('clients').getFullList();
      console.log('✅ Коллекция clients существует, текущее количество записей:', existingClients.length);
      
      if (existingClients.length > 0) {
        console.log('📋 Пример существующего клиента:', existingClients[0]);
      }
      
    } catch (error) {
      console.error('❌ Ошибка получения списка клиентов:', error);
      
      if (error.message.includes('404')) {
        console.error('❌ Коллекция clients не найдена (404)');
        window.toast('❌ Коллекция clients не найдена. Создайте ее в PocketBase');
      } else if (error.message.includes('403')) {
        console.error('❌ Нет прав доступа к коллекции clients (403)');
        window.toast('❌ Нет прав доступа к коллекции clients');
      } else {
        console.error('❌ Другая ошибка:', error.message);
        window.toast(`❌ Ошибка доступа к коллекции: ${error.message}`);
      }
      return;
    }
    
    // 2. Пробуем создать тестового клиента с минимальными данными
    console.log('🧪 Пробуем создать тестового клиента...');
    
    const minimalClient = {
      name: 'Тестовый клиент',
      phone: '+71234567890',
      date: new Date().toISOString()
    };
    
    console.log('📋 Минимальные данные:', minimalClient);
    console.log('📋 JSON для отправки:', JSON.stringify(minimalClient, null, 2));
    
    try {
      const result = await window.pb.collection('clients').create(minimalClient);
      console.log('✅ Тестовый клиент создан:', result);
      window.toast('✅ Тестовый клиент успешно создан');
      
      // Перезагружаем данные
      await initClientsData();
      
    } catch (createError) {
      console.error('❌ Ошибка создания клиента:', createError);
      console.error('� Данные которые отправлялись:', minimalClient);
      console.error('� JSON:', JSON.stringify(minimalClient, null, 2));
      
      if (createError.message.includes('400')) {
        console.error('❌ Ошибка 400: Неверная структура полей в коллекции clients');
        window.toast('❌ Ошибка 400: Проверьте структуру полей в коллекции clients');
        
        // Дополнительная диагностика для ошибки 400
        console.log('💡 Возможные причины ошибки 400:');
        console.log('   1. Отсутствуют обязательные поля (name, phone)');
        console.log('   2. Неправильные типы полей');
        console.log('   3. Поле interactions должно быть типа json');
        console.log('   4. Проверьте инструкцию в pocketbase_setup.md');
        
      } else if (createError.message.includes('403')) {
        console.error('❌ Ошибка 403: Нет прав на создание записей');
        window.toast('❌ Нет прав на создание записей в коллекции clients');
      } else {
        console.error('❌ Другая ошибка:', createError.message);
        window.toast(`❌ Ошибка создания: ${createError.message}`);
      }
    }
    
  } catch (error) {
    console.error('❌ Общая ошибка теста:', error);
    console.error('🔍 Детали ошибки:', error.message);
    console.error('🔍 Стек ошибки:', error.stack);
    window.toast(`❌ Ошибка теста: ${error.message}`);
  }
}

// Функция для детального анализа структуры коллекции
async function analyzeClientsCollection() {
  try {
    console.log('🔬 Анализ структуры коллекции clients...');
    
    // 1. Получаем информацию о коллекции через API
    try {
      const response = await fetch(`${window.pb.baseURL}/api/collections/clients`, {
        headers: {
          'Authorization': `Bearer ${window.pb.authToken}`
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const collectionInfo = await response.json();
      console.log('✅ Информация о коллекции:', collectionInfo);
      console.log('📋 Структура полей:', collectionInfo.schema);
      
      // Анализ каждого поля
      console.log('🔍 Детальный анализ полей:');
      collectionInfo.schema.forEach(field => {
        console.log(`  📝 ${field.name}:`);
        console.log(`     Тип: ${field.type}`);
        console.log(`     Обязательно: ${field.required}`);
        console.log(`     Опции: ${JSON.stringify(field.options || {})}`);
        if (field.default) console.log(`     По умолчанию: ${field.default}`);
      });
      
    } catch (error) {
      console.error('❌ Ошибка получения структуры коллекции:', error);
      
      // Пробуем альтернативный способ - через тестовые запросы
      console.log('🔄 Пробую альтернативный анализ...');
      await analyzeCollectionByTesting();
      return;
    }
    
    // 2. Тестируем импортируемые данные
    console.log('🧪 Тестирую импортируемые данные...');
    await testImportData();
    
  } catch (error) {
    console.error('❌ Ошибка анализа:', error);
    window.toast('Ошибка анализа коллекции');
  }
}

// Альтернативный анализ через тестирование
async function analyzeCollectionByTesting() {
  console.log('🧪 Анализ через тестовые запросы...');
  
  const testData = {
    name: 'Тестовый клиент',
    phone: '+71234567890',
    date: new Date().toISOString()
  };
  
  // Тестируем по одному полю
  const fields = ['name', 'phone', 'email', 'property', 'propertyAddress', 'propertyType', 'price', 'date', 'status', 'notes'];
  
  for (const field of fields) {
    try {
      const testObj = { [field]: testData[field] || '' };
      if (field === 'name') testObj.phone = '+71234567890'; // phone обязательное
      if (field === 'phone') testObj.name = 'Тест'; // name обязательное
      
      console.log(`🧪 Тестирую поле ${field}:`, testObj);
      
      const result = await window.pb.collection('clients').create(testObj);
      console.log(`✅ Поле ${field} работает`);
      
      // Удаляем тестовую запись
      await window.pb.collection('clients').delete(result.id);
      
    } catch (error) {
      console.error(`❌ Поле ${field} вызывает ошибку:`, error.message);
    }
  }
}

// Тестирование импортируемых данных
async function testImportData() {
  console.log('🧪 Тестирую структуру импортируемых данных...');
  
  const importData = {
    name: 'Неизвестный клиент',
    phone: '79896568542',
    email: '',
    property: 'e8gj6x6bku052da',
    propertyAddress: 'Садовая, 55',
    propertyType: 'house',
    price: 4494949,
    date: '2026-05-02',
    status: 'active',
    notes: 'Автоматически добавлен из объекта недвижимости'
  };
  
  console.log('📋 Импортируемые данные:', importData);
  console.log('📋 JSON:', JSON.stringify(importData, null, 2));
  
  try {
    const result = await window.pb.collection('clients').create(importData);
    console.log('✅ Импортируемые данные работают:', result);
    
    // Удаляем тестовую запись
    await window.pb.collection('clients').delete(result.id);
    
    window.toast('✅ Структура данных корректна');
    
  } catch (error) {
    console.error('❌ Импортируемые данные вызывают ошибку:', error);
    
    // Пробуем упрощенную версию
    console.log('🔄 Пробую упрощенную версию...');
    await testSimplifiedData();
  }
}

// Тестирование упрощенных данных
async function testSimplifiedData() {
  const simpleData = {
    name: 'Неизвестный клиент',
    phone: '79896568542',
    date: '2026-05-02'
  };
  
  console.log('📋 Упрощенные данные:', simpleData);
  
  try {
    const result = await window.pb.collection('clients').create(simpleData);
    console.log('✅ Упрощенные данные работают:', result);
    
    // Удаляем тестовую запись
    await window.pb.collection('clients').delete(result.id);
    
    window.toast('✅ Используйте упрощенную структуру данных');
    
  } catch (error) {
    console.error('❌ Даже упрощенные данные не работают:', error);
  }
}

// Детальный анализ структуры коллекции через тестовые запросы
async function analyzeCollectionStructure() {
  try {
    console.log('🔬 Детальный анализ структуры коллекции clients...');
    
    // Тестируем разные комбинации полей чтобы найти рабочую структуру
    const testCases = [
      {
        name: 'Минимальный набор',
        data: { name: 'Тест', phone: '+71234567890' }
      },
      {
        name: 'С датой',
        data: { name: 'Тест', phone: '+71234567890', date: new Date().toISOString() }
      },
      {
        name: 'С email',
        data: { name: 'Тест', phone: '+71234567890', email: 'test@example.com' }
      },
      {
        name: 'С заметками',
        data: { name: 'Тест', phone: '+71234567890', notes: 'Тестовые заметки' }
      },
      {
        name: 'С объектом',
        data: { name: 'Тест', phone: '+71234567890', property: 'test123' }
      },
      {
        name: 'С адресом',
        data: { name: 'Тест', phone: '+71234567890', propertyAddress: 'Тестовый адрес' }
      },
      {
        name: 'С ценой',
        data: { name: 'Тест', phone: '+71234567890', price: 100000 }
      },
      {
        name: 'С типом клиента',
        data: { name: 'Тест', phone: '+71234567890', clientType: 'buyer' }
      },
      {
        name: 'Полный набор',
        data: {
          name: 'Тест',
          phone: '+71234567890',
          email: 'test@example.com',
          date: new Date().toISOString(),
          notes: 'Тестовые заметки',
          property: 'test123',
          propertyAddress: 'Тестовый адрес',
          price: 100000,
          clientType: 'buyer'
        }
      }
    ];
    
    const workingCases = [];
    
    for (const testCase of testCases) {
      try {
        console.log(`🧪 Тестирую: ${testCase.name}`);
        console.log('📋 Данные:', testCase.data);
        
        const result = await window.pb.collection('clients').create(testCase.data);
        console.log(`✅ ${testCase.name} - УСПЕХ`);
        workingCases.push(testCase.name);
        
        // Удаляем тестовую запись
        await window.pb.collection('clients').delete(result.id);
        
      } catch (error) {
        console.log(`❌ ${testCase.name} - ОШИБКА: ${error.message}`);
      }
    }
    
    console.log(`\n📊 Результат анализа:`);
    console.log(`✅ Рабочие комбинации: [${workingCases.join(', ')}]`);
    console.log(`❌ Нерабочие комбинации: [${testCases.map(tc => tc.name).filter(name => !workingCases.includes(name)).join(', ')}]`);
    
    // Определяем рабочие поля
    const workingFields = new Set();
    workingCases.forEach(caseName => {
      const testCase = testCases.find(tc => tc.name === caseName);
      if (testCase) {
        Object.keys(testCase.data).forEach(field => workingFields.add(field));
      }
    });
    
    console.log(`🎯 Рабочие поля: [${Array.from(workingFields).join(', ')}]`);
    
    return {
      workingCases,
      workingFields: Array.from(workingFields),
      testCases
    };
    
  } catch (error) {
    console.error('❌ Ошибка анализа структуры:', error);
    return null;
  }
}


// Функция для анализа полей владельца в коллекции properties
async function analyzePropertiesOwnerFields() {
  try {
    console.log('🔍 Анализ полей владельца в коллекции properties...');
    
    // Получаем все объекты
    const properties = await window.pb.collection('properties').getFullList();
    console.log(`📊 Найдено ${properties.length} объектов недвижимости`);
    
    if (properties.length === 0) {
      console.log('❌ Объекты недвижимости не найдены');
      return;
    }
    
    // Анализируем первый объект
    const firstProperty = properties[0];
    console.log('🏠 Первый объект недвижимости:');
    console.log('📋 Все поля объекта:', Object.keys(firstProperty));
    console.log('📋 Полные данные:', firstProperty);
    
    // Ищем поля владельца
    const ownerFields = [];
    Object.keys(firstProperty).forEach(key => {
      if (key.toLowerCase().includes('owner') || 
          key.toLowerCase().includes('phone') ||
          key.toLowerCase().includes('contact')) {
        ownerFields.push({
          field: key,
          value: firstProperty[key],
          type: typeof firstProperty[key]
        });
      }
    });
    
    console.log('👤 Поля владельца:');
    ownerFields.forEach(field => {
      console.log(`  📝 ${field.field}: "${field.value}" (${field.type})`);
    });
    
    // Проверяем несколько объектов для сравнения
    console.log('🔍 Сравнение полей в нескольких объектах:');
    properties.slice(0, 3).forEach((prop, index) => {
      console.log(`\n🏠 Объект ${index + 1}:`);
      ownerFields.forEach(field => {
        console.log(`  📝 ${field.field}: "${prop[field.field] || 'отсутствует'}"`);
      });
    });
    
    // Определяем правильные поля для владельца
    const phoneFields = ownerFields.filter(f => f.field.toLowerCase().includes('phone'));
    const nameFields = ownerFields.filter(f => f.field.toLowerCase().includes('owner'));
    
    console.log('\n🎯 Поля владельца:');
    console.log('📱 Телефон владельца:', phoneFields.length > 0 ? phoneFields.map(f => f.field).join(', ') : 'не найдено');
    console.log('👤 Имя владельца:', nameFields.length > 0 ? nameFields.map(f => f.field).join(', ') : 'не найдено');
    
    return {
      ownerPhoneFields: phoneFields,
      ownerNameFields: nameFields,
      allOwnerFields: ownerFields
    };
    
  } catch (error) {
    console.error('❌ Ошибка анализа полей владельца:', error);
    return null;
  }
}

// Функция для анализа полей в объектах недвижимости
async function analyzePropertiesFields() {
  try {
    console.log('🔍 Анализ полей в объектах недвижимости...');
    
    // Получаем все объекты
    const properties = await window.pb.collection('properties').getFullList();
    console.log(`📊 Найдено ${properties.length} объектов недвижимости`);
    
    if (properties.length === 0) {
      console.log('❌ Объекты недвижимости не найдены');
      return;
    }
    
    // Анализируем первый объект
    const firstProperty = properties[0];
    console.log('🏠 Первый объект недвижимости:');
    console.log('📋 Все поля объекта:', Object.keys(firstProperty));
    console.log('📋 Полные данные:', firstProperty);
    
    // Ищем поля с контактами
    const contactFields = [];
    Object.keys(firstProperty).forEach(key => {
      if (key.toLowerCase().includes('phone') || 
          key.toLowerCase().includes('owner') || 
          key.toLowerCase().includes('contact') ||
          key.toLowerCase().includes('name') && !key.includes('street') && !key.includes('house')) {
        contactFields.push({
          field: key,
          value: firstProperty[key],
          type: typeof firstProperty[key]
        });
      }
    });
    
    console.log('👤 Поля контактов:');
    contactFields.forEach(field => {
      console.log(`  📝 ${field.field}: "${field.value}" (${field.type})`);
    });
    
    // Проверяем несколько объектов для сравнения
    console.log('🔍 Сравнение полей в нескольких объектах:');
    properties.slice(0, 3).forEach((prop, index) => {
      console.log(`\n🏠 Объект ${index + 1}:`);
      contactFields.forEach(field => {
        console.log(`  📝 ${field.field}: "${prop[field.field] || 'отсутствует'}"`);
      });
    });
    
    // Определяем правильные поля
    const phoneFields = contactFields.filter(f => f.field.toLowerCase().includes('phone'));
    const nameFields = contactFields.filter(f => f.field.toLowerCase().includes('owner') || 
                                                   (f.field.toLowerCase().includes('name') && !f.field.includes('street') && !f.field.includes('house')));
    
    console.log('\n🎯 Рекомендуемые поля:');
    console.log('📱 Телефон:', phoneFields.length > 0 ? phoneFields[0].field : 'не найдено');
    console.log('👤 Имя:', nameFields.length > 0 ? nameFields[0].field : 'не найдено');
    
    return {
      phoneField: phoneFields.length > 0 ? phoneFields[0].field : null,
      nameField: nameFields.length > 0 ? nameFields[0].field : null,
      allContactFields: contactFields
    };
    
  } catch (error) {
    console.error('❌ Ошибка анализа полей:', error);
    return null;
  }
}

// Тестовая функция для создания клиента с данными как из модального окна
async function testCreateClient() {
  try {
    console.log('🧪 Тестовое создание клиента с реальными данными...');
    
    // Симулируем данные из модального окна
    const testClient = {
      name: 'Иванов Иван Иванович',
      phone: '+79991234567',
      email: 'ivanov@example.com',
      notes: 'Тестовый клиент для проверки',
      property: '',
      propertyAddress: '',
      price: 0,
      clientType: 'buyer',
      date: new Date().toISOString()
    };
    
    console.log('📋 Тестовые данные (как из модального окна):', testClient);
    console.log('📋 JSON для отправки:', JSON.stringify(testClient, null, 2));
    
    const result = await window.pb.collection('clients').create(testClient);
    console.log('✅ Тестовый клиент создан:', result);
    window.toast('✅ Тестовый клиент успешно создан');
    
    // Перезагружаем данные
    await initClientsData();
    
  } catch (error) {
    console.error('❌ Ошибка тестового создания:', error);
    console.error('📋 Данные которые отправлялись:', testClient);
    console.error('📋 JSON:', JSON.stringify(testClient, null, 2));
    console.error('🔍 Детали ошибки:', error.message);
    console.error('🔍 Стек ошибки:', error.stack);
    window.toast('❌ Ошибка тестового создания клиента');
  }
}

// Функция для проверки реальной структуры коллекции clients
async function testClientStructure() {
  try {
    console.log('🔬 Проверка реальной структуры коллекции clients...');
    
    // Тестируем создание клиента с полями property
    const testClientWithProperty = {
      name: 'Тестовый клиент с объектом',
      phone: '+70000000000',
      date: new Date().toISOString(),
      property: 'test123',
      propertyAddress: 'ул. Тестовая, 123',
      price: 1000000,
      propertyType: 'flat'
    };
    
    console.log('🧪 Тестирую создание клиента с полями property...');
    console.log('📋 Данные:', testClientWithProperty);
    
    let createdClient;
    try {
      createdClient = await window.pb.collection('clients').create(testClientWithProperty);
      console.log('✅ Клиент с полями property успешно создан:', createdClient);
      console.log('📋 Сохраненные поля:', {
        property: createdClient.property,
        propertyAddress: createdClient.propertyAddress,
        price: createdClient.price,
        propertyType: createdClient.propertyType
      });
      
      // Удаляем тестовую запись
      await window.pb.collection('clients').delete(createdClient.id);
      console.log('🗑️ Тестовая запись удалена');
      
    } catch (error) {
      console.error('❌ Ошибка создания клиента с полями property:', error);
      console.error('📋 Детали ошибки:', error.message);
      
      // Пробуем создать клиента без полей property
      console.log('🧪 Пробую создать клиента без полей property...');
      const simpleClient = {
        name: 'Простой тестовый клиент',
        phone: '+70000000001',
        date: new Date().toISOString()
      };
      
      try {
        const simpleResult = await window.pb.collection('clients').create(simpleClient);
        console.log('✅ Простой клиент успешно создан:', simpleResult);
        
        // Удаляем тестовую запись
        await window.pb.collection('clients').delete(simpleResult.id);
        console.log('🗑️ Простая тестовая запись удалена');
        
        console.log('\n🎯 Вывод:');
        console.log('❌ Поля property, propertyAddress, price, propertyType НЕ РАБОТАЮТ');
        console.log('✅ Только базовые поля (name, phone, date) работают');
        console.log('🔧 Нужно добавить поля property в структуру коллекции PocketBase');
        
      } catch (simpleError) {
        console.error('❌ Даже простой клиент не создается:', simpleError);
      }
      
      return {
        propertyFieldsWork: false,
        basicFieldsWork: false,
        error: error.message
      };
    }
    
    return {
      propertyFieldsWork: true,
      basicFieldsWork: true,
      createdClient
    };
    
  } catch (error) {
    console.error('❌ Ошибка проверки структуры:', error);
    return {
      propertyFieldsWork: false,
      basicFieldsWork: false,
      error: error.message
    };
  }
}

// Функция для поиска и удаления дублирующихся клиентов
async function removeDuplicateClients() {
  try {
    console.log('🔍 Поиск и удаление дублирующихся клиентов...');
    
    // Получаем всех клиентов
    const clients = await window.pb.collection('clients').getFullList();
    console.log(`📊 Всего клиентов в базе: ${clients.length}`);
    
    if (clients.length === 0) {
      console.log('❌ Клиентов в базе нет');
      return;
    }
    
    // Группируем клиентов по ФИО и телефону
    const clientGroups = {};
    
    clients.forEach(client => {
      const key = `${client.name?.trim().toLowerCase()}_${client.phone?.trim().toLowerCase()}`;
      if (!clientGroups[key]) {
        clientGroups[key] = [];
      }
      clientGroups[key].push(client);
    });
    
    // Находим дубликаты
    const duplicates = [];
    Object.keys(clientGroups).forEach(key => {
      if (clientGroups[key].length > 1) {
        duplicates.push(clientGroups[key]);
      }
    });
    
    console.log(`🔍 Найдено групп дубликатов: ${duplicates.length}`);
    
    if (duplicates.length === 0) {
      console.log('✅ Дубликаты не найдены');
      return { deleted: 0, groups: 0 };
    }
    
    let totalDeleted = 0;
    
    // Удаляем дубликаты, оставляя только первый экземпляр
    for (const group of duplicates) {
      console.log(`\n👤 Группа дубликатов: ${group[0].name}, телефон: ${group[0].phone}`);
      console.log(`📊 Количество экземпляров: ${group.length}`);
      
      // Сортируем по дате создания (сначала старые)
      group.sort((a, b) => new Date(a.created) - new Date(b.created));
      
      // Оставляем первый (самый старый) и удаляем остальные
      const toKeep = group[0];
      const toDelete = group.slice(1);
      
      console.log(`✅ Оставляем: ID ${toKeep.id?.slice(-8)} (создан: ${toKeep.created})`);
      
      for (const duplicate of toDelete) {
        try {
          console.log(`🗑️ Удаляю дубликат: ID ${duplicate.id?.slice(-8)} (создан: ${duplicate.created})`);
          
          // Проверяем есть ли у дубликата привязанный объект которого нет у основного клиента
          if (duplicate.property && !toKeep.property) {
            console.log(`🔄 Переношу привязку к объекту из дубликата в основной клиент`);
            await window.pb.collection('clients').update(toKeep.id, {
              property: duplicate.property,
              propertyAddress: duplicate.propertyAddress,
              price: duplicate.price,
              propertyType: duplicate.propertyType
            });
          }
          
          // Удаляем дубликат
          await window.pb.collection('clients').delete(duplicate.id);
          totalDeleted++;
          
        } catch (deleteError) {
          console.error(`❌ Ошибка удаления дубликата ${duplicate.id}:`, deleteError);
        }
      }
    }
    
    console.log(`\n✅ Удаление дубликатов завершено:`);
    console.log(`🗑️ Всего удалено: ${totalDeleted}`);
    console.log(`📊 Осталось уникальных клиентов: ${clients.length - totalDeleted}`);
    
    // Обновляем данные
    await initClientsData();
    await window.loadAllFromPB();
    renderClients();
    
    if (window.toast) {
      window.toast(`Удалено ${totalDeleted} дубликатов клиентов`);
    }
    
    return { deleted: totalDeleted, groups: duplicates.length };
    
  } catch (error) {
    console.error('❌ Ошибка удаления дубликатов:', error);
    if (window.toast) {
      window.toast('Ошибка удаления дубликатов');
    }
    return { deleted: 0, groups: 0, error: error.message };
  }
}

// Функция для тестирования обновления с реальными данными из формы
async function testRealPropertyUpdate() {
  try {
    console.log('🔬 Тестирование обновления с реальными данными из формы...');
    
    // Получаем первый объект для теста
    const propertiesList = await window.pb.collection('properties').getFullList();
    const property = propertiesList[0];
    
    if (!property) {
      console.log('❌ Объекты недвижимости не найдены');
      return;
    }
    
    console.log('📊 Тестовый объект:', property.id);
    
    // Реальные данные из формы которые вызывают ошибку
    const realData = {
      type: 'house',
      secondary: true,
      city: 'Батайск',
      district: 'Северный',
      seller: 'owner',
      street: 'ул. Ушинского',
      house: '49',
      sq: 8,
      price: 55559,
      mortgage: true,
      flag: false,
      facade: false,
      dev: '',
      devPhone: '',
      owner: 'Иванов иван иванович22',
      ownerPhone: '79896568123',
      desc: '',
      comment: '',
      lat: 47.13365,
      lng: 39.723565,
      addedBy: 'Администратор',
      date: '2026-05-02',
      photos: [
        "http://127.0.0.1:8090/api/files/pbc_2037580119/eikqzqn2l4at2zl/5599446_hkwrl6nmg8.jpg",
        "http://127.0.0.1:8090/api/files/pbc_2037580119/eikqzqn2l4at2zl/0c3279f_kblupjhy63.jpg"
      ]
    };
    
    console.log('🧪 Тест 1: Обновление без photos...');
    const dataWithoutPhotos = { ...realData };
    delete dataWithoutPhotos.photos;
    
    try {
      const result1 = await window.pb.collection('properties').update(property.id, dataWithoutPhotos);
      console.log('✅ Обновление без photos успешно:', result1.id);
    } catch (error1) {
      console.error('❌ Ошибка обновления без photos:', error1.message);
      return { error: error1.message, field: 'unknown' };
    }
    
    console.log('🧪 Тест 2: Обновление с пустым массивом photos...');
    const dataWithEmptyPhotos = { ...dataWithoutPhotos, photos: [] };
    
    try {
      const result2 = await window.pb.collection('properties').update(property.id, dataWithEmptyPhotos);
      console.log('✅ Обновление с пустым photos успешно:', result2.id);
    } catch (error2) {
      console.error('❌ Ошибка обновления с пустым photos:', error2.message);
      return { error: error2.message, field: 'photos' };
    }
    
    console.log('🧪 Тест 3: Обновление с полными данными...');
    
    try {
      const result3 = await window.pb.collection('properties').update(property.id, realData);
      console.log('✅ Полное обновление успешно:', result3.id);
      return { success: true, allFieldsWork: true };
    } catch (error3) {
      console.error('❌ Ошибка полного обновления:', error3.message);
      console.error('🔍 Проблемное поле: photos');
      
      // Возвращаем исходные данные
      await window.pb.collection('properties').update(property.id, dataWithoutPhotos);
      
      return { error: error3.message, field: 'photos' };
    }
    
  } catch (error) {
    console.error('❌ Ошибка тестирования:', error);
    return { error: error.message };
  }
}

// Функция для диагностики проблемы с обновлением объектов недвижимости
async function testPropertyUpdate() {
  try {
    console.log('🔬 Тестирование обновления объекта недвижимости...');
    
    // Получаем первый объект для теста
    const propertiesList = await window.pb.collection('properties').getFullList();
    const properties = propertiesList[0];
    console.log('📊 Тестовый объект:', properties);
    
    if (!properties) {
      console.log('❌ Объекты недвижимости не найдены');
      return;
    }
    
    // Тестируем обновление с минимальными данными
    const minimalUpdate = {
      type: properties.type,
      city: properties.city,
      district: properties.district,
      street: properties.street,
      house: properties.house,
      sq: properties.sq,
      price: properties.price
    };
    
    console.log('🧪 Тестирую обновление с минимальными данными...');
    console.log('📋 Данные для обновления:', minimalUpdate);
    
    try {
      const updated = await window.pb.collection('properties').update(properties.id, minimalUpdate);
      console.log('✅ Минимальное обновление успешно:', updated);
      
      // Тестируем обновление с полными данными из формы
      console.log('🧪 Тестирую обновление с полными данными...');
      
      // Получаем данные как из формы
      const fullUpdate = {
        type: 'flat',
        secondary: false,
        city: 'Тестовый город',
        district: 'Тестовый район',
        seller: 'Тестовый продавец',
        street: 'Тестовая улица',
        house: '123',
        sq: 50,
        price: 1000000,
        mortgage: false,
        flag: false,
        facade: false,
        dev: 'Тестовый застройщик',
        devPhone: '+70000000000',
        owner: 'Тестовый владелец',
        ownerPhone: '+70000000001',
        desc: 'Тестовое описание',
        comment: 'Тестовый комментарий',
        lat: 0,
        lng: 0,
        addedBy: 'Тестовый пользователь',
        date: new Date().toISOString().split('T')[0],
        photos: []
      };
      
      console.log('📋 Полные данные для обновления:', fullUpdate);
      
      const fullUpdated = await window.pb.collection('properties').update(properties.id, fullUpdate);
      console.log('✅ Полное обновление успешно:', fullUpdated);
      
      // Возвращаем исходные данные
      await window.pb.collection('properties').update(properties.id, {
        type: properties.type,
        city: properties.city,
        district: properties.district,
        street: properties.street,
        house: properties.house,
        sq: properties.sq,
        price: properties.price
      });
      
      return {
        minimalUpdateWorks: true,
        fullUpdateWorks: true,
        propertyId: properties.id
      };
      
    } catch (error) {
      console.error('❌ Ошибка обновления:', error);
      console.error('📋 Данные которые отправлялись:', minimalUpdate);
      console.error('🔍 Детали ошибки:', error.message);
      
      return {
        minimalUpdateWorks: false,
        fullUpdateWorks: false,
        error: error.message,
        propertyId: properties.id
      };
    }
    
  } catch (error) {
    console.error('❌ Ошибка тестирования:', error);
    return {
      minimalUpdateWorks: false,
      fullUpdateWorks: false,
      error: error.message
    };
  }
}

// Функция для диагностики клиентов и проверки привязанных объектов
async function diagnoseClients() {
  try {
    console.log('🔍 Диагностика клиентов и привязанных объектов...');
    
    // Получаем всех клиентов
    const clients = await window.pb.collection('clients').getFullList();
    console.log(`📊 Всего клиентов в базе: ${clients.length}`);
    
    if (clients.length === 0) {
      console.log('❌ Клиентов в базе нет');
      return;
    }
    
    // Анализируем каждого клиента
    let withProperty = 0;
    let withoutProperty = 0;
    let withAddress = 0;
    
    console.log('\n👤 Анализ клиентов:');
    clients.forEach((client, index) => {
      console.log(`\n🏠 Клиент ${index + 1}:`);
      console.log('📋 ID:', client.id);
      console.log('👤 Имя:', client.name);
      console.log('📱 Телефон:', client.phone);
      console.log('🏠 Property:', client.property || 'ОТСУТСТВУЕТ');
      console.log('📍 Address:', client.propertyAddress || 'ОТСУТСТВУЕТ');
      console.log('💰 Price:', client.price || 'ОТСУТСТВУЕТ');
      console.log('🏠 Type:', client.propertyType || 'ОТСУТСТВУЕТ');
      
      if (client.property) {
        withProperty++;
      } else {
        withoutProperty++;
      }
      
      if (client.propertyAddress) {
        withAddress++;
      }
    });
    
    console.log('\n📊 Статистика:');
    console.log(`✅ С привязанным объектом: ${withProperty}`);
    console.log(`❌ Без привязанного объекта: ${withoutProperty}`);
    console.log(`📍 С адресом: ${withAddress}`);
    
    // Проверяем объекты недвижимости
    const properties = await window.pb.collection('properties').getFullList();
    console.log(`\n🏠 Объектов недвижимости в базе: ${properties.length}`);
    
    if (properties.length > 0) {
      console.log('\n🏠 Примеры объектов:');
      properties.slice(0, 3).forEach((prop, index) => {
        console.log(`Объект ${index + 1}:`);
        console.log('📋 ID:', prop.id);
        console.log('👤 Владелец:', prop.owner || 'ОТСУТСТВУЕТ');
        console.log('📱 Телефон владельца:', prop.ownerPhone || 'ОТСУТСТВУЕТ');
        console.log('📍 Адрес:', `${prop.street || ''}, ${prop.house || ''}`);
      });
    }
    
    return {
      totalClients: clients.length,
      withProperty,
      withoutProperty,
      withAddress,
      totalProperties: properties.length
    };
    
  } catch (error) {
    console.error('❌ Ошибка диагностики:', error);
    return null;
  }
}

// Тестовая функция для создания клиента с данными как из импорта
async function testImportClient() {
  try {
    console.log('🧪 Тестовое создание клиента с данными как из импорта...');
    
    // Симулируем данные из импорта (владелец недвижимости)
    const importClient = {
      name: 'Петров Петр Петрович',
      phone: '79896568542',
      date: '2026-05-02',
      property: 'test123',
      propertyAddress: 'ул. Тестовая, 123',
      price: 5000000,
      propertyType: 'house'
    };
    
    console.log('📋 Данные импорта:', importClient);
    console.log('📋 JSON для отправки:', JSON.stringify(importClient, null, 2));
    
    const result = await window.pb.collection('clients').create(importClient);
    console.log('✅ Клиент из импорта создан:', result);
    window.toast('✅ Клиент из импорта успешно создан');
    
    // Перезагружаем данные
    await initClientsData();
    
  } catch (error) {
    console.error('❌ Ошибка создания клиента из импорта:', error);
    console.error('📋 Данные которые отправлялись:', importClient);
    console.error('📋 JSON:', JSON.stringify(importClient, null, 2));
    console.error('🔍 Детали ошибки:', error.message);
    console.error('🔍 Стек ошибки:', error.stack);
    window.toast('❌ Ошибка создания клиента из импорта');
  }
}

// Функция переключения вкладок клиентов
function switchClientTab(tab) {
  // Удаляем активный класс у всех вкладок
  document.querySelectorAll('.client-tab').forEach(t => t.classList.remove('active'));
  
  // Добавляем активный класс выбранной вкладке
  document.getElementById(`tab-${tab}`).classList.add('active');
  
  // Скрываем все панели
  document.getElementById('ownersStats').style.display = 'none';
  document.getElementById('buyersStats').style.display = 'none';
  document.getElementById('ownersControls').style.display = 'none';
  document.getElementById('buyersControls').style.display = 'none';
  document.getElementById('ownersBody').style.display = 'none';
  document.getElementById('buyersBody').style.display = 'none';
  
  // Показываем выбранную панель
  if (tab === 'owners') {
    document.getElementById('ownersStats').style.display = 'grid';
    document.getElementById('ownersControls').style.display = 'flex';
    document.getElementById('ownersBody').style.display = 'block';
  } else {
    document.getElementById('buyersStats').style.display = 'grid';
    document.getElementById('buyersControls').style.display = 'flex';
    document.getElementById('buyersBody').style.display = 'block';
  }
  
  // Обновляем отображение
  renderClientsByType(tab);
}

// Разделение клиентов по типу
function getClientsByType() {
  const clients = load('clients', []);
  const owners = [];
  const buyers = [];
  
  clients.forEach(client => {
    // Проверяем явное указание типа клиента
    if (client.clientType === 'buyer') {
      buyers.push(client);
    } else if (client.clientType === 'seller') {
      owners.push(client);
    } else {
      // Если тип не указан, используем старую логику
      if (client.property) {
        owners.push(client);
      } else {
        buyers.push(client);
      }
    }
  });
  
  return { owners, buyers };
}

// Обновление статистики клиентов
function updateClientStats() {
  const { owners, buyers } = getClientsByType();
  const properties = load('properties', []);
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  
  // Проверяем существование элементов перед обновлением
  const safeSetText = (id, text) => {
    const element = document.getElementById(id);
    if (element) {
      element.textContent = text;
    }
  };
  
  // Статистика владельцев
  safeSetText('ownersCount', owners.length);
  safeSetText('totalOwners', owners.length);
  safeSetText('ownersWithProperties', owners.filter(o => o.property).length);
  safeSetText('totalOwnerProperties', properties.length);
  safeSetText('newOwners', owners.filter(o => new Date(o.created) > oneWeekAgo).length);
  
  // Статистика покупателей
  safeSetText('buyersCount', buyers.length);
  safeSetText('totalBuyers', buyers.length);
  safeSetText('newBuyers', buyers.filter(b => new Date(b.created) > oneWeekAgo).length);
  
  // Средний бюджет покупателей
  const budgets = buyers.filter(b => b.price).map(b => b.price);
  const avgBudget = budgets.length > 0 ? Math.round(budgets.reduce((a, b) => a + b, 0) / budgets.length) : 0;
  safeSetText('avgBudget', formatPrice(avgBudget));
}

// Отображение клиентов по типу
function renderClientsByType(type) {
  const { owners, buyers } = getClientsByType();
  const clients = type === 'owners' ? owners : buyers;
  
  if (type === 'owners') {
    renderOwnersTable(clients);
    renderOwnersGrid(clients);
  } else {
    renderBuyersTable(clients);
    renderBuyersGrid(clients);
  }
}

// Отображение таблицы владельцев
function renderOwnersTable(owners) {
  const tbody = document.getElementById('ownersTableBody');
  tbody.innerHTML = '';
  
  owners.forEach(owner => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>
        <div class="client-name-cell">
          ${(() => {
            const avatar = generateAvatar(owner.name);
            return `
              <div class="client-avatar-sm" style="background-color: ${avatar.color}; color: white;">
                ${avatar.initials}
              </div>
              <div class="client-name">${owner.name || 'Без имени'}</div>
            `;
          })()}
        </div>
      </td>
      <td>
        <div class="client-contacts">
          <div class="client-phone">${formatPhoneNumber(owner.phone)}</div>
          <div class="client-email">${owner.email || ''}</div>
        </div>
      </td>
      <td>
        <div class="property-info">
          ${owner.property ? `
            <a href="#view-${owner.property}" class="property-link" onclick="window.viewPropertyFromClients('${owner.property}'); return false;">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 6px;">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9z"/>
                  <polyline points="9 22 9 11 15 11"/>
                </svg>
                ${owner.propertyAddress || 'Адрес не указан'}
            </a>
          ` : '<span class="no-property">нет объекта</span>'}
        </div>
      </td>
      <td>
        <div class="price-cell">
          ${owner.price ? formatPrice(owner.price) : 'Не указана'}
        </div>
      </td>
      <td>
        <div class="date-display">${formatDate(owner.created || owner.date)}</div>
      </td>
      <td>
        <div class="client-actions">
          <button class="client-action primary" onclick="window.viewClient('${owner.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                  <circle cx="12" cy="12" r="3"/>
                </svg>
              </button>
              <button class="client-action secondary" onclick="window.editClient('${owner.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
              </button>
              <button class="client-action danger" onclick="window.deleteClient('${owner.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                </svg>
              </button>
        </div>
      </td>
    `;
    tbody.appendChild(row);
  });
}

// Отображение таблицы покупателей
function renderBuyersTable(buyers) {
  const tbody = document.getElementById('buyersTableBody');
  tbody.innerHTML = '';
  
  buyers.forEach(buyer => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>
        <div class="client-name-cell">
          ${(() => {
            const avatar = generateAvatar(buyer.name);
            return `
              <div class="client-avatar-sm" style="background-color: ${avatar.color}; color: white;">
                ${avatar.initials}
              </div>
              <div class="client-name">${buyer.name || 'Без имени'}</div>
            `;
          })()}
        </div>
      </td>
      <td>
        <div class="client-contacts">
          <div class="client-phone">${formatPhoneNumber(buyer.phone)}</div>
          <div class="client-email">${buyer.email || ''}</div>
        </div>
      </td>
      <td>
        <div class="price-cell">
          ${buyer.price ? formatPrice(buyer.price) : 'Не указан'}
        </div>
      </td>
      <td>
        <div class="requirements-cell">
          <div class="property-type">${getPropertyTypeLabel(buyer.propertyType)}</div>
          <div class="property-notes">${buyer.notes || 'Нет требований'}</div>
        </div>
      </td>
            <td>
        <div class="date-display">${formatDate(buyer.created || buyer.date)}</div>
      </td>
      <td>
        <div class="client-actions">
          <button class="client-action primary" onclick="window.viewClient('${buyer.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                  <circle cx="12" cy="12" r="3"/>
                </svg>
              </button>
              <button class="client-action secondary" onclick="window.editClient('${buyer.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
              </button>
              <button class="client-action danger" onclick="window.deleteClient('${buyer.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                </svg>
              </button>
        </div>
      </td>
    `;
    tbody.appendChild(row);
  });
}

// Отображение сетки владельцев (мобильная версия)
function renderOwnersGrid(owners) {
  const grid = document.getElementById('ownersGrid');
  grid.innerHTML = '';
  
  owners.forEach(owner => {
    const card = document.createElement('div');
    card.className = 'client-card';
    card.innerHTML = `
      <div class="client-card-header">
        ${(() => {
          const avatar = generateAvatar(owner.name);
          return `
            <div class="client-avatar" style="background-color: ${avatar.color}; color: white;">
              ${avatar.initials}
            </div>
            <div class="client-info">
              <div class="client-name">${owner.name || 'Без имени'}</div>
              <div class="client-date">${formatDate(owner.created || owner.date)}</div>
            </div>
          `;
        })()}
      </div>
      <div class="client-card-body">
        <div class="client-contacts">
          <div class="client-phone">📞 ${formatPhoneNumber(owner.phone)}</div>
          ${owner.email ? `<div class="client-email">📧 ${owner.email}</div>` : ''}
        </div>
        ${owner.property ? `
          <div class="property-info">
            <div class="property-address">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 6px;">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9z"/>
                  <polyline points="9 22 9 11 15 11"/>
                </svg>
                ${owner.propertyAddress || 'Адрес не указан'}
              </div>
            <div class="property-price">${owner.price ? formatPrice(owner.price) : 'Цена не указана'}</div>
            <button class="property-link-btn" onclick="window.viewPropertyFromClients('${owner.property}')">
              👁️ Посмотреть объект
            </button>
          </div>
        ` : '<div class="no-property">Нет привязанного объекта</div>'}
      </div>
      <div class="client-card-actions">
        <button class="client-action primary" onclick="window.viewClient('${owner.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                  <circle cx="12" cy="12" r="3"/>
                </svg>
              </button>
              <button class="client-action secondary" onclick="window.editClient('${owner.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
              </button>
              <button class="client-action danger" onclick="window.deleteClient('${owner.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                </svg>
              </button>
      </div>
    `;
    grid.appendChild(card);
  });
}

// Отображение сетки покупателей (мобильная версия)
function renderBuyersGrid(buyers) {
  const grid = document.getElementById('buyersGrid');
  grid.innerHTML = '';
  
  buyers.forEach(buyer => {
    const card = document.createElement('div');
    card.className = 'client-card';
    card.innerHTML = `
      <div class="client-card-header">
        <div class="client-name">${buyer.name || 'Без имени'}</div>
        <div class="client-date">${formatDate(buyer.created || buyer.date)}</div>
      </div>
      <div class="client-header">
        ${(() => {
          const avatar = generateAvatar(buyer.name);
          return `
            <div class="client-avatar" style="background-color: ${avatar.color}; color: white;">
              ${avatar.initials}
            </div>
            <div class="client-info">
              <h3>${buyer.name || 'Без имени'}</h3>
              <div class="client-contacts">
                <div class="client-phone">📞 ${formatPhoneNumber(buyer.phone)}</div>
                ${buyer.email ? `<div class="client-email">📧 ${buyer.email}</div>` : ''}
              </div>
            </div>
          `;
        })()}
      </div>
      <div class="client-card-body">
        <div class="buyer-info">
          <div class="budget-info">
            <div class="budget-label">Бюджет:</div>
            <div class="budget-value">${buyer.price ? formatPrice(buyer.price) : 'Не указан'}</div>
          </div>
          <div class="requirements-info">
            <div class="requirements-label">Требования:</div>
            <div class="property-type">${getPropertyTypeLabel(buyer.propertyType)}</div>
            ${buyer.notes ? `<div class="requirements-notes">${buyer.notes}</div>` : ''}
          </div>
                  </div>
      </div>
      <div class="client-card-actions">
        <button class="client-action primary" onclick="window.viewClient('${buyer.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                  <circle cx="12" cy="12" r="3"/>
                </svg>
              </button>
              <button class="client-action secondary" onclick="window.editClient('${buyer.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
              </button>
              <button class="client-action danger" onclick="window.deleteClient('${buyer.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                </svg>
              </button>
      </div>
    `;
    grid.appendChild(card);
  });
}

// Вспомогательные функции
function formatDate(dateString) {
  if (!dateString) return 'Не указана';
  const date = new Date(dateString);
  return date.toLocaleDateString('ru-RU');
}

function formatPrice(price) {
  if (!price) return '0 ₽';
  return new Intl.NumberFormat('ru-RU').format(price) + ' ₽';
}

function getStatusText(status) {
  const statusMap = {
    'active': 'Активный',
    'inactive': 'Неактивный'
  };
  return statusMap[status] || 'Активный'; // По умолчанию активный
}

function getPropertyTypeLabel(type) {
  const typeMap = {
    'flat': 'Квартира',
    'house': 'Дом',
    'land': 'Земельный участок',
    'commercial': 'Коммерческая',
    'room': 'Комната',
    'townhouse': 'Таунхаус',
    'cottage': 'Коттедж',
    'penthouse': 'Пентхаус',
    'studio': 'Студия'
  };
  return typeMap[type] || type || 'Любой тип';
}

function generateAvatar(name) {
  if (!name) return { initials: '?', color: '#6366f1' };
  
  // Получаем инициалы (первые 2 слова)
  const words = name.trim().split(/\s+/);
  let initials = '';
  
  if (words.length >= 2) {
    initials = words[0][0].toUpperCase() + words[1][0].toUpperCase();
  } else if (words.length === 1) {
    initials = words[0].substring(0, 2).toUpperCase();
  } else {
    initials = '?';
  }
  
  // Генерируем цвет на основе имени
  const colors = [
    '#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f97316',
    '#eab308', '#84cc16', '#22c55e', '#14b8a6', '#06b6d4',
    '#0ea5e9', '#3b82f6', '#a855f7', '#d946ef', '#f43f5e'
  ];
  
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  const color = colors[Math.abs(hash) % colors.length];
  
  return { initials, color };
}

// Обновленная основная функция отображения клиентов
function renderClients() {
  updateClientStats();
  const activeTab = document.querySelector('.client-tab.active')?.id?.replace('tab-', '') || 'owners';
  renderClientsByType(activeTab);
}

// Функция для принудительной загрузки клиентов из PocketBase
async function loadClientsFromPocketBase() {
  try {
    console.log('🔄 Загружаю клиентов из PocketBase...');
    
    if (!window.pb) {
      console.error('❌ PocketBase не инициализирован');
      return false;
    }
    
    const clients = await window.pb.collection('clients').getFullList();
    console.log(`📊 Загружено клиентов из PocketBase: ${clients.length}`);
    
    // Сохраняем в localStorage с ожиданием
    await new Promise(resolve => {
      save('clients', clients);
      // Даем время на сохранение
      setTimeout(resolve, 100);
    });
    console.log('✅ Клиенты сохранены в localStorage');
    
    // Проверяем что данные сохранились
    const savedClients = load('clients', []);
    console.log(`📊 Проверка после сохранения: ${savedClients.length} клиентов в localStorage`);
    
    // Обновляем отображение
    renderClients();
    console.log('✅ Отображение клиентов обновлено');
    
    return savedClients.length > 0;
    
  } catch (error) {
    console.error('❌ Ошибка загрузки клиентов из PocketBase:', error);
    return false;
  }
}

// Функция для пошаговой диагностики полей клиента
async function diagnoseClientFields() {
  try {
    console.log('🔍 Пошаговая диагностика полей клиента...');
    
    const baseClient = {
      name: 'Тестовый клиент',
      phone: '+79991234567'
    };
    
    const fields = [
      { name: 'date', value: '2026-05-02T16:02:40.251Z' },
      { name: 'notes', value: 'надо дом\n\nТребования: 20 квадратов' },
      { name: 'price', value: 11000000 },
      { name: 'propertyType', value: 'house' },
      { name: 'status', value: 'active' },
      { name: 'clientType', value: 'buyer' }
    ];
    
    let currentClient = { ...baseClient };
    let lastWorkingClient = { ...baseClient };
    
    for (const field of fields) {
      console.log(`🧪 Пробую добавить поле: ${field.name} = ${field.value}`);
      
      currentClient = { ...currentClient, [field.name]: field.value };
      
      try {
        const result = await window.pb.collection('clients').create(currentClient);
        console.log(`✅ Поле ${field.name} успешно добавлено`);
        
        // Сразу удаляем тестового клиента
        await window.pb.collection('clients').delete(result.id);
        
        lastWorkingClient = { ...currentClient };
        
      } catch (error) {
        console.error(`❌ Ошибка при добавлении поля ${field.name}:`, error);
        console.log('📋 Данные клиента:', currentClient);
        console.log('📋 Последний рабочий клиент:', lastWorkingClient);
        
        // Пробуем без этого поля
        currentClient = { ...lastWorkingClient };
        console.log(`⚠️ Поле ${field.name} вызывает ошибку, пропускаю его`);
      }
    }
    
    console.log('✅ Пошаговая диагностика завершена');
    console.log('📋 Рабочие поля:', lastWorkingClient);
    
    return lastWorkingClient;
    
  } catch (error) {
    console.error('❌ Ошибка пошаговой диагностики:', error);
  }
}

// Функция для диагностики проблемы с созданием клиента
async function diagnoseClientCreation() {
  try {
    console.log('🔍 Диагностика создания клиента...');
    
    // Проверяем коллекцию clients
    console.log('📋 Проверяю коллекцию clients...');
    
    try {
      // Пробуем получить схему коллекции
      const collection = await window.pb.collections.getOne('clients');
      console.log('✅ Коллекция clients найдена:', collection);
      console.log('📋 Поля коллекции:', collection.fields);
      
      // Проверяем обязательные поля
      const requiredFields = collection.fields.filter(field => field.required);
      console.log('⚠️ Обязательные поля:', requiredFields);
      
    } catch (error) {
      console.error('❌ Ошибка при проверке коллекции:', error);
    }
    
    // Пробуем создать минимального клиента
    console.log('🧪 Пробую создать минимального клиента...');
    const minimalClient = {
      name: 'Тестовый клиент',
      phone: '+79991234567'
    };
    
    try {
      const result = await window.pb.collection('clients').create(minimalClient);
      console.log('✅ Минимальный клиент создан:', result.id);
      
      // Сразу удаляем тестового клиента
      await window.pb.collection('clients').delete(result.id);
      console.log('🗑️ Тестовый клиент удален');
      
    } catch (error) {
      console.error('❌ Ошибка создания минимального клиента:', error);
      console.log('📋 Данные минимального клиента:', minimalClient);
    }
    
    // Пробуем создать клиента с полями как в ошибке
    console.log('🧪 Пробую создать клиента с полями из ошибки...');
    const testClient = {
      name: 'Анфиса Анфисовна Фис',
      phone: '79996067896',
      date: '2026-05-02T16:02:40.251Z',
      notes: 'надо дом\n\nТребования: 20 квадратов',
      price: 11000000,
      propertyType: 'house',
      status: 'active',
      clientType: 'buyer'
    };
    
    try {
      const result = await window.pb.collection('clients').create(testClient);
      console.log('✅ Тестовый клиент с полями создан:', result.id);
      
      // Сразу удаляем тестового клиента
      await window.pb.collection('clients').delete(result.id);
      console.log('🗑️ Тестовый клиент с полями удален');
      
    } catch (error) {
      console.error('❌ Ошибка создания клиента с полями:', error);
      console.log('📋 Данные клиента с полями:', testClient);
    }
    
    console.log('✅ Диагностика завершена');
    
  } catch (error) {
    console.error('❌ Ошибка диагностики:', error);
  }
}

// Функция для диагностики статистики новых клиентов
function checkNewClientsStats() {
  try {
    console.log('🔍 Диагностика статистики новых клиентов...');
    
    const clients = load('clients', []);
    console.log(`📊 Всего клиентов: ${clients.length}`);
    
    if (clients.length === 0) {
      console.log('❌ Клиенты не найдены');
      return;
    }
    
    // Текущая дата
    const now = new Date();
    console.log('📅 Текущая дата:', now.toISOString());
    
    // Дата неделю назад
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    console.log('📅 Дата неделю назад:', oneWeekAgo.toISOString());
    
    // Разделяем на владельцев и покупателей
    const { owners, buyers } = getClientsByType();
    
    // Проверяем владельцев
    console.log('\n🏠 Владельцы:');
    owners.forEach((owner, index) => {
      const createdDate = new Date(owner.created);
      const isNew = createdDate > oneWeekAgo;
      console.log(`  ${index + 1}. ${owner.name}`);
      console.log(`     Создан: ${owner.created}`);
      console.log(`     Новый: ${isNew}`);
      console.log('---');
    });
    
    const newOwners = owners.filter(o => new Date(o.created) > oneWeekAgo);
    console.log(`📊 Новых владельцев: ${newOwners.length}`);
    
    // Проверяем покупателей
    console.log('\n🔑 Покупатели:');
    buyers.forEach((buyer, index) => {
      const createdDate = new Date(buyer.created);
      const isNew = createdDate > oneWeekAgo;
      console.log(`  ${index + 1}. ${buyer.name}`);
      console.log(`     Создан: ${buyer.created}`);
      console.log(`     Новый: ${isNew}`);
      console.log('---');
    });
    
    const newBuyers = buyers.filter(b => new Date(b.created) > oneWeekAgo);
    console.log(`📊 Новых покупателей: ${newBuyers.length}`);
    
    console.log('\n📊 Итоговая статистика:');
    console.log(`🏠 Новых владельцев: ${newOwners.length}`);
    console.log(`🔑 Новых покупателей: ${newBuyers.length}`);
    
  } catch (error) {
    console.error('❌ Ошибка диагностики статистики:', error);
  }
}

// Функция для проверки даты в данных клиентов
function checkClientDates() {
  try {
    console.log('🔍 Проверка поля date в данных клиентов...');
    
    const clients = load('clients', []);
    console.log(`📊 Всего клиентов: ${clients.length}`);
    
    if (clients.length === 0) {
      console.log('❌ Клиенты не найдены');
      return;
    }
    
    clients.forEach((client, index) => {
      console.log(`📋 Клиент ${index + 1}:`);
      console.log('  ID:', client.id);
      console.log('  Имя:', client.name);
      console.log('  Поле date:', client.date);
      console.log('  Тип поля date:', typeof client.date);
      console.log('  Дата создания:', client.created);
      console.log('  Дата обновления:', client.updated);
      
      // Проверяем formatDate
      const formattedDate = formatDate(client.date);
      console.log('  Отформатированная дата:', formattedDate);
      
      console.log('---');
    });
    
  } catch (error) {
    console.error('❌ Ошибка проверки дат:', error);
  }
}

// Функция для диагностики отображения клиентов
async function diagnoseClientDisplay() {
  try {
    console.log('🔍 Диагностика отображения клиентов...');
    
    // Проверяем загруженные данные
    const clients = load('clients', []);
    console.log(`📊 Всего клиентов в localStorage: ${clients.length}`);
    
    if (clients.length === 0) {
      console.log('❌ Клиенты не загружены в localStorage');
      console.log('🔄 Пытаюсь загрузить из PocketBase...');
      
      const loaded = await loadClientsFromPocketBase();
      if (!loaded) {
        console.error('❌ Не удалось загрузить клиентов из PocketBase');
        return;
      }
      
      // Повторно проверяем после загрузки
      const reloadedClients = load('clients', []);
      console.log(`📊 После загрузки: ${reloadedClients.length} клиентов`);
    }
    
    // Показываем пример клиента
    const finalClients = load('clients', []);
    if (finalClients.length > 0) {
      console.log('📋 Пример клиента:', finalClients[0]);
    }
    
    // Проверяем разделение на владельцев и покупателей
    const { owners, buyers } = getClientsByType();
    console.log(`🏠 Владельцев: ${owners.length}`);
    console.log(`🔑 Покупателей: ${buyers.length}`);
    
    if (owners.length > 0) {
      console.log('📋 Пример владельца:', owners[0]);
    }
    
    if (buyers.length > 0) {
      console.log('📋 Пример покупателя:', buyers[0]);
    }
    
    // Проверяем HTML элементы
    const ownersTableBody = document.getElementById('ownersTableBody');
    const buyersTableBody = document.getElementById('buyersTableBody');
    
    console.log('🏠 Элемент ownersTableBody:', ownersTableBody ? 'существует' : 'ОТСУТСТВУЕТ');
    console.log('🔑 Элемент buyersTableBody:', buyersTableBody ? 'существует' : 'ОТСУТСТВУЕТ');
    
    // Проверяем активную вкладку
    const activeTab = document.querySelector('.client-tab.active');
    console.log('📋 Активная вкладка:', activeTab?.id || 'нет активной вкладки');
    
    // Принудительно обновляем отображение
    console.log('🔄 Принудительно обновляю отображение...');
    renderClients();
    
    console.log('✅ Диагностика завершена');
    
  } catch (error) {
    console.error('❌ Ошибка диагностики:', error);
  }
}

// Экспорт в глобальную область видимости
window.initClientsData = initClientsData;
window.renderClients = renderClients;
window.renderBlacklist = renderBlacklist;
window.openAddClient = openAddClient;
window.openAddClientModal = openAddClientModal;
window.openAddSeller = openAddSeller;
window.openAddBuyer = openAddBuyer;
window.closeClientModal = closeClientModal;
window.editClient = editClient;
window.viewClient = viewClient;
window.deleteClient = deleteClient;
window.openAddBlacklist = openAddBlacklist;
window.viewBlacklist = viewBlacklist;
window.removeFromBlacklist = removeFromBlacklist;
window.importClients = importClients;
window.extractClientsFromProperties = extractClientsFromProperties;
window.saveClient = saveClient;
window.addInteraction = addInteraction;
window.exportClients = exportClients;
window.filterClients = filterClients;
window.filterOwners = filterOwners;
window.filterBuyers = filterBuyers;
window.updateClientsStats = updateClientsStats;
window.testCreateClient = testCreateClient;
window.testImportClient = testImportClient;
window.testClientsCollection = testClientsCollection;
window.analyzeClientsCollection = analyzeClientsCollection;
window.analyzePropertiesFields = analyzePropertiesFields;
window.analyzeCollectionStructure = analyzeCollectionStructure;
window.analyzePropertiesOwnerFields = analyzePropertiesOwnerFields;
window.autoCreateClientFromProperty = autoCreateClientFromProperty;
window.viewPropertyFromClients = viewPropertyFromClients;
window.diagnoseClients = diagnoseClients;
window.testClientStructure = testClientStructure;
window.removeDuplicateClients = removeDuplicateClients;
window.testPropertyUpdate = testPropertyUpdate;
window.testRealPropertyUpdate = testRealPropertyUpdate;
window.switchClientTab = switchClientTab;
window.getClientsByType = getClientsByType;
window.updateClientStats = updateClientStats;
window.renderClientsByType = renderClientsByType;
window.diagnoseClientDisplay = diagnoseClientDisplay;
window.loadClientsFromPocketBase = loadClientsFromPocketBase;
window.checkClientDates = checkClientDates;
window.checkNewClientsStats = checkNewClientsStats;
window.toggleClientType = toggleClientType;
window.diagnoseClientCreation = diagnoseClientCreation;
window.diagnoseClientFields = diagnoseClientFields;
window.clearBlacklist = clearBlacklist;
window.exportBlacklist = exportBlacklist;
window.saveBlacklistHero = saveBlacklistHero;

// Простая тестовая функция
window.testBlacklist = function() {
  console.log('🧪 Тест черного списка работает!');
  alert('Тест черного списка работает!');
};

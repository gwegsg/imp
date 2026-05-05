function renderDevs() {
  const devs = load('developers', []);
  const props = load('properties', []);
  document.getElementById('devsMeta').textContent = `${devs.length} компаний в базе`;
  document.getElementById('badgeDevs').textContent = devs.length;
  
  const grid = document.getElementById('devsGrid');
  if (!grid) return;
  
  if (!devs.length) {
    grid.innerHTML = `
      <div class="dev-empty">
        <div class="dev-empty-icon">🏗</div>
        <div class="dev-empty-title">Нет застройщиков</div>
        <div class="dev-empty-text">Застройщики добавятся автоматически при создании объектов от застройщика или вручную через кнопку "Добавить"</div>
      </div>
    `;
    return;
  }
  
  grid.innerHTML = devs.map(d => {
    const devProperties = props.filter(p => p.dev === d.name);
    const count = devProperties.length;
    const initials = d.name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
    
    // Формируем связанные объекты
    const propertiesList = devProperties.slice(0, 3).map(prop => {
      const address = prop.street && prop.house ? `${prop.street}, ${prop.house}` : 'Адрес не указан';
      return `
      <div class="property-info">
        <a href="#view-${prop.id}" class="property-link" onclick="window.viewPropertyFromClients('${prop.id}'); return false;">
          <div class="property-address">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 6px;">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9z"/>
                  <polyline points="9 22 9 11 15 11"/>
                </svg>
                ${address}
              </div>
          <div class="property-price">${prop.price ? formatPrice(prop.price) : 'Цена не указана'}</div>
          <div class="property-view-hint">👁️ Посмотреть объект</div>
        </a>
      </div>
    `;
    }).join('');
    
    return `
      <div class="dev-card">
        <div class="dev-card-header">
          <div class="dev-avatar">${initials}</div>
          <div class="dev-info">
            <div class="dev-name">${d.name}</div>
            ${d.phone ? `<div class="dev-phone">📱 ${d.phone}</div>` : ''}
            ${d.site ? `<a href="${d.site}" target="_blank" class="dev-site">🌐 ${d.site}</a>` : ''}
            ${d.addr ? `<div class="dev-address">📍 ${d.addr}</div>` : ''}
          </div>
        </div>
        
        ${devProperties.length > 0 ? `
          <div class="dev-properties">
            <div class="properties-title">🏠 Связанные объекты (${devProperties.length})</div>
            ${propertiesList}
            ${devProperties.length > 3 ? `
              <div class="more-properties">
                <span class="more-text">... и еще ${devProperties.length - 3} объектов</span>
              </div>
            ` : ''}
          </div>
        ` : ''}
        
        <div class="dev-stats">
          <div class="dev-count">
            <div class="dev-count-num">${count}</div>
            <div class="dev-count-lbl">объектов</div>
          </div>
          <div class="dev-actions">
            <div class="dev-action edit" onclick="editDev('${d.id}')" title="Редактировать">✎</div>
            <div class="dev-action del" onclick="deleteDev('${d.id}')" title="Удалить">🗑️</div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function openAddDev() {
  document.getElementById('devModalId').value = '';
  ['devName','devPhone','devAddr','devSite'].forEach(id => document.getElementById(id).value = '');
  openModal('devModal');
}

function editDev(id) {
  const d = load('developers', []).find(x => x.id === id);
  if (!d) return;
  document.getElementById('devModalId').value = d.id;
  document.getElementById('devName').value = d.name;
  document.getElementById('devPhone').value = d.phone || '';
  document.getElementById('devAddr').value = d.addr || '';
  document.getElementById('devSite').value = d.site || '';
  openModal('devModal');
}

async function saveDev() {
  const name = document.getElementById('devName').value.trim();
  if (!name) { toast('Укажите название застройщика', 'error'); return; }
  const editId = document.getElementById('devModalId').value; // строка
  const data = {
    name,
    phone: document.getElementById('devPhone').value,
    addr: document.getElementById('devAddr').value,
    site: document.getElementById('devSite').value
  };
  try {
    if (editId) {
      // Редактирование существующего застройщика
      await window.pb.collection('developers').update(editId, data);
      toast('Застройщик обновлён', 'success');
    } else {
      // Проверяем на дубликаты перед созданием нового
      const existingDevs = await window.pb.collection('developers').getFullList({
        filter: `name ~ "${name}"`
      });
      
      if (existingDevs.length > 0) {
        toast('Застройщик с таким названием уже существует', 'error');
        return;
      }
      
      await window.pb.collection('developers').create(data);
      toast('Застройщик добавлен', 'success');
    }
    closeModal('devModal');
    await window.loadAllFromPB();
    refreshDevelopers();
  } catch (e) {
    console.error('Ошибка сохранения застройщика:', e);
    toast('Ошибка сохранения', 'error');
  }
}

async function deleteDev(id) {
  if (!confirm('Удалить застройщика?')) return;
  try {
    await window.pb.collection('developers').delete(id);
    toast('Застройщик удалён');
    await window.loadAllFromPB();
    refreshDevelopers();
  } catch (e) {
    console.error('Ошибка удаления застройщика:', e);
    toast('Ошибка удаления', 'error');
  }
}

// Функция фильтрации застройщиков
function filterDevelopers() {
  const searchTerm = document.getElementById('devsSearch')?.value.toLowerCase().trim() || '';
  const filterCount = document.getElementById('devsFilterCount');
  const grid = document.getElementById('devsGrid');
  
  if (!grid) return;
  
  const devs = load('developers', []);
  const props = load('properties', []);
  
  // Фильтруем застройщиков
  const filteredDevs = devs.filter(d => {
    if (!searchTerm) return true;
    
    const nameMatch = d.name?.toLowerCase().includes(searchTerm);
    const phoneMatch = d.phone?.toLowerCase().includes(searchTerm);
    const addrMatch = d.addr?.toLowerCase().includes(searchTerm);
    const siteMatch = d.site?.toLowerCase().includes(searchTerm);
    
    return nameMatch || phoneMatch || addrMatch || siteMatch;
  });
  
  // Обновляем счетчик
  if (filterCount) {
    filterCount.textContent = `Найдено: ${filteredDevs.length}`;
  }
  
  // Отображаем отфильтрованные застройщиков
  if (filteredDevs.length === 0) {
    grid.innerHTML = `
      <div class="dev-empty">
        <div class="dev-empty-icon">🔍</div>
        <div class="dev-empty-title">Ничего не найдено</div>
        <div class="dev-empty-text">Попробуйте изменить поисковый запрос</div>
      </div>
    `;
  } else {
    grid.innerHTML = filteredDevs.map(d => {
      const devProperties = props.filter(p => p.dev === d.name);
      const count = devProperties.length;
      const initials = d.name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
      
      // Формируем связанные объекты
      const propertiesList = devProperties.slice(0, 3).map(prop => {
        const address = prop.street && prop.house ? `${prop.street}, ${prop.house}` : 'Адрес не указан';
        return `
        <div class="property-info">
          <a href="#view-${prop.id}" class="property-link" onclick="window.viewPropertyFromClients('${prop.id}'); return false;">
            <div class="property-address">🏠 ${address}</div>
            <div class="property-price">${prop.price ? formatPrice(prop.price) : 'Цена не указана'}</div>
            <div class="property-view-hint">👁️ Посмотреть объект</div>
          </a>
        </div>
      `;
      }).join('');
      
      return `
        <div class="dev-card">
          <div class="dev-card-header">
            <div class="dev-avatar">${initials}</div>
            <div class="dev-info">
              <div class="dev-name">${d.name}</div>
              ${d.phone ? `<div class="dev-phone">📱 ${d.phone}</div>` : ''}
              ${d.site ? `<a href="${d.site}" target="_blank" class="dev-site">🌐 ${d.site}</a>` : ''}
              ${d.addr ? `<div class="dev-address">📍 ${d.addr}</div>` : ''}
            </div>
          </div>
          
          ${devProperties.length > 0 ? `
            <div class="dev-properties">
              <div class="properties-title">🏠 Связанные объекты (${devProperties.length})</div>
              ${propertiesList}
              ${devProperties.length > 3 ? `
                <div class="more-properties">
                  <span class="more-text">... и еще ${devProperties.length - 3} объектов</span>
                </div>
              ` : ''}
            </div>
          ` : ''}
          
          <div class="dev-stats">
            <div class="dev-count">
              <div class="dev-count-num">${count}</div>
              <div class="dev-count-lbl">объектов</div>
            </div>
            <div class="dev-actions">
              <div class="dev-action edit" onclick="editDev('${d.id}')" title="Редактировать">✎</div>
              <div class="dev-action del" onclick="deleteDev('${d.id}')" title="Удалить">🗑️</div>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }
}

// Функция обновления отображения застройщиков
function refreshDevelopers() {
  const filterCount = document.getElementById('devsFilterCount');
  const grid = document.getElementById('devsGrid');
  
  if (!grid) return;
  
  const devs = load('developers', []);
  const props = load('properties', []);
  
  // Обновляем счетчик
  if (filterCount) {
    filterCount.textContent = `Всего: ${devs.length}`;
  }
  
  // Вызываем фильтрацию для обновления отображения
  filterDevelopers();
  
  // Обновляем счетчики в навигации
  document.getElementById('badgeDevs').textContent = devs.length;
}

// Функция очистки дубликатов застройщиков
async function cleanupDuplicateDevelopers() {
  try {
    toast('Начинаю очистку дубликатов застройщиков...', 'info');
    
    // Получаем всех застройщиков из базы
    const allDevs = await window.pb.collection('developers').getFullList();
    const devGroups = {};
    
    // Группируем застройщиков по имени (без учета регистра)
    allDevs.forEach(dev => {
      const normalizedName = dev.name.toLowerCase().trim();
      if (!devGroups[normalizedName]) {
        devGroups[normalizedName] = [];
      }
      devGroups[normalizedName].push(dev);
    });
    
    let deletedCount = 0;
    let updatedCount = 0;
    
    // Обрабатываем каждую группу дубликатов
    for (const [normalizedName, duplicates] of Object.entries(devGroups)) {
      if (duplicates.length > 1) {
        console.log(`🔍 Найдены дубликаты застройщика: "${duplicates[0].name}" (${duplicates.length} шт.)`);
        
        // Находим самый полный профиль (с максимальным количеством заполненных полей)
        let bestDev = duplicates[0];
        let bestScore = 0;
        
        duplicates.forEach(dev => {
          const score = (dev.phone ? 1 : 0) + (dev.addr ? 1 : 0) + (dev.site ? 1 : 0);
          if (score > bestScore) {
            bestScore = score;
            bestDev = dev;
          }
        });
        
        console.log(`✅ Выбран лучший профиль: ${bestDev.name} (ID: ${bestDev.id})`);
        
        // Объединяем данные из всех дубликатов
        const mergedData = {
          name: bestDev.name,
          phone: bestDev.phone || '',
          addr: bestDev.addr || '',
          site: bestDev.site || ''
        };
        
        // Собираем уникальные данные из всех дубликатов
        duplicates.forEach(dev => {
          if (dev.phone && !mergedData.phone) mergedData.phone = dev.phone;
          if (dev.addr && !mergedData.addr) mergedData.addr = dev.addr;
          if (dev.site && !mergedData.site) mergedData.site = dev.site;
        });
        
        // Обновляем лучший профиль объединенными данными
        await window.pb.collection('developers').update(bestDev.id, mergedData);
        updatedCount++;
        
        // Удаляем остальные дубликаты
        for (const dev of duplicates) {
          if (dev.id !== bestDev.id) {
            await window.pb.collection('developers').delete(dev.id);
            deletedCount++;
            console.log(`🗑️ Удален дубликат: ${dev.name} (ID: ${dev.id})`);
          }
        }
      }
    }
    
    // Перезагружаем данные
    await window.loadAllFromPB();
    refreshDevelopers();
    
    toast(`Очистка завершена: обновлено ${updatedCount}, удалено ${deletedCount} дубликатов`, 'success');
    console.log(`✅ Очистка дубликатов завершена. Обновлено: ${updatedCount}, удалено: ${deletedCount}`);
    
  } catch (e) {
    console.error('Ошибка очистки дубликатов:', e);
    toast('Ошибка очистки дубликатов', 'error');
  }
}

// Функция экспорта застройщиков
function exportDevelopers() {
  const devs = load('developers', []);
  const props = load('properties', []);
  
  if (devs.length === 0) {
    toast('Нет застройщиков для экспорта', 'error');
    return;
  }
  
  const data = devs.map(d => {
    const count = props.filter(p => p.dev === d.name).length;
    return {
      'Наименование': d.name,
      'Телефон': d.phone || '',
      'Адрес': d.addr || '',
      'Сайт': d.site || '',
      'Количество объектов': count
    };
  });
  
  const csv = convertToCSV(data);
  downloadCSV(csv, 'developers.csv');
  toast('Застройщики экспортированы', 'success');
}

window.renderDevs = renderDevs;
window.openAddDev = openAddDev;
window.editDev = editDev;
window.saveDev = saveDev;
window.deleteDev = deleteDev;
window.filterDevelopers = filterDevelopers;
window.refreshDevelopers = refreshDevelopers;
window.exportDevelopers = exportDevelopers;
window.cleanupDuplicateDevelopers = cleanupDuplicateDevelopers;
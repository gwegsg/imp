let _pendingPhotos = [];

function openAddProp() {
  // Сбрасываем все поля формы
  document.getElementById('propId').value = '';
  
  ['propType','propSecondary','propCity','propStreet','propHouse','propDesc','propComment','propDev','propDevPhone','propOwner','propOwnerPhone'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = el.tagName === 'SELECT' ? el.options[0].value : '';
  });
  
  ['propSq','propPrice','propLat','propLng','propLatManual','propLngManual'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  
  document.getElementById('propSqm').value = '';
  document.getElementById('propMortgage').checked = false;
  document.getElementById('propFlag').checked = false;
  document.getElementById('propFacade').checked = false;
  
  const geocodeStatus = document.getElementById('geocodeStatus');
  if (geocodeStatus) {
    geocodeStatus.innerHTML = '<span class="status-icon">📍</span><span class="status-text">Координаты определятся автоматически по адресу</span>';
  }
  
  _pendingPhotos = [];
  window._pendingPhotos = _pendingPhotos;
  renderPhotoPreview();

  calcSqm();
  toggleSellerFields();
  document.getElementById('propSeller').onchange = toggleSellerFields;
  
  // Используем новую пошаговую систему
  window.currentStep = 1;
  window.propertyData = {};
  openModal('propModalStep1');
}

function editProp(id) {
  const props = load('properties', []);
  const p = props.find(x => x.id === id);
  if (!p) return;
  
  document.getElementById('propId').value = p.id;
  document.getElementById('propType').value = p.type;
  document.getElementById('propSecondary').value = p.secondary ? 'secondary' : 'new';
  document.getElementById('propCity').value = p.city;
  updateDistricts();
  setTimeout(() => document.getElementById('propDistrict').value = p.district, 10);
  document.getElementById('propSeller').value = p.seller;
  document.getElementById('propStreet').value = p.street;
  document.getElementById('propHouse').value = p.house;
  document.getElementById('propSq').value = p.sq || '';
  document.getElementById('propPrice').value = p.price || '';
  document.getElementById('propMortgage').checked = p.mortgage;
  document.getElementById('propFlag').checked = p.flag;
  document.getElementById('propFacade').checked = p.facade;
  document.getElementById('propDev').value = p.dev || '';
  document.getElementById('propDevPhone').value = p.devPhone || '';
  document.getElementById('propOwner').value = p.owner || '';
  document.getElementById('propOwnerPhone').value = p.ownerPhone || '';
  document.getElementById('propDesc').value = p.desc || '';
  document.getElementById('propComment').value = p.comment || '';
  document.getElementById('propLat').value = p.lat || '';
  document.getElementById('propLng').value = p.lng || '';
  // Опциональные поля для ручного ввода координат
  const latManualEl = document.getElementById('propLatManual');
  const lngManualEl = document.getElementById('propLngManual');
  if (latManualEl) latManualEl.value = p.lat || '';
  if (lngManualEl) lngManualEl.value = p.lng || '';
  
  const geocodeStatus = document.getElementById('geocodeStatus');
  if (geocodeStatus) {
    geocodeStatus.innerHTML = p.lat ? `<span class="status-icon">✅</span><span class="status-text">${p.street}, ${p.house}</span>` : '<span class="status-icon">📍</span><span class="status-text">Координаты определятся автоматически по адресу</span>';
  }

  _pendingPhotos = (p.photos || []).map(url => ({ url, isExisting: true }));
  window._pendingPhotos = _pendingPhotos;
  renderPhotoPreview();

  calcSqm();
  toggleSellerFields();
  document.getElementById('propSeller').onchange = toggleSellerFields;
  
  // Для редактирования используем пошаговую систему, но сразу переходим к шагу 3
  currentStep = 3;
  propertyData = {};
  saveCurrentStepData();
  openModal('propModalStep3');
  updateProgressBar();
}

function toggleSellerFields() {
  const sellerEl = document.getElementById('propSeller');
  const devRowEl = document.getElementById('devRow');
  const devPhoneRowEl = document.getElementById('devPhoneRow');
  const ownerRowEl = document.getElementById('ownerRow');
  const ownerPhoneRowEl = document.getElementById('ownerPhoneRow');
  
  // Проверяем существование элементов
  if (!sellerEl) {
    console.warn('⚠️ Элемент propSeller не найден');
    return;
  }
  
  const isDev = sellerEl.value === 'developer';
  
  if (devRowEl) devRowEl.style.display = isDev ? '' : 'none';
  if (devPhoneRowEl) devPhoneRowEl.style.display = isDev ? '' : 'none';
  if (ownerRowEl) ownerRowEl.style.display = isDev ? 'none' : '';
  if (ownerPhoneRowEl) ownerPhoneRowEl.style.display = isDev ? 'none' : '';
}

function updateDistricts() {
  const cityEl = document.getElementById('propCity');
  const selEl = document.getElementById('propDistrict');
  
  // Проверяем существование элементов
  if (!cityEl || !selEl) {
    console.warn('⚠️ Элементы propCity или propDistrict не найдены');
    return;
  }
  
  const city = cityEl.value;
  const dists = DISTRICTS[city] || [];
  selEl.innerHTML = dists.map(d => `<option value="${d}">${d}</option>`).join('');
}

function calcSqm() {
  const sqEl = document.getElementById('propSq');
  const priceEl = document.getElementById('propPrice');
  const sqmEl = document.getElementById('propSqm');
  
  // Проверяем существование элементов
  if (!sqEl || !priceEl || !sqmEl) {
    console.warn('⚠️ Элементы для расчета цены за м² не найдены');
    return;
  }
  
  const sq = parseFloat(sqEl.value);
  const price = parseFloat(priceEl.value);
  if (sq && price) {
    sqmEl.value = new Intl.NumberFormat('ru-RU').format(Math.round(price / sq)) + ' ₽';
  } else {
    sqmEl.value = '';
  }
}

function handlePhotoFiles(files) {
  console.log('handlePhotoFiles called with files:', files.length);
  Array.from(files).forEach(file => {
    if (!file.type.startsWith('image/')) return;
    console.log('Processing file:', file.name);
    const r = new FileReader();
    r.onload = e => {
      _pendingPhotos.push({ file, dataUrl: e.target.result, isNew: true });
      // Обновляем ссылку в window чтобы синхронизировать
      window._pendingPhotos = _pendingPhotos;
      console.log('Photo added to _pendingPhotos. Total count:', _pendingPhotos.length);
      console.log('window._pendingPhotos after push:', window._pendingPhotos);
      renderPhotoPreview();
    };
    r.readAsDataURL(file);
  });
  document.getElementById('photoInput').value = '';
}

function removePhoto(idx) {
  _pendingPhotos.splice(idx, 1);
  // Обновляем ссылку в window чтобы синхронизировать
  window._pendingPhotos = _pendingPhotos;
  renderPhotoPreview();
}

function renderPhotoPreview() {
  const prev = document.getElementById('photoPreview');
  if (!prev) {
    // Элемент photoPreview не найден, возможно мы убрали его из HTML
    // В этом случае ничего не делаем, так как фото теперь в отдельном окне
    return;
  }
  prev.innerHTML = '';
  _pendingPhotos.forEach((item, i) => {
    const src = item.isNew ? item.dataUrl : item.url;
    const wrap = document.createElement('div');
    wrap.className = 'photo-thumb-wrap';
    wrap.innerHTML = `<img class="photo-thumb" src="${src}" onerror="this.src=''">${i === 0 ? '<div class="photo-thumb-main">Главное</div>' : ''}<button class="photo-thumb-del" onclick="removePhoto(${i})" title="Удалить фото">✕</button>`;
    prev.appendChild(wrap);
  });
}

function initPhotoDropZone() {
  const area = document.getElementById('photoUploadArea');
  area.addEventListener('click', () => document.getElementById('photoInput').click());
  area.addEventListener('dragover', e => { e.preventDefault(); area.style.borderColor = 'var(--accent)'; });
  area.addEventListener('dragleave', () => { area.style.borderColor = ''; });
  area.addEventListener('drop', e => {
    e.preventDefault();
    area.style.borderColor = '';
    handlePhotoFiles(e.dataTransfer.files);
  });
}

async function closePropertyWizard() {
  closeModal('propModalStep1');
  closeModal('propModalStep2');
  closeModal('propModalStep3');
}

async function saveProp() {
  const street = document.getElementById('propStreet').value.trim();
  const house = document.getElementById('propHouse').value.trim();
  const price = parseFloat(document.getElementById('propPrice').value);
  if (!street || !house || !price) {
    toast('Заполните обязательные поля: улица, номер, цена', 'error');
    return;
  }

  const btnSave = document.getElementById('btnSaveProp');
  btnSave.disabled = true;
  btnSave.textContent = 'Сохранение...';

  let editId = document.getElementById('propId').value.trim();
  // Определяем это новый объект или редактирование
  const isNewObject = !editId;
  if (isNewObject) {
    editId = '';
    document.getElementById('propId').value = '';
  }

  const seller = document.getElementById('propSeller').value;
  const devName = document.getElementById('propDev').value.trim();

  // Авто-добавление застройщика (только если PB доступен)
  if (seller === 'developer' && devName && window.pb.authToken && currentUser.pbId) {
    try {
      // Проверяем существует ли застройщик в базе данных
      const existingDevs = await window.pb.collection('developers').getFullList({
        filter: `name ~ "${devName}"`
      });
      
      if (existingDevs.length === 0) {
        // Застройщик не найден, создаем нового
        const newDev = await window.pb.collection('developers').create({
          name: devName,
          phone: document.getElementById('propDevPhone').value,
          addr: '', site: ''
        });
        _developers.push({ id: newDev.id, name: newDev.name, phone: newDev.phone || '', addr: '', site: '' });
        toast('Застройщик автоматически добавлен');
        console.log('✅ Создан новый застройщик:', newDev.name);
      } else {
        // Застройщик уже существует, используем существующего
        console.log('ℹ️ Застройщик уже существует:', existingDevs[0].name);
        // Обновляем локальный список если нужно
        if (!_developers.find(d => d.id === existingDevs[0].id)) {
          _developers.push(existingDevs[0]);
        }
      }
    } catch (e) {
      console.error('Ошибка работы с застройщиком:', e);
    }
  }

  const lat = parseFloat(document.getElementById('propLat').value) || null;
  const lng = parseFloat(document.getElementById('propLng').value) || null;
  
  console.log('🎯 Координаты из формы:', lat, lng);
  
  // Автоматическое определение города и района по координатам
  if (lat && lng) {
    console.log('🚀 Начинаем автоматическое определение города и района');
    
    // Сначала определяем город
    const autoCity = await getCityByCoords(lat, lng);
    console.log('🏙️ Результат определения города:', autoCity);
    if (autoCity) {
      document.getElementById('propCity').value = autoCity;
      console.log('✅ Город установлен в форме:', autoCity);
      updateDistricts(); // Обновляем список районов для нового города
      
      // Затем определяем район
      const autoDistrict = await getDistrictByCoords(lat, lng);
      console.log('🏘️ Результат определения района:', autoDistrict);
      if (autoDistrict) {
        // Небольшая задержка чтобы успел обновиться список районов
        setTimeout(() => {
          document.getElementById('propDistrict').value = autoDistrict;
          console.log('✅ Район установлен в форме:', autoDistrict);
        },100);
      }
    } else {
      console.log('❌ Город не определен или адрес вне Ростовской области');
      // Показываем пользователю сообщение о проблеме
      const status = document.getElementById('geocodeStatus');
      if (status) {
        status.textContent = '⚠️ Адрес вне Ростовской области. Укажите координаты в пределах Ростовской области.';
        status.className = 'geocode-status error';
      }
    }
  } else {
    console.log('⚠️ Координаты не указаны');
  }

  // Собираем общие данные
  const getCommonData = () => ({
    type: document.getElementById('propType').value,
    secondary: document.getElementById('propSecondary').value === 'secondary',
    city: document.getElementById('propCity').value,
    district: document.getElementById('propDistrict').value,
    seller,
    street,
    house,
    sq: parseFloat(document.getElementById('propSq').value) || 0,
    price,
    mortgage: document.getElementById('propMortgage').checked,
    flag: document.getElementById('propFlag').checked,
    facade: document.getElementById('propFacade').checked,
    dev: devName,
    devPhone: document.getElementById('propDevPhone').value,
    owner: document.getElementById('propOwner').value.trim(),
    ownerPhone: document.getElementById('propOwnerPhone').value.trim(),
    desc: document.getElementById('propDesc').value.trim(),
    comment: document.getElementById('propComment').value.trim(),
    lat,
    lng,
    addedBy: currentUser.name.split(' ').slice(0, 2).map((w, i) => i === 0 ? w : w[0] + '.').join(' '),
    date: new Date().toISOString().split('T')[0],
    photos: _pendingPhotos.map(p => p.isNew ? p.dataUrl : p.url)
  });

  const localData = {
    id: editId || crypto.randomUUID(),
    ...getCommonData(),
    user: editId ? undefined : (currentUser.pbId || currentUser.id)
  };

  // Функция локального сохранения (используется как fallback)
  const saveLocal = () => {
    if (editId) {
      const idx = _properties.findIndex(p => p.id === editId);
      if (idx !== -1) {
        const old = _properties[idx];
        _properties[idx] = { ...old, ...localData, id: old.id };
      }
    } else {
      _properties.push(localData);
      // Добавить маркер для нового объекта
      if (lat && lng) {
        addSinglePin(localData);
      }
    }
    toast(editId ? 'Объект обновлён (локально)' : 'Объект добавлен (локально)', 'success');
    closePropertyWizard();
    refreshAll();
    savePropertiesToLocal();
  };

  // Проверка возможности отправки на сервер
  const canSendToServer = window.pb.authToken && currentUser.pbId;

  // Если не можем отправить, сохраняем локально
  if (!canSendToServer) {
    saveLocal();
    btnSave.disabled = false;
    btnSave.textContent = 'Сохранить объект';
    return;
  }

  // Попытка отправки на сервер
  let savedRecord;
  try {
    const newPhotos = _pendingPhotos.filter(p => p.isNew);

    if (newPhotos.length > 0) {
      const fd = new FormData();
      fd.append('type', document.getElementById('propType').value);
      fd.append('secondary', document.getElementById('propSecondary').value === 'secondary');
      fd.append('city', document.getElementById('propCity').value);
      fd.append('district', document.getElementById('propDistrict').value);
      fd.append('seller', seller);
      fd.append('street', street);
      fd.append('house', house);
      fd.append('sq', parseFloat(document.getElementById('propSq').value) || 0);
      fd.append('price', price);
      fd.append('mortgage', document.getElementById('propMortgage').checked);
      fd.append('flag', document.getElementById('propFlag').checked);
      fd.append('facade', document.getElementById('propFacade').checked);
      fd.append('dev', devName);
      fd.append('devPhone', document.getElementById('propDevPhone').value);
      fd.append('owner', document.getElementById('propOwner').value.trim());
      fd.append('ownerPhone', document.getElementById('propOwnerPhone').value.trim());
      fd.append('desc', document.getElementById('propDesc').value.trim());
      fd.append('comment', document.getElementById('propComment').value.trim());
      if (lat) fd.append('lat', lat);
      if (lng) fd.append('lng', lng);
      const existing = editId ? _properties.find(p => p.id === editId) : null;
      if (!editId || (existing && !existing.userId)) {
        fd.append('user', currentUser.pbId);
      }
      fd.append('addedBy', currentUser.name.split(' ').slice(0, 2).map((w, i) => i === 0 ? w : w[0] + '.').join(' '));
      fd.append('date', new Date().toISOString().split('T')[0]);
      newPhotos.forEach(item => fd.append('photos', item.file));

      if (editId) {
        savedRecord = await window.pb.collection('properties').update(editId, fd);
      } else {
        savedRecord = await window.pb.collection('properties').create(fd);
      }
    } else {
      const existing = editId ? _properties.find(p => p.id === editId) : null;
      const data = {
        ...getCommonData(),
      };
      
      // Исключаем поле photos при обновлении чтобы избежать ошибки 400
      if (editId) {
        delete data.photos;
        console.log('🔄 Поле photos исключено из данных обновления');
      }
      if (!editId || (existing && !existing.userId)) {
        data.user = currentUser.pbId;
      }

      if (editId) {
        console.log('💾 Обновление объекта недвижимости...');
        console.log('📋 ID объекта для обновления:', editId);
        console.log('📋 Данные из формы:', data);
        console.log('📋 JSON для отправки:', JSON.stringify(data, null, 2));
        
        try {
          savedRecord = await window.pb.collection('properties').update(editId, data);
          console.log('✅ Объект успешно обновлен:', savedRecord.id);
        } catch (updateError) {
          console.error('❌ Ошибка обновления объекта:', updateError);
          console.error('📋 Данные которые отправлялись:', data);
          console.error('📋 JSON:', JSON.stringify(data, null, 2));
          console.error('🔍 Детали ошибки:', updateError.message);
          throw updateError;
        }
      } else {
        console.log('💾 Создание нового объекта недвижимости...');
        console.log('📋 Данные из формы:', data);
        
        try {
          savedRecord = await window.pb.collection('properties').create(data);
          console.log('✅ Объект успешно создан:', savedRecord.id);
        } catch (createError) {
          console.error('❌ Ошибка создания объекта:', createError);
          console.error('📋 Данные которые отправлялись:', data);
          console.error('📋 JSON:', JSON.stringify(data, null, 2));
          console.error('🔍 Детали ошибки:', createError.message);
          throw createError;
        }
      }
    }

    // Успешное сохранение на сервер
    closePropertyWizard();
    await window.loadAllFromPB();
    refreshAll();
    savePropertiesToLocal();

    // Автоматически создаем клиента если это новый объект и есть данные владельца
    if (!editId && window.autoCreateClientFromProperty) {
      try {
        // Получаем данные сохраненного объекта
        const propertyData = savedRecord;
        console.log('🔄 Создаю клиента из нового объекта недвижимости...');
        
        // Вызываем функцию автоматического создания клиента
        await window.autoCreateClientFromProperty(propertyData);
        
      } catch (error) {
        console.error('❌ Ошибка автоматического создания клиента:', error);
      }
    }

    toast(editId ? 'Объект обновлён' : 'Объект добавлен', 'success');

  } catch (e) {
    console.error('Ошибка сохранения на сервер:', e);
    // Fallback: сохраняем локально, чтобы объект не пропал
    saveLocal();
  } finally {
    btnSave.disabled = false;
    btnSave.textContent = 'Сохранить объект';
  }
}

async function deleteProp(id) {
  if (!confirm('Удалить этот объект из базы?')) return;
  
  if (window.pb.authToken) {
    try {
      await window.pb.collection('properties').delete(id);
      toast('Объект удалён');
      await window.loadAllFromPB();
      refreshAll();
      return;
    } catch (e) {
      console.error('Ошибка удаления объекта:', e);
      toast('Ошибка удаления, удаляем локально', 'error');
    }
  }
  
  // Локальное удаление
  _properties = _properties.filter(p => p.id !== id);
  savePropertiesToLocal();
  refreshAll();
  toast('Объект удалён (локально)');
}

function previewPhotos(input) { handlePhotoFiles(input.files); }

window.openAddProp = openAddProp;
window.editProp = editProp;
window.deleteProp = deleteProp;
window.saveProp = saveProp;
window.calcSqm = calcSqm;
window.updateDistricts = updateDistricts;
window.toggleSellerFields = toggleSellerFields;
window.handlePhotoFiles = handlePhotoFiles;
window.removePhoto = removePhoto;
window.previewPhotos = previewPhotos;
window.initPhotoDropZone = initPhotoDropZone;
window._pendingPhotos = _pendingPhotos;

// Экспортируем функции пошаговой системы из index.html
if (typeof nextStep !== 'undefined') {
  window.nextStep = nextStep;
}
if (typeof prevStep !== 'undefined') {
  window.prevStep = prevStep;
}
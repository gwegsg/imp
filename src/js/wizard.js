// Пошаговая система добавления объекта
let currentStep = 1;
let propertyData = {};

// Делаем переменные доступными глобально
window.currentStep = currentStep;
window.propertyData = propertyData;

// Функция для показа toast уведомлений
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  
  toast.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 12px 20px;
    background: ${type === 'error' ? 'var(--red)' : type === 'success' ? 'var(--green)' : 'var(--accent)'};
    color: white;
    border-radius: var(--radius);
    font-size: 14px;
    font-weight: 500;
    z-index: 10000;
    box-shadow: var(--shadow-lg);
    animation: slideInRight 0.3s ease;
    max-width: 300px;
  `;
  
  document.body.appendChild(toast);
  
  setTimeout(() => {
    toast.style.animation = 'slideOutRight 0.3s ease';
    setTimeout(() => {
      if (document.body.contains(toast)) {
        document.body.removeChild(toast);
      }
    }, 300);
  }, 3000);
}

window.showToast = showToast;

function closePropertyWizard() {
  closeModal('propModalStep1');
  closeModal('propModalStep2');
  closeModal('propModalStep3');
  currentStep = 1;
  propertyData = {};
}

function nextStep(step) {
  // Валидация текущего шага
  if (!validateCurrentStep()) {
    return;
  }
  
  // Сохраняем данные текущего шага
  saveCurrentStepData();
  
  // Закрываем текущее модальное окно
  closeModal(`propModalStep${currentStep}`);
  
  // Открываем следующее модальное окно
  currentStep = step;
  openModal(`propModalStep${step}`);
  
  // Восстанавливаем данные
  restoreStepData();
  
  // Обновляем прогресс бар
  updateProgressBar();
}

function validateCurrentStep() {
  switch(currentStep) {
    case 1:
      // Валидация шага 1: Основная информация и адрес
      const propTypeEl = document.getElementById('propType');
      const propSecondaryEl = document.getElementById('propSecondary');
      const cityEl = document.getElementById('propCity');
      const districtEl = document.getElementById('propDistrict');
      const streetEl = document.getElementById('propStreet');
      const houseEl = document.getElementById('propHouse');
      
      // Проверяем существование элементов
      if (!propTypeEl || !propSecondaryEl || !cityEl || !districtEl || !streetEl || !houseEl) {
        console.log('Step 1 form elements not found');
        return false;
      }
      
      const propType = propTypeEl.value;
      const propSecondary = propSecondaryEl.value;
      const city = cityEl.value;
      const district = districtEl.value;
      const street = streetEl.value.trim();
      const house = houseEl.value.trim();
      
      if (!propType) {
        showToast('Выберите тип объекта', 'error');
        return false;
      }
      
      if (!propSecondary) {
        showToast('Выберите тип жилья', 'error');
        return false;
      }
      
      if (!city) {
        showToast('Выберите город', 'error');
        return false;
      }
      
      if (!street) {
        showToast('Введите улицу', 'error');
        return false;
      }
      
      if (!house) {
        showToast('Введите номер дома', 'error');
        return false;
      }
      
      // Сохраняем данные шага 1
      step1Data = { propType, propSecondary, city, district, street, house };
      return true;
      
    case 2:
      // Валидация шага 2: Финансовые параметры и опции
      const sqEl = document.getElementById('propSq');
      const priceEl = document.getElementById('propPrice');
      
      // Проверяем существование элементов
      if (!sqEl || !priceEl) {
        console.log('Step 2 form elements not found');
        return false;
      }
      
      const sq = parseFloat(sqEl.value);
      const price = parseFloat(priceEl.value);
      
      if (!sq || sq <= 0) {
        showToast('Введите корректную площадь', 'error');
        return false;
      }
      
      if (!price || price <= 0) {
        showToast('Введите корректную цену', 'error');
        return false;
      }
      
      return true;
      
    case 3:
      // Валидация шага 3: Дополнительная информация
      return true;
      
    default:
      return false;
  }
}

function saveCurrentStepData() {
  switch(currentStep) {
    case 1:
      propertyData.type = document.getElementById('propType').value;
      propertyData.secondary = document.getElementById('propSecondary').value;
      propertyData.city = document.getElementById('propCity').value;
      propertyData.district = document.getElementById('propDistrict').value;
      propertyData.street = document.getElementById('propStreet').value;
      propertyData.house = document.getElementById('propHouse').value;
      break;
    case 2:
      propertyData.sq = document.getElementById('propSq').value;
      propertyData.price = document.getElementById('propPrice').value;
      propertyData.mortgage = document.getElementById('propMortgage').checked;
      propertyData.flag = document.getElementById('propFlag').checked;
      propertyData.facade = document.getElementById('propFacade').checked;
      break;
    case 3:
      propertyData.description = document.getElementById('propDesc').value;
      propertyData.comment = document.getElementById('propComment').value;
      propertyData.seller = document.getElementById('propSeller').value;
      propertyData.dev = document.getElementById('propDev').value;
      propertyData.devPhone = document.getElementById('propDevPhone').value;
      propertyData.owner = document.getElementById('propOwner').value;
      propertyData.ownerPhone = document.getElementById('propOwnerPhone').value;
      break;
  }
}

function restoreStepData() {
  switch(currentStep) {
    case 1:
      if (propertyData.type) document.getElementById('propType').value = propertyData.type;
      if (propertyData.secondary) document.getElementById('propSecondary').value = propertyData.secondary;
      if (propertyData.city) document.getElementById('propCity').value = propertyData.city;
      if (propertyData.district) document.getElementById('propDistrict').value = propertyData.district;
      if (propertyData.street) document.getElementById('propStreet').value = propertyData.street;
      if (propertyData.house) document.getElementById('propHouse').value = propertyData.house;
      break;
    case 2:
      if (propertyData.sq) document.getElementById('propSq').value = propertyData.sq;
      if (propertyData.price) document.getElementById('propPrice').value = propertyData.price;
      if (propertyData.mortgage !== undefined) document.getElementById('propMortgage').checked = propertyData.mortgage;
      if (propertyData.flag !== undefined) document.getElementById('propFlag').checked = propertyData.flag;
      if (propertyData.facade !== undefined) document.getElementById('propFacade').checked = propertyData.facade;
      break;
    case 3:
      if (propertyData.description) document.getElementById('propDesc').value = propertyData.description;
      if (propertyData.comment) document.getElementById('propComment').value = propertyData.comment;
      if (propertyData.seller) document.getElementById('propSeller').value = propertyData.seller;
      if (propertyData.dev) document.getElementById('propDev').value = propertyData.dev;
      if (propertyData.devPhone) document.getElementById('propDevPhone').value = propertyData.devPhone;
      if (propertyData.owner) document.getElementById('propOwner').value = propertyData.owner;
      if (propertyData.ownerPhone) document.getElementById('propOwnerPhone').value = propertyData.ownerPhone;
      break;
  }
}

function updateProgressBar() {
  const progressBar = document.getElementById('wizardProgressBar');
  if (progressBar) {
    const progress = (currentStep / 3) * 100;
    progressBar.style.width = progress + '%';
  }
}

function prevStep(step) {
  // Сохраняем данные текущего шага
  saveCurrentStepData();
  
  // Закрываем текущее модальное окно
  closeModal(`propModalStep${currentStep}`);
  
  // Открываем предыдущее модальное окно
  currentStep = step;
  openModal(`propModalStep${step}`);
  
  // Восстанавливаем данные
  restoreStepData();
  
  // Обновляем прогресс бар
  updateProgressBar();
}

// Делаем функции доступными глобально
window.closePropertyWizard = closePropertyWizard;
window.nextStep = nextStep;
window.prevStep = prevStep;

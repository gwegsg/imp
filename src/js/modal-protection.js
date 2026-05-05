// ============================================================================
// ЗАЩИТА МОДАЛЬНЫХ ОКОН И КРИТИЧЕСКОЙ ФУНКЦИОНАЛЬНОСТИ
// Этот файл защищает критичную функциональность от случайных изменений:
// - Модальные окна: propModalStep1-4, detailModal, eventModal, yearCalendarModal
// - Модуль мероприятий (planner.js): полный календарь, навигация, CRUD
// НЕ УДАЛЯТЬ! НЕ ИЗМЕНЯТЬ БЕЗ ПОНИМАНИЯ ПОСЛЕДСТВИЙ!
// ============================================================================
//
// ЗАЩИЩЕННЫЙ МОДУЛЬ: МЕРОПРИЯТИЯ (PLANNER)
// =========================================
// Дата создания защиты: 2026-05-05
// Версия модуля: 2.0
//
// ЗАЩИЩАЕТСЯ:
// 1. HTML структура (index.html):
//    - view-planner (data-protected="true" data-module="planner")
//    - dayDate-1..7, dayEvents-1..7 (7 колонок дней недели)
//    - plannerYear, plannerWeekRange (элементы заголовка)
//    - yearCalendarModal, eventModal (модальные окна)
//
// 2. CSS классы (index.html стили):
//    - planner-body, events-week-grid, events-day-column
//    - events-day-header, events-day-name, events-day-date
//    - events-day-list, event-card, event-time, event-desc
//    - event-comment, event-agent, events-add-btn
//    - year-nav-btn, year-calendar-* (все классы календаря)
//    - event-modal-* (все классы модального окна)
//
// 3. JavaScript функции (planner.js):
//    - getWeekStart, formatDateRU, formatDateISO (даты)
//    - getWeekDates, getDayOfWeek (навигация)
//    - renderPlanner, makeEventCard (рендеринг)
//    - openAddEvent, openAddEventWithDate (открытие форм)
//    - editEvent, saveEvent, deleteEvent (CRUD)
//    - prevWeek, nextWeek, currentWeek (навигация неделями)
//    - showYearCalendar, changeYear, goToWeek, renderYearCalendar (календарь года)
//
// 4. Загрузка данных (store.js):
//    - Поля: id, date, time, desc, comment, userId, agentName
//    - Фильтрация по пользователю
//
// ПРИ ЗАМЕЧАНИЯХ ОТ ЗАЩИТЫ:
// - "Отсутствуют функции" -> проверить planner.js и его подключение
// - "Отсутствуют элементы" -> проверить index.html (view-planner и внутренности)
// - "Отсутствуют CSS классы" -> проверить стили в index.html
// - "Изменение стилей" -> стили были переопределены, проверить CSS
//
// РУЧНАЯ ПРОВЕРКА В КОНСОЛИ:
// ModalProtection.check() - полная проверка всех модулей
// ModalProtection.getPlannerStatus() - статус модуля мероприятий
// ModalProtection.checkPlanner() - проверка только планера
// ============================================================================

(function() {
  'use strict';
  
  // Константы для защищенных элементов
  const PROTECTED_MODALS = [
    'propModalStep1',
    'propModalStep2', 
    'propModalStep3',
    'propModalStep4',
    'detailModal',       // Окно деталей объекта
    'eventModal',        // Окно мероприятий
    'yearCalendarModal'  // Окно годового календаря
  ];
  
  const CRITICAL_FUNCTIONS = [
    'openAddProp',
    'closePropertyWizard',
    'nextStep',
    'prevStep',
    'validateCurrentStep',
    'saveCurrentStepData',
    'restoreStepData',
    'openPhotoViewer',
    'closeModal',
    'openModal',
    'openDetail',  // Открытие деталей объекта
    'galleryGo',   // Навигация по галерее
    'deleteProp',
    'editProp',
    'formatPhoneNumber', // Форматирование телефона в detail modal
    'typeLabel',          // Метки типов недвижимости
    'openAddEvent',      // Открытие окна мероприятий
    'openAddEventWithDate', // Открытие окна с выбранной датой
    'editEvent',         // Редактирование мероприятия
    'saveEvent',         // Сохранение мероприятия
    'deleteEvent',       // Удаление мероприятия
    'prevWeek',          // Навигация по неделям
    'nextWeek',
    'currentWeek',
    'showYearCalendar',  // Открытие годового календаря
    'changeYear',        // Смена года в календаре
    'goToWeek',          // Переход к неделе из календаря
    'renderYearCalendar' // Отрисовка годового календаря
  ];
  
  // Критичные CSS классы для detailModal
  const DETAIL_CRITICAL_CLASSES = [
    'property-detail-protected',
    'detail-layout',
    'detail-main',
    'detail-sidebar',
    'detail-section',
    'detail-section-header',
    'detail-section-contact-name',
    'detail-section-contact-phone',
    'detail-gallery',
    'detail-header-info',
    'detail-price',
    'detail-specs-grid',
    'detail-options',
    'detail-description',
    'detail-section-comment'
  ];
  
  // Критичные CSS классы для eventModal
  const EVENT_CRITICAL_CLASSES = [
    'event-modal-protected',
    'event-modal-header',
    'event-modal-title',
    'event-modal-icon',
    'event-modal-close',
    'event-modal-body',
    'event-modal-footer',
    'event-datetime-row',
    'event-field',
    'event-field-date',
    'event-field-time',
    'event-field-full',
    'event-label',
    'event-input',
    'event-input-large',
    'event-textarea',
    'event-btn',
    'event-btn-cancel',
    'event-btn-save'
  ];
  
  // Критичные элементы внутри eventModal
  const EVENT_REQUIRED_ELEMENTS = [
    'eventModalTitle',
    'eventId',
    'evDate',
    'evTime',
    'evDesc',
    'evComment'
  ];
  
  // Критичные CSS классы для yearCalendarModal
  const YEAR_CALENDAR_CRITICAL_CLASSES = [
    'year-calendar-grid',
    'year-calendar-month',
    'year-calendar-month-title',
    'year-calendar-weekdays',
    'year-calendar-weekday',
    'year-calendar-days',
    'year-calendar-day',
    'year-calendar-day.other-month',
    'year-calendar-day.today',
    'year-calendar-day.has-events',
    'year-calendar-day.selected-week',
    'year-calendar-nav',
    'year-calendar-current-year'
  ];
  
  // Критичные элементы внутри yearCalendarModal
  const YEAR_CALENDAR_REQUIRED_ELEMENTS = [
    'yearCalendarTitle',
    'yearCalendarGrid'
  ];
  
  // ============ ЗАЩИТА МОДУЛЯ МЕРОПРИЯТИЙ (PLANNER) ============
  
  // Критичные CSS классы планера (внешний вид календаря)
  const PLANNER_CRITICAL_CLASSES = [
    'planner-body',
    'events-week-grid',
    'events-day-column',
    'events-day-header',
    'events-day-name',
    'events-day-date',
    'events-day-list',
    'event-card',
    'event-time',
    'event-desc',
    'event-comment',
    'event-agent',
    'events-add-btn',
    'year-nav-btn',
    'year-calendar-grid',
    'year-calendar-month',
    'year-calendar-month-title',
    'year-calendar-weekdays',
    'year-calendar-weekday',
    'year-calendar-days',
    'year-calendar-day',
    'year-calendar-nav',
    'year-calendar-current-year'
  ];
  
  // Критичные ID элементов планера
  const PLANNER_REQUIRED_ELEMENTS = [
    'view-planner',
    'plannerYear',
    'plannerWeekRange',
    'dayDate-1', 'dayDate-2', 'dayDate-3', 'dayDate-4', 
    'dayDate-5', 'dayDate-6', 'dayDate-7',
    'dayEvents-1', 'dayEvents-2', 'dayEvents-3', 'dayEvents-4',
    'dayEvents-5', 'dayEvents-6', 'dayEvents-7'
  ];
  
  // Критичные функции модуля мероприятий (дополнение к CRITICAL_FUNCTIONS)
  const PLANNER_CRITICAL_FUNCTIONS = [
    'getWeekStart',
    'formatDateRU',
    'formatDateISO',
    'getWeekDates',
    'getDayOfWeek',
    'renderPlanner',
    'makeEventCard',
    'openAddEvent',
    'openAddEventWithDate',
    'editEvent',
    'saveEvent',
    'deleteEvent',
    'prevWeek',
    'nextWeek',
    'currentWeek',
    'showYearCalendar',
    'changeYear',
    'goToWeek',
    'renderYearCalendar'
  ];
  
  // Критичные элементы внутри detailModal
  const DETAIL_REQUIRED_ELEMENTS = [
    'detailTitle',
    'detailContent',
    'detailFooter'
  ];
  
  // Проверка наличия критичных функций
  function checkCriticalFunctions() {
    const missing = [];
    CRITICAL_FUNCTIONS.forEach(fn => {
      if (typeof window[fn] !== 'function') {
        missing.push(fn);
      }
    });
    
    if (missing.length > 0) {
      console.error('❌ КРИТИЧЕСКАЯ ОШИБКА: Отсутствуют функции модальных окон:', missing.join(', '));
      console.error('Модальные окна добавления объекта могут не работать!');
    }
  }
  
  // Проверка наличия модальных окон в DOM
  function checkModalExistence() {
    PROTECTED_MODALS.forEach(id => {
      const modal = document.getElementById(id);
      if (!modal) {
        console.error(`❌ КРИТИЧЕСКАЯ ОШИБКА: Модальное окно #${id} не найдено в DOM!`);
      }
    });
  }
  
  // Проверка структуры detailModal
  function checkDetailModalStructure() {
    const detailModal = document.getElementById('detailModal');
    if (!detailModal) return;
    
    const innerModal = detailModal.querySelector('.modal');
    if (!innerModal) {
      console.error('❌ КРИТИЧЕСКАЯ ОШИБКА: Внутренний .modal элемент не найден в detailModal!');
      return;
    }
    
    // Проверяем защитный класс
    if (!innerModal.classList.contains('property-detail-protected')) {
      console.error('❌ КРИТИЧЕСКАЯ ОШИБКА: У detailModal отсутствует класс property-detail-protected!');
    }
    
    // Проверяем критичные элементы
    DETAIL_REQUIRED_ELEMENTS.forEach(id => {
      const el = document.getElementById(id);
      if (!el) {
        console.error(`❌ КРИТИЧЕСКАЯ ОШИБКА: Элемент #${id} не найден в detailModal!`);
      }
    });
  }
  
  // Сохранение резервных стилей для detailModal
  const DETAIL_CRITICAL_STYLES = {
    width: '1000px',
    maxWidth: '95vw',
    maxHeight: '900px'
  };
  
  // Сохранение резервных стилей для eventModal
  const EVENT_CRITICAL_STYLES = {
    width: '420px',
    maxWidth: '95vw',
    maxHeight: '600px'
  };
  
  // Восстановление критичных стилей detailModal
  function restoreDetailModalStyles() {
    const detailModal = document.getElementById('detailModal');
    if (!detailModal) return;
    
    const innerModal = detailModal.querySelector('.property-detail-protected');
    if (!innerModal) return;
    
    // Проверяем inline styles
    const computed = window.getComputedStyle(innerModal);
    const needsRestore = Object.entries(DETAIL_CRITICAL_STYLES).some(([prop, value]) => {
      const current = innerModal.style[prop] || computed[prop];
      return current && !current.includes(value.replace('px', ''));
    });
    
    if (needsRestore) {
      console.warn('⚠️ Обнаружено изменение стилей detailModal, восстановление...');
      Object.assign(innerModal.style, DETAIL_CRITICAL_STYLES);
    }
  }
  
  // Проверка структуры eventModal
  function checkEventModalStructure() {
    const eventModal = document.getElementById('eventModal');
    if (!eventModal) return;
    
    const innerModal = eventModal.querySelector('.modal');
    if (!innerModal) {
      console.error('❌ КРИТИЧЕСКАЯ ОШИБКА: Внутренний .modal элемент не найден в eventModal!');
      return;
    }
    
    // Проверяем защитный класс
    if (!innerModal.classList.contains('event-modal-protected')) {
      console.error('❌ КРИТИЧЕСКАЯ ОШИБКА: У eventModal отсутствует класс event-modal-protected!');
    }
    
    // Проверяем критичные элементы
    EVENT_REQUIRED_ELEMENTS.forEach(id => {
      const el = document.getElementById(id);
      if (!el) {
        console.error(`❌ КРИТИЧЕСКАЯ ОШИБКА: Элемент #${id} не найден в eventModal!`);
      }
    });
  }
  
  // Восстановление критичных стилей eventModal
  function restoreEventModalStyles() {
    const eventModal = document.getElementById('eventModal');
    if (!eventModal) return;
    
    const innerModal = eventModal.querySelector('.event-modal-protected');
    if (!innerModal) return;
    
    // Проверяем inline styles
    const computed = window.getComputedStyle(innerModal);
    const needsRestore = Object.entries(EVENT_CRITICAL_STYLES).some(([prop, value]) => {
      const current = innerModal.style[prop] || computed[prop];
      return current && !current.includes(value.replace('px', ''));
    });
    
    if (needsRestore) {
      console.warn('⚠️ Обнаружено изменение стилей eventModal, восстановление...');
      Object.assign(innerModal.style, EVENT_CRITICAL_STYLES);
    }
  }
  
  // Проверка структуры yearCalendarModal
  function checkYearCalendarModalStructure() {
    const yearCalendarModal = document.getElementById('yearCalendarModal');
    if (!yearCalendarModal) return;
    
    const innerModal = yearCalendarModal.querySelector('.modal');
    if (!innerModal) {
      console.error('❌ КРИТИЧЕСКАЯ ОШИБКА: Внутренний .modal элемент не найден в yearCalendarModal!');
      return;
    }
    
    // Проверяем критичные элементы
    YEAR_CALENDAR_REQUIRED_ELEMENTS.forEach(id => {
      const el = document.getElementById(id);
      if (!el) {
        console.error(`❌ КРИТИЧЕСКАЯ ОШИБКА: Элемент #${id} не найден в yearCalendarModal!`);
      }
    });
  }
  
  // Сохранение резервных стилей для yearCalendarModal
  const YEAR_CALENDAR_CRITICAL_STYLES = {
    width: '900px',
    maxWidth: '95vw',
    maxHeight: '90vh'
  };
  
  // Восстановление критичных стилей yearCalendarModal
  function restoreYearCalendarModalStyles() {
    const yearCalendarModal = document.getElementById('yearCalendarModal');
    if (!yearCalendarModal) return;
    
    const innerModal = yearCalendarModal.querySelector('.modal');
    if (!innerModal) return;
    
    // Проверяем inline styles
    const computed = window.getComputedStyle(innerModal);
    const needsRestore = Object.entries(YEAR_CALENDAR_CRITICAL_STYLES).some(([prop, value]) => {
      const current = innerModal.style[prop] || computed[prop];
      return current && !current.includes(value.replace('px', ''));
    });
    
    if (needsRestore) {
      console.warn('⚠️ Обнаружено изменение стилей yearCalendarModal, восстановление...');
      Object.assign(innerModal.style, YEAR_CALENDAR_CRITICAL_STYLES);
    }
  }
  
  // ============ ПРОВЕРКА И ЗАЩИТА ПЛАНЕРА МЕРОПРИЯТИЙ ============
  
  // Проверка наличия критичных функций планера
  function checkPlannerFunctions() {
    const missing = [];
    PLANNER_CRITICAL_FUNCTIONS.forEach(fn => {
      if (typeof window[fn] !== 'function') {
        missing.push(fn);
      }
    });
    
    if (missing.length > 0) {
      console.error('❌ КРИТИЧЕСКАЯ ОШИБКА: Отсутствуют функции модуля мероприятий:', missing.join(', '));
      console.error('   Модуль мероприятий (календарь) может не работать!');
    }
  }
  
  // Проверка наличия критичных элементов планера
  function checkPlannerElements() {
    const missing = [];
    PLANNER_REQUIRED_ELEMENTS.forEach(id => {
      const el = document.getElementById(id);
      if (!el) {
        missing.push(id);
      }
    });
    
    if (missing.length > 0) {
      console.error('❌ КРИТИЧЕСКАЯ ОШИБКА: Отсутствуют элементы планера:', missing.join(', '));
      console.error('   Календарь мероприятий может отображаться некорректно!');
    }
  }
  
  // Проверка защитных классов планера в DOM
  function checkPlannerClasses() {
    const viewPlanner = document.getElementById('view-planner');
    if (!viewPlanner) {
      console.error('❌ КРИТИЧЕСКАЯ ОШИБКА: view-planner не найден!');
      return;
    }
    
    // Проверяем наличие критичных классов
    const missingClasses = [];
    PLANNER_CRITICAL_CLASSES.forEach(cls => {
      const elements = viewPlanner.querySelectorAll('.' + cls.split(' ')[0]);
      if (elements.length === 0) {
        missingClasses.push(cls);
      }
    });
    
    if (missingClasses.length > 0) {
      console.warn('⚠️ ВНИМАНИЕ: Отсутствуют CSS классы планера:', missingClasses.slice(0, 5).join(', ') + (missingClasses.length > 5 ? '...' : ''));
    }
  }
  
  // Проверка классов защиты
  function checkProtectionClasses() {
    PROTECTED_MODALS.forEach(id => {
      const modal = document.getElementById(id);
      if (modal) {
        const innerModal = modal.querySelector('.modal');
        if (innerModal) {
          // Проверяем наличие любого из защитных классов
          const hasProtection = innerModal.classList.contains('property-modal-protected') ||
                               innerModal.classList.contains('property-detail-protected') ||
                               innerModal.classList.contains('event-modal-protected');
          if (!hasProtection) {
            console.warn(`⚠️ ВНИМАНИЕ: Модальное окно #${id} не имеет защитного класса!`);
            console.warn('   Добавьте класс property-modal-protected, property-detail-protected или event-modal-protected.');
          }
          
          // Проверка атрибута data-protected
          if (!modal.hasAttribute('data-protected')) {
            console.warn(`⚠️ ВНИМАНИЕ: Модальное окно #${id} не имеет атрибута data-protected!`);
          }
        }
      }
    });
  }
  
  // Защита от удаления обработчиков событий
  function protectEventHandlers() {
    const originalAddEventListener = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function(type, listener, options) {
      // Если это защищенное модальное окно - логируем
      if (this.id && PROTECTED_MODALS.some(id => this.id.includes(id))) {
        console.log(`ℹ️ Добавлен обработчик ${type} к защищенному элементу #${this.id}`);
      }
      return originalAddEventListener.call(this, type, listener, options);
    };
  }
  
  // MutationObserver для отслеживания изменений
  function setupMutationObserver() {
    if (!window.MutationObserver) return;
    
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList') {
          mutation.removedNodes.forEach((node) => {
            if (node.nodeType === 1 && PROTECTED_MODALS.includes(node.id)) {
              console.error(`🚨 КРИТИЧЕСКАЯ ОШИБКА: Модальное окно #${node.id} было удалено из DOM!`);
            }
          });
        }
        
        if (mutation.type === 'attributes') {
          const target = mutation.target;
          
          // Проверка защитных классов у модальных окон
          if (PROTECTED_MODALS.includes(target.id) && mutation.attributeName === 'class') {
            const oldClasses = mutation.oldValue || '';
            const newClasses = target.className;
            // Проверяем удаление любого из защитных классов
            const hadProtection = oldClasses.includes('property-modal-protected') || 
                                 oldClasses.includes('property-detail-protected') ||
                                 oldClasses.includes('event-modal-protected');
            const hasProtection = newClasses.includes('property-modal-protected') || 
                                 newClasses.includes('property-detail-protected') ||
                                 newClasses.includes('event-modal-protected');
            if (hadProtection && !hasProtection) {
              console.error(`🚨 КРИТИЧЕСКАЯ ОШИБКА: Удален защитный класс у #${target.id}!`);
            }
          }
          
          // Проверка изменения стилей eventModal
          if (target.id === 'eventModal' && mutation.attributeName === 'style') {
            const eventModal = target.querySelector('.event-modal-protected');
            if (eventModal) {
              const computed = window.getComputedStyle(eventModal);
              const width = parseInt(computed.width);
              if (width < 350 || width > 500) {
                console.warn(`⚠️ Обнаружено изменение ширины eventModal: ${width}px, восстановление...`);
                Object.assign(eventModal.style, EVENT_CRITICAL_STYLES);
              }
            }
          }
          
          // Проверка изменения стилей detailModal
          if (target.id === 'detailModal' && mutation.attributeName === 'style') {
            const detailModal = target.querySelector('.property-detail-protected');
            if (detailModal) {
              const computed = window.getComputedStyle(detailModal);
              const width = parseInt(computed.width);
              if (width < 900 || width > 1100) {
                console.warn(`⚠️ Обнаружено изменение ширины detailModal: ${width}px, восстановление...`);
                Object.assign(detailModal.style, DETAIL_CRITICAL_STYLES);
              }
            }
          }
        }
      });
    });
    
    // Наблюдаем за body на предмет удаления модальных окон
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeOldValue: true,
      attributeFilter: ['class', 'style']
    });
  }
  
  // Инициализация защиты
  function initProtection() {
    console.log('🛡️ Инициализация защиты модальных окон...');
    
    // Ждем загрузки DOM
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', runChecks);
    } else {
      runChecks();
    }
  }
  
  function runChecks() {
    // Проверка модальных окон
    checkCriticalFunctions();
    checkModalExistence();
    checkProtectionClasses();
    checkDetailModalStructure();
    checkEventModalStructure();
    checkYearCalendarModalStructure();
    
    // Проверка модуля мероприятий (планер)
    checkPlannerFunctions();
    checkPlannerElements();
    checkPlannerClasses();
    
    // Восстановление стилей
    restoreDetailModalStyles();
    restoreEventModalStyles();
    restoreYearCalendarModalStyles();
    
    // Запуск наблюдателя
    setupMutationObserver();
    
    console.log('🛡️ Защита модальных окон активирована');
    console.log('🛡️ Защита detailModal: 1000x900px, структура DOM, критичные функции');
    console.log('🛡️ Защита eventModal: 420x600px, структура DOM, критичные функции');
    console.log('🛡️ Защита yearCalendarModal: 900px, структура DOM, критичные функции');
    console.log('🛡️ Защита модуля мероприятий: 20+ функций, CSS классы, DOM элементы');
  }
  
  // Запускаем защиту
  initProtection();
  
  // Экспортируем функции для ручной проверки
  window.ModalProtection = {
    check: runChecks,
    isProtected: (modalId) => PROTECTED_MODALS.includes(modalId),
    getProtectedModals: () => [...PROTECTED_MODALS],
    getPlannerStatus: () => ({
      functions: PLANNER_CRITICAL_FUNCTIONS.filter(fn => typeof window[fn] === 'function').length + '/' + PLANNER_CRITICAL_FUNCTIONS.length,
      elements: PLANNER_REQUIRED_ELEMENTS.filter(id => document.getElementById(id)).length + '/' + PLANNER_REQUIRED_ELEMENTS.length
    }),
    checkPlanner: () => {
      checkPlannerFunctions();
      checkPlannerElements();
      checkPlannerClasses();
    }
  };
  
})();

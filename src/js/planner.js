// Текущая отображаемая неделя (начинается с понедельника)
let currentWeekStart = getWeekStart(new Date());
let yearCalendarCurrentYear = new Date().getFullYear();

// Получить начало недели (понедельник) для любой даты
function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay();
  // В JavaScript: 0=Вс, 1=Пн, 2=Вт, 3=Ср, 4=Чт, 5=Пт, 6=Сб
  // Находим понедельник текущей недели
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

// Форматирование даты для отображения
function formatDateRU(date) {
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}

// Форматирование даты для ISO строки (YYYY-MM-DD) с учетом локального часового пояса
function formatDateISO(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Получить все даты недели
function getWeekDates(weekStart) {
  const dates = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + i);
    dates.push(new Date(date));
  }
  return dates;
}

// Получить день недели для даты (1=Пн, 2=Вт, ..., 7=Вс)
function getDayOfWeek(date) {
  const day = date.getDay();
  return day === 0 ? 7 : day;
}

// Основная функция отрисовки планера
function renderPlanner() {
  const weekDates = getWeekDates(currentWeekStart);
  const weekEnd = weekDates[6];
  
  // Обновляем заголовок с диапазоном недели и годом
  document.getElementById('plannerWeekRange').textContent = 
    `${formatDateRU(currentWeekStart)} — ${formatDateRU(weekEnd)}`;
  document.getElementById('plannerYear').textContent = currentWeekStart.getFullYear();
  
  // Получаем все события текущего пользователя
  const allEvents = load('events', []).filter(e => e.userId === currentUser.id);
  
  // Очищаем и заполняем дни недели
  weekDates.forEach((date, index) => {
    const dayIndex = index + 1; // 1=Пн, 2=Вт, ..., 7=Вс
    const dateStr = formatDateISO(date);
    const container = document.getElementById(`dayEvents-${dayIndex}`);
    const dateElement = document.getElementById(`dayDate-${dayIndex}`);
    
    // Обновляем дату в заголовке
    if (dateElement) {
      dateElement.textContent = formatDateRU(date);
    }
    
    // Фильтруем события для этого дня
    const dayEvents = allEvents.filter(e => e.date === dateStr).sort((a, b) => a.time.localeCompare(b.time));
    
    // Рендерим события
    if (container) {
      if (dayEvents.length === 0) {
        container.innerHTML = '<div style="font-size:12px;color:var(--text3);padding:8px 0;text-align:center">Нет мероприятий</div>';
      } else {
        container.innerHTML = dayEvents.map(e => makeEventCard(e)).join('');
      }
    }
  });
}

function makeEventCard(e) {
  return `
    <div class="event-card" onclick="editEvent('${e.id}')">
      <div style="display:flex;justify-content:space-between;align-items:flex-start">
        <div class="event-time">${e.time}</div>
        <div class="card-action del" onclick="event.stopPropagation();deleteEvent('${e.id}')" title="Удалить">✕</div>
      </div>
      <div class="event-desc">${e.desc || 'Без описания'}</div>
      ${e.comment ? `<div class="event-comment">${e.comment}</div>` : ''}
      <div class="event-agent">${e.agentName || currentUser.name || 'Агент'}</div>
    </div>
  `;
}

function openAddEvent() {
  // Сбрасываем форму
  document.getElementById('eventId').value = '';
  document.getElementById('eventModalTitle').textContent = 'Новое мероприятие';
  document.getElementById('evDate').value = formatDateISO(new Date());
  document.getElementById('evTime').value = '';
  document.getElementById('evDesc').value = '';
  document.getElementById('evComment').value = '';
  openModal('eventModal');
}

function openAddEventWithDate(dayIndex) {
  // dayIndex: 1=пн, 2=вт, 3=ср, 4=чт, 5=пт, 6=сб, 7=вс
  const weekDates = getWeekDates(currentWeekStart);
  const dateIndex = dayIndex - 1;
  const selectedDate = weekDates[dateIndex];
  
  console.log(`📅 Opening event modal for day ${dayIndex}, date: ${formatDateISO(selectedDate)}`);
  
  document.getElementById('eventId').value = '';
  document.getElementById('eventModalTitle').textContent = 'Новое мероприятие';
  document.getElementById('evDate').value = formatDateISO(selectedDate);
  document.getElementById('evTime').value = '';
  document.getElementById('evDesc').value = '';
  document.getElementById('evComment').value = '';
  openModal('eventModal');
}

function editEvent(id) {
  const events = load('events', []);
  const event = events.find(e => e.id === id);
  if (!event) return;
  
  document.getElementById('eventId').value = id;
  document.getElementById('eventModalTitle').textContent = 'Редактирование мероприятия';
  document.getElementById('evDate').value = event.date;
  document.getElementById('evTime').value = event.time;
  document.getElementById('evDesc').value = event.desc || '';
  document.getElementById('evComment').value = event.comment || '';
  openModal('eventModal');
}

async function saveEvent() {
  const id = document.getElementById('eventId').value;
  const date = document.getElementById('evDate').value;
  const time = document.getElementById('evTime').value;
  
  if (!date || !time) { 
    toast('Укажите дату и время', 'error'); 
    return; 
  }
  
  const data = {
    date,
    time,
    desc: document.getElementById('evDesc').value.trim(),
    comment: document.getElementById('evComment').value.trim(),
    user: currentUser.id,
    agentName: currentUser.name || 'Агент'
  };
  
  // Debug: выводим данные перед сохранением
  console.log('💾 saveEvent debug:');
  console.log('Data to save:', data);
  console.log('currentUser.id:', currentUser.id);
  
  try {
    if (id) {
      // Обновление существующего
      await window.pb.collection('events').update(id, data);
      toast('Мероприятие обновлено', 'success');
    } else {
      // Создание нового
      const result = await window.pb.collection('events').create(data);
      console.log('✅ Event created:', result);
      toast('Мероприятие добавлено', 'success');
    }
    closeModal('eventModal');
    await window.loadAllFromPB();
    renderPlanner();
  } catch (e) {
    console.error('Ошибка сохранения мероприятия:', e);
    toast('Ошибка сохранения', 'error');
  }
}

async function deleteEvent(id) {
  if (!confirm('Удалить это мероприятие?')) return;
  
  try {
    await window.pb.collection('events').delete(id);
    toast('Мероприятие удалено', 'success');
    await window.loadAllFromPB();
    renderPlanner();
  } catch (e) {
    console.error('Ошибка удаления мероприятия:', e);
    toast('Ошибка удаления', 'error');
  }
}

// Навигация по неделям
function prevWeek() {
  currentWeekStart = new Date(currentWeekStart);
  currentWeekStart.setDate(currentWeekStart.getDate() - 7);
  renderPlanner();
}

function nextWeek() {
  currentWeekStart = new Date(currentWeekStart);
  currentWeekStart.setDate(currentWeekStart.getDate() + 7);
  renderPlanner();
}

function currentWeek() {
  currentWeekStart = getWeekStart(new Date());
  renderPlanner();
}

// ==================== ГОДОВОЙ КАЛЕНДАРЬ ====================

const monthNames = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
];

const weekdayNames = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

// Открыть модальное окно годового календаря
function showYearCalendar() {
  yearCalendarCurrentYear = currentWeekStart.getFullYear();
  renderYearCalendar();
  openModal('yearCalendarModal');
}

// Изменить год в календаре
function changeYear(delta) {
  yearCalendarCurrentYear += delta;
  renderYearCalendar();
}

// Перейти к конкретной неделе
function goToWeek(date) {
  currentWeekStart = getWeekStart(date);
  closeModal('yearCalendarModal');
  renderPlanner();
}

// Отрисовать годовой календарь
function renderYearCalendar() {
  document.getElementById('yearCalendarTitle').textContent = yearCalendarCurrentYear;
  const grid = document.getElementById('yearCalendarGrid');
  grid.innerHTML = '';
  
  // Получаем все события для отметки
  const allEvents = load('events', []).filter(e => e.userId === currentUser.id);
  const eventDates = new Set(allEvents.map(e => e.date));
  
  // Текущая дата для подсветки
  const today = new Date();
  const todayStr = formatDateISO(today);
  
  // Даты текущей выбранной недели
  const selectedWeekDates = getWeekDates(currentWeekStart).map(formatDateISO);
  
  // Создаем 12 месяцев
  for (let month = 0; month < 12; month++) {
    const monthDiv = document.createElement('div');
    monthDiv.className = 'year-calendar-month';
    
    // Заголовок месяца
    const title = document.createElement('div');
    title.className = 'year-calendar-month-title';
    title.textContent = monthNames[month];
    monthDiv.appendChild(title);
    
    // Дни недели
    const weekdaysDiv = document.createElement('div');
    weekdaysDiv.className = 'year-calendar-weekdays';
    weekdayNames.forEach(day => {
      const wd = document.createElement('div');
      wd.className = 'year-calendar-weekday';
      wd.textContent = day;
      weekdaysDiv.appendChild(wd);
    });
    monthDiv.appendChild(weekdaysDiv);
    
    // Дни месяца
    const daysDiv = document.createElement('div');
    daysDiv.className = 'year-calendar-days';
    
    const firstDay = new Date(yearCalendarCurrentYear, month, 1);
    const lastDay = new Date(yearCalendarCurrentYear, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    
    // День недели первого дня (0=Вс, 1=Пн, ...)
    let firstWeekday = firstDay.getDay();
    firstWeekday = firstWeekday === 0 ? 7 : firstWeekday;
    
    // Пустые ячейки перед первым днем
    for (let i = 1; i < firstWeekday; i++) {
      const empty = document.createElement('div');
      empty.className = 'year-calendar-day other-month';
      daysDiv.appendChild(empty);
    }
    
    // Дни месяца
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(yearCalendarCurrentYear, month, day);
      const dateStr = formatDateISO(date);
      const dayEl = document.createElement('div');
      dayEl.className = 'year-calendar-day';
      dayEl.textContent = day;
      
      // Сегодня
      if (dateStr === todayStr) {
        dayEl.classList.add('today');
      }
      
      // Есть мероприятия
      if (eventDates.has(dateStr)) {
        dayEl.classList.add('has-events');
      }
      
      // Входит в выбранную неделю
      if (selectedWeekDates.includes(dateStr)) {
        dayEl.classList.add('selected-week');
      }
      
      // Клик для перехода к неделе
      dayEl.onclick = () => goToWeek(date);
      
      daysDiv.appendChild(dayEl);
    }
    
    monthDiv.appendChild(daysDiv);
    grid.appendChild(monthDiv);
  }
}

// Экспортируем функции в глобальную область
window.renderPlanner = renderPlanner;
window.openAddEvent = openAddEvent;
window.openAddEventWithDate = openAddEventWithDate;
window.editEvent = editEvent;
window.saveEvent = saveEvent;
window.deleteEvent = deleteEvent;
window.prevWeek = prevWeek;
window.nextWeek = nextWeek;
window.currentWeek = currentWeek;
window.showYearCalendar = showYearCalendar;
window.changeYear = changeYear;
window.goToWeek = goToWeek;
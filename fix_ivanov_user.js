// Скрипт для создания/обновления пользователя ivanov в PocketBase
// Запустите в консоли браузера на странице приложения

async function fixIvanovUser() {
  const userData = {
    name: "Иванов Иван Иванович",
    login: "ivanov",
    email: "ivanov@pb.local",
    password: "pass123", // Правильный пароль из локальных данных
    passwordConfirm: "pass123",
    phone: "+79001234567",
    status: "active",
    role: "agent"
  };

  try {
    console.log('🔧 Проверяю/создаю пользователя ivanov в PocketBase...');
    console.log('📋 Данные пользователя:', userData);
    
    // Сначала пробуем найти пользователя
    try {
      const existing = await window.pb.collection('users').getFirstListItem(`email = "ivanov@pb.local"`);
      console.log('👤 Пользователь найден, обновляю...');
      
      // Обновляем существующего пользователя
      const updated = await window.pb.collection('users').update(existing.id, {
        name: userData.name,
        login: userData.login,
        email: userData.email,
        password: userData.password,
        passwordConfirm: userData.passwordConfirm,
        phone: userData.phone,
        status: userData.status,
        role: userData.role
      });
      
      console.log('✅ Пользователь успешно обновлен:', updated);
      console.log('🆔 ID пользователя:', updated.id);
      return updated;
      
    } catch (findError) {
      console.log('🔍 Пользователь не найден, создаю нового...');
      
      // Создаем нового пользователя
      const created = await window.pb.collection('users').create(userData);
      console.log('✅ Пользователь успешно создан:', created);
      console.log('🆔 ID пользователя:', created.id);
      return created;
    }
    
  } catch (error) {
    console.error('❌ Ошибка работы с пользователем:', error);
    console.log('💡 Возможные причины:');
    console.log('   1. Неверные права доступа к коллекции users');
    console.log('   2. PocketBase недоступен');
    console.log('   3. Проблемы с валидацией данных');
    
    return null;
  }
}

// Автоматический запуск
fixIvanovUser();

// Также делаем функцию доступной глобально
window.fixIvanovUser = fixIvanovUser;

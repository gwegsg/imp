// Скрипт для создания пользователя в PocketBase
// Запустите в консоли браузера на странице приложения

async function createPocketBaseUser() {
  const userData = {
    name: "Иванов Иван",
    login: "ivanov",
    email: "ivanov@pb.local",
    password: "123456", // Замените на нужный пароль
    passwordConfirm: "123456",
    phone: "+79001234567",
    status: "active",
    role: "agent"
  };

  try {
    console.log('🔧 Создаю пользователя в PocketBase...');
    console.log('📋 Данные пользователя:', userData);
    
    const result = await window.pb.collection('users').create(userData);
    console.log('✅ Пользователь успешно создан:', result);
    console.log('🆔 ID пользователя:', result.id);
    
    return result;
  } catch (error) {
    console.error('❌ Ошибка создания пользователя:', error);
    console.log('💡 Возможные причины:');
    console.log('   1. Пользователь уже существует');
    console.log('   2. Неверные права доступа');
    console.log('   3. PocketBase недоступен');
    
    return null;
  }
}

// Автоматический запуск
createPocketBaseUser();

// Также делаем функцию доступной глобально
window.createPocketBaseUser = createPocketBaseUser;

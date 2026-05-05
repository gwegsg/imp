// Скрипт для создания пользователей во встроенной системе PocketBase
// Используем правильный API endpoint для встроенных пользователей

async function createPocketBaseUsers() {
  console.log('🔧 Создаю пользователей во встроенной системе PocketBase...');
  
  try {
    // Создаем администратора
    console.log('👨‍💼 Создаю администратора...');
    const adminData = {
      email: 'admin@pb.local',
      password: 'admin123',
      passwordConfirm: 'admin123',
      name: 'Администратор'
    };
    
    try {
      const admin = await window.pb.collection('users').create(adminData);
      console.log('✅ Администратор создан:', admin.id);
    } catch (adminError) {
      console.log('⚠️ Администратор уже существует или ошибка:', adminError.message);
    }
    
    // Создаем пользователя ivanov
    console.log('👤 Создаю пользователя ivanov...');
    const userData = {
      email: 'ivanov@pb.local',
      password: 'pass123',
      passwordConfirm: 'pass123',
      name: 'Иванов Иван Иванович'
    };
    
    try {
      const user = await window.pb.collection('users').create(userData);
      console.log('✅ Пользователь ivanov создан:', user.id);
    } catch (userError) {
      console.log('⚠️ Пользователь ivanov уже существует или ошибка:', userError.message);
    }
    
    console.log('🎉 Пользователи созданы! Теперь можно авторизоваться.');
    console.log('📝 Данные для входа:');
    console.log('   Администратор: admin / admin123');
    console.log('   Пользователь: ivanov@pb.local / pass123');
    
  } catch (error) {
    console.error('❌ Ошибка создания пользователей:', error);
    console.log('💡 Убедитесь что PocketBase запущен и доступен');
  }
}

// Также создаем функцию для тестирования авторизации
async function testAuth() {
  console.log('🧪 Тестирую авторизацию...');
  
  try {
    // Тест администратора
    console.log('👨‍💼 Тест администратора...');
    const adminAuth = await window.pb.collection('users').authWithPassword('admin@pb.local', 'admin123');
    console.log('✅ Администратор авторизован:', adminAuth.record.id);
    
    // Выход из системы
    window.pb.authStore.clear();
    
    // Тест пользователя
    console.log('👤 Тест пользователя...');
    const userAuth = await window.pb.collection('users').authWithPassword('ivanov@pb.local', 'pass123');
    console.log('✅ Пользователь авторизован:', userAuth.record.id);
    
    console.log('🎉 Оба пользователя успешно авторизуются!');
    
  } catch (error) {
    console.error('❌ Ошибка теста авторизации:', error);
  }
}

// Автоматический запуск создания пользователей
createPocketBaseUsers();

// Делаем функции доступными глобально
window.createPocketBaseUsers = createPocketBaseUsers;
window.testAuth = testAuth;

console.log('💡 Дополнительно можно запустить testAuth() для тестирования авторизации');

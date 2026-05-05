// Скрипт для настройки коллекции users в PocketBase
// Запустите в консоли браузера

async function setupUsersCollection() {
  console.log('🔧 Настраиваю коллекцию users в PocketBase...');
  
  try {
    // Проверяем существует ли коллекция users
    console.log('🔍 Проверяю коллекцию users...');
    
    try {
      // Пробуем получить первую запись из коллекции users
      const testRecord = await window.pb.collection('users').getFirstListItem('', { limit: 1 });
      console.log('✅ Коллекция users уже существует');
    } catch (error) {
      console.log('⚠️ Коллекция users не найдена, нужно создать через админку');
      console.log('💡 Пожалуйста, создайте коллекцию users вручную:');
      console.log('   1. Откройте http://127.0.0.1:8090/_/');
      console.log('   2. Перейдите в "Collections"');
      console.log('   3. Нажмите "New collection"');
      console.log('   4. Назовите её "users"');
      console.log('   5. Добавьте поля:');
      console.log('      - name (text, required)');
      console.log('      - email (email, required, unique)');
      console.log('      - password (password, required)');
      console.log('      - phone (text, optional)');
      console.log('      - role (select, default: agent)');
      console.log('      - status (select, default: active)');
      console.log('   6. В настройках API разрешите:');
      console.log('      - Create: Anyone');
      console.log('      - Read: Anyone');
      console.log('      - Update: Anyone');
      console.log('      - Delete: Anyone');
      console.log('      - List: Anyone');
      return;
    }
    
    // Создаем тестового пользователя
    console.log('👤 Создаю тестового пользователя...');
    const userData = {
      name: 'Тестовый пользователь',
      email: 'test@pb.local',
      password: 'test123',
      passwordConfirm: 'test123',
      phone: '+79001234567',
      role: 'agent',
      status: 'active'
    };
    
    try {
      const user = await window.pb.collection('users').create(userData);
      console.log('✅ Тестовый пользователь создан:', user.id);
      
      // Тестируем авторизацию
      console.log('🧪 Тестирую авторизацию...');
      const auth = await window.pb.collection('users').authWithPassword('test@pb.local', 'test123');
      console.log('✅ Авторизация работает! User ID:', auth.record.id);
      
      // Удаляем тестового пользователя
      await window.pb.collection('users').delete(user.id);
      console.log('🗑️ Тестовый пользователь удален');
      
      console.log('🎉 Коллекция users настроена и работает!');
      
    } catch (createError) {
      console.error('❌ Ошибка создания тестового пользователя:', createError.message);
      console.log('💡 Проверьте права доступа к коллекции users');
    }
    
  } catch (error) {
    console.error('❌ Ошибка настройки коллекции:', error);
  }
}

// Автоматический запуск
setupUsersCollection();

// Делаем функцию доступной глобально
window.setupUsersCollection = setupUsersCollection;

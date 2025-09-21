const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const port = 3001;
const app = express();

// Секретний ключ для JWT.
const JWT_SECRET = "your_secret_key_here";

// --- Middleware та налаштування рушіїв ---
app.use(express.static(path.join(__dirname, 'public')));
app.use(cookieParser());
app.use(express.json()); // Додаємо для обробки JSON-даних у тілі запиту

app.engine('pug', require('pug').__express);
app.engine('ejs', require('ejs').renderFile);
app.set('views', path.join(__dirname, 'views'));

// Встановлюємо локальну змінну user_theme для всіх шаблонів
app.use((req, res, next) => {
    res.locals.user_theme = req.cookies.user_theme || 'light';
    next();
});

// --- Дані для тестування (можна використовувати для імітації бази даних) ---
const usersData = [
    { id: 1, name: 'Іван Петренко', email: 'ivan@example.com', password: 'password123', age: 28, position: 'Frontend Developer', avatar: '/images/user1.jpg', bio: 'Досвідчений розробник з 5-річним досвідом у веб-розробці.' },
    { id: 2, name: 'Марія Коваль', email: 'maria@example.com', password: 'password456', age: 32, position: 'UI/UX Designer', avatar: '/images/user2.jpg', bio: 'Створюю красиві та функціональні інтерфейси для користувачів.' },
    { id: 3, name: 'Олексій Сидоренко', email: 'oleksiy@example.com', password: 'password789', age: 25, position: 'Backend Developer', avatar: '/images/user3.jpg', bio: 'Спеціалізуюсь на розробці серверних додатків та API.' }
];

const articlesData = [
    { id: 1, title: 'Вступ до Node.js', author: 'Іван Петренко', date: '2025-01-15', content: 'Node.js - це потужне середовище виконання JavaScript на стороні сервера...', category: 'Програмування', tags: ['Node.js', 'JavaScript', 'Backend'], image: '/images/article1.jpg' },
    { id: 2, title: 'Сучасний CSS: Flexbox та Grid', author: 'Марія Коваль', date: '2025-01-10', content: 'Flexbox та Grid революціонізували спосіб створення макетів у веб-розробці...', category: 'Веб-дизайн', tags: ['CSS', 'Flexbox', 'Grid', 'Дизайн'], image: '/images/article2.jpg' },
    { id: 3, title: 'Робота з базами даних в Express', author: 'Олексій Сидоренко', date: '2025-01-05', content: 'Express.js надає потужні інструменти для роботи з різними типами баз даних...', category: 'Бази даних', tags: ['Express', 'MongoDB', 'SQL', 'Бази даних'], image: '/images/article3.jpg' }
];

// --- Функціональність Cookies ---
app.get('/set-theme/:theme', (req, res) => {
    const theme = req.params.theme === 'dark' ? 'dark' : 'light';
    // Встановлюємо cookie з ім'ям 'user_theme'
    res.cookie('user_theme', theme, { maxAge: 1000 * 60 * 60 * 24 * 30 }); // 30 днів
    res.send(`Тема встановлена на: ${theme}`);
});

// --- Функціональність JWT ---
// Маршрут для реєстрації
app.post('/register', (req, res) => {
    // В цьому прикладі просто перевіряємо, чи існує користувач
    // В реальності тут була б логіка збереження в базу даних
    const { email, password } = req.body;
    const existingUser = usersData.find(u => u.email === email);

    if (existingUser) {
        return res.status(409).json({ message: 'Користувач з таким email вже існує.' });
    }

    res.status(201).json({ message: 'Реєстрація успішна! (Дані не зберігаються)' });
});

// Маршрут для входу
app.post('/login', (req, res) => {
    const { email, password } = req.body;
    const user = usersData.find(u => u.email === email && u.password === password);

    if (!user) {
        return res.status(401).json({ message: 'Неправильний email або пароль' });
    }

    // Створюємо JWT
    const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '1h' });

    // Зберігаємо токен в httpOnly cookie
    res.cookie('token', token, { httpOnly: true });

    res.status(200).json({ message: 'Вхід успішний!' });
});

// Middleware для перевірки JWT
const authenticateToken = (req, res, next) => {
    const token = req.cookies.token;

    if (!token) {
        return res.status(401).json({ message: 'Доступ заборонено: відсутній токен.' });
    }

    jwt.verify(token, JWT_SECRET, (err, decodedUser) => {
        if (err) {
            return res.status(403).json({ message: 'Доступ заборонено: недійсний токен.' });
        }
        req.user = decodedUser;
        next();
    });
};

// Захищений маршрут, доступний тільки після автентифікації
app.get('/api/protected-data', authenticateToken, (req, res) => {
    res.status(200).json({
        message: 'Це захищені дані.',
        user_info: req.user,
        data: 'Важлива інформація, доступна лише авторизованим користувачам.'
    });
});

// --- Існуючі маршрути ---
// ... (Ваші маршрути для '/' , '/users', '/users/:userId', '/articles', '/articles/:articleId' залишаються без змін) ...

// Головна сторінка
app.get('/', (req, res) => {
    res.render('pug/home.pug', {
        title: 'Головна сторінка - Template Engines Demo',
        usersCount: usersData.length,
        articlesCount: articlesData.length,
        currentPath: '/'
    });
});

// Користувачі (Pug)
app.get('/users', (req, res) => {
    res.render('pug/users.pug', { title: 'Список користувачів', users: usersData, currentPath: '/users' });
});

app.get('/users/:userId', (req, res) => {
    const user = usersData.find(u => u.id === parseInt(req.params.userId));
    if (!user) return res.status(404).send('Користувача не знайдено');
    res.render('pug/user-details.pug', { title: `Користувач: ${user.name}`, user, currentPath: '/users' });
});

// Статті (EJS)
app.get('/articles', (req, res) => {
    res.render('ejs/articles.ejs', { title: 'Список статей', articles: articlesData, currentPath: '/articles' });
});

app.get('/articles/:articleId', (req, res) => {
    const article = articlesData.find(a => a.id === parseInt(req.params.articleId));
    if (!article) return res.status(404).send('Статтю не знайдено');
    res.render('ejs/article-details.ejs', { title: article.title, article, currentPath: '/articles' });
});

// --- Обробка 404 та 500 ---
app.use((req, res) => res.status(404).send('Сторінку не знайдено'));

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).send('Щось пішло не так!');
});

// --- Запуск сервера ---
app.listen(port, () => console.log(`Сервер запущено на http://localhost:${port}`));
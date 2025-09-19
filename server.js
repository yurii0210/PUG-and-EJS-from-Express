const express = require('express');
const path = require('path');
const app = express();
const port = 3001;

// --- Налаштування рушіїв ---
// Прибираємо app.set('view engine', 'pug');
app.engine('pug', require('pug').__express);
app.engine('ejs', require('ejs').renderFile);
app.set('views', path.join(__dirname, 'views'));

// --- Статичні файли ---
app.use(express.static(path.join(__dirname, 'public')));

// --- Дані для тестування ---
const usersData = [
    { id: 1, name: 'Іван Петренко', email: 'ivan@example.com', age: 28, position: 'Frontend Developer', avatar: '/images/user1.jpg', bio: 'Досвідчений розробник з 5-річним досвідом у веб-розробці.' },
    { id: 2, name: 'Марія Коваль', email: 'maria@example.com', age: 32, position: 'UI/UX Designer', avatar: '/images/user2.jpg', bio: 'Створюю красиві та функціональні інтерфейси для користувачів.' },
    { id: 3, name: 'Олексій Сидоренко', email: 'oleksiy@example.com', age: 25, position: 'Backend Developer', avatar: '/images/user3.jpg', bio: 'Спеціалізуюсь на розробці серверних додатків та API.' }
];

const articlesData = [
    { id: 1, title: 'Вступ до Node.js', author: 'Іван Петренко', date: '2025-01-15', content: 'Node.js - це потужне середовище виконання JavaScript на стороні сервера...', category: 'Програмування', tags: ['Node.js', 'JavaScript', 'Backend'], image: '/images/article1.jpg' },
    { id: 2, title: 'Сучасний CSS: Flexbox та Grid', author: 'Марія Коваль', date: '2025-01-10', content: 'Flexbox та Grid революціонізували спосіб створення макетів у веб-розробці...', category: 'Веб-дизайн', tags: ['CSS', 'Flexbox', 'Grid', 'Дизайн'], image: '/images/article2.jpg' },
    { id: 3, title: 'Робота з базами даних в Express', author: 'Олексій Сидоренко', date: '2025-01-05', content: 'Express.js надає потужні інструменти для роботи з різними типами баз даних...', category: 'Бази даних', tags: ['Express', 'MongoDB', 'SQL', 'Бази даних'], image: '/images/article3.jpg' }
];

// --- Головна сторінка ---
app.get('/', (req, res) => {
    res.render('pug/home.pug', { // Важливо: вказуємо розширення .pug
        title: 'Головна сторінка - Template Engines Demo',
        usersCount: usersData.length,
        articlesCount: articlesData.length,
        currentPath: '/'
    });
});

// --- Користувачі (Pug) ---
app.get('/users', (req, res) => {
    res.render('pug/users.pug', { title: 'Список користувачів', users: usersData, currentPath: '/users' });
});

app.get('/users/:userId', (req, res) => {
    const user = usersData.find(u => u.id === parseInt(req.params.userId));
    if (!user) return res.status(404).send('Користувача не знайдено');
    res.render('pug/user-details.pug', { title: `Користувач: ${user.name}`, user, currentPath: '/users' });
});

// --- Статті (EJS) ---
app.get('/articles', (req, res) => {
    res.render('ejs/articles.ejs', { title: 'Список статей', articles: articlesData, currentPath: '/articles' });
});

app.get('/articles/:articleId', (req, res) => {
    const article = articlesData.find(a => a.id === parseInt(req.params.articleId));
    if (!article) return res.status(404).send('Статтю не знайдено');
    res.render('ejs/article-details.ejs', { title: article.title, article, currentPath: '/articles' });
});

// --- Обробка 404 ---
app.use((req, res) => res.status(404).send('Сторінку не знайдено'));

// --- Обробка 500 ---
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).send('Щось пішло не так!');
});

// --- Запуск сервера ---
app.listen(port, () => console.log(`Сервер запущено на http://localhost:${port}`));
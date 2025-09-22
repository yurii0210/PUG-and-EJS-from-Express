const express = require('express');
const path = require('path');
const session = require('express-session');
const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const bcrypt = require('bcryptjs');
const cookieParser = require('cookie-parser');
const app = express();
const PORT = process.env.PORT || 3001;

// --- Уявна "база даних" ---
const usersData = [];
const salt = bcrypt.genSaltSync(10);
usersData.push(
    { id: 1, name: 'Іван Петренко', email: 'ivan@example.com', password: bcrypt.hashSync('password123', salt), age: 28, position: 'Frontend Developer', avatar: '/images/user1.jpg', bio: 'Досвідчений розробник з 5-річним досвідом у веб-розробці.' },
    { id: 2, name: 'Марія Коваль', email: 'maria@example.com', password: bcrypt.hashSync('password456', salt), age: 32, position: 'UI/UX Designer', avatar: '/images/user2.jpg', bio: 'Створюю красиві та функціональні інтерфейси для користувачів.' },
    { id: 3, name: 'Олексій Сидоренко', email: 'oleksiy@example.com', password: bcrypt.hashSync('password789', salt), age: 25, position: 'Backend Developer', avatar: '/images/user3.jpg', bio: 'Спеціалізуюсь на розробці серверних додатків та API.' }
);

const articlesData = [
    { id: 1, title: 'Вступ до Node.js', author: 'Іван Петренко', date: '2025-01-15', content: 'Node.js - це потужне середовище виконання JavaScript на стороні сервера...', category: 'Програмування', tags: ['Node.js', 'JavaScript', 'Backend'], image: '/images/article1.jpg' },
    { id: 2, title: 'Сучасний CSS: Flexbox та Grid', author: 'Марія Коваль', date: '2025-01-10', content: 'Flexbox та Grid революціонізували спосіб створення макетів у веб-розробці...', category: 'Веб-дизайн', tags: ['CSS', 'Flexbox', 'Grid', 'Дизайн'], image: '/images/article2.jpg' },
    { id: 3, title: 'Робота з базами даних в Express', author: 'Олексій Сидоренко', date: '2025-01-05', content: 'Express.js надає потужні інструменти для роботи з різними типами баз даних...', category: 'Бази даних', tags: ['Express', 'MongoDB', 'SQL', 'Бази даних'], image: '/images/article3.jpg' }
];

// --- Middleware ---
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(session({
    secret: 'mysecretkey',
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
    }
}));
app.use(passport.initialize());
app.use(passport.session());

// --- Passport ---
passport.use(new LocalStrategy(
    { usernameField: 'email' },
    async (email, password, done) => {
        const user = usersData.find(u => u.email === email);
        if (!user) return done(null, false, { message: 'Неправильний email або пароль.' });
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return done(null, false, { message: 'Неправильний email або пароль.' });
        return done(null, user);
    }
));
passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser((id, done) => {
    const user = usersData.find(u => u.id === id);
    done(null, user);
});

// --- Допоміжна функція ---
function isAuthenticated(req, res, next) {
    if (req.isAuthenticated()) return next();
    res.redirect('/login');
}

// --- View engines ---
app.engine('pug', require('pug').__express);
app.engine('ejs', require('ejs').renderFile);
app.set('views', path.join(__dirname, 'views'));

// --- Передача загальних змінних ---
app.use((req, res, next) => {
    res.locals.isAuthenticated = req.isAuthenticated();
    res.locals.user = req.user;
    res.locals.theme = req.cookies.theme || 'light'; // додано тему
    next();
});

// --- Маршрути авторизації ---
app.get('/login', (req, res) => {
    res.render('pug/login.pug', { title: 'Вхід', currentPath: '/login' });
});
app.post('/login', passport.authenticate('local', { successRedirect: '/profile', failureRedirect: '/login' }));

app.get('/register', (req, res) => {
    res.render('pug/register.pug', { title: 'Реєстрація', currentPath: '/register' });
});
app.post('/register', async (req, res, next) => {
    const { email, password, name, age, position, bio } = req.body;
    if (usersData.some(u => u.email === email)) {
        return res.render('pug/register.pug', { error: 'Цей email вже зареєстровано.', title: 'Реєстрація', currentPath: '/register' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = { 
        id: usersData.length + 1,
        name, email, password: hashedPassword, age, position,
        avatar: '/images/default-avatar.jpg', bio
    };
    usersData.push(newUser);
    req.login(newUser, err => { if (err) return next(err); res.redirect('/profile'); });
});

app.get('/logout', (req, res, next) => {
    req.logout(err => { if (err) return next(err); res.redirect('/'); });
});

// --- Маршрут для зміни теми ---
app.get('/set-theme/:theme', (req, res) => {
    const theme = req.params.theme === 'dark' ? 'dark' : 'light';
    res.cookie('theme', theme, { maxAge: 1000*60*60*24*30 });
    
    // Безпечний редірект на попередню сторінку або на "/"
    const redirectTo = req.get('Referrer') || '/';
    res.redirect(redirectTo);
});

// --- Захищені маршрути ---
app.get('/profile', isAuthenticated, (req, res) => res.render('pug/profile.pug', { title: 'Профіль', currentPath: '/profile' }));
app.get('/protected', isAuthenticated, (req, res) => res.render('pug/protected.pug', { title: 'Захищена сторінка', currentPath: '/protected' }));

// --- Основні сторінки ---
app.get('/', (req, res) => res.render('pug/home.pug', { title: 'Головна сторінка - Template Engines Demo', usersCount: usersData.length, articlesCount: articlesData.length, currentPath: '/' }));
app.get('/users', (req, res) => res.render('pug/users.pug', { title: 'Список користувачів', users: usersData, currentPath: '/users' }));
app.get('/users/:userId', (req, res) => {
    const user = usersData.find(u => u.id === parseInt(req.params.userId));
    if (!user) return res.status(404).send('Користувача не знайдено');
    res.render('pug/user-details.pug', { title: `Користувач: ${user.name}`, user, currentPath: '/users' });
});
app.get('/articles', (req, res) => res.render('ejs/articles.ejs', { title: 'Список статей', articles: articlesData, currentPath: '/articles' }));
app.get('/articles/:articleId', (req, res) => {
    const article = articlesData.find(a => a.id === parseInt(req.params.articleId));
    if (!article) return res.status(404).send('Статтю не знайдено');
    res.render('ejs/article-details.ejs', { title: article.title, article, currentPath: '/articles' });
});

// --- Обробка помилок ---
app.use((req, res) => res.status(404).send('Сторінку не знайдено'));
app.use((err, req, res, next) => { console.error(err.stack); res.status(500).send('Щось пішло не так!'); });

// --- Запуск ---
app.listen(PORT, () => console.log(`Сервер запущено на http://localhost:${PORT}`));

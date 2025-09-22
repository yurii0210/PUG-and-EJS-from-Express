// server.js
const express = require('express');
const path = require('path');
const session = require('express-session');
const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const bcrypt = require('bcryptjs');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');

// --- Підключення до MongoDB Atlas ---
const mongoDB_URI = 'mongodb+srv://uriy0210:Madeta2025_@cluster0.etb7pyd.mongodb.net/template-engines?retryWrites=true&w=majority';
mongoose.connect(mongoDB_URI)
    .then(() => console.log('Підключено до MongoDB Atlas!'))
    .catch(err => console.error('Помилка підключення:', err));

// --- Моделі MongoDB ---
const userSchema = new mongoose.Schema({
    name: String,
    email: { type: String, unique: true, required: true },
    password: { type: String, required: true },
    age: Number,
    position: String,
    avatar: { type: String, default: '/images/default-avatar.jpg' },
    bio: String,
    resetToken: String,
    resetTokenExpiration: Date,
});
const User = mongoose.model('User', userSchema);

const articleSchema = new mongoose.Schema({
    id: Number, // Тимчасовий, краще використовувати _id MongoDB
    title: String,
    author: String,
    date: String,
    content: String,
    category: String,
    tags: [String],
    image: String
});
const Article = mongoose.model('Article', articleSchema);

// --- Ініціалізація Express ---
const app = express();
const PORT = process.env.PORT || 3001;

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
passport.use(new LocalStrategy({ usernameField: 'email' },
    async (email, password, done) => {
        try {
            const user = await User.findOne({ email });
            if (!user) return done(null, false, { message: 'Неправильний email або пароль.' });
            const isMatch = await bcrypt.compare(password, user.password);
            if (!isMatch) return done(null, false, { message: 'Неправильний email або пароль.' });
            return done(null, user);
        } catch (err) {
            return done(err);
        }
    }
));
passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser(async (id, done) => {
    try {
        const user = await User.findById(id);
        done(null, user);
    } catch (err) {
        done(err, null);
    }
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
    res.locals.theme = req.cookies.theme || 'light';
    next();
});

// --- Маршрути авторизації ---
app.get('/login', (req, res) => res.render('pug/login.pug', { title: 'Вхід', currentPath: '/login' }));
app.post('/login', passport.authenticate('local', { successRedirect: '/profile', failureRedirect: '/login' }));
app.get('/register', (req, res) => res.render('pug/register.pug', { title: 'Реєстрація', currentPath: '/register' }));
app.post('/register', async (req, res, next) => {
    try {
        const { email, password, name, age, position, bio } = req.body;
        if (await User.findOne({ email })) {
            return res.render('pug/register.pug', { error: 'Цей email вже зареєстровано.', title: 'Реєстрація', currentPath: '/register' });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ name, email, password: hashedPassword, age, position, bio });
        await newUser.save();
        req.login(newUser, err => {
            if (err) return next(err);
            res.redirect('/profile');
        });
    } catch (err) {
        next(err);
    }
});
app.get('/logout', (req, res, next) => {
    req.logout(err => { if (err) return next(err); res.redirect('/'); });
});

// --- Маршрут для зміни теми ---
app.get('/set-theme/:theme', (req, res) => {
    const theme = req.params.theme === 'dark' ? 'dark' : 'light';
    res.cookie('theme', theme, { maxAge: 1000 * 60 * 60 * 24 * 30 });
    const redirectTo = req.get('Referrer') || '/';
    res.redirect(redirectTo);
});

// --- Захищені маршрути ---
app.get('/profile', isAuthenticated, (req, res) => res.render('pug/profile.pug', { title: 'Профіль', currentPath: '/profile' }));
app.get('/protected', isAuthenticated, (req, res) => res.render('pug/protected.pug', { title: 'Захищена сторінка', currentPath: '/protected' }));

// --- Основні сторінки ---
app.get('/', async (req, res) => {
    const usersCount = await User.countDocuments();
    const articlesCount = await Article.countDocuments();
    res.render('pug/home.pug', {
        title: 'Головна сторінка - Template Engines Demo',
        usersCount,
        articlesCount,
        currentPath: '/'
    });
});

app.get('/users', async (req, res) => {
    const users = await User.find({});
    res.render('pug/users.pug', {
        title: 'Список користувачів',
        users,
        currentPath: '/users'
    });
});

app.get('/users/:userId', async (req, res) => {
    try {
        const user = await User.findById(req.params.userId);
        if (!user) {
            return res.status(404).send('Користувача не знайдено');
        }
        res.render('pug/user-details.pug', {
            title: `Користувач: ${user.name}`,
            user,
            currentPath: '/users'
        });
    } catch (err) {
        res.status(404).send('Користувача не знайдено'); // Обробка невірних ID
    }
});

app.get('/articles', async (req, res) => {
    try {
        const articles = await Article.find({});
        res.render('ejs/articles.ejs', {
            title: 'Список статей',
            articles,
            currentPath: '/articles',
            isAuthenticated: req.isAuthenticated()
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Помилка завантаження статей');
    }
});

app.get('/articles/:articleId', async (req, res) => {
    try {
        const article = await Article.findById(req.params.articleId);
        if (!article) {
            return res.status(404).send('Статтю не знайдено');
        }
        res.render('ejs/article-details.ejs', {
            title: article.title,
            article,
            currentPath: '/articles',
            isAuthenticated: req.isAuthenticated()
        });
    } catch (err) {
        res.status(404).send('Статтю не знайдено'); // Обробка невірних ID
    }
});

// --- Обробка помилок ---
app.use((req, res) => res.status(404).send('Сторінку не знайдено'));
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).send('Щось пішло не так!');
});

// --- Запуск ---
app.listen(PORT, () => console.log(`Сервер запущено на http://localhost:${PORT}`));
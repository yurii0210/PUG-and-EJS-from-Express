document.addEventListener('DOMContentLoaded', function() {
    // --- Логіка зміни теми ---
    const getCookie = (name) => {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; ${name}=`);
        if (parts.length === 2) return parts.pop().split(';').shift();
    };

    const setTheme = () => {
        const theme = getCookie('user_theme');
        if (theme === 'dark') {
            document.body.classList.add('dark-theme');
        } else {
            document.body.classList.remove('dark-theme');
        }
    };

    // Встановлюємо тему при завантаженні сторінки
    setTheme();

    // Додаємо обробники кліків для кнопок зміни теми
    const lightThemeBtn = document.querySelector('a[href="/set-theme/light"]');
    const darkThemeBtn = document.querySelector('a[href="/set-theme/dark"]');

    if (lightThemeBtn) {
        lightThemeBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            await fetch('/set-theme/light');
            console.log('Тема змінена на: light'); // Додано логування
            setTheme();
        });
    }

    if (darkThemeBtn) {
        darkThemeBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            await fetch('/set-theme/dark');
            console.log('Тема змінена на: dark'); // Додано логування
            setTheme();
        });
    }

    // --- Анімація при скролі ---
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);

    const animatedElements = document.querySelectorAll('.feature-card, .tech-item, .article-card, .user-card');
    animatedElements.forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(el);
    });

    // --- Логування кліків по кнопкам ---
    document.querySelectorAll('.btn').forEach(btn => {
        btn.addEventListener('click', function(e) {
            console.log('Клік по кнопці:', this.textContent);
        });
    });
});
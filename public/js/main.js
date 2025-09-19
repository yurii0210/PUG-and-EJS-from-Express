// Проста анімація при скролі
document.addEventListener('DOMContentLoaded', function() {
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

    // Анімуємо елементи при скролі
    const animatedElements = document.querySelectorAll('.feature-card, .tech-item');
    animatedElements.forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(el);
    });

    // Логування кліків по кнопкам
    document.querySelectorAll('.btn').forEach(btn => {
        btn.addEventListener('click', function(e) {
            console.log('Клік по кнопці:', this.textContent);
        });
    });
});
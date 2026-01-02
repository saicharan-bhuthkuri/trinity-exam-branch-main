document.addEventListener('DOMContentLoaded', () => {
    // Shared functionality
    const currentPath = window.location.pathname;
    const navItems = document.querySelectorAll('.nav-links a');

    // Mapping for related pages to their parent nav link
    const pathMapping = {
        'check_result.html': 'results.html',
        'view_result.html': 'results.html',
        'view_hallticket.html': 'halltickets.html'
    };

    navItems.forEach(link => {
        link.classList.remove('active');
        const href = link.getAttribute('href');

        let isActive = false;

        // 1. Standard check
        if (currentPath.endsWith(href)) isActive = true;
        if (href === 'index.html' && (currentPath === '/' || currentPath.endsWith('/'))) isActive = true;

        // 2. Related page check
        Object.keys(pathMapping).forEach(key => {
            if (currentPath.endsWith(key) && href === pathMapping[key]) {
                isActive = true;
            }
        });

        if (isActive) {
            link.classList.add('active');
        }
    });

    const hamburger = document.querySelector('.hamburger');
    const navLinks = document.querySelector('.nav-links');

    if (hamburger && navLinks) {
        hamburger.addEventListener('click', () => {
            navLinks.classList.toggle('active');
            hamburger.classList.toggle('active');
            document.body.classList.toggle('no-scroll');
        });

        navItems.forEach(link => {
            link.addEventListener('click', () => {
                if (window.innerWidth <= 968) {
                    navLinks.classList.remove('active');
                    hamburger.classList.remove('active');
                    document.body.classList.remove('no-scroll');
                }
            });
        });
    }

    const yearSpan = document.getElementById('year');
    if (yearSpan) {
        yearSpan.textContent = new Date().getFullYear();
    }
});

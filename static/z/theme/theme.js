document.addEventListener('DOMContentLoaded', () => {
    
    const themeBtn = document.querySelector('.theme-toggle-btn');
    const themeIcon = themeBtn ? themeBtn.querySelector('i') : null;
    const body = document.body;

    // 1. Check Local Storage on Load
    const currentTheme = localStorage.getItem('bleum_theme');
    if (currentTheme === 'dark') {
        body.classList.add('dark-mode');
        if (themeIcon) {
            updateIconToSun(themeIcon);
        }
    }

    // 2. Click Handler
    if (themeBtn) {
        themeBtn.addEventListener('click', () => {
            
            // --- Spin Animation ---
            if(themeIcon) {
                // Remove inline style first to allow re-triggering
                themeIcon.style.transition = 'none';
                themeIcon.style.transform = 'rotate(0deg)';
                
                // Force Reflow (browser needs to digest the reset)
                void themeIcon.offsetWidth;

                // Add transition back and rotate
                themeIcon.style.transition = "transform 0.5s ease";
                themeIcon.style.transform = "rotate(360deg)";
            }

            // --- Toggle Logic ---
            if (body.classList.contains('dark-mode')) {
                disableDarkMode();
            } else {
                enableDarkMode();
            }
        });
    }

    function enableDarkMode() {
        body.classList.add('dark-mode');
        localStorage.setItem('bleum_theme', 'dark');
        if (themeIcon) {
            setTimeout(() => { updateIconToSun(themeIcon); }, 200); // Wait for spin to be halfway
        }
    }

    function disableDarkMode() {
        body.classList.remove('dark-mode');
        localStorage.setItem('bleum_theme', 'light');
        if (themeIcon) {
            setTimeout(() => { updateIconToMoon(themeIcon); }, 200); // Wait for spin to be halfway
        }
    }

    function updateIconToSun(icon) {
        icon.classList.remove('fa-moon');
        icon.classList.add('fa-sun');
        icon.style.color = "#ffdb4d"; // Sun Gold
    }

    function updateIconToMoon(icon) {
        icon.classList.remove('fa-sun');
        icon.classList.add('fa-moon');
        icon.style.color = ""; // Inherit
    }
});
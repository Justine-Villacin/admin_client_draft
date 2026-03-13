document.addEventListener('DOMContentLoaded', () => {
    initMobileMenu();
    renderPublicServices();
});

// --- 1. Mobile Menu Logic ---
function initMobileMenu() {
    const hamburgerBtn = document.getElementById('hamburgerBtn');
    const navMenu = document.getElementById('navMenu');
    
    if (hamburgerBtn && navMenu) {
        const icon = hamburgerBtn.querySelector('i');
        hamburgerBtn.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            if (navMenu.classList.contains('active')) {
                icon.classList.remove('fa-bars');
                icon.classList.add('fa-xmark');
            } else {
                icon.classList.remove('fa-xmark');
                icon.classList.add('fa-bars');
            }
        });
    }
}

// --- NEW: SMART BOOKING REDIRECT ---
window.triggerBooking = function(serviceName) {
    // 1. Save the specific service they clicked to session storage
    // This allows the login page/dashboard to know what they wanted after they log in
    sessionStorage.setItem('pendingBookingService', serviceName);
    
    // 2. Force redirect to login page
    // Removed the "isAuthenticated" check to ensure they must log in first
    window.location.href = '../../templates/auth/login.html';
};

// --- 2. Dynamic Services Rendering ---
function renderPublicServices() {
    // Retrieve from local storage
    let storedServices = localStorage.getItem('bleumServices');
    let services = [];

    // Check if it exists and is a valid array
    if (storedServices) {
        try {
            services = JSON.parse(storedServices);
        } catch (e) {
            console.error("Error parsing stored services:", e);
            services = [];
        }
    }

    // Fallback default data if empty or invalid
    if (!services || !Array.isArray(services) || services.length === 0) {
        services = [
            { id: 1, name: "Soft Gel Extensions", price: "650.00", desc: "Full cover tip made of soft gel adhered to natural nail. Adds length and strength.", icon: "fa-solid fa-hand-sparkles", status: "Active" },
            { id: 2, name: "Gel Manicure", price: "450.00", desc: "Long-lasting manicure using gel polish cured under UV lamp. High-gloss finish.", icon: "fa-solid fa-paintbrush", status: "Active" },
            { id: 3, name: "Nail Removal", price: "150.00", desc: "Safe and gentle removal of gel extensions or gel polish.", icon: "fa-solid fa-soap", status: "Active" },
            { id: 4, name: "Nail Art Tiers", price: "0.00", desc: "Coming Soon", icon: "fa-solid fa-wand-magic-sparkles", status: "Coming Soon" },
            { id: 5, name: "Builder In A Bottle", price: "550.00", desc: "Coming Soon", icon: "fa-solid fa-pump-soap", status: "Coming Soon" },
            { id: 6, name: "Loyalty Perks", price: "0.00", desc: "Coming Soon", icon: "fa-regular fa-star", status: "Coming Soon" }
        ];
        // Save the default back to local storage so admin has something to work with
        localStorage.setItem('bleumServices', JSON.stringify(services));
    }

    const activeContainer = document.getElementById('activeServicesGrid');
    const soonContainer = document.getElementById('comingSoonGrid');

    if (activeContainer) activeContainer.innerHTML = '';
    if (soonContainer) soonContainer.innerHTML = '';

    services.forEach(s => {
        const displayPrice = parseFloat(s.price || 0).toFixed(2);

        if (s.status === 'Active') {
            const card = document.createElement('div');
            card.className = 'service-card';
            // UPDATED: Button now calls triggerBooking
            card.innerHTML = `
                <div class="service-icon">
                    <i class="${s.icon || 'fa-solid fa-sparkles'}"></i>
                </div>
                <h3>${s.name}</h3>
                <p class="service-price">₱${displayPrice}</p>
                <p>${s.desc}</p>
                <button class="btn-book-small" style="border:none; cursor:pointer; font-family:inherit; display:inline-block; width:auto; text-decoration:none;" onclick="triggerBooking('${s.name}')">Book Now</button>
            `;
            if (activeContainer) activeContainer.appendChild(card);

        } else if (s.status === 'Coming Soon' || s.status === 'Hidden') {
            // Treat hidden as coming soon for public view, or ignore completely based on your preference. 
            // Currently rendering as coming soon.
            const card = document.createElement('div');
            card.className = 'coming-soon-card';
            card.innerHTML = `
                <div class="coming-soon-icon"><i class="${s.icon || 'fa-solid fa-sparkles'}"></i></div>
                <h3>${s.name}</h3>
                <p>Coming Soon</p>
            `;
            if (soonContainer) soonContainer.appendChild(card);
        }
    });
}
// ==========================================
// 1. INSTANT SIDEBAR STATE (Fixes the flash bug)
// ==========================================
(function applySidebarState() {
    const sidebar = document.getElementById("sidebar");
    const mainContent = document.querySelector(".main-content");
    const state = localStorage.getItem("sidebarState");
    
    if (sidebar) {
        // Step 1: Instantly disable animations on load to prevent the "flash"
        sidebar.style.transition = 'none';
        if (mainContent) mainContent.style.transition = 'none';
        
        // Step 2: Apply the saved state
        if (state === "collapsed") {
            sidebar.classList.add("collapsed");
        } else {
            sidebar.classList.remove("collapsed");
        }
        
        // Step 3: Force the browser to register the change instantly
        void sidebar.offsetWidth; 
        
        // Step 4: Turn animations back on after the page has safely loaded
        setTimeout(() => {
            sidebar.style.transition = '';
            if (mainContent) mainContent.style.transition = '';
        }, 50);
    }
})();

document.addEventListener('DOMContentLoaded', () => {

    // ==========================================
    // 2. SIDEBAR HAMBURGER TOGGLE LOGIC
    // ==========================================
    const desktopHamburger = document.querySelector(".hamburger-sidebar");
    const sidebar = document.getElementById("sidebar");

    if (desktopHamburger && sidebar) {
        // Prevent accidental double-firing from old HTML code
        desktopHamburger.removeAttribute("onclick");

        desktopHamburger.addEventListener("click", function(e) {
            e.preventDefault();
            sidebar.classList.toggle("collapsed");
            
            // Save the state to memory
            if (sidebar.classList.contains("collapsed")) {
                localStorage.setItem("sidebarState", "collapsed");
            } else {
                localStorage.setItem("sidebarState", "expanded");
            }
        });
    }

    // ==========================================
    // 3. INITIALIZE DATE
    // ==========================================
    const dateEl = document.getElementById('headerDate');
    if(dateEl) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateEl.innerText = new Date().toLocaleDateString('en-US', options);
    }
    
    // ==========================================
    // 4. ACTIVE LINK HIGHLIGHT
    // ==========================================
    const currentPage = window.location.pathname.split("/").pop() || 'admin_dashboard.html';
    const navLinks = document.querySelectorAll('.nav-links a');

    navLinks.forEach(link => link.classList.remove('active'));

    navLinks.forEach(link => {
        if(link.getAttribute('href') === currentPage) {
            link.classList.add('active');
        }

        link.addEventListener('click', function() {
            navLinks.forEach(l => l.classList.remove('active'));
            this.classList.add('active');
        });
    });

    // ==========================================
    // 5. INJECT POPUP HTML
    // ==========================================
    injectPopupHTML();
});

// --- Data Helpers ---
function getBookings() { return JSON.parse(localStorage.getItem('allBookings')) || []; }
function saveBookings(data) { localStorage.setItem('allBookings', JSON.stringify(data)); }

// --- LOGOUT FUNCTION ---
function logoutRequest() {
    showConfirm(
        "Sign Out", 
        "Are you sure you want to log out of the admin dashboard?", 
        () => {
            showRedirectAlert("Logging Out", "Redirecting to login...", () => {
                window.location.href = "../auth/login.html";
            });
        }
    );
}

// --- CUSTOM POPUP SYSTEM ---
function injectPopupHTML() {
    if(document.getElementById('customPopup')) return; 

    const popupHTML = `
        <div id="customPopup" class="popup-overlay">
            <div class="popup-box">
                <h3 id="popupTitle" class="popup-title">Alert</h3>
                <p id="popupMessage" class="popup-message">Message goes here...</p>
                <div id="popupActions" class="popup-actions"></div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', popupHTML);
}

function showConfirm(title, message, onYes) {
    const overlay = document.getElementById('customPopup');
    const titleEl = document.getElementById('popupTitle');
    const msgEl = document.getElementById('popupMessage');
    const actionsEl = document.getElementById('popupActions');

    titleEl.innerText = title;
    msgEl.innerText = message;

    actionsEl.innerHTML = `
        <button class="btn-popup-cancel" id="popupCancelBtn">Cancel</button>
        <button class="btn-primary" id="popupConfirmBtn">Confirm</button>
    `;

    overlay.classList.add('active');

    const confirmBtn = document.getElementById('popupConfirmBtn');
    const cancelBtn = document.getElementById('popupCancelBtn');

    confirmBtn.onclick = () => { closePopup(); if(onYes) onYes(); };
    cancelBtn.onclick = () => { closePopup(); };

    setupPopupKeys(confirmBtn, cancelBtn);
    confirmBtn.focus();
}

function showAlert(title, message, onOk) {
    const overlay = document.getElementById('customPopup');
    const titleEl = document.getElementById('popupTitle');
    const msgEl = document.getElementById('popupMessage');
    const actionsEl = document.getElementById('popupActions');

    titleEl.innerText = title;
    msgEl.innerText = message;

    actionsEl.innerHTML = `
        <button class="btn-primary" id="popupOkBtn">OK</button>
    `;

    overlay.classList.add('active');

    const okBtn = document.getElementById('popupOkBtn');
    
    okBtn.onclick = () => { closePopup(); if(onOk) onOk(); };

    setupPopupKeys(okBtn, null);
    okBtn.focus();
}

function showRedirectAlert(title, message, callback) {
    const overlay = document.getElementById('customPopup');
    const titleEl = document.getElementById('popupTitle');
    const msgEl = document.getElementById('popupMessage');
    const actionsEl = document.getElementById('popupActions');

    titleEl.innerText = title;
    msgEl.innerText = message;
    actionsEl.innerHTML = ''; 

    overlay.classList.add('active');

    setTimeout(() => {
        closePopup();
        if (callback) callback();
    }, 1500);
}

// --- KEYBOARD ACCESSIBILITY HANDLER ---
let currentConfirmBtn = null;
let currentCancelBtn = null;

function setupPopupKeys(confirmBtn, cancelBtn) {
    currentConfirmBtn = confirmBtn;
    currentCancelBtn = cancelBtn;
    
    // Remove old listener if it exists to prevent multiple firings
    document.removeEventListener('keydown', handleKeyEvents);
    document.addEventListener('keydown', handleKeyEvents);
}

function handleKeyEvents(e) {
    const overlay = document.getElementById('customPopup');
    
    // Only process if the popup is actually active
    if (!overlay || !overlay.classList.contains('active')) return;

    if (e.key === 'Enter') {
        e.preventDefault(); // Prevent default form submission or scrolling
        if (currentConfirmBtn) {
            currentConfirmBtn.click();
        }
    } 
    else if (e.key === 'Escape') {
        e.preventDefault();
        if (currentCancelBtn) {
            currentCancelBtn.click();
        } else if (currentConfirmBtn) {
            // If it's just an OK alert, Escape should also close it
            currentConfirmBtn.click();
        }
    }
}

function closePopup() {
    const overlay = document.getElementById('customPopup');
    if(overlay) overlay.classList.remove('active');
    
    // Detach the key listener when the popup closes
    document.removeEventListener('keydown', handleKeyEvents);
    
    // Clear references
    currentConfirmBtn = null;
    currentCancelBtn = null;
}
document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize Date
    const dateEl = document.getElementById('headerDate');
    if(dateEl) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateEl.innerText = new Date().toLocaleDateString('en-US', options);
    }
    
    // 2. Active Link Highlight (Bug Fix for multiple highlights)
    const currentPage = window.location.pathname.split("/").pop() || 'admin_dashboard.html';
    const navLinks = document.querySelectorAll('.nav-links a');

    // Force remove ALL active classes first to clean up any HTML copy-paste errors
    navLinks.forEach(link => link.classList.remove('active'));

    // Apply active only to the correct page
    navLinks.forEach(link => {
        if(link.getAttribute('href') === currentPage) {
            link.classList.add('active');
        }

        // Instant UI feedback on click (prevents multiple highlights while loading)
        link.addEventListener('click', function() {
            navLinks.forEach(l => l.classList.remove('active'));
            this.classList.add('active');
        });
    });

    // 3. Inject Popup HTML if not present
    injectPopupHTML();
});

// --- Data Helpers ---
function getBookings() { return JSON.parse(localStorage.getItem('allBookings')) || []; }
function saveBookings(data) { localStorage.setItem('allBookings', JSON.stringify(data)); }

// --- LOGOUT FUNCTION (Uses Popup) ---
function logoutRequest() {
    showConfirm(
        "Sign Out", 
        "Are you sure you want to log out of the admin dashboard?", 
        () => {
            window.location.href = "../auth/login.html";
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

function closePopup() {
    const overlay = document.getElementById('customPopup');
    overlay.classList.remove('active');
    document.removeEventListener('keydown', handleKeyEvents);
}

// --- KEYBOARD ACCESSIBILITY HANDLER ---
let currentConfirmBtn = null;
let currentCancelBtn = null;

function setupPopupKeys(confirmBtn, cancelBtn) {
    currentConfirmBtn = confirmBtn;
    currentCancelBtn = cancelBtn;
    document.addEventListener('keydown', handleKeyEvents);
}

function handleKeyEvents(e) {
    const overlay = document.getElementById('customPopup');
    if (!overlay.classList.contains('active')) return;

    if (e.key === 'Enter') {
        e.preventDefault();
        if(currentConfirmBtn) currentConfirmBtn.click();
    } 
    else if (e.key === 'Escape') {
        e.preventDefault();
        if(currentCancelBtn) {
            currentCancelBtn.click();
        } else if(currentConfirmBtn) {
            currentConfirmBtn.click();
        }
    }
}


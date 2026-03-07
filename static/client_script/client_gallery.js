const AppState = {
    currentUser: null
};

const app = {
    init: function() {
        this.checkAuth();
        this.renderGallery();
    },

    checkAuth: function() {
        const storedUser = sessionStorage.getItem('currentUser');
        if (!storedUser || storedUser === 'null' || storedUser === 'undefined') {
            window.location.href = 'login.html';
            return;
        }
        try {
            AppState.currentUser = JSON.parse(storedUser);
            if (!AppState.currentUser || !AppState.currentUser.email) throw new Error('invalid');

            // Set nav avatar
            const navAvatar = document.getElementById('navAvatar');
            if (AppState.currentUser.profileImage) {
                navAvatar.style.backgroundImage = `url(${AppState.currentUser.profileImage})`;
                navAvatar.style.backgroundSize = 'cover';
                navAvatar.innerText = '';
            } else {
                const initial = (AppState.currentUser.fullName || "U").charAt(0).toUpperCase();
                navAvatar.innerText = initial;
                navAvatar.style.backgroundImage = 'none';
            }
        } catch (e) {
            window.location.href = 'login.html';
        }
    },

    renderGallery: function() {
        const container = document.getElementById('galleryContainer');
        container.innerHTML = '';

        const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
        // Filter bookings for current user that have an image
        const userImages = allBookings
            .filter(b => b.clientEmail === AppState.currentUser?.email && b.referenceImage)
            .map(b => ({ src: b.referenceImage, service: b.service }));

        if (userImages.length === 0) {
            container.innerHTML = '<div class="empty-state">No inspiration photos uploaded yet.</div>';
            return;
        }

        userImages.forEach(item => {
            const div = document.createElement('div');
            div.className = 'gallery-item';
            div.onclick = () => this.openImageModal(item.src);
            
            div.innerHTML = `
                <img src="${item.src}" alt="Nail Inspo">
                <div class="gallery-overlay">
                    <i class="fa-solid fa-magnifying-glass-plus"></i>
                    <span>${item.service || 'Design'}</span>
                </div>
            `;
            container.appendChild(div);
        });
    },

    // ----- Image Modal Functions -----
    openImageModal: function(src) {
        const modal = document.getElementById('imageModal');
        const img = document.getElementById('expandedImage');
        const dlBtn = document.getElementById('downloadBtn');
        
        img.src = src;
        dlBtn.href = src;
        modal.style.display = 'flex';
        // Click outside to close is handled in HTML by onclick="app.closeImageModal()" on overlay
    },

    closeImageModal: function() {
        document.getElementById('imageModal').style.display = 'none';
    },

    // ----- Alert / Confirm -----
    showAlert: function(title, msg) {
        document.getElementById('alertTitle').innerText = title;
        document.getElementById('alertMessage').innerText = msg;
        document.getElementById('alertPopup').style.display = 'flex';
    },
    closeAlert: function() {
        document.getElementById('alertPopup').style.display = 'none';
    },

    showConfirm: function(title, msg, callback) {
        document.getElementById('confirmTitle').innerText = title;
        document.getElementById('confirmMessage').innerText = msg;
        const okBtn = document.getElementById('confirmOkBtn');
        const newBtn = okBtn.cloneNode(true);
        okBtn.parentNode.replaceChild(newBtn, okBtn);
        newBtn.addEventListener('click', () => {
            this.closeAllModals();
            if (callback) callback();
        });
        document.getElementById('confirmPopup').style.display = 'flex';
    },
    closeConfirm: function() {
        document.getElementById('confirmPopup').style.display = 'none';
    },

    closeAllModals: function() {
        document.querySelectorAll('.popup-overlay').forEach(m => m.style.display = 'none');
    },

    logoutRequest: function() {
        this.showConfirm("Log Out","Are you sure?",()=>{ sessionStorage.clear(); window.location.href="../../templates/auth/login.html"; });
    }
};

document.addEventListener('DOMContentLoaded', () => app.init());
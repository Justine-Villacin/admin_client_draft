const AppState = {
    currentUser: null,
    reviewImage: null,
    currentRating: 0,
    isExpanded: false 
};

const app = {
    init: function() {
        this.checkAuth();
        this.setupListeners();
        this.checkEligibility(); 
        this.renderReviews();
        this.updateProfileAvatar();
    },

    escapeHTML: function(str) {
        if (!str) return '';
        return str.toString()
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    },

    setupListeners: function() {
        const reviewInput = document.getElementById('reviewImage');
        if (reviewInput) {
            reviewInput.addEventListener('change', (e) => this.handleImageUpload(e));
        }

        document.querySelectorAll('#starRating i').forEach(star => {
            star.addEventListener('click', (e) => {
                const val = parseInt(e.target.dataset.val);
                AppState.currentRating = val;
                this.updateStarVisuals(val);
            });
            
            star.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    const val = parseInt(e.target.dataset.val);
                    AppState.currentRating = val;
                    this.updateStarVisuals(val);
                }
            });
        });

        const reviewForm = document.getElementById('reviewFormSection');
        if (reviewForm) {
            reviewForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.submitReview();
            });
        }
    },

    checkAuth: function() {
        const storedUser = sessionStorage.getItem('currentUser');
        if (!storedUser || storedUser === 'null' || storedUser === 'undefined') {
            window.location.href = '../../templates/auth/login.html';
            return;
        }
        try {
            AppState.currentUser = JSON.parse(storedUser);
        } catch (e) {
            window.location.href = '../../templates/auth/login.html';
        }
    },

    checkEligibility: function() {
        const formSection = document.getElementById('reviewFormSection');
        const msgSection = document.getElementById('ineligibleMessage');
        const selectBox = document.getElementById('appointmentSelect');

        const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
        const allReviews = JSON.parse(localStorage.getItem('clientReviews')) || [];
        const reviewedBookingIds = new Set(allReviews.map(r => r.bookingId));

        const eligibleBookings = allBookings.filter(b => 
            (b.clientEmail === AppState.currentUser.email || b.clientName === AppState.currentUser.fullName) &&
            b.status === 'Completed' && 
            !reviewedBookingIds.has(b.id)
        );

        if (eligibleBookings.length > 0) {
            formSection.style.display = 'flex'; 
            msgSection.style.display = 'none';
            
            selectBox.innerHTML = '<option value="">-- Select Service to Review --</option>';
            eligibleBookings.forEach(b => {
                const opt = document.createElement('option');
                opt.value = b.id; 
                opt.dataset.service = b.service;
                opt.innerText = `${this.escapeHTML(b.service)} (${new Date(b.date).toLocaleDateString()})`;
                selectBox.appendChild(opt);
            });
        } else {
            formSection.style.display = 'none';
            msgSection.style.display = 'block';
        }
    },

    updateStarVisuals: function(val) {
        document.querySelectorAll('#starRating i').forEach(s => {
            const starVal = parseInt(s.dataset.val);
            if (starVal <= val) {
                s.classList.remove('fa-regular');
                s.classList.add('fa-solid', 'active'); 
                s.style.color = '#FFD700'; 
                s.setAttribute('aria-checked', 'true');
            } else {
                s.classList.remove('fa-solid', 'active');
                s.classList.add('fa-regular');
                s.style.color = '#e0e0e0'; 
                s.setAttribute('aria-checked', 'false');
            }
        });
    },

    // FIX: Canvas Compression added to drastically reduce image size for LocalStorage
    handleImageUpload: function(e) {
        const file = e.target.files[0];
        if (!file) return;

        // Still keep a high ceiling just in case (e.g., 10MB)
        if (file.size > 10 * 1024 * 1024) {
            this.showAlert("File Too Large", "Please select an image smaller than 10MB.");
            e.target.value = ''; 
            AppState.reviewImage = null;
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                // Resize parameters
                const MAX_WIDTH = 600;
                const MAX_HEIGHT = 600;
                let width = img.width;
                let height = img.height;

                // Maintain aspect ratio
                if (width > height) {
                    if (width > MAX_WIDTH) {
                        height *= MAX_WIDTH / width;
                        width = MAX_WIDTH;
                    }
                } else {
                    if (height > MAX_HEIGHT) {
                        width *= MAX_HEIGHT / height;
                        height = MAX_HEIGHT;
                    }
                }

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                // Compress image to JPEG at 60% quality (solves QuotaExceededError)
                const compressedBase64 = canvas.toDataURL('image/jpeg', 0.6);
                AppState.reviewImage = compressedBase64;
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    },

    updateProfileAvatar: function() {
        const navAvatar = document.getElementById('navAvatar');
        if (AppState.currentUser?.profileImage) {
            navAvatar.style.backgroundImage = `url(${AppState.currentUser.profileImage})`;
            navAvatar.innerText = '';
        } else {
            const initial = (AppState.currentUser?.fullName || "U").charAt(0).toUpperCase();
            navAvatar.innerText = initial;
            navAvatar.style.backgroundImage = 'none';
        }
    },

    submitReview: function() {
        const text = document.getElementById('reviewText').value.trim();
        const selectBox = document.getElementById('appointmentSelect');
        const bookingId = selectBox.value;

        if (!bookingId) {
            this.showAlert("Action Required", "Please select the completed service you want to review.");
            return;
        }

        if (!AppState.currentRating || !text) {
            this.showAlert("Action Required", "Please tap a star rating and write a comment.");
            return;
        }

        const selectedOption = selectBox.options[selectBox.selectedIndex];
        const serviceName = selectedOption.dataset.service;

        const newReview = {
            id: Date.now().toString(),
            bookingId: bookingId,
            name: AppState.currentUser.fullName || "Valued Client",
            clientEmail: AppState.currentUser.email, 
            userProfileImage: AppState.currentUser.profileImage || null, 
            service: serviceName,
            rating: AppState.currentRating,
            comment: text,
            image: AppState.reviewImage, 
            reviewImage: AppState.reviewImage, 
            date: new Date().toISOString()
        };

        let reviews = JSON.parse(localStorage.getItem('clientReviews')) || [];
        reviews.unshift(newReview); 

        // Still wrap in Try/Catch in case storage is truly filled with other data
        try {
            localStorage.setItem('clientReviews', JSON.stringify(reviews));
        } catch (error) {
            console.error("Storage Error:", error);
            this.showAlert("Storage Full", "Cannot save review. Device storage is entirely full.");
            return; 
        }

        this.showAlert("Success", "Thank you! Your feedback has been posted.");
        
        document.getElementById('reviewText').value = '';
        document.getElementById('reviewImage').value = '';
        selectBox.selectedIndex = 0;
        AppState.reviewImage = null;
        AppState.currentRating = 0;
        this.updateStarVisuals(0);
        
        this.renderReviews();
        this.checkEligibility(); 
    },

// FIX: Modal toggles now handle 'aria-hidden' and 'inert' attributes to fix browser console warnings
    viewImage: function(src) {
        const modal = document.getElementById('imageModal');
        const img = document.getElementById('expandedImage'); // Updated ID
        const downloadBtn = document.getElementById('downloadImageBtn'); // New download button

        if(modal && img) {
            img.src = src;
            if(downloadBtn) downloadBtn.href = src; // Set the download link dynamically
            
            modal.style.display = 'flex';
            modal.setAttribute('aria-hidden', 'false');
            modal.removeAttribute('inert');
        }
    },

closeImageModal: function(event) {
        // If an event is passed, only close if they clicked the dark overlay background
        // (Clicking the image or the download button inside the wrapper will be ignored)
        if (event && event.target.closest('.image-modal-wrapper')) {
            return;
        }
        
        const modal = document.getElementById('imageModal');
        if(modal) {
            modal.style.display = 'none';
            modal.setAttribute('aria-hidden', 'true');
            modal.setAttribute('inert', '');
        }
    },

    renderReviews: function() {
        const list = document.getElementById('reviewsList');
        list.innerHTML = '';
        
        const allReviews = JSON.parse(localStorage.getItem('clientReviews')) || [];

        const myReviews = allReviews.filter(r => 
            r.name === AppState.currentUser.fullName || 
            r.clientEmail === AppState.currentUser.email 
        );

        if (myReviews.length === 0) {
            list.innerHTML = '<p style="grid-column: 1/-1; text-align:center;color:#999;font-style:italic;padding:20px;">You haven\'t posted any reviews yet.</p>';
            return;
        }

        myReviews.forEach(r => {
            let starsHtml = '';
            for (let i = 1; i <= 5; i++) {
                const isSolid = i <= r.rating;
                const colorStyle = isSolid ? 'color: #FFD700;' : 'color: #e0e0e0;';
                const classType = isSolid ? 'fa-solid' : 'fa-regular';
                starsHtml += `<i class="${classType} fa-star" style="${colorStyle} margin-right:2px;" aria-hidden="true"></i>`;
            }

            const imgSource = r.image || r.reviewImage;
            let footerClass = 'card-footer';
            let footerContent = '';
            
            if (imgSource) {
                footerClass += ' has-image';
                footerContent = `
                    <img src="${this.escapeHTML(imgSource)}" 
                         class="card-img-thumb" 
                         onclick="app.viewImage('${this.escapeHTML(imgSource)}')" 
                         alt="Review Image"
                         title="Click to zoom">
                `;
            }

            let avatarStyle = '';
            let avatarContent = this.escapeHTML(r.name || "U").charAt(0).toUpperCase();
            if (r.userProfileImage) {
                avatarStyle = `background-image: url('${this.escapeHTML(r.userProfileImage)}');`;
                avatarContent = ''; 
            }

            const dateObj = new Date(r.date);
            const dateStr = isNaN(dateObj.getTime()) ? "Just now" : dateObj.toLocaleDateString();

            const card = document.createElement('article');
            card.className = 'review-card';
            
            card.innerHTML = `
                <div class="card-header">
                    <div class="card-avatar" style="${avatarStyle}" aria-hidden="true">${avatarContent}</div>
                    <div class="card-meta">
                        <span class="card-date">${this.escapeHTML(dateStr)}</span>
                        <span class="card-name">${this.escapeHTML(r.name)}</span>
                        <span class="card-service">${this.escapeHTML(r.service || 'Nail Service')}</span>
                    </div>
                </div>
                
                <div class="card-stars" aria-label="Rating: ${r.rating} out of 5 stars">${starsHtml}</div>
                
                <div class="card-body">
                    "${this.escapeHTML(r.comment)}"
                </div>
                
                <div class="${footerClass}">
                    ${footerContent}
                </div>
            `;
            
            list.appendChild(card);
        });
    },

    // FIX: Toggles for accessibility logic
    showAlert: function(title, msg) {
        const titleEl = document.getElementById('alertTitle');
        const msgEl = document.getElementById('alertMessage');
        const popup = document.getElementById('alertPopup');
        if(titleEl) titleEl.innerText = title;
        if(msgEl) msgEl.innerText = msg;
        if(popup) {
            popup.style.display = 'flex';
            popup.setAttribute('aria-hidden', 'false');
            popup.removeAttribute('inert');
            
            // Auto-focus the OK button for usability
            const okBtn = popup.querySelector('.btn-confirm');
            if (okBtn) okBtn.focus();
        }
    },
    closeAlert: function() {
        const popup = document.getElementById('alertPopup');
        if(popup) {
            popup.style.display = 'none';
            popup.setAttribute('aria-hidden', 'true');
            popup.setAttribute('inert', '');
        }
    },
    showConfirm: function(title, msg, callback) {
        document.getElementById('confirmTitle').innerText = title;
        document.getElementById('confirmMessage').innerText = msg;
        const popup = document.getElementById('confirmPopup');
        const okBtn = document.getElementById('confirmOkBtn');
        const newBtn = okBtn.cloneNode(true);
        okBtn.parentNode.replaceChild(newBtn, okBtn);
        newBtn.addEventListener('click', () => {
            this.closeAllModals();
            if (callback) callback();
        });
        
        popup.style.display = 'flex';
        popup.setAttribute('aria-hidden', 'false');
        popup.removeAttribute('inert');
        newBtn.focus();
    },
    closeConfirm: function() {
        const popup = document.getElementById('confirmPopup');
        if(popup) {
            popup.style.display = 'none';
            popup.setAttribute('aria-hidden', 'true');
            popup.setAttribute('inert', '');
        }
    },
    closeAllModals: function() {
        document.querySelectorAll('.popup-overlay').forEach(m => {
            m.style.display = 'none';
            m.setAttribute('aria-hidden', 'true');
            m.setAttribute('inert', '');
        });
    },
    logoutRequest: function() {
        this.showConfirm("Log Out","Are you sure?",()=>{ sessionStorage.clear(); window.location.href="../../templates/auth/login.html"; });
    }
};

window.app = app; 
document.addEventListener('DOMContentLoaded', () => app.init());
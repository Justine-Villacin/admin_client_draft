const AppState = {
    currentUser: null,
    reviewImage: null,
    currentRating: 0
};

const app = {
    init: function() {
        this.checkAuth();
        this.setupListeners();
        this.renderReviews();
        this.checkEligibility(); // Checks for 'Completed' appointments
        this.updateProfileAvatar();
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
        });
    },

    checkAuth: function() {
        const storedUser = sessionStorage.getItem('currentUser');
        if (!storedUser || storedUser === 'null' || storedUser === 'undefined') {
            window.location.href = '../auth/login.html';
            return;
        }
        try {
            AppState.currentUser = JSON.parse(storedUser);
        } catch (e) {
            window.location.href = '../auth/login.html';
        }
    },

    // --- ELIGIBILITY LOGIC ---
    checkEligibility: function() {
        const formSection = document.getElementById('reviewFormSection');
        const msgSection = document.getElementById('ineligibleMessage');
        const selectBox = document.getElementById('appointmentSelect');

        // 1. Get all bookings from localStorage
        const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
        
        // 2. Get existing reviews to exclude already reviewed bookings
        const allReviews = JSON.parse(localStorage.getItem('clientReviews')) || [];
        const reviewedBookingIds = new Set(allReviews.map(r => r.bookingId));

        // 3. Filter: Match User Email/Name + Status IS 'Completed' + Not Reviewed
        const eligibleBookings = allBookings.filter(b => 
            (b.clientEmail === AppState.currentUser.email || b.clientName === AppState.currentUser.fullName) &&
            b.status === 'Completed' && 
            !reviewedBookingIds.has(b.id)
        );

        // 4. Toggle Visibility
        if (eligibleBookings.length > 0) {
            formSection.style.display = 'flex'; // Use flex to match CSS layout
            msgSection.style.display = 'none';
            
            // Populate Dropdown
            selectBox.innerHTML = '<option value="">-- Select Service to Review --</option>';
            eligibleBookings.forEach(b => {
                const opt = document.createElement('option');
                opt.value = b.id; // Store unique Booking ID
                opt.dataset.service = b.service;
                opt.text = `${b.service} (${new Date(b.date).toLocaleDateString()})`;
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
                s.classList.add('fa-solid');
                s.classList.add('active'); 
            } else {
                s.classList.remove('fa-solid');
                s.classList.add('fa-regular');
                s.classList.remove('active');
            }
        });
    },

    handleImageUpload: function(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                AppState.reviewImage = reader.result;
            };
            reader.readAsDataURL(file);
        }
    },

    updateProfileAvatar: function() {
        const navAvatar = document.getElementById('navAvatar');
        if (AppState.currentUser?.profileImage) {
            navAvatar.style.backgroundImage = `url(${AppState.currentUser.profileImage})`;
            navAvatar.style.backgroundSize = 'cover';
            navAvatar.innerText = '';
        } else {
            const initial = (AppState.currentUser?.fullName || "U").charAt(0).toUpperCase();
            navAvatar.innerText = initial;
            navAvatar.style.backgroundImage = 'none';
        }
    },

    submitReview: function() {
        const text = document.getElementById('reviewText').value;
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

        // Get Service Name from selected option
        const serviceName = selectBox.options[selectBox.selectedIndex].dataset.service;

        const newReview = {
            id: Date.now().toString(),
            bookingId: bookingId,      // Links review to specific booking
            name: AppState.currentUser.fullName || "Valued Client",
            service: serviceName,
            rating: AppState.currentRating,
            comment: text,
            image: AppState.reviewImage,
            date: new Date().toISOString()
        };

        // Save to LocalStorage
        let reviews = JSON.parse(localStorage.getItem('clientReviews')) || [];
        reviews.unshift(newReview);
        localStorage.setItem('clientReviews', JSON.stringify(reviews));

        this.showAlert("Success", "Thank you! Your feedback has been posted.");
        
        // Reset Form
        document.getElementById('reviewText').value = '';
        document.getElementById('reviewImage').value = '';
        selectBox.selectedIndex = 0;
        AppState.reviewImage = null;
        AppState.currentRating = 0;
        this.updateStarVisuals(0);
        
        // Refresh Lists & Check Eligibility (this removes the reviewed item from dropdown)
        this.renderReviews();
        this.checkEligibility(); 
    },

    renderReviews: function() {
        const list = document.getElementById('reviewsList');
        list.innerHTML = '';
        const reviews = JSON.parse(localStorage.getItem('clientReviews')) || [];

        if (reviews.length === 0) {
            list.innerHTML = '<p style="text-align:center;color:#999;font-style:italic;padding:20px;">No reviews yet.</p>';
            return;
        }

        reviews.forEach(r => {
            let starsHtml = '';
            for (let i = 1; i <= 5; i++) {
                const type = i <= r.rating ? 'fa-solid' : 'fa-regular';
                starsHtml += `<i class="${type} fa-star"></i>`;
            }

            const imgHtml = r.image 
                ? `<img src="${r.image}" class="review-img" onclick="window.open('${r.image}')" title="View Image">` 
                : `<div class="review-img" style="background:#f0f4ff;display:flex;align-items:center;justify-content:center;color:#acc;"><i class="fa-solid fa-image"></i></div>`;

            const serviceDisplay = r.service 
                ? `<span style="font-size:11px; font-weight:bold; color:var(--accent-blue); display:block; margin-top:2px;">${r.service}</span>` 
                : '';

            const dateStr = new Date(r.date).toLocaleDateString();

            const card = document.createElement('div');
            card.className = 'review-card';
            card.innerHTML = `
                ${imgHtml}
                <div class="review-content">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                        <div>
                            <h4>${r.name}</h4>
                            ${serviceDisplay}
                        </div>
                        <small style="font-size:11px;color:#999;">${dateStr}</small>
                    </div>
                    <div class="review-stars">${starsHtml}</div>
                    <p class="review-text">"${r.comment}"</p>
                </div>
            `;
            list.appendChild(card);
        });
    },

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
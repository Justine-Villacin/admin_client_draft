const AppConfig = {
    slots: ['08:00 AM', '12:00 NN', '04:00 PM']
};

const AppState = {
    currentUser: null,
    currentDate: new Date(),
    selectedDateObj: null,
    selectedTime: null,
    pendingService: null, // NEW: Holds pre-selected service
    uploadedImage: null,  // Works for both user uploads and gallery passes
    reviewImage: null,
    currentRating: 0
};

const app = {
    init: function() {
        AppState.currentDate.setDate(1);
        this.checkAuth();
        this.populateServices(); 
        this.renderCalendar();
        this.setupListeners();
        this.renderGallery();
        this.renderReviews();
        this.renderTransactionHistory();

        // --- NEW: CATCH PENDING DATA FROM SERVICES OR GALLERY ---
        const storedService = sessionStorage.getItem('pendingBookingService');
        const storedImage = sessionStorage.getItem('pendingBookingImage');

        if (storedService) {
            AppState.pendingService = storedService;
            sessionStorage.removeItem('pendingBookingService'); // Consume it
        }

        if (storedImage) {
            AppState.uploadedImage = storedImage;
            sessionStorage.removeItem('pendingBookingImage'); // Consume it
        }

        // Trigger alert if they came from an external booking link
        if (AppState.pendingService) {
            setTimeout(() => {
                this.showAlert("Select a Date", `You chose "${AppState.pendingService}". Please click an available date on the calendar to book your appointment.`);
            }, 600);
        }
    },

    populateServices: function() {
        const serviceSelect = document.getElementById('serviceType');
        if (!serviceSelect) return;
        serviceSelect.innerHTML = '<option value="" disabled selected>Select Service...</option>';
        
        const services = JSON.parse(localStorage.getItem('bleumServices')) || [];
        const activeServices = services.filter(s => s.status === 'Active');

        activeServices.forEach(s => {
            const opt = document.createElement('option');
            opt.value = s.name;
            opt.textContent = s.name;
            serviceSelect.appendChild(opt);
        });
    },

    setupListeners: function() {
        const bookingInput = document.getElementById('designImage');
        if (bookingInput) bookingInput.addEventListener('change', (e) => this.handleImageUpload(e, 'booking'));

        const reviewInput = document.getElementById('reviewImage');
        if (reviewInput) reviewInput.addEventListener('change', (e) => this.handleImageUpload(e, 'review'));

        document.querySelectorAll('#starRating i').forEach(star => {
            star.addEventListener('click', (e) => {
                const val = parseInt(e.target.dataset.val);
                AppState.currentRating = val;
                this.updateStarVisuals(val);
            });
        });
    },

    updateStarVisuals: function(val) {
        document.querySelectorAll('#starRating i').forEach(s => {
            const starVal = parseInt(s.dataset.val);
            s.classList.toggle('active', starVal <= val);
            s.classList.toggle('fa-solid', starVal <= val);
            s.classList.toggle('fa-regular', starVal > val);
        });
    },

    handleImageUpload: function(e, type) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                if (type === 'booking') {
                    AppState.uploadedImage = reader.result;
                    // Auto display preview
                    document.getElementById('uploadArea').style.display = 'none';
                    document.getElementById('imagePreviewContainer').style.display = 'block';
                    document.getElementById('imagePreviewDisplay').src = AppState.uploadedImage;
                }
                if (type === 'review') AppState.reviewImage = reader.result;
            };
            reader.readAsDataURL(file);
        }
    },

    // --- NEW: REMOVE IMAGE PREVIEW ---
    removeAttachedImage: function() {
        AppState.uploadedImage = null;
        document.getElementById('uploadArea').style.display = 'block';
        document.getElementById('imagePreviewContainer').style.display = 'none';
        document.getElementById('designImage').value = ''; 
    },

    checkAuth: function() {
        const storedUser = sessionStorage.getItem('currentUser');
        if (!storedUser) {
            window.location.href = 'login.html';
            return;
        }
        
        AppState.currentUser = JSON.parse(storedUser);
        const firstName = (AppState.currentUser.fullName || "Client").split(' ')[0];
        const initial = firstName.charAt(0).toUpperCase();

        document.getElementById('dashName').innerText = firstName;
        document.getElementById('navAvatar').innerText = initial;
        document.getElementById('profileAvatar').innerText = initial;
        document.getElementById('profileName').innerText = AppState.currentUser.fullName || "Guest";
        document.getElementById('profileEmail').innerText = AppState.currentUser.email;

        document.getElementById('editName').value = AppState.currentUser.fullName || "";
        document.getElementById('editPhone').value = AppState.currentUser.phone || "";
        document.getElementById('editAge').value = AppState.currentUser.age || "";
        document.getElementById('editSex').value = AppState.currentUser.sex || "";
        document.getElementById('editAllergies').value = AppState.currentUser.allergies || "";

        this.updateProgressBar();
        this.updateAppointmentWidget();
    },

    updateProgressBar: function() {
        let count = 0;
        if (AppState.currentUser.fullName) count++;
        if (AppState.currentUser.phone) count++;
        if (AppState.currentUser.age) count++;
        if (AppState.currentUser.sex) count++;
        document.getElementById('completionBar').style.width = (count / 4 * 100) + "%";
    },

    updateAppointmentWidget: function() {
        const savedAppt = localStorage.getItem(`appt_${AppState.currentUser.email}`);
        const display = document.getElementById('nextApptDisplay');
        const btn = document.getElementById('cancelApptBtn');

        if (savedAppt) {
            const appt = JSON.parse(savedAppt);
            if (appt.status === "Completed") {
                display.innerText = "Completed";
                display.style.color = "#999";
                btn.style.display = "none";
            } else {
                display.innerText = `${appt.date} @ ${appt.time}`;
                display.style.color = "var(--success-green)";
                btn.style.display = "inline-block";
            }
        } else {
            display.innerText = "No Bookings";
            display.style.color = "var(--deep-navy)";
            btn.style.display = "none";
        }
    },

    saveProfile: function() {
        AppState.currentUser.fullName = document.getElementById('editName').value;
        AppState.currentUser.phone = document.getElementById('editPhone').value;
        AppState.currentUser.age = document.getElementById('editAge').value;
        AppState.currentUser.sex = document.getElementById('editSex').value;
        AppState.currentUser.allergies = document.getElementById('editAllergies').value;

        if (!AppState.currentUser.fullName || !AppState.currentUser.phone) {
            this.showAlert("Incomplete", "Name and Phone Number are required.");
            return;
        }

        sessionStorage.setItem('currentUser', JSON.stringify(AppState.currentUser));
        
        let allUsers = JSON.parse(localStorage.getItem('registeredUsers')) || [];
        const idx = allUsers.findIndex(u => u.email === AppState.currentUser.email);
        
        if (idx !== -1) {
            allUsers[idx] = { ...allUsers[idx], ...AppState.currentUser };
            localStorage.setItem('registeredUsers', JSON.stringify(allUsers));
        }
        
        this.showAlert("Success", "Profile updated successfully.");
        this.checkAuth();
    },

    switchView: function(viewName) {
        document.querySelectorAll('.menu-item').forEach(btn => btn.classList.remove('active'));
        const buttons = document.querySelectorAll('.menu-item');
        buttons.forEach(btn => {
            if(btn.textContent.toLowerCase().includes(viewName === 'receipts' ? 'transactions' : viewName)) {
                btn.classList.add('active');
            }
        });

        document.querySelectorAll('.view-section').forEach(sec => sec.classList.remove('active-view'));
        document.getElementById(`${viewName}Section`).classList.add('active-view');
        
        if (viewName === 'gallery') this.renderGallery();
        if (viewName === 'receipts') this.renderTransactionHistory();
    },

    renderTransactionHistory: function() {
        const tbody = document.getElementById('receiptsTableBody');
        const noMsg = document.getElementById('noReceiptsMsg');
        tbody.innerHTML = '';

        const allReceipts = JSON.parse(localStorage.getItem('adminReceipts')) || [];
        const userReceipts = allReceipts.filter(r => r.clientName === AppState.currentUser.fullName);

        if (userReceipts.length === 0) {
            noMsg.style.display = 'block';
            return;
        }
        noMsg.style.display = 'none';

        userReceipts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        userReceipts.forEach(r => {
            const row = document.createElement('tr');
            const dateStr = new Date(r.timestamp).toLocaleDateString();
            row.innerHTML = `
                <td><span class="trans-id">#${r.id}</span></td>
                <td>${dateStr}</td>
                <td>${r.service}</td>
                <td style="font-weight:bold;">₱${r.amount}</td>
                <td>${r.method}</td>
                <td><span class="status-paid">PAID</span></td>
            `;
            tbody.appendChild(row);
        });
    },

    renderGallery: function() {
        const container = document.getElementById('galleryContainer');
        container.innerHTML = '';
        const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
        
        const userImages = allBookings
            .filter(b => b.clientEmail === AppState.currentUser.email && b.referenceImage)
            .map(b => b.referenceImage);

        if (userImages.length === 0) {
            container.innerHTML = '<div class="empty-state">No inspiration photos uploaded yet.</div>';
            return;
        }
        
        userImages.forEach(imgSrc => {
            const div = document.createElement('div');
            div.className = 'gallery-item';
            div.innerHTML = `<img src="${imgSrc}" alt="Nail Inspo">`;
            container.appendChild(div);
        });
    },

    submitReview: function() {
        const text = document.getElementById('reviewText').value;
        if (!AppState.currentRating || !text) {
            this.showAlert("Error", "Please provide a rating and comment.");
            return;
        }

        const newReview = {
            name: AppState.currentUser.fullName || "Anonymous",
            rating: AppState.currentRating,
            comment: text,
            image: AppState.reviewImage,
            date: new Date().toLocaleDateString()
        };

        let reviews = JSON.parse(localStorage.getItem('clientReviews')) || [];
        reviews.unshift(newReview);
        localStorage.setItem('clientReviews', JSON.stringify(reviews));

        this.showAlert("Thank You", "Review posted successfully!");
        
        document.getElementById('reviewText').value = '';
        document.getElementById('reviewImage').value = '';
        AppState.reviewImage = null;
        AppState.currentRating = 0;
        this.updateStarVisuals(0);
        this.renderReviews();
    },

    renderReviews: function() {
        const list = document.getElementById('reviewsList');
        list.innerHTML = '';
        const reviews = JSON.parse(localStorage.getItem('clientReviews')) || [];

        if (reviews.length === 0) {
            reviews.push({
                name: "Micah (Admin)",
                rating: 5,
                comment: "Welcome to Bleum Nails! Post your first review here.",
                date: "Admin",
                image: null
            });
        }

        reviews.forEach(r => {
            let starsHtml = '';
            for (let i = 0; i < 5; i++) {
                if (i < r.rating) starsHtml += '<i class="fa-solid fa-star"></i>';
                else starsHtml += '<i class="fa-regular fa-star"></i>';
            }
            const imgHtml = r.image 
                ? `<img src="${r.image}" class="review-img">` 
                : `<div class="review-img" style="background:#ddd;display:flex;align-items:center;justify-content:center;font-size:10px;">No Photo</div>`;

            const card = document.createElement('div');
            card.className = 'review-card';
            card.innerHTML = `
                ${imgHtml}
                <div class="review-content">
                    <h4>${r.name} <small style="font-weight:normal;font-size:11px;color:#999;">${r.date}</small></h4>
                    <div class="review-stars">${starsHtml}</div>
                    <p class="review-text">"${r.comment}"</p>
                </div>
            `;
            list.appendChild(card);
        });
    },

    renderCalendar: function() {
        const grid = document.getElementById('calendarGrid');
        const monthHeader = document.getElementById('currentMonthYear');
        grid.innerHTML = '';
        
        ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(d => {
            const div = document.createElement('div');
            div.className = 'day-name';
            div.innerText = d;
            grid.appendChild(div);
        });

        const year = AppState.currentDate.getFullYear();
        const month = AppState.currentDate.getMonth();
        monthHeader.innerText = new Date(year, month).toLocaleString('default', { month: 'long', year: 'numeric' }).toUpperCase();

        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const myAppt = JSON.parse(localStorage.getItem(`appt_${AppState.currentUser.email}`));
        const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];

        for (let i = 0; i < firstDay; i++) {
            grid.appendChild(document.createElement('div'));
        }

        for (let i = 1; i <= daysInMonth; i++) {
            const dayDiv = document.createElement('div');
            dayDiv.className = 'day-cell';
            dayDiv.innerText = i;
            
            const checkDateStr = new Date(year, month, i).toDateString();
            const isFull = allBookings.filter(b => b.date === checkDateStr && b.status !== 'Cancelled').length >= 3;

            if (new Date(year, month, i) < today) {
                dayDiv.classList.add('past');
            } else if (myAppt && myAppt.date === checkDateStr) {
                dayDiv.classList.add('user-booked');
                if (myAppt.status === "Completed") {
                    dayDiv.style.backgroundColor = "#e0e0e0";
                    dayDiv.style.color = "#666";
                    dayDiv.innerHTML += `<div style="font-size:9px; font-weight:bold;">DONE</div>`;
                    dayDiv.onclick = () => this.showAlert("Finished", "Appointment completed.");
                } else {
                    dayDiv.onclick = () => this.showAlert("My Appointment", `Booked @ ${myAppt.time}`);
                }
            } else if (isFull) {
                dayDiv.classList.add('full-booked');
                dayDiv.onclick = () => this.showAlert("Full", "No slots available.");
            } else {
                dayDiv.onclick = () => this.openBookingModal(i);
            }
            if (i === today.getDate() && month === today.getMonth() && year === today.getFullYear()) {
                dayDiv.classList.add('today');
            }
            grid.appendChild(dayDiv);
        }
    },

    changeMonth: function(step) {
        AppState.currentDate.setMonth(AppState.currentDate.getMonth() + step);
        this.renderCalendar();
    },

    openBookingModal: function(day) {
        const existingAppt = JSON.parse(localStorage.getItem(`appt_${AppState.currentUser.email}`));
        if (existingAppt && existingAppt.status !== "Completed") {
            this.showAlert("Active Booking", "You already have an active appointment.");
            return;
        }
        if (!AppState.currentUser.phone || !AppState.currentUser.age) {
            this.showAlert("Incomplete", "Update profile first.");
            this.switchView('account');
            return;
        }

        AppState.selectedDateObj = new Date(AppState.currentDate.getFullYear(), AppState.currentDate.getMonth(), day);
        const dateStr = AppState.selectedDateObj.toDateString();
        document.getElementById('selectedDateDisplay').innerText = dateStr;
        document.getElementById('bookingModal').style.display = 'flex';

        // --- APPLY PENDING DATA ---
        if (AppState.pendingService) {
            const selectEl = document.getElementById('serviceType');
            for (let i = 0; i < selectEl.options.length; i++) {
                if (selectEl.options[i].value === AppState.pendingService) {
                    selectEl.value = AppState.pendingService;
                    break;
                }
            }
        }

        const uploadArea = document.getElementById('uploadArea');
        const previewContainer = document.getElementById('imagePreviewContainer');
        const previewImg = document.getElementById('imagePreviewDisplay');
        
        if (AppState.uploadedImage) {
            uploadArea.style.display = 'none';
            previewContainer.style.display = 'block';
            previewImg.src = AppState.uploadedImage;
        } else {
            uploadArea.style.display = 'block';
            previewContainer.style.display = 'none';
            document.getElementById('designImage').value = '';
        }

        const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
        const takenTimes = allBookings
            .filter(b => b.date === dateStr && b.status !== 'Cancelled')
            .map(b => b.time);

        AppConfig.slots.forEach(slot => {
            const btn = document.getElementById(`slot-${slot}`);
            if (takenTimes.includes(slot)) {
                btn.disabled = true;
                btn.innerText = "Taken";
                btn.classList.remove('selected');
            } else {
                btn.disabled = false;
                btn.innerText = slot;
                btn.classList.remove('selected');
            }
        });
        
        AppState.selectedTime = null;
    },

    selectTime: function(btn, time) {
        AppState.selectedTime = time;
        document.querySelectorAll('.time-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
    },

    openPaymentModal: function() {
        if (!AppState.selectedTime) {
            this.showAlert("Required", "Please select a time slot.");
            return;
        }
        if (!document.getElementById('serviceType').value) {
            this.showAlert("Required", "Please select a Service Type.");
            return;
        }
        document.getElementById('bookingModal').style.display = 'none';
        document.getElementById('paymentModal').style.display = 'flex';
    },

    redirectToGCash: function() {
        window.open("https://m.gcash.com/gcash-login-web/index.html#/", "_blank");
    },

    confirmBooking: function() {
        const payBtn = document.querySelector('#paymentModal .btn-confirm');
        const originalText = payBtn.innerText;
        payBtn.innerText = "Verifying...";
        payBtn.disabled = true;

        setTimeout(() => {
            const dateStr = AppState.selectedDateObj.toDateString();
            const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];

            if (allBookings.filter(b => b.date === dateStr && b.status !== 'Cancelled').length >= 3) {
                this.showAlert("Error", "Date is now full.");
                this.closeModals();
                this.resetPayButton(payBtn, originalText);
                return;
            }

            if (allBookings.some(b => b.date === dateStr && b.time === AppState.selectedTime && b.status !== 'Cancelled')) {
                this.showAlert("Error", "Slot taken. Restarting.");
                this.closeModals();
                this.resetPayButton(payBtn, originalText);
                return;
            }

            const rId = "R-" + Math.floor(100000 + Math.random() * 900000);
            const bookingId = Date.now();

            const newReceipt = {
                id: rId,
                bookingId: bookingId,
                timestamp: new Date().toISOString(),
                clientName: AppState.currentUser.fullName,
                amount: 150.00,
                method: "GCash",
                service: document.getElementById('serviceType').value
            };

            const newBooking = {
                id: bookingId,
                receiptId: rId,
                date: dateStr,
                time: AppState.selectedTime,
                service: document.getElementById('serviceType').value,
                clientName: AppState.currentUser.fullName,
                clientEmail: AppState.currentUser.email,
                clientPhone: AppState.currentUser.phone,
                clientAge: AppState.currentUser.age,
                clientSex: AppState.currentUser.sex,
                notes: AppState.currentUser.allergies,
                referenceImage: AppState.uploadedImage,
                paymentStatus: "Paid",
                status: "Confirmed",
                amount: 150
            };

            const allReceipts = JSON.parse(localStorage.getItem('adminReceipts')) || [];
            allReceipts.push(newReceipt);
            localStorage.setItem('adminReceipts', JSON.stringify(allReceipts));

            localStorage.setItem(`appt_${AppState.currentUser.email}`, JSON.stringify(newBooking));
            allBookings.push(newBooking);
            localStorage.setItem('allBookings', JSON.stringify(allBookings));

            // Clear pending states so they don't persist on future bookings
            AppState.pendingService = null;
            AppState.uploadedImage = null;

            this.renderCalendar();
            this.updateAppointmentWidget();
            this.renderTransactionHistory(); 

            this.resetPayButton(payBtn, originalText);
            this.showReceipt(newBooking, rId);

        }, 1500);
    },

    resetPayButton: function(btn, text) {
        btn.innerText = text;
        btn.disabled = false;
    },

    showReceipt: function(booking, rId) {
        document.getElementById('paymentModal').style.display = 'none';
        document.getElementById('recDate').innerText = new Date().toLocaleDateString();
        document.getElementById('recId').innerText = "#" + rId;
        document.getElementById('recName').innerText = booking.clientName;
        document.getElementById('recService').innerText = booking.service;
        document.getElementById('receiptModal').style.display = 'flex';
    },

    closeReceipt: function() {
        document.getElementById('receiptModal').style.display = 'none';
        this.showAlert("Booked", "Appointment confirmed!");
        this.renderCalendar();
        this.updateAppointmentWidget();
    },

    cancelBookingRequest: function() {
        this.showConfirm("Cancel", "Are you sure? Fee is non-refundable.", () => {
            const myAppt = JSON.parse(localStorage.getItem(`appt_${AppState.currentUser.email}`));
            if (myAppt) {
                let allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
                allBookings = allBookings.filter(b => b.id !== myAppt.id);
                localStorage.setItem('allBookings', JSON.stringify(allBookings));
                localStorage.removeItem(`appt_${AppState.currentUser.email}`);
                
                this.showAlert("Cancelled", "Appointment cancelled.");
                this.updateAppointmentWidget();
                this.renderCalendar();
            }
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
        const newOkBtn = okBtn.cloneNode(true);
        okBtn.parentNode.replaceChild(newOkBtn, okBtn);
        newOkBtn.addEventListener('click', () => {
            this.closeConfirm();
            callback();
        });
        document.getElementById('confirmPopup').style.display = 'flex';
    },

    closeConfirm: function() {
        document.getElementById('confirmPopup').style.display = 'none';
    },

    closeModals: function() {
        document.querySelectorAll('.popup-overlay').forEach(m => m.style.display = 'none');
    },

    logoutRequest: function() {
        this.showConfirm("Log Out", "Are you sure?", () => {
            sessionStorage.clear();
            window.location.href = "../entry/login.html";
        });
    }
};

document.addEventListener('DOMContentLoaded', () => app.init());
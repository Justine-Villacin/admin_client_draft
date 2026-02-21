// =========================================
// 1. CONFIGURATION & INIT
// =========================================
let currentDate = new Date();
const TIME_SLOTS = ["8:00 AM", "12:00 NN", "4:00 PM"];
let currentUpload = null;
let selectedDateStr = null;

// New state for expanding/collapsing admin reviews
let isAdminReviewsExpanded = false;

document.addEventListener('DOMContentLoaded', init);

function init() {
    currentDate.setDate(1);
    updateAllViews();
    document.getElementById('headerDate').innerText = new Date().toLocaleDateString('en-US', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
    
    // Close menus when clicking outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.msg-menu-container')) {
            document.querySelectorAll('.msg-menu-dropdown').forEach(el => el.style.display = 'none');
        }
    });
}

function updateAllViews() {
    renderDashboard();
    renderCalendar();
    renderGallery();
    renderMessages();
    renderCustomers();
    renderReviews();
}

function getBookings() { return JSON.parse(localStorage.getItem('allBookings')) || []; }
function saveBookings(data) { localStorage.setItem('allBookings', JSON.stringify(data)); updateAllViews(); }

// =========================================
// 2. NAVIGATION & MODALS
// =========================================
function switchView(viewName) {
    document.querySelectorAll('.nav-links button').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`nav-${viewName}`)?.classList.add('active');
    document.querySelectorAll('.section-view').forEach(sec => sec.classList.remove('active'));
    document.getElementById(`view-${viewName}`).classList.add('active');
}

function showAlert(title, msg) {
    document.getElementById('alertTitle').innerText = title;
    document.getElementById('alertMessage').innerText = msg;
    document.getElementById('alertPopup').style.display = 'flex';
}
function closeAlert() { document.getElementById('alertPopup').style.display = 'none'; }

function showConfirm(title, msg, callback) {
    document.getElementById('confirmTitle').innerText = title;
    document.getElementById('confirmMessage').innerText = msg;
    const okBtn = document.getElementById('confirmOkBtn');
    const newBtn = okBtn.cloneNode(true);
    okBtn.parentNode.replaceChild(newBtn, okBtn);
    newBtn.addEventListener('click', () => { closeConfirm(); callback(); });
    document.getElementById('confirmPopup').style.display = 'flex';
}
function closeConfirm() { document.getElementById('confirmPopup').style.display = 'none'; }

// =========================================
// 3. DASHBOARD
// =========================================
function renderDashboard() {
    const bookings = getBookings();
    const msgs = JSON.parse(localStorage.getItem('contactMessages')) || [];
    const gallery = JSON.parse(localStorage.getItem('siteGallery')) || [];
    
    // Count unread messages
    const unreadCount = msgs.filter(m => !m.read).length;

    document.getElementById('totalBookings').innerText = bookings.length;
    document.getElementById('unreadMessages').innerText = unreadCount;
    document.getElementById('totalImagesCount').innerText = gallery.length;

    const todayStr = new Date().toDateString();
    const todayAppts = bookings.filter(b => b.date === todayStr && b.status !== 'Blocked');
    const tbody = document.getElementById('todayTableBody');
    tbody.innerHTML = todayAppts.length ? '' : '<tr><td colspan="4" style="text-align:center; padding:15px; color:#666;">No appointments today.</td></tr>';

    todayAppts.forEach(appt => {
        tbody.innerHTML += `<tr>
            <td><strong>${appt.time}</strong></td>
            <td>${appt.clientName}</td>
            <td>${appt.service}</td>
            <td><span class="status paid">Confirmed</span></td>
        </tr>`;
    });
}

// =========================================
// 4. CALENDAR & BOOKING LOGIC
// =========================================
function renderCalendar() {
    const grid = document.getElementById('adminCalendarGrid');
    const monthHeader = document.getElementById('calMonthYear');
    grid.innerHTML = '';
    ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(d => grid.innerHTML += `<div class="day-name">${d}</div>`);

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    monthHeader.innerText = new Date(year, month).toLocaleString('default', { month: 'long', year: 'numeric' }).toUpperCase();

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const bookings = getBookings();
    const today = new Date();
    today.setHours(0,0,0,0);

    for (let i = 0; i < firstDay; i++) grid.appendChild(document.createElement('div'));

    for (let i = 1; i <= daysInMonth; i++) {
        const dateObj = new Date(year, month, i);
        const dateStr = dateObj.toDateString();
        const dayBookings = bookings.filter(b => b.date === dateStr);
        const isPast = dateObj < today;
        
        const cell = document.createElement('div');
        cell.className = 'day-cell';
        if(isPast) cell.classList.add('past-date');
        if(dateStr === today.toDateString()) cell.classList.add('today');

        let occupiedCount = dayBookings.length;
        let badgeClass = occupiedCount >= 3 ? 'badge-full' : (occupiedCount > 0 ? 'badge-avail' : '');
        let badgeText = occupiedCount >= 3 ? 'FULL' : (occupiedCount > 0 ? `${occupiedCount}/3` : 'Open');

        cell.innerHTML = `<div class="day-number">${i}</div>
                          <div class="cal-badge ${badgeClass}">${badgeText}</div>`;
        
        cell.onclick = () => selectDate(dateStr, isPast);
        grid.appendChild(cell);
    }
}

function changeMonth(step) { currentDate.setMonth(currentDate.getMonth() + step); renderCalendar(); }

function selectDate(dateStr, isPast) {
    if (isPast) { showAlert("Past Date", "You cannot edit past dates."); return; }
    
    selectedDateStr = dateStr;
    document.getElementById('selectedDateDetails').style.display = 'block';
    document.getElementById('selectedDateTitle').innerText = `Manage Slots for: ${dateStr}`;
    
    const container = document.getElementById('timeSlotContainer');
    container.innerHTML = '';
    const bookings = getBookings().filter(b => b.date === dateStr);

    TIME_SLOTS.forEach(time => {
        const booking = bookings.find(b => b.time === time);
        const isBlocked = booking && booking.status === 'Blocked';
        const isBooked = booking && booking.status !== 'Blocked';
        
        let statusHtml = '';
        let actionBtn = '';

        if (isBlocked) {
            statusHtml = `<span class="slot-status blocked">BLOCKED</span>`;
            actionBtn = `<button class="btn-sm btn-open" onclick="toggleSlot('${time}', 'unblock')">Unblock</button>`;
        } else if (isBooked) {
            statusHtml = `<span class="slot-status booked">BOOKED: ${booking.clientName}</span>`;
            actionBtn = `<button class="btn-sm btn-danger" onclick="cancelBooking(${booking.id})">Cancel</button>`;
        } else {
            statusHtml = `<span class="slot-status open">OPEN</span>`;
            actionBtn = `<button class="btn-sm btn-block" onclick="toggleSlot('${time}', 'block')">Block</button>`;
        }

        container.innerHTML += `
            <div class="time-slot-row">
                <span class="slot-time">${time}</span>
                ${statusHtml}
                <div>${actionBtn}</div>
            </div>
        `;
    });
}

function toggleSlot(time, action) {
    let bookings = getBookings();
    if (action === 'block') {
        bookings.push({
            id: Date.now(),
            date: selectedDateStr,
            time: time,
            clientName: "Admin Block",
            service: "N/A",
            status: "Blocked"
        });
    } else {
        bookings = bookings.filter(b => !(b.date === selectedDateStr && b.time === time && b.status === 'Blocked'));
    }
    saveBookings(bookings);
    selectDate(selectedDateStr, false); // Refresh view
}

function cancelBooking(id) {
    showConfirm("Cancel Booking", "Are you sure you want to cancel this booking?", () => {
        let bookings = getBookings().filter(b => b.id !== id);
        saveBookings(bookings);
        selectDate(selectedDateStr, false);
    });
}

function blockWholeDay() {
    showConfirm("Block All Slots", "Block all remaining slots for this day?", () => {
        let bookings = getBookings();
        TIME_SLOTS.forEach(time => {
            const exists = bookings.find(b => b.date === selectedDateStr && b.time === time);
            if (!exists) {
                bookings.push({
                    id: Date.now() + Math.random(),
                    date: selectedDateStr,
                    time: time,
                    clientName: "Admin Block",
                    service: "N/A",
                    status: "Blocked"
                });
            }
        });
        saveBookings(bookings);
        selectDate(selectedDateStr, false);
    });
}

// --- Manual Booking ---
function openAddClientModal() {
    document.getElementById('manualBookingModal').style.display = 'flex';
    document.getElementById('manualDate').valueAsDate = new Date();
}

function submitManualBooking() {
    const name = document.getElementById('manualName').value;
    const dateInput = document.getElementById('manualDate').value;
    const time = document.getElementById('manualTime').value;

    if (!name || !dateInput) { showAlert("Error", "Please fill all fields"); return; }
    
    const dateStr = new Date(dateInput).toDateString();
    let bookings = getBookings();
    
    if (bookings.find(b => b.date === dateStr && b.time === time)) {
        showAlert("Error", "Time slot already occupied.");
        return;
    }

    bookings.push({
        id: Date.now(),
        date: dateStr,
        time: time,
        clientName: name + " (Manual)",
        service: "Manual Booking",
        status: "Confirmed",
        referenceImage: ""
    });
    
    saveBookings(bookings);
    document.getElementById('manualBookingModal').style.display = 'none';
    showAlert("Success", "Booking added successfully.");
}

// =========================================
// 5. GALLERY LOGIC
// =========================================
function handleImageUpload(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => currentUpload = e.target.result;
        reader.readAsDataURL(file);
    }
}

function saveGalleryImage() {
    if (!currentUpload) { showAlert("Error", "Please select an image."); return; }

    const title = document.getElementById('galTitle').value;
    const service = document.getElementById('galService').value;
    const started = document.getElementById('galStarted').value;
    const duration = document.getElementById('galDuration').value;
    const longevity = document.getElementById('galLongevity').value;
    const artist = document.getElementById('galArtist').value;

    if (!title) { showAlert("Error", "Please enter a design title."); return; }

    const gallery = JSON.parse(localStorage.getItem('siteGallery')) || [];

    const newImage = { 
        id: Date.now(), 
        src: currentUpload, 
        title: title,
        service: service || "N/A",
        started: started || "N/A",
        duration: duration || "N/A",
        longevity: longevity || "N/A",
        artist: artist || "Micah"
    };

    gallery.unshift(newImage);
    localStorage.setItem('siteGallery', JSON.stringify(gallery));
    
    // Reset inputs
    currentUpload = null;
    document.getElementById('galleryInput').value = "";
    document.querySelectorAll('.gallery-form input[type="text"]').forEach(input => input.value = "");
    document.getElementById('galArtist').value = "Micah"; // Default

    renderGallery();
    updateAllViews(); // Update stats
    showAlert("Success", "Image and details added to gallery!");
}

function renderGallery() {
    const grid = document.getElementById('adminGalleryGrid');
    const gallery = JSON.parse(localStorage.getItem('siteGallery')) || [];
    grid.innerHTML = "";
    
    if(gallery.length === 0) {
        grid.innerHTML = `<p style="grid-column:1/-1; text-align:center; color:#999; padding:20px;">No images in gallery.</p>`;
        return;
    }

    gallery.forEach(img => {
        grid.innerHTML += `
            <div class="gallery-item">
                <img src="${img.src}" alt="${img.title}">
                <div class="gallery-info-overlay">
                    <strong>${img.title}</strong>
                    <br><span style="font-size:10px;">${img.service}</span>
                </div>
                <button class="btn-delete-img" onclick="deleteGalleryImage(${img.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>`;
    });
}

function deleteGalleryImage(id) {
    showConfirm("Delete Image", "Remove this image from the website?", () => {
        let gallery = JSON.parse(localStorage.getItem('siteGallery')) || [];
        gallery = gallery.filter(img => img.id !== id);
        localStorage.setItem('siteGallery', JSON.stringify(gallery));
        renderGallery();
        updateAllViews();
    });
}

// =========================================
// 6. MESSAGES LOGIC
// =========================================
function renderMessages() {
    const container = document.getElementById('messagesContainer');
    const msgs = JSON.parse(localStorage.getItem('contactMessages')) || [];
    container.innerHTML = msgs.length ? '' : '<p style="text-align:center; color:#999; padding:20px;">No messages yet.</p>';

    // Sort by date descending
    msgs.sort((a,b) => new Date(b.date) - new Date(a.date));

    msgs.forEach((msg) => {
        const isRead = msg.read ? 'read' : 'unread';
        const readStatusText = msg.read ? 'Read' : 'Unread';
        
        container.innerHTML += `
            <div class="message-card ${isRead}">
                <div class="msg-header">
                    <div>
                        <strong>${msg.name}</strong> 
                        <span class="msg-date">${new Date(msg.date).toLocaleDateString()}</span>
                        ${!msg.read ? '<span class="badge-unread">NEW</span>' : ''}
                    </div>
                    
                    <div class="msg-menu-container">
                        <button class="btn-kebab" onclick="toggleMsgMenu(${msg.id})">
                            <i class="fas fa-ellipsis-v"></i>
                        </button>
                        <div class="msg-menu-dropdown" id="msg-menu-${msg.id}">
                            <div onclick="toggleReadStatus(${msg.id})">Mark as ${msg.read ? 'Unread' : 'Read'}</div>
                            <div onclick="window.location.href='mailto:${msg.email}'">Reply</div>
                            <div onclick="deleteMessage(${msg.id})" style="color:#d32f2f;">Delete</div>
                        </div>
                    </div>
                </div>
                <div class="msg-email">${msg.email}</div>
                <div class="msg-body">${msg.message}</div>
            </div>`;
    });
}

function toggleMsgMenu(id) {
    const menu = document.getElementById(`msg-menu-${id}`);
    const allMenus = document.querySelectorAll('.msg-menu-dropdown');
    
    // Close others
    allMenus.forEach(m => {
        if(m.id !== `msg-menu-${id}`) m.style.display = 'none';
    });

    // Toggle current
    menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
}

function toggleReadStatus(id) {
    let msgs = JSON.parse(localStorage.getItem('contactMessages')) || [];
    const idx = msgs.findIndex(m => m.id === id);
    if (idx !== -1) {
        msgs[idx].read = !msgs[idx].read;
        localStorage.setItem('contactMessages', JSON.stringify(msgs));
        renderMessages();
        renderDashboard(); // Update counts
    }
}

function deleteMessage(id) {
    showConfirm("Delete Message", "Are you sure?", () => {
        let msgs = JSON.parse(localStorage.getItem('contactMessages')) || [];
        msgs = msgs.filter(m => m.id !== id);
        localStorage.setItem('contactMessages', JSON.stringify(msgs));
        renderMessages();
        renderDashboard();
    });
}

// =========================================
// 7. CUSTOMERS
// =========================================
function renderCustomers() {
    const users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
    const tbody = document.getElementById('customersTableBody');
    tbody.innerHTML = users.length ? '' : '<tr><td colspan="3" style="text-align:center;">No users.</td></tr>';
    users.forEach(u => {
        tbody.innerHTML += `<tr><td><strong>${u.fullName||'User'}</strong></td><td>${u.email}</td><td><span class="status active-user">Registered</span></td></tr>`;
    });
}

// =========================================
// 8. REVIEWS & FEEDBACK (UPDATED)
// =========================================

// Toggle function for the "See All" / "Show Less" arrow
function toggleAdminReviews() {
    isAdminReviewsExpanded = !isAdminReviewsExpanded; // Flip state
    renderReviews(); // Re-render logic
}

function renderReviews() {
    const container = document.getElementById('reviewsContainer');
    const summaryCard = document.getElementById('adminRatingSummary');
    const toggleBtn = document.getElementById('adminToggleContainer');
    const toggleIcon = document.getElementById('adminToggleIcon');
    const toggleText = document.getElementById('adminToggleText');

    // Fetch ALL reviews
    const allReviews = JSON.parse(localStorage.getItem('clientReviews')) || [];

    // 1. Calculate Stats on FULL dataset
    if (allReviews.length > 0) {
        summaryCard.style.display = 'block';
        renderReviewStats(allReviews);
    } else {
        container.innerHTML = '<p style="text-align:center; padding:20px; color:#999;">No reviews yet.</p>';
        summaryCard.style.display = 'none';
        toggleBtn.style.display = 'none';
        return;
    }

    // 2. Determine slice (Show 2 or Show All)
    let visibleReviews = [];
    if (isAdminReviewsExpanded) {
        visibleReviews = allReviews; // Show ALL
        toggleIcon.className = "fas fa-chevron-up"; // Arrow Up
        toggleText.textContent = "Show Less";
    } else {
        visibleReviews = allReviews.slice(0, 2); // Show TOP 2
        toggleIcon.className = "fas fa-chevron-down"; // Arrow Down
        toggleText.textContent = "See All";
    }

    // 3. Show/Hide Toggle Button based on total count
    if (allReviews.length <= 2) {
        toggleBtn.style.display = 'none';
    } else {
        toggleBtn.style.display = 'block';
    }

    // 4. Render List
    container.innerHTML = visibleReviews.map(r => `
        <div class="review-card">
            <div style="flex-grow:1;">
                <div class="review-header">
                    <span class="reviewer-name">${r.name}</span>
                    <span class="review-date">${new Date(r.date).toLocaleDateString()}</span>
                </div>
                
                <div style="display:flex; align-items:center; margin-bottom:10px;">
                    <div style="display:flex;">
                        ${generateStars(r.rating)}
                    </div>
                    <span class="rating-badge">
                        ${r.rating}.0 / 5.0
                    </span>
                </div>

                <div class="review-text">"${r.comment}"</div>
                
                ${r.image ? `<img src="${r.image}" class="admin-feedback-img" onclick="viewImage('${r.image}')" title="View Client Photo">` : ''}
            </div>
        </div>
    `).join('');
}

function renderReviewStats(reviews) {
    const total = reviews.length;
    const sum = reviews.reduce((acc, curr) => acc + curr.rating, 0);
    const avg = (sum / total).toFixed(1);

    document.getElementById('adminAvgNum').textContent = avg;
    document.getElementById('adminTotalReviews').textContent = `${total} reviews`;
    document.getElementById('adminAvgStars').innerHTML = generateStars(Math.round(avg));

    const counts = {5:0, 4:0, 3:0, 2:0, 1:0};
    reviews.forEach(r => counts[r.rating] = (counts[r.rating] || 0) + 1);

    const breakdownContainer = document.getElementById('adminRatingBars');
    breakdownContainer.innerHTML = '';

    for (let i = 5; i >= 1; i--) {
        const count = counts[i];
        const percentage = (count / total) * 100;
        
        const row = document.createElement('div');
        row.style.cssText = 'display: flex; align-items: center; margin-bottom: 8px; font-size: 13px; color: var(--text-grey);';
        
        row.innerHTML = `
            <div style="width: 40px; text-align:right; margin-right:10px;">${i} <i class="fas fa-star" style="font-size: 10px; color: var(--gold);"></i></div>
            <div style="flex: 1; height: 6px; background: #eee; border-radius: 4px; overflow: hidden;">
                <div style="width: ${percentage}%; height: 100%; background: var(--deep-navy);"></div>
            </div>
            <div style="width: 30px; text-align: right; font-size:11px;">${count}</div>
        `;
        breakdownContainer.appendChild(row);
    }
}

function generateStars(count) {
    let stars = '';
    for(let i=0; i<5; i++) {
        stars += `<i class="${i < count ? 'fas' : 'far'} fa-star star-icon"></i>`;
    }
    return stars;
}

function viewImage(src) {
    document.getElementById('largeImgDisplay').src = src;
    document.getElementById('imgModal').style.display = 'flex';
}

function logoutRequest() {
    showConfirm("Logout", "Sign out of Admin Dashboard?", () => {
        sessionStorage.clear();
        window.location.href = "../entry/login.html";
    });
}
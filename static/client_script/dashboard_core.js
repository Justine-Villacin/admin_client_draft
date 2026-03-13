window.app = window.app || {};

window.app.state = {
    currentUser: null,
    currentDate: new Date(),
    selectedDateObj: null,
    selectedTime: null
};

// --- HELPER: Time Parsing ---
window.app.parseTimeStr = function(timeStr) {
    const parts = timeStr.split(' ');
    if(parts.length < 2) return 0;
    const time = parts[0];
    const modifier = parts[1];
    let [hours, minutes] = time.split(':');
    hours = parseInt(hours, 10);
    minutes = parseInt(minutes, 10);

    if (hours === 12) {
        if (modifier === 'AM') hours = 0; // Midnight
    } else if (modifier === 'PM') {
        hours += 12; // PM Hours
    }
    return hours + (minutes / 60);
};

window.app.init = function() {
    this.checkAuth();
    this.renderCalendar();
    
    if(this.renderServices) {
        this.renderServices();
    }
    
    this.autoCleanDuplicates();
    this.checkUrlParameters();
    
    // --- Check for pending booking from public site ---
    setTimeout(() => {
        if(this.checkPendingBooking) {
            this.checkPendingBooking();
        }
        this.checkProfileStatus();
    }, 800);
};

window.app.checkAuth = function() {
    const storedUser = sessionStorage.getItem('currentUser');
    if (!storedUser || storedUser === 'null') {
        window.location.href = '../../templates/auth/login.html';
        return;
    }
    this.state.currentUser = JSON.parse(storedUser);
    
    const nameEl = document.getElementById('dashName');
    if(nameEl) nameEl.innerText = (this.state.currentUser.fullName || "Client").split(' ')[0];
    
    this.updateProfileAvatar();
    this.updateAppointmentWidget();
};

window.app.checkProfileStatus = function() {
    const user = this.state.currentUser;
    if(!user) return;

    const email = user.email;
    const isSkipped = localStorage.getItem(`profile_skipped_${email}`);
    const isCompleted = localStorage.getItem(`profile_completed_${email}`);

    if (isCompleted || isSkipped) return;

    if (!user.phone || !user.age || !user.fullName) {
        if(window.profileManager) {
            window.profileManager.showModal();
        }
    }
};

window.app.updateProfileAvatar = function() {
    const navAvatar = document.getElementById('navAvatar');
    if (!navAvatar) return;
    
    if (this.state.currentUser?.profileImage) {
        navAvatar.style.backgroundImage = `url(${this.state.currentUser.profileImage})`;
        navAvatar.style.backgroundSize = 'cover';
        navAvatar.innerText = '';
    } else {
        navAvatar.innerText = (this.state.currentUser?.fullName || "U").charAt(0).toUpperCase();
        navAvatar.style.backgroundImage = 'none';
    }
};

// --- UPDATED WIDGET DISPLAY LOGIC ---
window.app.updateAppointmentWidget = function() {
    const email = this.state.currentUser?.email;
    if(!email) return;

    const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
    // Only grab active bookings (Pending, Confirmed, Reschedule Pending)
    const myBookings = allBookings.filter(b => 
        b.clientEmail === email && 
        ['Pending', 'Confirmed', 'Reschedule Pending'].includes(b.status)
    );
    
    myBookings.sort((a, b) => new Date(a.date) - new Date(b.date));
    const freshAppt = myBookings.length > 0 ? myBookings[0] : null;

    const display = document.getElementById('nextApptDisplay');
    const cancelBtn = document.getElementById('cancelApptBtn');
    const rebookBtn = document.getElementById('rebookApptBtn');
    
    if(freshAppt) {
        let statusBadge = '';
        
        // 1. VISUAL STATE: CONFIRMED (Booked)
        if (freshAppt.status === 'Confirmed') {
            statusBadge = `<span style="color: var(--success-green, #2e7d32); font-weight: bold; font-size: 12px;"><i class="fas fa-check-circle"></i> Confirmed</span>`;
            
            if(cancelBtn) cancelBtn.style.display = 'inline-block';
            if(rebookBtn) {
                rebookBtn.style.display = 'inline-block';
                // Button is always clickable now. Validation happens in openRebookingModal.
                rebookBtn.disabled = false;
                rebookBtn.style.opacity = '1';
                rebookBtn.style.cursor = 'pointer';
                rebookBtn.title = "Reschedule Appointment";
                rebookBtn.onclick = () => window.app.openRebookingModal(freshAppt.id);
            }
        } 
        
        // 2. VISUAL STATE: PENDING (New Booking or Reschedule Request)
        else if (freshAppt.status === 'Pending' || freshAppt.status === 'Reschedule Pending') {
            const labelText = freshAppt.status === 'Reschedule Pending' ? 'Reschedule Pending' : 'Pending Approval';
            statusBadge = `<span style="color: #f57c00; font-weight: bold; font-size: 12px;"><i class="fas fa-clock"></i> ${labelText}</span>`;
            
            if(rebookBtn) rebookBtn.style.display = 'none'; // Cannot rebook while a request is actively pending
            if(cancelBtn) cancelBtn.style.display = 'inline-block';
        }

        display.innerHTML = `
            <div style="font-size: 14px; font-weight: bold; color: var(--deep-navy, #1a237e); margin-bottom: 4px;">${freshAppt.date} @ ${freshAppt.time}</div>
            <div style="margin-bottom: 5px;">${statusBadge}</div>
        `;
        
        if(cancelBtn) cancelBtn.onclick = () => {
            if (typeof window.app.cancelBookingRequest === 'function') {
                window.app.cancelBookingRequest(freshAppt.id);
            }
        };

    } else {
        display.innerText = "No Active Bookings";
        display.style.color = "inherit";
        if(cancelBtn) cancelBtn.style.display = "none";
        if(rebookBtn) rebookBtn.style.display = "none";
    }
};

// --- CALENDAR DISPLAY LOGIC ---
window.app.renderCalendar = function() {
    const grid = document.getElementById('calendarGrid');
    if(!grid) return;
    grid.innerHTML = '';
    
    // 1. Render Days of Week
    ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].forEach(d => {
        const div = document.createElement('div'); 
        div.className='day-name'; 
        div.innerText=d; 
        grid.appendChild(div);
    });

    const year = this.state.currentDate.getFullYear();
    const month = this.state.currentDate.getMonth();
    document.getElementById('currentMonthYear').innerText = new Date(year, month).toLocaleString('default',{month:'long',year:'numeric'});

    const firstDay = new Date(year, month, 1).getDay();
    const days = new Date(year, month+1, 0).getDate();

    // 2. Empty slots for previous month
    for(let i=0; i<firstDay; i++) grid.appendChild(document.createElement('div'));

    const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
    const myEmail = this.state.currentUser?.email;

    const today = new Date();
    today.setHours(0,0,0,0);
    const now = new Date();
    const currentHour = now.getHours() + (now.getMinutes() / 60);

    // 3. Render Days
    for(let i=1; i<=days; i++) {
        const div = document.createElement('div');
        div.className = 'day-cell';
        
        // Date Number
        const numSpan = document.createElement('span');
        numSpan.className = 'day-number';
        numSpan.innerText = i;
        div.appendChild(numSpan);
        
        const cellDate = new Date(year, month, i);
        const dateStr = cellDate.toDateString();
        
        // --- CHECK IF TODAY ---
        const isToday = cellDate.getTime() === today.getTime();
        
        if(isToday) {
            div.classList.add('today');
            const mark = document.createElement('i');
            mark.className = 'fas fa-spa today-icon';
            div.appendChild(mark);
        }
        
        if(cellDate < today) {
            div.classList.add('past');
        } else {
            let slots = this.getSlotsInternal(cellDate);
            
            // 1. For CAPACITY (isFull): Include 'Completed' and 'Blocked'
            const bookingsForCapacity = allBookings.filter(b => b.date === dateStr && b.status !== 'Cancelled');
            const takenTimes = bookingsForCapacity.map(b => b.time);

            // 2. For USER DISPLAY (My Booking): Exclude 'Completed'
            const myBookingObj = bookingsForCapacity.find(b => b.clientEmail === myEmail && ['Pending', 'Confirmed', 'Reschedule Pending'].includes(b.status));

            let isFull = true;
            for(let slot of slots) {
                if(takenTimes.includes(slot)) continue; 
                let slotHour = this.parseTimeStr(slot);
                let cutoffHour = slotHour - 1; 
                const isPastCutoff = isToday && (currentHour >= cutoffHour);

                if(!isPastCutoff) {
                    isFull = false;
                    break; 
                }
            }

            // --- UNIFIED LABEL DESIGN ---
            if(myBookingObj) {
                // Include Reschedule Pending in the PENDING visual state
                const isPending = myBookingObj.status === 'Pending' || myBookingObj.status === 'Reschedule Pending';
                div.classList.add(isPending ? 'user-pending' : 'user-booked');
                
                const label = document.createElement('span');
                label.className = 'status-label';
                label.innerText = isPending ? 'PENDING' : 'BOOKED';
                label.classList.add(isPending ? 'lbl-pending' : 'lbl-booked');
                
                div.appendChild(label);
                
                div.onclick = () => {
                    if (typeof window.app.openBookingModal === 'function') {
                        window.app.openBookingModal(i);
                    }
                };
            } 
            else if(isFull && slots.length > 0) {
                div.classList.add('full-booked');
                const label = document.createElement('span');
                label.className = 'status-label';
                label.innerText = 'FULL';
                label.classList.add('lbl-full');
                div.appendChild(label);
            } 
            else if (slots.length > 0) {
                div.classList.add('is-available');
                const label = document.createElement('span');
                label.className = 'status-label';
                label.innerText = 'AVAILABLE';
                div.appendChild(label);
                
                div.onclick = () => {
                    if (typeof window.app.openBookingModal === 'function') {
                        window.app.openBookingModal(i);
                    }
                };
            }
        }
        grid.appendChild(div);
    }
};

window.app.getSlotsInternal = function(dateObj) {
    const dateStr = dateObj.toDateString();
    const dayOfWeek = dateObj.getDay(); 
    let baseSlots = [];
    if (dayOfWeek === 0) baseSlots = ["11:00 AM", "02:30 PM"]; 
    else if (dayOfWeek === 1) baseSlots = ["09:00 AM", "12:00 NN"]; 
    else baseSlots = ["08:00 AM", "12:00 NN", "04:00 PM"]; 

    let customSlots = JSON.parse(localStorage.getItem('bleumCustomSlots')) || [];
    let dateCustom = customSlots.filter(s => s.date === dateStr).map(s => s.time);
    let removedSlots = JSON.parse(localStorage.getItem('bleumRemovedSlots')) || [];
    let dateRemoved = removedSlots.filter(s => s.date === dateStr).map(s => s.time);

    let combined = [...new Set([...baseSlots, ...dateCustom])];
    combined = combined.filter(time => !dateRemoved.includes(time));
    return combined;
};

window.app.changeMonth = function(step) {
    this.state.currentDate.setMonth(this.state.currentDate.getMonth() + step);
    this.renderCalendar();
};

window.app.closeModals = function() {
    document.querySelectorAll('.popup-overlay').forEach(el => el.style.display = 'none');
};

window.app.showAlert = function(title, message) {
    const alertBox = document.getElementById('alertPopup');
    if (alertBox) {
        document.getElementById('alertTitle').innerText = title;
        document.getElementById('alertMessage').innerText = message;
        alertBox.style.display = 'flex';
    } else {
        alert(title + ": " + message);
    }
};

window.app.showConfirm = function(title, message, onConfirm) {
    const confirmBox = document.getElementById('confirmPopup');
    if (confirmBox) {
        document.getElementById('confirmTitle').innerText = title;
        document.getElementById('confirmMessage').innerText = message;
        
        const confirmBtn = document.getElementById('confirmOkBtn');
        const newBtn = confirmBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(newBtn, confirmBtn);
        
        newBtn.onclick = () => {
            if(onConfirm) onConfirm();
            this.closeConfirm();
        };
        
        confirmBox.style.display = 'flex';
    } else {
        if(confirm(title + "\n\n" + message)) {
            if(onConfirm) onConfirm();
        }
    }
};

window.app.closeAlert = function() { 
    const alertBox = document.getElementById('alertPopup');
    if (alertBox) alertBox.style.display = 'none'; 
};
window.app.closeConfirm = function() { 
    const confirmBox = document.getElementById('confirmPopup');
    if (confirmBox) confirmBox.style.display = 'none'; 
};

window.app.logoutRequest = function() {
    this.showConfirm(
        "Log Out", 
        "Are you sure you want to log out?", 
        () => {
            sessionStorage.clear();
            window.location.href = '../../templates/auth/login.html';
        }
    );
};

window.app.autoCleanDuplicates = function() {}; 
window.app.checkUrlParameters = function() {};
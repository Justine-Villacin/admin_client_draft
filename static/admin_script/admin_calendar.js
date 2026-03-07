// Global State
let currentDate = new Date();
let selectedDay = null; 
let currentBookingToRebook = null;

document.addEventListener('DOMContentLoaded', () => {
    renderCalendar();
});

// --- HELPER: Get Bookings from LocalStorage ---
function getBookings() {
    return JSON.parse(localStorage.getItem('allBookings')) || [];
}

function saveBookings(data) {
    localStorage.setItem('allBookings', JSON.stringify(data));
}

// --- TIME PARSING LOGIC (Precise Minute Cutoffs) ---
function parseTimeStr(timeStr) {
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
    
    return hours + (minutes / 60); // Exact float time (e.g. 8:30 = 8.5)
}

function formatTime12Hour(time24) {
    let [h, m] = time24.split(':');
    h = parseInt(h, 10);
    let ampm = h >= 12 ? 'PM' : 'AM';
    
    if (h === 12 && parseInt(m, 10) === 0) {
        ampm = 'NN';
    } else if (h === 12) {
        ampm = 'PM';
    } else if (h === 0) {
        ampm = 'AM';
    }
    
    let h12 = h % 12;
    if (h12 === 0) h12 = 12;
    let hStr = h12 < 10 ? '0' + h12 : h12;
    return `${hStr}:${m} ${ampm}`;
}

// Retrieves day-specific defaults + any custom ones added specifically for a date
function getSlotsForDate(dateStr) {
    const d = new Date(dateStr);
    const dayOfWeek = d.getDay(); 
    
    let baseSlots = [];
    
    // Day-Specific Default Times
    if (dayOfWeek === 0) {
        baseSlots = ["11:00 AM", "02:30 PM"]; // Sunday
    } else if (dayOfWeek === 1) {
        baseSlots = ["09:00 AM", "12:00 NN"]; // Monday
    } else {
        baseSlots = ["08:00 AM", "12:00 NN", "04:00 PM"]; // Tue - Sat
    }

    let customSlots = JSON.parse(localStorage.getItem('bleumCustomSlots')) || [];
    let dateCustom = customSlots.filter(s => s.date === dateStr).map(s => s.time);
    
    // Check for explicitly removed slots
    let removedSlots = JSON.parse(localStorage.getItem('bleumRemovedSlots')) || [];
    let dateRemoved = removedSlots.filter(s => s.date === dateStr).map(s => s.time);

    let combined = [...new Set([...baseSlots, ...dateCustom])];
    
    // Filter out the slots the admin removed
    combined = combined.filter(time => !dateRemoved.includes(time));
    
    // Sort logically from morning to evening
    combined.sort((a, b) => parseTimeStr(a) - parseTimeStr(b));
    return combined;
}

// --- CALENDAR RENDERING ---
function renderCalendar() {
    const grid = document.getElementById('adminCalendarGrid');
    const monthHeader = document.getElementById('calMonthYear');
    grid.innerHTML = ''; 

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const options = { month: 'long', year: 'numeric' };
    monthHeader.innerText = new Date(year, month).toLocaleDateString('en-US', options).toUpperCase();

    const firstDayIndex = new Date(year, month, 1).getDay();
    const lastDay = new Date(year, month + 1, 0).getDate();
    
    for(let i = 0; i < firstDayIndex; i++) {
        const emptyDiv = document.createElement('div');
        grid.appendChild(emptyDiv);
    }

    const allBookings = getBookings();
    
    // Set "today" to midnight for date comparison
    const today = new Date();
    today.setHours(0,0,0,0);

    // Get exact current time for slot cutoff checking
    const now = new Date();
    const currentHour = now.getHours() + (now.getMinutes() / 60);

    for(let i = 1; i <= lastDay; i++) {
        const dayDiv = document.createElement('div');
        dayDiv.className = 'day-cell';
        
        const cellDate = new Date(year, month, i);
        const dateStr = cellDate.toDateString(); 

        // 1. Handle Past Dates
        if(cellDate < today) {
            dayDiv.classList.add('past-date');
            dayDiv.innerHTML = `<span class="day-number">${i}</span>`;
            grid.appendChild(dayDiv);
            continue; 
        }

        const dayBookings = allBookings.filter(b => b.date === dateStr && b.status !== 'Cancelled');
        const count = dayBookings.length;
        
        // 2. Get Slots & Capacity
        const dateSlots = getSlotsForDate(dateStr);
        const totalCapacity = dateSlots.length;

        // 3. Calculate "Effective" Occupancy
        // Start with actual bookings
        let effectiveOccupied = count;

        // If rendering "Today", check if unbooked slots have expired
        if (cellDate.getTime() === today.getTime()) {
            const expiredSlots = dateSlots.filter(time => {
                // If it's already booked, ignore (already counted in 'count')
                const isBooked = dayBookings.some(b => b.time === time);
                if (isBooked) return false;

                // Check the 1-hour cutoff for this specific empty slot
                let slotHour = parseTimeStr(time);
                let cutoffHour = slotHour - 1; 
                
                // If current time >= cutoff, this slot is effectively gone
                return currentHour >= cutoffHour;
            }).length;
            
            effectiveOccupied += expiredSlots;
        }

        // 4. Determine Status
        const isFull = effectiveOccupied >= totalCapacity && totalCapacity > 0;

        if(cellDate.getTime() === today.getTime()) {
            dayDiv.classList.add('today');
        }

        let badgeHtml = '';
        if(isFull) {
            badgeHtml = `
                <div class="flower-indicator"><i class="fas fa-spa"></i></div>
                <div class="cal-badge badge-full">FULL</div>
            `;
        } else if(count > 0) {
            badgeHtml = `<div class="cal-badge badge-avail" style="color:var(--deep-navy); font-weight:bold;">${count}/${totalCapacity} Booked</div>`;
        } else {
            badgeHtml = `<div class="cal-badge badge-avail">Available</div>`;
        }

        dayDiv.innerHTML = `
            <span class="day-number">${i}</span>
            ${badgeHtml}
        `;

        dayDiv.onclick = () => openSlotModal(i);

        grid.appendChild(dayDiv);
    }
}

function changeMonth(step) {
    currentDate.setMonth(currentDate.getMonth() + step);
    renderCalendar();
}

// --- SLOT MANAGEMENT POPUP ---
function openSlotModal(day) {
    selectedDay = day;
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const dateObj = new Date(year, month, day);
    const dateStr = dateObj.toDateString();
    
    const now = new Date();
    const isToday = dateObj.toDateString() === now.toDateString();
    const todayDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const isPastDay = dateObj < todayDateOnly;

    const verboseOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('modalDateTitle').innerText = dateObj.toLocaleDateString('en-US', verboseOptions);
    
    const allBookings = getBookings();
    const dayBookings = allBookings.filter(b => b.date === dateStr && b.status !== 'Cancelled');
    
    const container = document.getElementById('slotListContainer');
    container.innerHTML = '';
    
    document.getElementById('customSlotTime').value = '';
    document.getElementById('btnBlockAll').disabled = isPastDay;
    document.getElementById('btnUnblockAll').disabled = isPastDay;

    const daySlots = getSlotsForDate(dateStr);

    daySlots.forEach(time => {
        let slotHour = parseTimeStr(time);
        
        // --- 1 HOUR CUTOFF LOGIC ---
        // If slot is 4:00 PM (16.0), cutoff is 3:00 PM (15.0).
        let cutoffHour = slotHour - 1; 
        
        // Gets exact current time down to the minute fraction (e.g. 5:01 AM = 5.016)
        let currentHour = now.getHours() + (now.getMinutes() / 60);

        // STRICT LOGIC:
        // isPastSlot: The actual appointment time has passed.
        // isPastCutoff: The 1-hour prior warning has passed.
        // We use '>=' so that at exactly 3:00 PM (15.0), it is >= 15.0 (TRUE/BLOCKED).
        const isPastSlot = isPastDay || (isToday && currentHour > slotHour);
        const isPastCutoff = isPastDay || (isToday && currentHour >= cutoffHour); 

        const booking = dayBookings.find(b => b.time === time);
        const slotRow = document.createElement('div');
        slotRow.className = 'slot-item';

        if(booking) {
            // --- CASE 1: BLOCKED BY ADMIN ---
            if(booking.status === 'Blocked') {
                slotRow.innerHTML = `
                    <div style="display:flex; align-items:center;">
                        <span class="slot-time">${time}</span>
                        <span class="slot-client" style="color:#999;">BLOCKED</span>
                    </div>
                    <div class="slot-actions">
                        <button class="btn-mini btn-unblock" onclick="cancelBooking(${booking.id})" ${isPastSlot ? 'disabled' : ''}>Unblock</button>
                    </div>
                `;
            } 
            // --- CASE 2: COMPLETED APPOINTMENT (New Logic) ---
            else if (booking.status === 'Completed') {
                slotRow.innerHTML = `
                    <div style="display:flex; align-items:center; flex:1;">
                        <span class="slot-time" style="color:#aaa; text-decoration:line-through;">${time}</span>
                        <div class="slot-details">
                            <span class="slot-client" style="color:#2e7d32; font-weight:bold;">
                                <i class="fas fa-check-circle"></i> COMPLETED
                            </span>
                            <span class="slot-service" style="color:#666;">${booking.clientName} - ${booking.service}</span>
                        </div>
                    </div>
                    <div class="slot-actions">
                        </div>
                `;
            }
            // --- CASE 3: ACTIVE/PENDING BOOKING ---
            else {
                slotRow.innerHTML = `
                    <div style="display:flex; align-items:center; flex:1;">
                        <span class="slot-time">${time}</span>
                        <div class="slot-details">
                            <span class="slot-client">${booking.clientName}</span>
                            <span class="slot-service">${booking.service}</span>
                        </div>
                    </div>
                    <div class="slot-actions">
                        <button class="btn-mini btn-rebook" onclick="openRebookModal(${booking.id})" ${isPastSlot ? 'disabled' : ''}>Rebook</button>
                        <button class="btn-mini btn-cancel" onclick="requestCancel(${booking.id})" ${isPastSlot ? 'disabled' : ''}>Cancel</button>
                    </div>
                `;
            }
        } else {
            // --- CASE 4: EMPTY SLOT ---
            let emptyStateMsg = (isPastCutoff && !isPastSlot) ? "Cutoff Passed" : (isPastSlot ? "Passed" : "Empty");
            
            slotRow.innerHTML = `
                <div style="display:flex; align-items:center;">
                    <span class="slot-time">${time}</span>
                    <button style="background:transparent; border:none; color:#ef5350; cursor:pointer; padding: 0; font-size: 13px; margin-right: 8px;" title="Remove this time" onclick="removeTimeSlot('${time}')"><i class="fas fa-trash"></i></button>
                    <span class="slot-client" style="color:#aaa; font-weight:normal;">${emptyStateMsg}</span>
                </div>
                <div class="slot-actions">
                    <button class="btn-mini btn-book" onclick="openManualBook('${time}')" ${isPastCutoff ? 'disabled' : ''}>Book</button>
                    <button class="btn-mini btn-block" onclick="blockSlot('${time}')" ${isPastCutoff ? 'disabled' : ''}>Block</button>
                </div>
            `;
        }
        container.appendChild(slotRow);
    });

    const overlay = document.getElementById('slotModal');
    overlay.style.display = 'flex';
    setTimeout(() => overlay.classList.add('active'), 10);
}

// --- ADDING A CUSTOM TIME SLOT ---
function addCustomSlot() {
    const timeVal = document.getElementById('customSlotTime').value;
    if(!timeVal) {
        showAlert("Please select a time first.");
        return;
    }
    const formattedTime = formatTime12Hour(timeVal);
    
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const dateStr = new Date(year, month, selectedDay).toDateString();
    
    const daySlots = getSlotsForDate(dateStr);
    if (daySlots.includes(formattedTime)) {
        showAlert("That time slot already exists for this date.");
        return;
    }
    
    // Check if it was previously removed, if so, restore it!
    let removedSlots = JSON.parse(localStorage.getItem('bleumRemovedSlots')) || [];
    const removedIdx = removedSlots.findIndex(s => s.date === dateStr && s.time === formattedTime);
    
    if (removedIdx > -1) {
        removedSlots.splice(removedIdx, 1);
        localStorage.setItem('bleumRemovedSlots', JSON.stringify(removedSlots));
    } else {
        let customSlots = JSON.parse(localStorage.getItem('bleumCustomSlots')) || [];
        customSlots.push({ date: dateStr, time: formattedTime });
        localStorage.setItem('bleumCustomSlots', JSON.stringify(customSlots));
    }
    
    renderCalendar();
    openSlotModal(selectedDay);
}

// --- REMOVING A TIME SLOT ---
function removeTimeSlot(time) {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const dateStr = new Date(year, month, selectedDay).toDateString();

    const allBookings = getBookings();
    const hasBooking = allBookings.some(b => b.date === dateStr && b.time === time && b.status !== 'Cancelled');
    
    if (hasBooking) {
        showAlert("Cannot remove a time slot that has an active booking or is blocked. Please unblock or cancel it first.");
        return;
    }

    let customSlots = JSON.parse(localStorage.getItem('bleumCustomSlots')) || [];
    const customIdx = customSlots.findIndex(s => s.date === dateStr && s.time === time);

    if (customIdx > -1) {
        customSlots.splice(customIdx, 1);
        localStorage.setItem('bleumCustomSlots', JSON.stringify(customSlots));
    } else {
        let removedSlots = JSON.parse(localStorage.getItem('bleumRemovedSlots')) || [];
        removedSlots.push({ date: dateStr, time: time });
        localStorage.setItem('bleumRemovedSlots', JSON.stringify(removedSlots));
    }

    renderCalendar();
    openSlotModal(selectedDay); 
}

function populateServices() {
    const serviceSelect = document.getElementById('manualService');
    serviceSelect.innerHTML = '<option value="" disabled selected>Select a Service...</option>';
    const services = JSON.parse(localStorage.getItem('bleumServices')) || [];
    const activeServices = services.filter(s => s.status === 'Active');
    
    activeServices.forEach(s => {
        const option = document.createElement('option');
        option.value = s.name;
        option.textContent = s.name;
        serviceSelect.appendChild(option);
    });
}

function formatPhoneNumber(input) {
    let value = input.value.replace(/\D/g, '');
    if (value.startsWith('63')) {
        value = '0' + value.substring(2);
    }
    if (value.length > 11) {
        value = value.substring(0, 11);
    }
    let formatted = value;
    if (value.length > 4) {
        formatted = value.substring(0, 4) + ' ' + value.substring(4);
    }
    if (value.length > 7) {
        formatted = value.substring(0, 4) + ' ' + value.substring(4, 7) + ' ' + value.substring(7);
    }
    input.value = formatted;
}

function blockSlot(time) {
    const dateStr = new Date(currentDate.getFullYear(), currentDate.getMonth(), selectedDay).toDateString();
    const all = getBookings();
    all.push({ id: Date.now(), date: dateStr, time: time, clientName: "Admin Blocked", service: "N/A", status: "Blocked", paymentStatus: "N/A" });
    saveBookings(all);
    renderCalendar();
    openSlotModal(selectedDay);
}

function blockEntireDay() {
    const dateObj = new Date(currentDate.getFullYear(), currentDate.getMonth(), selectedDay);
    const dateStr = dateObj.toDateString();
    const now = new Date();
    const isToday = dateObj.toDateString() === now.toDateString();
    const all = getBookings();
    
    const daySlots = getSlotsForDate(dateStr);
    
    daySlots.forEach(time => {
        let slotHour = parseTimeStr(time);
        
        // --- 1 HOUR CUTOFF LOGIC ---
        let cutoffHour = slotHour - 1;
        const currentHour = now.getHours() + (now.getMinutes() / 60);
        
        // Block only if NOT past cutoff (using >= for strict 1 hr)
        const isPastCutoff = (isToday && currentHour >= cutoffHour);

        if(!isPastCutoff) {
            const taken = all.some(b => b.date === dateStr && b.time === time && b.status !== 'Cancelled');
            if(!taken) {
                all.push({ id: Date.now() + Math.random(), date: dateStr, time: time, clientName: "Admin Blocked", service: "N/A", status: "Blocked" });
            }
        }
    });
    saveBookings(all);
    renderCalendar();
    openSlotModal(selectedDay);
}

function unblockEntireDay() {
    const dateStr = new Date(currentDate.getFullYear(), currentDate.getMonth(), selectedDay).toDateString();
    let all = getBookings();
    all = all.filter(b => !(b.date === dateStr && b.status === 'Blocked'));
    saveBookings(all);
    renderCalendar();
    openSlotModal(selectedDay);
}

let pendingManualTime = null;
function openManualBook(time) {
    pendingManualTime = time;
    document.getElementById('slotModal').style.display = 'none'; 
    populateServices();
    const modal = document.getElementById('manualBookModal');
    document.getElementById('bookSlotInfo').innerText = `Booking for ${pendingManualTime}`;
    document.getElementById('manualClientName').value = '';
    document.getElementById('manualContact').value = '';
    document.getElementById('manualService').value = '';
    document.getElementById('manualNotes').value = '';
    document.getElementById('manualRefImage').value = ''; 
    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('active'), 10);
}

function confirmManualBooking() {
    const name = document.getElementById('manualClientName').value;
    const rawContact = document.getElementById('manualContact').value;
    const service = document.getElementById('manualService').value;
    const notes = document.getElementById('manualNotes').value;
    const fileInput = document.getElementById('manualRefImage');

    if(!name || !rawContact || !service) { 
        showAlert("Please fill in Name, Contact, and Service."); 
        return; 
    }

    const contact = rawContact.replace(/\s/g, ''); 
    const phoneRegex = /^09\d{9}$/;
    if (!phoneRegex.test(contact)) {
        showAlert("Invalid contact number. Please enter a valid 11-digit Philippine mobile number.");
        return;
    }

    const finishBooking = (imgData) => {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const dateStr = new Date(year, month, selectedDay).toDateString();
        const newBooking = { 
            id: Date.now(), 
            date: dateStr, 
            time: pendingManualTime, 
            clientName: name, 
            clientPhone: rawContact, 
            service: service, 
            notes: notes, 
            referenceImage: imgData, 
            status: "Confirmed", 
            paymentStatus: "Pending (Manual)" 
        };
        const all = getBookings();
        all.push(newBooking);
        saveBookings(all);
        closeModal('manualBookModal');
        renderCalendar();
        openSlotModal(selectedDay);
    };

    if (fileInput.files && fileInput.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) { finishBooking(e.target.result); };
        reader.readAsDataURL(fileInput.files[0]);
    } else { finishBooking(null); }
}

function requestCancel(id) { showConfirm("Cancel Booking", "Are you sure? This removes the client.", () => { cancelBooking(id); }); }
function cancelBooking(id) {
    let all = getBookings();
    const idx = all.findIndex(b => b.id == id);
    if(idx > -1) { all.splice(idx, 1); saveBookings(all); renderCalendar(); openSlotModal(selectedDay); }
}

function openRebookModal(id) {
    const all = getBookings();
    currentBookingToRebook = all.find(b => b.id == id);
    if(!currentBookingToRebook) return;
    document.getElementById('slotModal').style.display = 'none';
    const modal = document.getElementById('rebookModal');
    document.getElementById('rebookClientInfo').innerText = `Move ${currentBookingToRebook.clientName}`;
    
    const now = new Date();
    const localISOTime = new Date(now.getTime() - (now.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
    document.getElementById('rebookDate').setAttribute('min', localISOTime);
    document.getElementById('rebookDate').value = '';
    
    document.getElementById('rebookTime').innerHTML = '<option value="" disabled selected>Select Date First</option>';
    
    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('active'), 10);
}

function updateRebookTimes() {
    const dateVal = document.getElementById('rebookDate').value;
    const timeSelect = document.getElementById('rebookTime');
    timeSelect.innerHTML = '';
    
    if (!dateVal) {
        timeSelect.innerHTML = '<option value="" disabled selected>Select Date First</option>';
        return;
    }
    
    const dateParts = dateVal.split('-');
    const dateObj = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);
    const dateStr = dateObj.toDateString();
    
    const now = new Date();
    const isToday = dateObj.toDateString() === now.toDateString();
    const todayDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    if (dateObj < todayDateOnly) {
        timeSelect.innerHTML = '<option value="" disabled selected>Cannot rebook in the past</option>';
        return;
    }

    const slots = getSlotsForDate(dateStr);
    const allBookings = getBookings();
    const dayBookings = allBookings.filter(b => b.date === dateStr && b.status !== 'Cancelled');
    
    let availableCount = 0;
    
    slots.forEach(t => {
        let slotHour = parseTimeStr(t);
        
        // --- 1 HOUR CUTOFF LOGIC ---
        let cutoffHour = slotHour - 1;
        let currentHour = now.getHours() + (now.getMinutes() / 60);

        // Uses >= to ensure 3:00 PM blocks the 4:00 PM slot, but 2:59 PM allows it
        const isPastCutoff = isToday && (currentHour >= cutoffHour);
        const isTaken = dayBookings.some(b => b.time === t);
        
        if (!isPastCutoff && !isTaken) {
            const opt = document.createElement('option');
            opt.value = t;
            opt.textContent = t;
            timeSelect.appendChild(opt);
            availableCount++;
        }
    });

    if (availableCount === 0) {
        timeSelect.innerHTML = '<option value="" disabled selected>No Available Times</option>';
    }
}

function confirmRebook() {
    const newDateVal = document.getElementById('rebookDate').value; 
    const newTime = document.getElementById('rebookTime').value;
    if(!newDateVal || !newTime) {
        showAlert("Please select a valid date and available time.");
        return;
    }
    
    const dateParts = newDateVal.split('-');
    const newDateObj = new Date(dateParts[0], dateParts[1]-1, dateParts[2]);
    const newDateStr = newDateObj.toDateString();
    const all = getBookings();
    
    const conflict = all.find(b => b.date === newDateStr && b.time === newTime && b.status !== 'Cancelled');
    if(conflict) { 
        showAlert("That slot is already taken!"); 
        return; 
    }
    
    const idx = all.findIndex(b => b.id == currentBookingToRebook.id);
    if(idx > -1) { 
        all[idx].date = newDateStr; 
        all[idx].time = newTime; 
        saveBookings(all); 
        closeModal('rebookModal'); 
        renderCalendar(); 
    }
}

function showAlert(message) {
    document.getElementById('alertMessage').innerText = message;
    const modal = document.getElementById('customAlertModal');
    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('active'), 10);
}

function closeModal(id, event) {
    if(event && event.target.id !== id) return; 
    const m = document.getElementById(id);
    m.classList.remove('active');
    setTimeout(() => m.style.display = 'none', 300);
}
document.addEventListener('DOMContentLoaded', () => {
    // Set Header Date
    const dateEl = document.getElementById('headerDate');
    if(dateEl) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateEl.innerText = new Date().toLocaleDateString('en-US', options);
    }

    loadRecords();
});

function loadRecords() {
    let allBookings = [];
    try {
        allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
    } catch (e) {
        allBookings = [];
    }

    const tbody = document.getElementById('recordsTableBody');
    const noRecords = document.getElementById('noRecordsMsg');
    const searchTerm = document.getElementById('recordSearch').value.toLowerCase();
    const statusFilter = document.getElementById('statusFilter');
    const statusFilterVal = statusFilter ? statusFilter.value : 'All';

    if (!tbody) return;
    tbody.innerHTML = '';

    // Filter Logic
    let filteredData = allBookings.filter(item => {
        if (item.status === 'Blocked') return false; 
        
        const itemStatus = item.status || 'Pending';
        if (statusFilterVal !== 'All' && itemStatus !== statusFilterVal) return false;
        
        const searchStr = `${item.clientName} ${item.service} ${item.date}`.toLowerCase();
        return searchStr.includes(searchTerm);
    });

    // Sort: Pending and Reschedule Pending requests first, then by date descending
    filteredData.sort((a, b) => {
        const aIsPending = a.status === 'Pending' || a.status === 'Reschedule Pending';
        const bIsPending = b.status === 'Pending' || b.status === 'Reschedule Pending';
        
        if (aIsPending && !bIsPending) return -1;
        if (!aIsPending && bIsPending) return 1;
        return new Date(b.date) - new Date(a.date);
    });

    if (filteredData.length === 0) {
        if(noRecords) noRecords.style.display = 'block';
        return;
    }
    if(noRecords) noRecords.style.display = 'none';

    filteredData.forEach(item => {
        const row = document.createElement('tr');
        
        let statusClass = 'st-pending';
        let statusLabel = item.status || 'Pending';
        if (statusLabel === 'Completed') statusClass = 'st-completed';
        if (statusLabel === 'Cancelled') statusClass = 'st-cancelled';
        if (statusLabel === 'Confirmed') statusClass = 'st-confirmed';
        if (statusLabel === 'Reschedule Pending') statusClass = 'st-pending'; 

        // Clean up notes
        const notes = (item.notes && item.notes.trim() !== '' && item.notes !== 'None') 
                          ? item.notes 
                          : '<span style="color:#ccc">None</span>';

        // Design Button
        let designHtml = '<span style="color:#ccc; font-size:18px;">&mdash;</span>'; 
        if (item.referenceImage) {
            designHtml = `
                <button class="act-btn btn-note" style="margin: 0 auto; background: none; border: none; cursor: pointer; color: #2196F3;" onclick="viewDesign('${item.id}')" title="View Inspiration Image">
                    <i class="fas fa-image" style="font-size: 18px;"></i>
                </button>`;
        }

        // --- DYNAMIC ACTION BUTTONS (Using clean CSS classes) ---
        let actionButtons = '';

        // 1. Pending (New Booking) -> Needs Confirmation OR Denial
        if (statusLabel === 'Pending') {
            actionButtons += `
                <button class="btn-approve" onclick="markConfirmed(${item.id})" title="Approve Booking">
                    <i class="fas fa-thumbs-up"></i>
                </button>
                <button class="btn-cancel-appt" onclick="denyBooking(${item.id})" title="Deny Booking (Cancel)">
                    <i class="fas fa-times"></i>
                </button>
            `;
        }

        // 2. Reschedule Pending -> Approve Reschedule OR Deny Reschedule OR Cancel Entirely
        else if (statusLabel === 'Reschedule Pending') {
            actionButtons += `
                <button class="btn-approve" onclick="approveReschedule(${item.id})" title="Approve Reschedule">
                    <i class="fas fa-calendar-check"></i>
                </button>
                <button class="btn-deny" onclick="denyReschedule(${item.id})" title="Deny Reschedule (Revert to Original Date)">
                    <i class="fas fa-undo"></i>
                </button>
                <button class="btn-cancel-appt" onclick="markCancelled(${item.id})" title="Cancel Entire Appointment">
                    <i class="fas fa-ban"></i>
                </button>
            `;
        }

        // 3. Confirmed -> Needs Completion OR Cancellation
        else if (statusLabel === 'Confirmed') {
            actionButtons += `
                <button class="btn-complete" onclick="markCompleted(${item.id})" title="Mark Completed">
                    <i class="fas fa-check"></i>
                </button>
                <button class="btn-cancel-appt" onclick="markCancelled(${item.id})" title="Cancel Appointment">
                    <i class="fas fa-ban"></i>
                </button>
            `;
        }

        // 4. Delete Button (Always available to clear records entirely)
        actionButtons += `
            <button class="btn-delete" onclick="deleteRecord(${item.id})" title="Delete Record">
                <i class="fas fa-trash"></i>
            </button>
        `;

        row.innerHTML = `
            <td>
                <div style="font-weight:bold; color:#0a0c6b;">${item.date}</div>
                <div style="font-size:11px; color:#888;">${item.time}</div>
            </td>
            <td>
                <span class="client-name">${item.clientName}</span>
                <span class="client-sub" style="font-size:11px; color:#666; display:block;">${item.clientPhone || 'No Contact'}</span>
            </td>
            <td><span class="service-badge">${item.service}</span></td>
            
            <td>
                <div class="notes-text" style="max-width: 200px; font-size: 12px; line-height: 1.4;">${notes}</div>
            </td>
            
            <td style="text-align:center;">${designHtml}</td>
            
            <td style="text-align:center;"><span class="status-badge ${statusClass}" style="display:inline-block; padding:4px 8px; border-radius:4px; font-size:11px; font-weight:bold;">${statusLabel}</span></td>
            <td>
                <div class="action-btn-group">
                    ${actionButtons}
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// --- VIEWER LOGIC ---
function viewDesign(id) {
    const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
    const record = allBookings.find(b => b.id == id);
    
    if (record && record.referenceImage) {
        document.getElementById('designImageDisplay').src = record.referenceImage;
        const modal = document.getElementById('designModal');
        if(modal) modal.classList.add('active'); 
    }
}

function closeDesignModal(event, force = false) {
    if (force || (event && event.target.id === 'designModal')) {
        const modal = document.getElementById('designModal');
        if(modal) modal.classList.remove('active');
    }
}

// --- ACTIONS LOGIC ---

// 1. Approves a New Booking
function markConfirmed(id) {
    showConfirm("Confirm Booking", "Approve this booking date and time?", () => {
        updateStatus(id, 'Confirmed');
    });
}

// 2. Denies a New Booking (Marks as Cancelled on the requested date)
function denyBooking(id) {
    showConfirm("Deny Booking", "Are you sure you want to deny this new booking request? This will mark the appointment as Cancelled.", () => {
        let allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
        const index = allBookings.findIndex(b => b.id == id);
        
        if(index !== -1) {
            allBookings[index].status = 'Cancelled';
            const denyNote = `\n[Admin Note: Booking Request Denied on ${new Date().toLocaleDateString()}]`;
            allBookings[index].notes = (allBookings[index].notes || "") + denyNote;
            
            localStorage.setItem('allBookings', JSON.stringify(allBookings));
            loadRecords();
            showAlert("Denied", "Booking request denied and marked as cancelled.");
        }
    });
}

// 3. Approves a Reschedule Request
function approveReschedule(id) {
    showConfirm("Approve Reschedule", "Are you sure you want to approve this new date/time?", () => {
        updateStatus(id, 'Confirmed', "Reschedule Approved!");
    });
}

// 4. Denies a Reschedule Request (Reverts status to Confirmed AND reverts to original booked date/time)
function denyReschedule(id) {
    showConfirm(
        "Deny Reschedule", 
        "Are you sure you want to deny this reschedule request?\n\nThe appointment will revert back to 'Confirmed' on its ORIGINAL booked date and time.", 
        () => {
            let allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
            const index = allBookings.findIndex(b => b.id == id);
            
            if(index !== -1) {
                // Change status back to confirmed
                allBookings[index].status = 'Confirmed';
                
                // Revert to original date and time stored during the reschedule request
                if (allBookings[index].originalDate && allBookings[index].originalTime) {
                    allBookings[index].date = allBookings[index].originalDate;
                    allBookings[index].time = allBookings[index].originalTime;
                } else {
                    // Fallback: Extract from notes if properties are missing
                    let notes = allBookings[index].notes || "";
                    let match = notes.match(/Moved from (.+?) @ (.+?)\]/);
                    if (match && match.length >= 3) {
                        allBookings[index].date = match[1].trim();
                        allBookings[index].time = match[2].trim();
                    }
                }

                // Add Admin Note to track the denial
                const denyNote = `\n[Admin Note: Reschedule Request Denied. Reverted to original schedule (${allBookings[index].date} @ ${allBookings[index].time}) on ${new Date().toLocaleDateString()}]`;
                allBookings[index].notes = (allBookings[index].notes || "") + denyNote;
                
                localStorage.setItem('allBookings', JSON.stringify(allBookings));
                loadRecords();
                showAlert("Denied", `Reschedule request denied. Appointment reverted to its original schedule: ${allBookings[index].date} at ${allBookings[index].time}.`);
            }
        }
    );
}

// 5. Cancel Entire Appointment (Can be used for Confirmed or Reschedule Pending)
function markCancelled(id) {
    showConfirm("Cancel Appointment", "Are you sure you want to completely cancel this appointment? This action cannot be undone.", () => {
        updateStatus(id, 'Cancelled');
    });
}

// 6. Complete Appointment
function markCompleted(id) {
    showConfirm("Complete Appointment", "Mark this appointment as finished?", () => {
        updateStatus(id, 'Completed');
    });
}

// Update Status Helper
function updateStatus(id, newStatus, customMessage = null) {
    let allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
    const index = allBookings.findIndex(b => b.id == id);
    
    if (index !== -1) {
        allBookings[index].status = newStatus;
        
        // Update confirmation timestamp if approving
        if(newStatus === 'Confirmed') {
            allBookings[index].confirmedAt = new Date().toISOString();
        }

        localStorage.setItem('allBookings', JSON.stringify(allBookings));
        loadRecords();
        
        const msg = customMessage || (newStatus === 'Confirmed' ? "Booking Approved!" : `Appointment marked as ${newStatus}.`);
        showAlert("Success", msg);
    }
}

// Delete Record Permanently
function deleteRecord(id) {
    showConfirm("Delete Record", "Are you sure you want to permanently delete this appointment record?", () => {
        let allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
        allBookings = allBookings.filter(b => b.id != id);
        localStorage.setItem('allBookings', JSON.stringify(allBookings));
        loadRecords();
        showAlert("Deleted", "Appointment record deleted successfully.");
    });
}

// Global UI Helpers (Fallback if missing in admin_core.js)
if (typeof showConfirm === 'undefined') {
    window.showConfirm = function(title, msg, callback) {
        if(confirm(`${title}\n\n${msg}`)) callback();
    };
}
if (typeof showAlert === 'undefined') {
    window.showAlert = function(title, msg) {
        alert(`${title}\n${msg}`);
    };
}

// Attach filter listeners
const statusFilter = document.getElementById('statusFilter');
if(statusFilter) statusFilter.addEventListener('change', loadRecords);

const searchInput = document.getElementById('recordSearch');
if(searchInput) searchInput.addEventListener('input', loadRecords);
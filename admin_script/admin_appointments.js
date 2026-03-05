document.addEventListener('DOMContentLoaded', () => {
    loadRecords();
});

function loadRecords() {
    const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
    const tbody = document.getElementById('recordsTableBody');
    const noRecords = document.getElementById('noRecordsMsg');
    const searchTerm = document.getElementById('recordSearch').value.toLowerCase();
    const statusFilter = document.getElementById('statusFilter').value;

    tbody.innerHTML = '';

    // Filter out Admin Blocked slots and apply user filters
    let filteredData = allBookings.filter(item => {
        // Exclude dummy blocked slots created in the calendar
        if (item.status === 'Blocked') return false; 
        
        if (statusFilter !== 'All' && (item.status || 'Pending') !== statusFilter) return false;
        
        const searchStr = `${item.clientName} ${item.service} ${item.date}`.toLowerCase();
        return searchStr.includes(searchTerm);
    });

    // Sort to show the newest upcoming dates first
    filteredData.sort((a, b) => new Date(b.date) - new Date(a.date));

    if (filteredData.length === 0) {
        noRecords.style.display = 'block';
        return;
    }
    noRecords.style.display = 'none';

    filteredData.forEach(item => {
        const row = document.createElement('tr');
        
        let statusClass = 'st-pending';
        let statusLabel = item.status || 'Pending';
        if (statusLabel === 'Completed') statusClass = 'st-completed';
        if (statusLabel === 'Cancelled') statusClass = 'st-cancelled';

        // Display client-provided allergies/notes (Default to 'None')
        const allergies = (item.notes && item.notes.trim() !== '' && item.notes !== 'None') 
                          ? item.notes 
                          : 'None';

        // Check if client uploaded an image, show button if true
        let designHtml = '<span style="color:#999; font-size:11px; font-style:italic;">None</span>';
        if (item.referenceImage) {
            designHtml = `
                <button class="act-btn btn-note" style="margin: 0 auto;" onclick="viewDesign('${item.id}')" title="View Inspiration Image">
                    <i class="fas fa-image"></i>
                </button>`;
        }

        row.innerHTML = `
            <td>
                <div style="font-weight:bold; color:var(--deep-navy);">${item.date}</div>
                <div style="font-size:11px; color:#888;">${item.time}</div>
            </td>
            <td>
                <span class="client-name">${item.clientName}</span>
                <span class="client-sub">${item.clientPhone || 'No Contact'}</span>
            </td>
            <td><span class="service-badge">${item.service}</span></td>
            
            <td style="max-width: 150px; white-space: normal; font-size: 12px; color: #555;">${allergies}</td>
            <td style="text-align:center;">${designHtml}</td>
            
            <td><span class="status-badge ${statusClass}">${statusLabel}</span></td>
            <td>
                <div class="action-btn-group">
                    ${statusLabel !== 'Completed' && statusLabel !== 'Cancelled' ? 
                        `<button class="act-btn btn-done" onclick="markCompleted(${item.id})" title="Mark Completed"><i class="fas fa-check"></i></button>` : ''}
                    ${statusLabel !== 'Cancelled' && statusLabel !== 'Completed' ? 
                        `<button class="act-btn btn-cancel" onclick="markCancelled(${item.id})" title="Cancel"><i class="fas fa-ban"></i></button>` : ''}
                    <button class="act-btn btn-delete" onclick="deleteRecord(${item.id})" title="Delete"><i class="fas fa-trash"></i></button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// --- VIEWER LOGIC FOR CLIENT INSPIRATION PHOTOS ---
function viewDesign(id) {
    const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
    const record = allBookings.find(b => b.id == id);
    
    if (record && record.referenceImage) {
        document.getElementById('designImageDisplay').src = record.referenceImage;
        const modal = document.getElementById('designModal');
        modal.style.display = 'flex';
        setTimeout(() => modal.classList.add('active'), 10);
    }
}

function closeDesignModal(event, force = false) {
    if (force || (event && event.target.id === 'designModal')) {
        const modal = document.getElementById('designModal');
        modal.classList.remove('active');
        setTimeout(() => modal.style.display = 'none', 300);
    }
}

// --- STATUS ACTIONS (Using the admin_core.js popup engine) ---
function markCompleted(id) {
    showConfirm("Complete Appointment", "Are you sure you want to mark this appointment as completed?", () => {
        updateStatus(id, 'Completed');
    });
}

function markCancelled(id) {
    showConfirm("Cancel Appointment", "Are you sure you want to cancel this appointment?", () => {
        updateStatus(id, 'Cancelled');
    });
}

function updateStatus(id, newStatus) {
    let allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
    const index = allBookings.findIndex(b => b.id == id);
    if (index !== -1) {
        allBookings[index].status = newStatus;
        localStorage.setItem('allBookings', JSON.stringify(allBookings));
        loadRecords();
        showAlert("Success", `Appointment marked as ${newStatus}.`);
    }
}

function deleteRecord(id) {
    showConfirm("Delete Record", "Are you sure you want to permanently delete this appointment?", () => {
        let allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
        allBookings = allBookings.filter(b => b.id != id);
        localStorage.setItem('allBookings', JSON.stringify(allBookings));
        loadRecords();
        showAlert("Deleted", "Appointment record deleted successfully.");
    });
}
document.addEventListener('DOMContentLoaded', () => {
    loadRecords();

    // Attach Event Listeners for Filters
    document.getElementById('searchInput').addEventListener('input', loadRecords);
    document.getElementById('statusFilter').addEventListener('change', loadRecords);
});

let currentEditIndex = null;   // For editing notes
let pendingAction = null;      // For storing the action (delete/status update)
let pendingIndex = null;       // For storing which record is being acted upon
let pendingStatus = null;      // For storing the new status (if updating status)

function loadRecords() {
    const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
    const tbody = document.getElementById('recordsTableBody');
    const noRecords = document.getElementById('noRecordsMsg');
    
    // 1. Get Filters
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const statusFilter = document.getElementById('statusFilter').value;

    tbody.innerHTML = '';

    // 2. Filter Data
    // We map first to preserve original index, then filter.
    let filteredData = allBookings.map((booking, index) => {
        return { ...booking, originalIndex: index }; 
    }).filter(item => {
        // EXCLUDE 'BLOCKED' SLOTS (Only show real client appointments)
        if (item.status === 'Blocked') return false;

        // Status Filter
        if (statusFilter !== 'All') {
            const itemStatus = item.status || 'Pending'; 
            if (itemStatus !== statusFilter) return false;
        }

        // Search Filter
        const searchStr = `${item.clientName} ${item.service} ${item.date}`.toLowerCase();
        return searchStr.includes(searchTerm);
    });

    // 3. Sort (Newest Date First)
    filteredData.sort((a, b) => new Date(b.date) - new Date(a.date));

    // 4. Render
    if (filteredData.length === 0) {
        noRecords.style.display = 'block';
        return;
    }
    noRecords.style.display = 'none';

    filteredData.forEach(item => {
        const row = document.createElement('tr');
        
        // Status Badge Logic
        let statusClass = 'st-pending';
        let statusLabel = item.status || 'Pending';
        
        if (statusLabel === 'Completed') statusClass = 'st-completed';
        if (statusLabel === 'Cancelled') statusClass = 'st-cancelled';

        // UPPERCASE DATE & TIME
        const dateObj = new Date(item.date);
        const dateStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase();
        const timeStr = item.time.toUpperCase();

        row.innerHTML = `
            <td>
                <div style="font-weight:bold; color:var(--deep-navy);">${dateStr}</div>
                <div style="font-size:11px; color:#888;">${timeStr}</div>
            </td>
            <td>
                <span class="client-name">${item.clientName}</span>
                <span class="client-sub">${item.clientEmail || item.clientPhone || 'No Contact'}</span>
            </td>
            <td><span class="service-badge">${item.service}</span></td>
            <td><span class="status-badge ${statusClass}">${statusLabel}</span></td>
            <td>
                <div class="notes-text" onclick="openNoteModal(${item.originalIndex})">
                    ${item.notes && item.notes !== 'None' ? item.notes : '<i class="fas fa-pen" style="font-size:10px; margin-right:5px;"></i> Add Note'}
                </div>
            </td>
            <td>
                <div class="action-btn-group">
                    ${statusLabel !== 'Completed' && statusLabel !== 'Cancelled' ? 
                        `<button class="act-btn btn-done" title="Mark as Done" onclick="triggerConfirm('status', ${item.originalIndex}, 'Completed')">
                            <i class="fas fa-check"></i>
                        </button>` : ''}
                    
                    ${statusLabel !== 'Cancelled' && statusLabel !== 'Completed' ? 
                        `<button class="act-btn btn-cancel" title="Cancel Appointment" onclick="triggerConfirm('status', ${item.originalIndex}, 'Cancelled')">
                            <i class="fas fa-ban"></i>
                        </button>` : ''}
                    
                    <button class="act-btn btn-note" title="Edit Note" onclick="openNoteModal(${item.originalIndex})">
                        <i class="fas fa-sticky-note"></i>
                    </button>
                    
                    <button class="act-btn btn-delete" title="Delete Record" onclick="triggerConfirm('delete', ${item.originalIndex})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// --- CONFIRMATION MODAL LOGIC ---

function triggerConfirm(action, index, status = null) {
    pendingAction = action;
    pendingIndex = index;
    pendingStatus = status;

    const modalTitle = document.getElementById('confirmTitle');
    const modalMsg = document.getElementById('confirmMessage');
    const btn = document.getElementById('btnConfirmAction');

    if (action === 'delete') {
        modalTitle.innerText = "DELETE RECORD";
        modalMsg.innerText = "Are you sure you want to permanently delete this record? This cannot be undone.";
        btn.onclick = executeDelete;
        btn.style.backgroundColor = "#c62828"; // Red for delete
    } else if (action === 'status') {
        modalTitle.innerText = "UPDATE STATUS";
        modalMsg.innerText = `Are you sure you want to mark this appointment as ${status.toUpperCase()}?`;
        btn.onclick = executeStatusUpdate;
        btn.style.backgroundColor = "var(--deep-navy)"; // Navy for normal actions
    }

    document.getElementById('confirmModal').style.display = 'flex';
}

function closeConfirmModal() {
    document.getElementById('confirmModal').style.display = 'none';
    pendingAction = null;
    pendingIndex = null;
    pendingStatus = null;
}

function executeStatusUpdate() {
    if (pendingIndex === null || !pendingStatus) return;

    let allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
    allBookings[pendingIndex].status = pendingStatus;
    localStorage.setItem('allBookings', JSON.stringify(allBookings));

    closeConfirmModal();
    loadRecords();
}

function executeDelete() {
    if (pendingIndex === null) return;

    let allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
    allBookings.splice(pendingIndex, 1);
    localStorage.setItem('allBookings', JSON.stringify(allBookings));

    closeConfirmModal();
    loadRecords();
}

// --- NOTES MODAL ---

function openNoteModal(index) {
    currentEditIndex = index;
    let allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
    const note = allBookings[index].notes || "";
    
    document.getElementById('editNoteInput').value = (note === "None") ? "" : note;
    document.getElementById('noteModal').style.display = 'flex';
}

function closeNoteModal() {
    document.getElementById('noteModal').style.display = 'none';
    currentEditIndex = null;
}

function saveNote() {
    if (currentEditIndex === null) return;
    
    const newNote = document.getElementById('editNoteInput').value;
    let allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
    
    allBookings[currentEditIndex].notes = newNote;
    localStorage.setItem('allBookings', JSON.stringify(allBookings));
    
    closeNoteModal();
    loadRecords();
}
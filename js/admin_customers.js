document.addEventListener('DOMContentLoaded', () => { 
    renderCustomers(); 
});

let allUsers = [];

function renderCustomers() {
    allUsers = JSON.parse(localStorage.getItem('registeredUsers')) || [];
    const container = document.getElementById('customersList');
    const searchVal = document.getElementById('searchInput').value.toLowerCase();
    
    // Update count badge
    document.getElementById('totalUsersCount').textContent = allUsers.length;

    if(allUsers.length === 0) {
        container.innerHTML = `<div style="text-align:center; padding:40px; color:#999;">No registered customers yet.</div>`;
        return;
    }

    // Filter Logic
    const filtered = allUsers.filter(u => 
        (u.fullName && u.fullName.toLowerCase().includes(searchVal)) || 
        (u.email && u.email.toLowerCase().includes(searchVal))
    );

    if(filtered.length === 0) {
        container.innerHTML = `<div style="text-align:center; padding:40px; color:#999;">No matching customers found.</div>`;
        return;
    }

    // Generate Card Rows
    container.innerHTML = filtered.map((u) => {
        // BUG FIX: Get the true index of the user in the main array, so filtering doesn't delete the wrong person!
        const trueIndex = allUsers.indexOf(u);

        const displayName = u.fullName || u.email.split('@')[0];
        const displayEmail = u.email;
        const initial = displayName.charAt(0).toUpperCase();
        const joinDate = u.dateJoined ? new Date(u.dateJoined).toLocaleDateString() : 'N/A';
        
        // --- STATUS LOGIC (7 DAYS INACTIVE) ---
        let status = 'INACTIVE';
        let statusClass = 'inactive';

        if (u.lastLogin) {
            const lastLoginDate = new Date(u.lastLogin);
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

            // If last login was AFTER (more recent than) 7 days ago
            if (lastLoginDate > sevenDaysAgo) {
                status = 'ACTIVE';
                statusClass = 'active';
            }
        }
        // Note: New users without 'lastLogin' default to INACTIVE until they log in.
        
        return `
            <div class="user-card">
                <div class="col-identity">
                    <div class="avatar-circle">${initial}</div>
                    <div class="user-text">
                        <h4>${displayName}</h4>
                        <span>${displayEmail}</span>
                    </div>
                </div>

                <div class="col-date">
                    ${joinDate}
                </div>

                <div class="col-status">
                    <span class="status-pill ${statusClass}">${status}</span>
                </div>

                <div class="col-actions">
                    <button class="icon-btn" onclick="viewUser(${trueIndex})">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="icon-btn btn-trash" onclick="deleteUser(${trueIndex})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function filterCustomers() {
    renderCustomers();
}

// --- MODAL LOGIC ---
function viewUser(index) {
    const user = allUsers[index];
    if(!user) return;

    // Fill Data
    const displayName = user.fullName || user.email.split('@')[0];
    
    // Recalculate status for modal
    let statusText = 'INACTIVE';
    let statusClass = 'inactive';
    if (user.lastLogin) {
        const lastLoginDate = new Date(user.lastLogin);
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        if (lastLoginDate > sevenDaysAgo) {
            statusText = 'ACTIVE';
            statusClass = 'active';
        }
    }

    document.getElementById('modalAvatar').textContent = displayName.charAt(0).toUpperCase();
    document.getElementById('modalName').textContent = displayName;
    document.getElementById('modalEmail').textContent = user.email;
    
    const badge = document.getElementById('modalStatus');
    badge.textContent = statusText;
    badge.className = `status-pill ${statusClass}`;

    document.getElementById('modalProvider').textContent = user.provider || 'Local';
    document.getElementById('modalJoined').textContent = user.dateJoined ? new Date(user.dateJoined).toDateString() : 'Unknown';
    document.getElementById('modalLastLogin').textContent = user.lastLogin ? new Date(user.lastLogin).toDateString() : 'Never';

    document.getElementById('userModal').style.display = 'flex';
}

function closeUserModal() {
    document.getElementById('userModal').style.display = 'none';
}

// --- SECURE DELETE LOGIC (Using Unified Core Popups) ---
function deleteUser(index) {
    showConfirm("Remove Customer", "Are you sure you want to delete this customer? Their account will be erased and they will not be able to log in.", () => {
        // Erase them from the database
        allUsers.splice(index, 1);
        localStorage.setItem('registeredUsers', JSON.stringify(allUsers));
        
        // Re-render the UI
        renderCustomers(); 
        
        // Confirm action
        showAlert("Deleted", "The customer's account has been successfully removed.");
    });
}

// Close the Profile view modal on outside click
window.onclick = function(event) {
    if (event.target.classList.contains('modal-overlay')) {
        event.target.style.display = 'none';
    }
}
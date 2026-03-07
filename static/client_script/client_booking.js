const AppState = {
    currentUser: null,
    currentReceiptData: null
};

const app = {
    init: function() {
        this.checkAuth();
        this.renderBookingSummary();
        this.updateProfileAvatar();
    },

    checkAuth: function() {
        const storedUser = sessionStorage.getItem('currentUser');
        if (!storedUser || storedUser === 'null') {
            window.location.href = 'login.html';
            return;
        }
        try {
            AppState.currentUser = JSON.parse(storedUser);
            if (!AppState.currentUser || !AppState.currentUser.email) throw new Error('invalid');
            
            const navAvatar = document.getElementById('navAvatar');
            if (AppState.currentUser.profileImage) {
                navAvatar.style.backgroundImage = `url(${AppState.currentUser.profileImage})`;
                navAvatar.style.backgroundSize = 'cover';
                navAvatar.innerText = '';
            } else {
                const initial = (AppState.currentUser.fullName || "U").charAt(0).toUpperCase();
                navAvatar.innerText = initial;
            }
        } catch (e) {
            window.location.href = 'login.html';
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

    // ----- BOOKING SUMMARY -----
    renderBookingSummary: function() {
        const tbody = document.getElementById('bookingTableBody');
        const countSpan = document.getElementById('bookingCount');
        const tableContainer = document.querySelector('.table-container');
        
        tbody.innerHTML = '';
        
        const all = JSON.parse(localStorage.getItem('allBookings')) || [];
        const user = all.filter(b => b.clientEmail === AppState.currentUser?.email);
        
        countSpan.innerText = `${user.length} appointment(s)`;
        
        // Increased threshold for scrolling and set a larger max-height
        if (user.length > 20) {
            tableContainer.style.maxHeight = '750px';
            tableContainer.style.overflowY = 'auto';
            tableContainer.classList.add('has-scroll');
        } else {
            tableContainer.style.maxHeight = 'none';
            tableContainer.style.overflowY = 'visible';
            tableContainer.classList.remove('has-scroll');
        }
        
        if (user.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:40px;color:var(--text-grey);font-style:italic;">No appointments booked yet.</td></tr>';
            tableContainer.style.maxHeight = 'none';
            return;
        }
        
        user.sort((a, b) => {
            const aCreated = a.createdAt ? new Date(a.createdAt) : new Date(0);
            const bCreated = b.createdAt ? new Date(b.createdAt) : new Date(0);
            
            if (a.createdAt && b.createdAt) {
                return bCreated - aCreated;
            }
            
            const aId = typeof a.id === 'number' ? a.id : parseInt(a.id) || 0;
            const bId = typeof b.id === 'number' ? b.id : parseInt(b.id) || 0;
            
            return bId - aId;
        });
        
        user.forEach(b => {
            const d = new Date(b.date);
            const fDate = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
            
            let statusClass = 'status-pending', statusText = 'Pending';
            if (b.status === 'Confirmed') { 
                statusClass = 'status-confirmed'; 
                statusText = 'Confirmed'; 
            } else if (b.status === 'Completed') { 
                statusClass = 'status-completed'; 
                statusText = 'Completed'; 
            } else if (b.status === 'Cancelled') { 
                statusClass = 'status-cancelled'; 
                statusText = 'Cancelled'; 
            }

            let actions = `<button class="btn-action btn-view" onclick="app.viewBookingDetails('${b.id}')"><i class="fa-solid fa-eye"></i> View</button>`;
            
            if (b.status !== 'Completed' && b.status !== 'Cancelled') {
                actions += `<button class="btn-action btn-cancel-table" onclick="app.cancelBookingFromTable('${b.id}')"><i class="fa-solid fa-xmark"></i> Cancel</button>`;
            }
            
            if (b.paymentStatus === 'Paid' || b.status === 'Confirmed' || b.status === 'Completed') {
                actions += `<button class="btn-action btn-receipt" onclick="app.downloadReceipt('${b.id}')"><i class="fa-solid fa-receipt"></i> Receipt</button>`;
            }

            const amount = b.amount || b.price || 150;
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><div style="font-weight:500;">${fDate}</div><small style="color:var(--text-grey);">#${b.id}</small></td>
                <td>${b.time}</td>
                <td>${b.service}</td>
                <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                <td>₱${amount}</td>
                <td><div class="action-buttons">${actions}</div></td>
            `;
            
            tbody.appendChild(row);
        });
    },

    viewBookingDetails: function(id) {
        const all = JSON.parse(localStorage.getItem('allBookings')) || [];
        const b = all.find(x => x.id == id);
        if (!b) {
            this.showAlert("Error", "Booking not found.");
            return;
        }
        
        const d = new Date(b.date);
        const fDate = d.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        
        const hasNotes = b.notes && b.notes.trim() !== "";
        
        let statusClass = 'status-pending';
        if (b.status === 'Confirmed') statusClass = 'status-confirmed';
        else if (b.status === 'Completed') statusClass = 'status-completed';
        else if (b.status === 'Cancelled') statusClass = 'status-cancelled';
        
        const modalContent = `
            <div class="booking-details-modal">
                <h3 style="color: var(--deep-navy); margin-bottom: 20px; text-align: center; font-weight: bold;">Booking Details</h3>
                
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 25px;">
                    <div class="detail-item">
                        <label>Booking ID</label>
                        <div class="detail-value">#${b.id}</div>
                    </div>
                    <div class="detail-item">
                        <label>Status</label>
                        <div class="detail-value">
                            <span class="status-badge ${statusClass}">${b.status || 'Pending'}</span>
                        </div>
                    </div>
                </div>
                
                <div class="detail-section">
                    <h4 style="color: var(--deep-navy); margin-bottom: 15px; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">
                        <i class="fa-solid fa-calendar-check" style="margin-right: 8px;"></i> Appointment Information
                    </h4>
                    
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px;">
                        <div class="detail-item">
                            <label>Date</label>
                            <div class="detail-value">${fDate}</div>
                        </div>
                        <div class="detail-item">
                            <label>Time</label>
                            <div class="detail-value">${b.time}</div>
                        </div>
                        <div class="detail-item">
                            <label>Service</label>
                            <div class="detail-value">${b.service}</div>
                        </div>
                        <div class="detail-item">
                            <label>Amount</label>
                            <div class="detail-value">₱${b.amount || '150'}.00</div>
                        </div>
                    </div>
                    
                    <div style="margin-top: 20px;">
                        <h4 style="color: var(--deep-navy); margin-bottom: 15px; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">
                            <i class="fa-solid fa-user" style="margin-right: 8px;"></i> Client Information
                        </h4>
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                            <div class="detail-item">
                                <label>Name</label>
                                <div class="detail-value">${b.clientName || 'N/A'}</div>
                            </div>
                            <div class="detail-item">
                                <label>Phone</label>
                                <div class="detail-value">${b.clientPhone || 'N/A'}</div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="notes-section" ${!hasNotes ? 'style="display: none;"' : ''}>
                        <div class="detail-item">
                            <label style="color: var(--accent-blue);">
                                <i class="fa-solid fa-message" style="margin-right: 5px;"></i> Message / Notes
                            </label>
                            <div class="notes-content">
                                ${b.notes || 'No additional notes provided.'}
                            </div>
                        </div>
                    </div>
                </div>
                
                ${b.referenceImage ? `
                    <div class="detail-section">
                        <h4 style="color: var(--deep-navy); margin-bottom: 15px; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">
                            <i class="fa-solid fa-image" style="margin-right: 8px;"></i> Design Reference
                        </h4>
                        <div style="text-align: center;">
                            <img src="${b.referenceImage}" alt="Design Reference" 
                                 style="max-width: 250px; max-height: 250px; border-radius: 15px; border: 3px solid white; box-shadow: var(--shadow-soft);">
                        </div>
                    </div>
                ` : ''}
            </div>
        `;
        
        const modal = document.createElement('div');
        modal.className = 'popup-overlay';
        modal.style.display = 'flex';
        modal.style.zIndex = '5000';
        modal.innerHTML = `
            <div class="popup-box" style="max-width: 600px; max-height: 720px; overflow-y: auto; padding: 30px;">
                ${modalContent}
                <div class="popup-actions" style="margin-top: 25px; border-top: 1px solid rgba(10, 12, 107, 0.1); padding-top: 20px;">
                    <button class="btn-popup btn-confirm" onclick="this.closest('.popup-overlay').remove()">
                        Close
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                modal.remove();
            }
        });
    },

    cancelBookingFromTable: function(id) {
        this.showConfirm("Cancel Appointment", "Are you sure you want to cancel this appointment? This action cannot be undone.", () => {
            const all = JSON.parse(localStorage.getItem('allBookings')) || [];
            
            const bookingIndex = all.findIndex(x => x.id == id);
            if (bookingIndex !== -1) {
                all[bookingIndex].status = 'Cancelled';
                localStorage.setItem('allBookings', JSON.stringify(all));
            }
            
            const userApptKey = `appt_${AppState.currentUser.email}`;
            const userAppt = JSON.parse(localStorage.getItem(userApptKey));
            if (userAppt && userAppt.id == id) {
                localStorage.removeItem(userApptKey);
            }
            
            this.renderBookingSummary();
            this.showAlert("Cancelled", "Your appointment has been cancelled successfully.");
        });
    },

    downloadReceipt: function(id) {
        const all = JSON.parse(localStorage.getItem('allBookings')) || [];
        const b = all.find(x => x.id == id);
        if (b) {
            this.showReceipt(b);
        } else {
            this.showAlert("Error", "Receipt not found.");
        }
    },

    showReceipt: function(booking) {
        this.closeAllModals();
        
        console.log("Showing receipt for booking:", booking);
        
        if (!booking) {
            console.error("No booking data available for receipt");
            this.showAlert("Error", "No receipt data available.");
            return;
        }
        
        let formattedDate = '';
        if (booking.date) {
            const bookingDate = new Date(booking.date);
            formattedDate = bookingDate.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        } else {
            formattedDate = new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        }
        
        let amount = booking.amount || booking.price || 150;
        
        if (typeof amount === 'string') {
            amount = parseFloat(amount) || 150;
        }
        
        const formattedAmount = `₱${amount.toFixed(2)}`;
        
        const recIdSpan = document.getElementById('recId');
        const recDateSpan = document.getElementById('recDate');
        const recTimeSpan = document.getElementById('recTime');
        const recNameSpan = document.getElementById('recName');
        const recServiceSpan = document.getElementById('recService');
        const recTotalSpan = document.getElementById('recTotal');
        
        if (recIdSpan) recIdSpan.innerText = "#" + (booking.id || Date.now());
        if (recDateSpan) recDateSpan.innerText = formattedDate;
        if (recTimeSpan) recTimeSpan.innerText = booking.time || 'N/A';
        if (recNameSpan) recNameSpan.innerText = booking.clientName || AppState.currentUser?.fullName || 'Customer';
        if (recServiceSpan) recServiceSpan.innerText = booking.service || 'Nail Service';
        if (recTotalSpan) recTotalSpan.innerText = formattedAmount;
        
        AppState.currentReceiptData = {
            booking: booking,
            formattedDate: formattedDate,
            amount: formattedAmount
        };
        
        document.getElementById('receiptModal').style.display = 'flex';
    },

    closeReceipt: function() {
        document.getElementById('receiptModal').style.display = 'none';
        AppState.currentReceiptData = null;
    },

    // ----- UTILITY -----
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
        this.showConfirm("Log Out", "Are you sure?", () => { 
            sessionStorage.clear(); 
            window.location.href = "../../templates/auth/login.html"; 
        });
    }
};

document.addEventListener('DOMContentLoaded', () => app.init());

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

    // --- HELPER: Load html2canvas for Screenshots ---
    loadHtml2Canvas: function() {
        return new Promise((resolve, reject) => {
            if (window.html2canvas) {
                resolve(window.html2canvas);
                return;
            }
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
            script.onload = () => resolve(window.html2canvas);
            script.onerror = reject;
            document.head.appendChild(script);
        });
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
            if (a.createdAt && b.createdAt) return bCreated - aCreated;
            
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
            } else if (b.status === 'Reschedule Pending') {
                statusClass = 'status-pending'; 
                statusText = 'Reschedule Pending'; 
            }

            let actions = `<button class="btn-action btn-view" onclick="app.viewBookingDetails('${b.id}')"><i class="fa-solid fa-eye"></i> View</button>`;
            
            // Only show Cancel if not completed/cancelled
            if (b.status !== 'Completed' && b.status !== 'Cancelled') {
                actions += `<button class="btn-action btn-cancel-table" onclick="app.cancelBookingFromTable('${b.id}')"><i class="fa-solid fa-xmark"></i> Cancel</button>`;
            }
            
            // Show Receipt for Paid, DP Paid, Confirmed, Completed OR Cancelled
            if (b.paymentStatus === 'Paid' || b.paymentStatus === 'DP Paid' || b.status === 'Confirmed' || b.status === 'Completed' || b.status === 'Cancelled') {
                actions += `<button class="btn-action btn-receipt" onclick="app.downloadReceipt('${b.id}')"><i class="fa-solid fa-receipt"></i> Receipt</button>`;
            }

            // Sync total amount display with how it's saved in payment logic
            const amount = parseFloat(b.price || b.amount || 0).toFixed(2);
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><div style="font-weight:500;">${fDate}</div><small style="color:var(--text-grey);">#${b.referenceNumber || b.id}</small></td>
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
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
        });
        
        let statusClass = 'status-pending';
        if (b.status === 'Confirmed') statusClass = 'status-confirmed';
        else if (b.status === 'Completed') statusClass = 'status-completed';
        else if (b.status === 'Cancelled') statusClass = 'status-cancelled';
        
        // Match payment values stored during checkout
        const totalCost = parseFloat(b.price || 0).toFixed(2);
        const amountPaid = parseFloat(b.amountPaid || 0).toFixed(2);
        const balance = parseFloat(b.balance || 0).toFixed(2);

        const modalContent = `
            <div class="booking-details-modal">
                <h3 style="color: var(--deep-navy); margin-bottom: 20px; text-align: center; font-weight: bold;">Booking Details</h3>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 25px;">
                    <div class="detail-item"><label>Reference Number</label><div class="detail-value">#${b.referenceNumber || b.id}</div></div>
                    <div class="detail-item"><label>Status</label><div class="detail-value"><span class="status-badge ${statusClass}">${b.status || 'Pending'}</span></div></div>
                </div>
                <div class="detail-section">
                    <h4 style="color: var(--deep-navy); margin-bottom: 15px; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;"><i class="fa-solid fa-calendar-check" style="margin-right: 8px;"></i> Appointment Information</h4>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px;">
                        <div class="detail-item"><label>Date</label><div class="detail-value">${fDate}</div></div>
                        <div class="detail-item"><label>Time</label><div class="detail-value">${b.time}</div></div>
                        <div class="detail-item"><label>Service</label><div class="detail-value">${b.service}</div></div>
                        <div class="detail-item"><label>Total Price</label><div class="detail-value">₱${totalCost}</div></div>
                        <div class="detail-item"><label>Amount Paid Online</label><div class="detail-value" style="color:var(--success-green);">₱${amountPaid}</div></div>
                        <div class="detail-item"><label>Balance (Due at Salon)</label><div class="detail-value" style="color:var(--error-red);">₱${balance}</div></div>
                    </div>
                </div>
                ${b.referenceImage ? `<div class="detail-section"><h4 style="color: var(--deep-navy); margin-bottom: 15px;"><i class="fa-solid fa-image"></i> Design Reference</h4><div style="text-align: center;"><img src="${b.referenceImage}" style="max-width: 250px; border-radius: 15px;"></div></div>` : ''}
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
                    <button class="btn-popup btn-confirm" onclick="this.closest('.popup-overlay').remove()">Close</button>
                </div>
            </div>`;
        
        document.body.appendChild(modal);
        modal.addEventListener('click', function(e) { if (e.target === modal) modal.remove(); });
    },

    cancelBookingFromTable: function(id) {
        this.showConfirm("Cancel Appointment", "Are you sure you want to cancel this appointment? This action cannot be undone and Downpayments are non-refundable.", () => {
            const all = JSON.parse(localStorage.getItem('allBookings')) || [];
            const bookingIndex = all.findIndex(x => x.id == id);
            
            if (bookingIndex !== -1) {
                const booking = all[bookingIndex];
                
                // Update Status
                booking.status = 'Cancelled';
                booking.cancelledAt = new Date().toISOString();
                localStorage.setItem('allBookings', JSON.stringify(all));

                // Generate Receipt for Record
                let adminReceipts = JSON.parse(localStorage.getItem('adminReceipts')) || [];
                const cancellationReceipt = {
                    referenceNumber: booking.referenceNumber || ('REF-' + booking.id),
                    timestamp: new Date().toISOString(),
                    clientName: booking.clientName,
                    service: booking.service,
                    method: booking.paymentMethod || 'N/A',
                    amount: 0, 
                    type: 'Cancellation',
                    status: 'Cancelled',
                    notes: 'Cancelled via History Page.'
                };
                adminReceipts.push(cancellationReceipt);
                localStorage.setItem('adminReceipts', JSON.stringify(adminReceipts));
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
        
        if (!booking) {
            this.showAlert("Error", "No receipt data available.");
            return;
        }
        
        let formattedDate = booking.date ? new Date(booking.date).toLocaleDateString() : new Date().toLocaleDateString();
        
        // Sync variables to match checkout structure
        const amountPaid = parseFloat(booking.amountPaid || 0).toFixed(2);
        const balance = parseFloat(booking.balance || 0).toFixed(2);
        const totalCost = parseFloat(booking.price || 0).toFixed(2);
        const method = booking.paymentMethod || 'GCash';
        
        const recIdSpan = document.getElementById('recId');
        const recDateSpan = document.getElementById('recDate');
        const recTimeSpan = document.getElementById('recTime');
        const recNameSpan = document.getElementById('recName');
        const recServiceSpan = document.getElementById('recService');
        const recTotalSpan = document.getElementById('recTotal'); // Reusing ID but changing context slightly
        
        if (recIdSpan) recIdSpan.innerText = booking.referenceNumber || ("#" + booking.id);
        if (recDateSpan) recDateSpan.innerText = formattedDate;
        if (recTimeSpan) recTimeSpan.innerText = booking.time || 'N/A';
        if (recNameSpan) recNameSpan.innerText = booking.clientName || 'Customer';
        
        if (recServiceSpan) {
            recServiceSpan.innerText = booking.service || 'Nail Service';
            if (booking.status === 'Cancelled') {
                 recServiceSpan.innerHTML += ' <span style="color:red; font-weight:bold; font-size:12px;">(CANCELLED)</span>';
            }
        }
        
        // Transform the total span into a detailed breakdown block if needed, or inject a new element
        if (recTotalSpan) {
            // If there's a balance, show breakdown in the receipt
            if(parseFloat(balance) > 0) {
                 recTotalSpan.innerHTML = `
                    <div style="text-align: right; font-size: 14px; font-weight: normal; margin-bottom: 5px;">Total Price: ₱${totalCost}</div>
                    <div style="text-align: right; font-size: 14px; font-weight: normal; margin-bottom: 5px;">Method: ${method}</div>
                    <div style="text-align: right; font-size: 16px; font-weight: bold; color: var(--deep-navy);">Paid Online: ₱${amountPaid}</div>
                    <div style="text-align: right; font-size: 14px; font-weight: bold; color: var(--error-red); margin-top: 5px;">Balance: ₱${balance}</div>
                 `;
            } else {
                 recTotalSpan.innerHTML = `
                    <div style="text-align: right; font-size: 14px; font-weight: normal; margin-bottom: 5px;">Method: ${method}</div>
                    <div style="text-align: right; font-size: 16px; font-weight: bold; color: var(--success-green);">Paid in Full: ₱${amountPaid}</div>
                 `;
            }
        }
        
        AppState.currentReceiptData = { booking: booking, formattedDate: formattedDate, amount: amountPaid };

        // --- DYNAMICALLY MANAGE MODAL BUTTONS ---
        const modalBox = document.querySelector('#receiptModal .popup-box');
        
        // Remove existing buttons to prevent duplicates
        const existingBtns = modalBox.querySelectorAll('button');
        existingBtns.forEach(b => b.remove());

        // Create Container for buttons
        let btnContainer = modalBox.querySelector('.receipt-actions');
        if(!btnContainer) {
            btnContainer = document.createElement('div');
            btnContainer.className = 'receipt-actions';
            btnContainer.style.marginTop = '20px';
            btnContainer.style.display = 'flex';
            btnContainer.style.gap = '10px';
            btnContainer.style.justifyContent = 'center';
            modalBox.appendChild(btnContainer);
        }
        btnContainer.innerHTML = ''; // Clear container

        // Close Button
        const closeBtn = document.createElement('button');
        closeBtn.className = 'btn-popup btn-cancel-popup';
        closeBtn.innerText = 'Close';
        closeBtn.onclick = () => this.closeReceipt();
        btnContainer.appendChild(closeBtn);

        // Download Button
        const downloadBtn = document.createElement('button');
        downloadBtn.className = 'btn-popup btn-confirm';
        downloadBtn.innerHTML = '<i class="fa-solid fa-download"></i> Save';
        downloadBtn.onclick = () => this.processReceiptDownload();
        btnContainer.appendChild(downloadBtn);
        
        document.getElementById('receiptModal').style.display = 'flex';
    },

    // --- FUNCTIONAL DOWNLOAD LOGIC ---
    processReceiptDownload: function() {
        const modalBox = document.querySelector('#receiptModal .popup-box');
        const btnContainer = modalBox.querySelector('.receipt-actions');
        
        // Hide buttons for screenshot
        if(btnContainer) btnContainer.style.display = 'none';

        // Load Library -> Capture -> Save -> Restore Buttons
        this.loadHtml2Canvas().then(html2canvas => {
            html2canvas(modalBox, {
                backgroundColor: '#ffffff',
                scale: 2 // Higher quality
            }).then(canvas => {
                const link = document.createElement('a');
                link.download = `Receipt_${AppState.currentReceiptData?.booking?.referenceNumber || 'Ref'}.png`;
                link.href = canvas.toDataURL('image/png');
                link.click();
                
                // Restore buttons
                if(btnContainer) btnContainer.style.display = 'flex';
            }).catch(err => {
                console.error("Receipt download failed:", err);
                this.showAlert("Error", "Failed to generate receipt image.");
                if(btnContainer) btnContainer.style.display = 'flex';
            });
        }).catch(() => {
            this.showAlert("Error", "Download library failed to load.");
            if(btnContainer) btnContainer.style.display = 'flex';
        });
    },

    closeReceipt: function() {
        document.getElementById('receiptModal').style.display = 'none';
        AppState.currentReceiptData = null;
    },

    showAlert: function(title, msg) {
        document.getElementById('alertTitle').innerText = title;
        document.getElementById('alertMessage').innerText = msg;
        document.getElementById('alertPopup').style.display = 'flex';
    },

    closeAlert: function() { document.getElementById('alertPopup').style.display = 'none'; },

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

    closeConfirm: function() { document.getElementById('confirmPopup').style.display = 'none'; },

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
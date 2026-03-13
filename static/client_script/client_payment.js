// Load QR code library dynamically
function loadQRCodeLibrary() {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/qrcode/build/qrcode.min.js';
        script.onload = () => resolve(window.QRCode);
        script.onerror = reject;
        document.head.appendChild(script);
    });
}

// Payment state management
const paymentState = {
    referenceNumber: 'BLM' + Date.now().toString().slice(-6) + Math.floor(Math.random() * 100),
    paymentIntentId: 'pi_' + Math.random().toString(36).substring(7),
    isPaid: false,
    expiryTimer: null,
    selectedMethod: 'GCash' // Default method
};

// Initialize the page
window.onload = async function() {
    loadBookingData();
    setupPaymentMethodListeners();
    // Small delay to ensure DOM is ready for QR generation
    setTimeout(() => generateSecureQRCode(), 500);
};

// --- NEW: POPUP ALERT LOGIC ---
function showPopupAlert(title, message, callback) {
    let popup = document.getElementById('paymentAlertPopup');
    
    // Create the popup if it doesn't exist in the HTML
    if (!popup) {
        popup = document.createElement('div');
        popup.id = 'paymentAlertPopup';
        popup.style.display = 'none';
        popup.style.position = 'fixed';
        popup.style.top = '0';
        popup.style.left = '0';
        popup.style.width = '100%';
        popup.style.height = '100%';
        popup.style.backgroundColor = 'rgba(10, 12, 107, 0.4)';
        popup.style.zIndex = '9999';
        popup.style.justifyContent = 'center';
        popup.style.alignItems = 'center';
        popup.style.backdropFilter = 'blur(2px)';
        
        popup.innerHTML = `
            <div style="background: white; padding: 30px; width: 90%; max-width: 400px; border-radius: 12px; box-shadow: 0 20px 60px rgba(0,0,0,0.2); text-align: center;">
                <h3 id="paymentAlertTitle" style="color: #0a0c6b; font-size: 18px; margin-top: 0; margin-bottom: 15px; font-weight: bold;">Notification</h3>
                <p id="paymentAlertMessage" style="color: #666; font-size: 14px; margin-bottom: 25px; line-height: 1.5;">Message</p>
                <div style="display: flex; justify-content: center;">
                    <button id="paymentAlertBtn" style="background: var(--deep-navy, #1a237e); color: white; border: none; padding: 10px 25px; border-radius: 8px; font-weight: 600; cursor: pointer; transition: 0.2s;">OK</button>
                </div>
            </div>
        `;
        document.body.appendChild(popup);
    }
    
    document.getElementById('paymentAlertTitle').innerText = title;
    document.getElementById('paymentAlertMessage').innerText = message;
    
    const btn = document.getElementById('paymentAlertBtn');
    // Remove old listeners by cloning
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);
    
    newBtn.addEventListener('click', () => {
        closePopupAlert();
        if (callback) callback();
    });
    
    popup.style.display = 'flex';
}

function closePopupAlert() {
    const popup = document.getElementById('paymentAlertPopup');
    if (popup) popup.style.display = 'none';
}
// ------------------------------

// Load data from Session Storage
function loadBookingData() {
    let user = {};
    let booking = {};
    
    try {
        user = JSON.parse(sessionStorage.getItem('currentUser')) || {};
        booking = JSON.parse(sessionStorage.getItem('tempBooking')) || {};
    } catch (e) {
        console.error("Error loading session data", e);
    }
    
    // 1. Get Amounts
    // booking.amount = The calculated "Pay Now" amount (Downpayment OR Full Price) passed from dashboard_booking.js
    // booking.price = The original full price of the service
    const amountToPay = parseFloat(booking.amount || 0); 
    const totalPrice = parseFloat(booking.price || 0);
    const serviceName = booking.service || 'Nail Service';

    // 2. Populate Client Info
    const fullName = user.fullName || booking.clientName || 'Guest Client';
    const clientNameEls = document.querySelectorAll('#clientFullName, .client-name-display');
    clientNameEls.forEach(el => el.textContent = fullName);
    
    const clientPhoneEls = document.querySelectorAll('#clientPhone, .client-phone-display');
    clientPhoneEls.forEach(el => el.textContent = user.phone || booking.clientPhone || 'N/A');
    
    const clientEmailEls = document.querySelectorAll('#clientEmail, .client-email-display');
    clientEmailEls.forEach(el => el.textContent = user.email || booking.clientEmail || 'N/A');
    
    // 3. Populate Payment Details
    document.getElementById('receiptService').textContent = serviceName;
    document.getElementById('receiptDate').textContent = booking.date || new Date().toDateString();
    document.getElementById('receiptTime').textContent = booking.time || '--:--';
    
    // 4. Handle Downpayment Display Logic
    const isDownpayment = amountToPay < totalPrice;
    const formattedPay = `₱${amountToPay.toFixed(2)}`;
    const formattedTotal = `₱${totalPrice.toFixed(2)}`;
    const balance = totalPrice - amountToPay;
    const formattedBalance = `₱${balance.toFixed(2)}`;
    
    // Update the main "Total Amount" display to show what they need to pay NOW
    document.getElementById('totalAmount').textContent = formattedPay; 
    
    // Update specific payment method containers if they exist
    const gcashTotal = document.getElementById('gcashTotal');
    if(gcashTotal) gcashTotal.textContent = formattedPay;
    
    const maribankTotal = document.getElementById('maribankTotal');
    if(maribankTotal) maribankTotal.textContent = formattedPay;
    
    // Setup Receipt Breakdown
    const breakdownContainer = document.getElementById('receiptBreakdown');
    if(breakdownContainer) {
        if(isDownpayment) {
            breakdownContainer.innerHTML = `
                <div class="receipt-row"><span>Service Price:</span> <span>${formattedTotal}</span></div>
                <div class="receipt-row"><span>Amount Paying Now (DP):</span> <span style="font-weight:bold; color:var(--deep-navy);">${formattedPay}</span></div>
                <div class="receipt-row balance-row"><span>Balance Remaining:</span> <span style="color:#d32f2f; font-weight:bold;">${formattedBalance}</span></div>
            `;
            document.getElementById('receiptService').innerHTML = `${serviceName} <span style="font-size:11px; color:#d32f2f;">(Downpayment)</span>`;
        } else {
            breakdownContainer.innerHTML = `
                <div class="receipt-row"><span>Service Price:</span> <span>${formattedTotal}</span></div>
                <div class="receipt-row"><span>Amount Paying Now (Full):</span> <span style="font-weight:bold; color:var(--deep-navy);">${formattedPay}</span></div>
                <div class="receipt-row balance-row"><span>Balance Remaining:</span> <span style="color:#2E7D32; font-weight:bold;">₱0.00</span></div>
            `;
        }
    }

    // Update Reference Status
    const refEls = document.querySelectorAll('#referenceStatus, .ref-status-display');
    refEls.forEach(el => el.innerHTML = `Ref No: <strong>${paymentState.referenceNumber}</strong>`);
}

// Setup Payment Method Selection
function setupPaymentMethodListeners() {
    const methodBtns = document.querySelectorAll('.payment-method-btn');
    if(methodBtns.length === 0) return;

    methodBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            // Remove active class from all
            methodBtns.forEach(b => b.classList.remove('active'));
            // Add to clicked
            this.classList.add('active');
            
            // Get selected method
            const method = this.getAttribute('data-method');
            paymentState.selectedMethod = method;
            
            // Hide all payment containers
            document.querySelectorAll('.payment-container-target').forEach(c => {
                c.style.display = 'none';
            });
            
            // Show selected container
            const targetContainer = document.getElementById(`${method.toLowerCase()}Container`);
            if(targetContainer) {
                targetContainer.style.display = 'block';
                // Regenerate QR if needed based on method
                generateSecureQRCode(method);
            }
        });
    });
}

// Generate a secure QR code based on the Amount Due and Method
async function generateSecureQRCode(method = paymentState.selectedMethod) {
    try {
        const qrContainerId = method === 'GCash' ? 'dynamicQRGcash' : 'dynamicQRMaribank';
        const loadingId = method === 'GCash' ? 'qrLoadingGcash' : 'qrLoadingMaribank';
        
        // Fallback to original IDs if specific ones don't exist
        const qrEl = document.getElementById(qrContainerId) || document.getElementById('dynamicQR');
        const loadEl = document.getElementById(loadingId) || document.getElementById('qrLoading');
        
        if(!qrEl) return; // Exit if no QR element found for this method
        
        if(loadEl) loadEl.style.display = 'block';
        qrEl.style.display = 'none';
        
        await loadQRCodeLibrary();
        
        const booking = JSON.parse(sessionStorage.getItem('tempBooking')) || {};
        const amountDue = booking.amount || 0; 
        
        // QR Data String varies by method
        let qrData = '';
        if(method === 'GCash') {
            qrData = `GCASH|${paymentState.referenceNumber}|${amountDue}|BLEUM_NAILS`;
        } else if (method === 'MariBank') {
            qrData = `MARIBANK|${paymentState.referenceNumber}|${amountDue}|BLEUM_NAILS_MB`;
        } else {
            qrData = `PAY|${paymentState.referenceNumber}|${amountDue}`;
        }
        
        const QRCode = window.QRCode;
        
        // Slightly different colors for different methods
        const darkColor = method === 'GCash' ? '#007DFE' : '#FF6B00'; // MariBank Orange
        
        const qrImage = await QRCode.toDataURL(qrData, {
            width: 200,
            margin: 2,
            color: { dark: darkColor, light: '#FFFFFF' }
        });
        
        qrEl.src = qrImage;
        qrEl.style.display = 'block';
        
        if(loadEl) loadEl.style.display = 'none';
        
        // Only start timer if it hasn't been started
        if(!paymentState.expiryTimer) {
            updateExpiryTimer();
        }
        
    } catch (error) {
        console.error('Failed to generate QR:', error);
    }
}

// Update expiry timer (3 minutes as requested)
function updateExpiryTimer() {
    // 3 minutes = 180,000 milliseconds
    const expiryTime = Date.now() + 180000; 
    
    paymentState.expiryTimer = setInterval(() => {
        const now = Date.now();
        const timeLeft = Math.max(0, Math.floor((expiryTime - now) / 1000));
        
        // Update all timer elements on the page
        const timerEls = document.querySelectorAll('.qr-expiry-timer, #qrExpiry');
        
        if (timeLeft <= 0) {
            clearInterval(paymentState.expiryTimer);
            timerEls.forEach(el => {
                el.innerHTML = '<span style="color:red; font-weight:bold;"><i class="fa-solid fa-circle-exclamation"></i> Session Expired. Please try booking again.</span>';
            });
            
            // Disable payment buttons
            const payBtns = document.querySelectorAll('button[onclick="simulateSuccessfulPayment()"]');
            payBtns.forEach(btn => {
                btn.disabled = true;
                btn.style.opacity = '0.5';
                btn.innerHTML = 'Session Expired';
            });
            
            // --- UPDATED: Replaced alert() with Custom Popup ---
            setTimeout(() => {
                showPopupAlert(
                    "Session Expired", 
                    "Your payment session has expired. You will be redirected back to the dashboard.",
                    () => {
                        window.location.replace('client_dashboard.html');
                    }
                );
            }, 1000);
            
            return;
        }
        
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        const timeString = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        
        timerEls.forEach(el => {
            el.innerHTML = `⏱️ Valid for <span style="font-weight:bold; color:#d32f2f;">${timeString}</span> • Ref: ${paymentState.referenceNumber}`;
        });
    }, 1000);
}

// Simulate Payment Process
function simulateSuccessfulPayment() {
    if (paymentState.isPaid) return;
    
    // Find the specific button that was clicked or just the visible one
    const activeContainer = document.querySelector('.payment-container-target[style*="display: block"]') || document;
    const btn = activeContainer.querySelector('button[onclick="simulateSuccessfulPayment()"]') || document.querySelector('button[onclick="simulateSuccessfulPayment()"]');
    
    if(btn) {
        const originalText = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing...';
        btn.disabled = true;
    }
    
    setTimeout(() => {
        paymentState.isPaid = true;
        clearInterval(paymentState.expiryTimer);
        
        // Update status UI if exists
        const statusEls = document.querySelectorAll('.payment-status');
        statusEls.forEach(el => el.className = 'payment-status status-success');
        
        const msgEls = document.querySelectorAll('.status-message');
        msgEls.forEach(el => el.innerHTML = 'Payment received! Verifying...');
        
        setTimeout(handleSuccessfulPayment, 1500);
    }, 1500);
}

// CORE FUNCTION: Save Booking & Generate Receipt
function handleSuccessfulPayment() {
    let booking = {};
    let user = {};
    
    try {
        booking = JSON.parse(sessionStorage.getItem('tempBooking')) || {};
        user = JSON.parse(sessionStorage.getItem('currentUser')) || {};
    } catch (e) { console.error(e); }
    
    // CRITICAL VALUES
    const amountPaid = parseFloat(booking.amount || 0); // This is the DP or Full Amount paid just now
    const totalServicePrice = parseFloat(booking.price || 0); // The full service price
    
    // Calculate Balance
    const balance = totalServicePrice - amountPaid;
    let paymentStatus = 'Paid';
    if (balance > 0) {
        paymentStatus = 'DP Paid'; // Explicitly mark as Downpayment Paid
    }

    const clientName = user.fullName || booking.clientName || 'Guest';
    const methodUsed = paymentState.selectedMethod || 'GCash';

    // 1. Create Final Booking Object
    const finalBooking = {
        ...booking,
        id: Date.now(),
        referenceNumber: paymentState.referenceNumber,
        status: 'Confirmed',
        paymentStatus: paymentStatus, // 'Paid' or 'DP Paid'
        amountPaid: amountPaid,       // How much they paid online
        balance: balance,             // How much remains to be paid at the salon
        price: totalServicePrice,     // Total cost
        clientName: clientName,
        paymentMethod: methodUsed,
        paidAt: new Date().toISOString()
    };
    
    // 2. Create Receipt Record (For Admin)
    const transactionRecord = {
        referenceNumber: paymentState.referenceNumber,
        timestamp: new Date().toISOString(),
        clientName: clientName,
        service: booking.service,
        method: methodUsed,
        amount: amountPaid, // Record only what was effectively paid
        type: balance > 0 ? 'Downpayment' : 'Full Payment',
        status: 'Success'
    };

    // 3. Save to Storage
    try {
        // Save Booking
        let allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
        allBookings.push(finalBooking);
        localStorage.setItem('allBookings', JSON.stringify(allBookings));
        
        // Save Receipt
        let adminReceipts = JSON.parse(localStorage.getItem('adminReceipts')) || [];
        adminReceipts.push(transactionRecord);
        localStorage.setItem('adminReceipts', JSON.stringify(adminReceipts));
        
        // Update Session for Dashboard
        sessionStorage.setItem('tempBooking', JSON.stringify(finalBooking));
        
    } catch (e) {
        console.error("Storage failed", e);
    }
    
    // 4. Populate Success Receipt UI
    const successMethodEl = document.getElementById('successMethod');
    if(successMethodEl) successMethodEl.textContent = methodUsed;
    
    const successRefEl = document.getElementById('successRef');
    if(successRefEl) successRefEl.textContent = paymentState.referenceNumber;
    
    const successAmountEl = document.getElementById('successAmountPaid');
    if(successAmountEl) successAmountEl.textContent = `₱${amountPaid.toFixed(2)}`;
    
    const successBalanceEl = document.getElementById('successBalance');
    if(successBalanceEl) {
        if(balance > 0) {
            successBalanceEl.innerHTML = `<span style="color:#d32f2f; font-weight:bold;">₱${balance.toFixed(2)}</span> (Due at salon)`;
        } else {
            successBalanceEl.innerHTML = `<span style="color:#2E7D32; font-weight:bold;">Fully Paid</span>`;
        }
    }
    
    // 5. Update UI Visibility to Success State
    const successScreen = document.getElementById('paymentSuccess');
    if(successScreen) successScreen.style.display = 'block';
    
    // Hide payment selection and containers
    const methodSelector = document.querySelector('.payment-method-selector');
    if(methodSelector) methodSelector.style.display = 'none';
    
    const paymentContainers = document.querySelectorAll('.payment-container-target, .payment-content');
    paymentContainers.forEach(c => c.style.display = 'none');
    
    const cancelBtns = document.querySelectorAll('.btn-cancel, #cancelBtn');
    cancelBtns.forEach(btn => btn.style.display = 'none');
}

function goBack() {
    window.history.back();
}

function goToDashboard() { 
    window.location.replace('client_dashboard.html?payment=success');
}

// Expose globally
window.simulateSuccessfulPayment = simulateSuccessfulPayment;
window.goBack = goBack;
window.goToDashboard = goToDashboard;
window.paymentState = paymentState; // Expose for debugging if needed
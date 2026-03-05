    // Load QR code library dynamically
    function loadQRCodeLibrary() {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/qrcode@1.5.1/lib/index.min.js';
            script.onload = () => resolve(window.QRCode);
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    // Payment state management
    const paymentState = {
        referenceNumber: 'BLM' + Math.floor(1000 + Math.random() * 9000),
        paymentIntentId: 'pi_demo_' + Math.random().toString(36).substring(7),
        isPaid: false,
        expiryTimer: null,
        statusChecker: null
    };

    // Initialize the page
    window.onload = async function() {
        // Load mock data for demo
        loadMockData();
        
        // Generate a secure QR code (demo version)
        await generateSecureQRCode();
    };

    // Load mock data for demonstration
function loadMockData() {
    // Try to get real data, or use demo data
    let user = {};
    let booking = {};
    
    try {
        user = JSON.parse(sessionStorage.getItem('currentUser')) || {};
        booking = JSON.parse(sessionStorage.getItem('tempBooking')) || {};
        console.log("Loaded booking from session:", booking); // Debug log
    } catch (e) {
        console.log('Using demo data');
    }
    
    // Fill with demo data if empty
    document.getElementById('clientFullName').textContent = user.fullName || 'Maria Santos';
    document.getElementById('clientPhone').textContent = user.phone || '0917 123 4567';
    document.getElementById('clientEmail').textContent = user.email || 'maria.santos@email.com';
    document.getElementById('clientAddress').textContent = user.address || '123 Main St, Makati City';
    
    // FIXED: Better handling of service name
    let serviceName = 'Classic Manicure'; // Default
    let servicePrice = 150; // Default
    
    // Check if booking exists and has data
    if (booking && Object.keys(booking).length > 0) {
        // Get service name - check all possible property names
        serviceName = booking.serviceName || booking.service || booking.service_type || 'Classic Manicure';
        
        // Get price - ensure it's a number
        servicePrice = parseFloat(booking.price || booking.amount || 150);
        
        console.log("Using booking data:", { serviceName, servicePrice });
    } else {
        console.log("No booking data found, using defaults");
    }
    
    // Update service name display
    document.getElementById('receiptService').textContent = serviceName;
    
    // Format date nicely if it's a Date object
    let displayDate = '2024-03-15'; // Default
    if (booking && booking.date) {
        if (booking.date instanceof Date) {
            displayDate = booking.date.toDateString();
        } else {
            displayDate = booking.date;
        }
    }
    document.getElementById('receiptDate').textContent = displayDate;
    
    // Fix typo: textcontent -> textContent
    document.getElementById('receiptTime').textContent = (booking && booking.time) || '14:00';
    
    // Update all price displays
    document.getElementById('totalAmount').textContent = `₱${servicePrice.toFixed(2)}`;
    document.getElementById('gcashTotal').textContent = `₱${servicePrice.toFixed(2)}`;
    
    document.getElementById('referenceStatus').innerHTML = 
        `Reference: ${paymentState.referenceNumber}`;
}

    // Generate a secure QR code
    async function generateSecureQRCode() {
        try {
            // Show loading
            document.getElementById('qrLoading').style.display = 'block';
            document.getElementById('dynamicQR').style.display = 'none';
            document.getElementById('paymentStatus').className = 'payment-status status-waiting';
            document.getElementById('statusMessage').innerHTML = 'Waiting for payment...';
            
            // Load QR code library
            await loadQRCodeLibrary();
            
            // In production, this would come from your payment gateway
            // For demo, we'll create a secure token that expires
            const booking = JSON.parse(sessionStorage.getItem('tempBooking')) || {};
            const amount = booking.price || 150;
            const secureToken = `gcash_payment_${paymentState.paymentIntentId}_amount_${amount}.00_expires_${Date.now() + 600000}`;
            
            // Generate QR code
            const QRCode = window.QRCode;
            const qrImage = await QRCode.toDataURL(secureToken, {
                width: 200,
                margin: 2,
                color: {
                    dark: '#0a0c6b',  // Your navy color
                    light: '#FFFFFF'
                }
            });
            
            // Display QR code
            document.getElementById('dynamicQR').src = qrImage;
            document.getElementById('dynamicQR').style.display = 'block';
            document.getElementById('qrLoading').style.display = 'none';
            
            // Update status with expiry
            updateExpiryTimer();
            
            // Start monitoring for payment (in demo, we'll simulate)
            startPaymentMonitoring();
            
        } catch (error) {
            console.error('Failed to generate QR:', error);
            document.getElementById('qrLoading').innerHTML = `
                <i class="fa-solid fa-exclamation-triangle" style="color: #d32f2f;"></i>
                <p>Failed to generate QR. Please refresh.</p>
            `;
        }
    }

    // Update expiry timer
    function updateExpiryTimer() {
        const expiryTime = Date.now() + 600000; // 10 minutes from now
        
        paymentState.expiryTimer = setInterval(() => {
            const now = Date.now();
            const timeLeft = Math.max(0, Math.floor((expiryTime - now) / 1000));
            
            if (timeLeft <= 0) {
                clearInterval(paymentState.expiryTimer);
                document.getElementById('qrExpiry').innerHTML = 
                    '<span style="color: #d32f2f;">⏱️ QR code expired. Please refresh.</span>';
                document.getElementById('paymentStatus').className = 'payment-status status-error';
                document.getElementById('statusMessage').innerHTML = 'QR code expired';
                return;
            }
            
            const minutes = Math.floor(timeLeft / 60);
            const seconds = timeLeft % 60;
            document.getElementById('qrExpiry').innerHTML = 
                `⏱️ Valid for ${minutes}:${seconds.toString().padStart(2, '0')} • Ref: ${paymentState.referenceNumber}`;
        }, 1000);
    }

    // Monitor payment status
    function startPaymentMonitoring() {
        // In production, this would poll your backend
        // For demo, we'll just wait for the simulate button
        console.log('Monitoring for payment...');
    }

    // Demo function to simulate successful payment
    function simulateSuccessfulPayment() {
        if (paymentState.isPaid) return;
        
        paymentState.isPaid = true;
        
        // Clear timers
        if (paymentState.expiryTimer) clearInterval(paymentState.expiryTimer);
        if (paymentState.statusChecker) clearInterval(paymentState.statusChecker);
        
        // Update UI
        document.getElementById('paymentStatus').className = 'payment-status status-success';
        document.getElementById('statusMessage').innerHTML = 'Payment received! Verifying...';
        
        // Show success after a moment
        setTimeout(() => {
            handleSuccessfulPayment();
        }, 1500);
    }

// Handle successful payment
function handleSuccessfulPayment() {
    // Get booking data
    let booking = {};
    let user = {};
    
    try {
        booking = JSON.parse(sessionStorage.getItem('tempBooking')) || {};
        user = JSON.parse(sessionStorage.getItem('currentUser')) || {};
    } catch (e) {
        console.log('Using demo data for booking');
    }
    
    // Make sure the price is a number
    const servicePrice = parseFloat(booking.price || 150);
    
    // Create final booking with ALL required fields - PRESERVE EXACT SERVICE NAME
    const finalBooking = {
        id: Date.now(), // Use timestamp for ID instead of reference number
        paymentIntentId: paymentState.paymentIntentId,
        status: 'Confirmed',
        paymentStatus: 'Paid',
        service: booking.service || 'Classic Manicure',  // Keep the service name EXACTLY as it was
        date: booking.date || new Date().toDateString(),
        time: booking.time || '14:00',
        clientName: user.fullName || 'Maria Santos',
        clientEmail: user.email || 'maria.santos@email.com',
        clientPhone: user.phone || '0917 123 4567',
        clientAddress: user.address || '123 Main St, Makati City',
        amount: servicePrice,
        price: servicePrice,
        paymentMethod: 'GCash',
        paidAt: new Date().toISOString(),
        notes: booking.notes || '',
        referenceImage: booking.referenceImage || null
    };
    
    console.log("FINAL BOOKING TO SAVE:", finalBooking); // Debug log
    
    // Save to localStorage
    try {
        let all = JSON.parse(localStorage.getItem('allBookings')) || [];
        all.push(finalBooking);
        localStorage.setItem('allBookings', JSON.stringify(all));
        
        if (user.email) {
            localStorage.setItem(`appt_${user.email}`, JSON.stringify(finalBooking));
        }
        
        // Store the latest booking data in sessionStorage for the dashboard to read
        sessionStorage.setItem('tempBooking', JSON.stringify(finalBooking));
        
        // Also store a flag to show receipt
        sessionStorage.setItem('showReceiptForBooking', 'true');
        
        console.log("Booking saved to localStorage and tempBooking updated");
        
    } catch (e) {
        console.log('Demo mode - booking saved:', finalBooking);
        // Still set tempBooking even in demo mode
        sessionStorage.setItem('tempBooking', JSON.stringify(finalBooking));
        sessionStorage.setItem('showReceiptForBooking', 'true');
    }
    
    // Show success screen
    document.getElementById('paymentSuccess').style.display = 'block';
    document.querySelector('.gcash-only-container').style.display = 'none';
    document.getElementById('cancelBtn').style.display = 'none';
}

// Update goToDashboard function
function goToDashboard() { 
    console.log("Redirecting to dashboard with payment success");
    
    // Get the final booking data from sessionStorage
    const finalBooking = sessionStorage.getItem('tempBooking');
    
    if (finalBooking) {
        console.log("Final booking before redirect:", JSON.parse(finalBooking));
    }
    
    // Use replace instead of href to ensure clean navigation
    window.location.replace('client_dashboard.html?payment=success&t=' + Date.now());
}

    // Expose functions globally for buttons
    window.simulateSuccessfulPayment = simulateSuccessfulPayment;
    window.goBack = goBack;
    window.goToDashboard = goToDashboard;


const AppConfig = { slots: ['08:00 AM', '12:00 NN', '04:00 PM'] };
const AppState = {
    currentUser: null,
    currentDate: new Date(),
    selectedDateObj: null,
    selectedTime: null,
    uploadedImage: null,
    cameraStream: null,
    facingMode: 'user',
    capturedPhoto: null,
    profileImageData: null,
    currentStep: 1,              
    tempProfileImage: null,       
    rebooking: {
        currentBookingId: null,
        currentBookingDateStr: null,
        selectedDate: null,
        selectedTime: null,
        rebookingMonth: new Date(),
    }
};

const app = {
    init: function() {
        AppState.currentDate.setDate(1);
        this.checkAuth();
        if (!AppState.currentUser || !AppState.currentUser.email) return;
    
        this.autoCleanDuplicates();
    
        this.renderCalendar();
        this.setupListeners();
        this.renderBookingSummary();
        this.cleanupOldCancelledAppointments();
        this.updateProfileAvatar();
    
        this.checkForNewBookingReceipt();
        this.checkUrlParameters();
        this.checkProfileStatus();
        this.setupProfileImageListener();
    },

    setupListeners: function() {
    const bookingInput = document.getElementById('designImage');
    if (bookingInput) {
        // Create a bound version of the handler
        this.handleImageUploadBound = (e) => this.handleImageUpload(e, 'booking');
        bookingInput.addEventListener('change', this.handleImageUploadBound);
    }
},

    handleImageUpload: function(e, type) {
    // Make sure we have a valid event and file
    if (!e || !e.target) return;
    
    const file = e.target.files[0];
    if (file) {
        // Validate file type
        if (!file.type.match('image.*')) {
            this.showAlert("Error", "Please select an image file.");
            return;
        }
        
        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            this.showAlert("Error", "Image size should be less than 5MB.");
            return;
        }
        
        const reader = new FileReader();
        reader.onloadend = () => {
            if (type === 'booking') {
                AppState.uploadedImage = reader.result;
                
                // Show preview
                const previewContainer = document.getElementById('uploadPreviewContainer');
                const previewImg = document.getElementById('uploadPreview');
                const uploadIcon = document.querySelector('.file-upload i.fa-image');
                const uploadLabel = document.querySelector('.file-upload label');
                const uploadStatus = document.getElementById('uploadStatus');
                const uploadArea = document.querySelector('.file-upload');
                const uploadSuccessMessage = document.getElementById('uploadSuccessMessage');
                const uploadSuccessText = document.getElementById('uploadSuccessText');
                
                if (previewContainer && previewImg) {
                    previewContainer.style.display = 'block';
                    previewImg.src = reader.result;
                }
                
                // Hide the logo/image icon - use !important to override any inline styles
                if (uploadIcon) {
                    uploadIcon.style.setProperty('display', 'none', 'important');
                }
                
                // Hide the label text "Upload Inspiration Photo"
                if (uploadLabel) {
                    uploadLabel.style.setProperty('display', 'none', 'important');
                }
                
                // Hide the optional text
                if (uploadStatus) {
                    uploadStatus.style.setProperty('display', 'none', 'important');
                }
                
                if (uploadArea) {
                    uploadArea.style.borderColor = 'var(--success-green)';
                    uploadArea.style.background = 'rgba(46, 125, 50, 0.05)';
                }
                
                // Show success message at the top
                if (uploadSuccessMessage && uploadSuccessText) {
                    uploadSuccessMessage.style.setProperty('display', 'block', 'important');
                    uploadSuccessText.innerHTML = 'Image Uploaded! Click to change';
                }
                
                console.log("Image uploaded successfully");
            }
        };
        reader.readAsDataURL(file);
    }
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
            const firstName = (AppState.currentUser.fullName || "Client").split(' ')[0];
            document.getElementById('dashName').innerText = firstName;

            const navAvatar = document.getElementById('navAvatar');
            if (AppState.currentUser.profileImage) {
                navAvatar.style.backgroundImage = `url(${AppState.currentUser.profileImage})`;
                navAvatar.style.backgroundSize = 'cover';
                navAvatar.innerText = '';
            } else {
                navAvatar.innerText = firstName.charAt(0).toUpperCase();
            }

            this.updateAppointmentWidget();
        } catch (e) {
            window.location.href = 'login.html';
        }
    },

    updateProfileAvatar: function() {
        // only nav avatar is needed; if missing, set initial
        const navAvatar = document.getElementById('navAvatar');
        if (!navAvatar) return;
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

    updateAppointmentWidget: function() {
        const savedAppt = localStorage.getItem(`appt_${AppState.currentUser?.email}`);
        const display = document.getElementById('nextApptDisplay');
        const btn = document.getElementById('cancelApptBtn');
        if (savedAppt) {
            const appt = JSON.parse(savedAppt);
            if (appt.status === "Completed") {
                display.innerText = "Completed";
                display.style.color = "#999";
                btn.style.display = "none";
            } else {
                display.innerText = `${appt.date} @ ${appt.time}`;
                display.style.color = "var(--success-green)";
                btn.style.display = "inline-block";
            }
        } else {
            display.innerText = "No Bookings";
            btn.style.display = "none";
        }
    },

    // ----- CALENDAR -----
    renderCalendar: function() {
        const grid = document.getElementById('calendarGrid');
        const monthHeader = document.getElementById('currentMonthYear');
        grid.innerHTML = '';
        ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].forEach(d => {
            const div = document.createElement('div'); div.className='day-name'; div.innerText=d; grid.appendChild(div);
        });
        const year = AppState.currentDate.getFullYear();
        const month = AppState.currentDate.getMonth();
        monthHeader.innerText = new Date(year, month).toLocaleString('default',{month:'long',year:'numeric'}).toUpperCase();

        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month+1, 0).getDate();
        const today = new Date(); today.setHours(0,0,0,0);
        const currentHour = new Date().getHours();
        const currentMinute = new Date().getMinutes();

        const myAppt = JSON.parse(localStorage.getItem(`appt_${AppState.currentUser?.email}`));
        const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
        const activeBookings = allBookings.filter(b => b.status !== 'Cancelled');

        for (let i=0; i<firstDay; i++) grid.appendChild(document.createElement('div'));

        for (let i=1; i<=daysInMonth; i++) {
            const dayDiv = document.createElement('div'); dayDiv.className='day-cell'; dayDiv.innerText=i;
            const checkDate = new Date(year, month, i);
            const checkDateStr = checkDate.toDateString();
            const isToday = checkDate.getDate()===today.getDate() && checkDate.getMonth()===today.getMonth() && checkDate.getFullYear()===today.getFullYear();

            let allSlotsPassed = false;
            if (isToday) allSlotsPassed = AppConfig.slots.every(slot => this.isTimePassed(slot, currentHour, currentMinute));

            const bookingsForDay = activeBookings.filter(b => b.date === checkDateStr);
            const isFull = bookingsForDay.length >= 3;

            if (checkDate < today) {
                dayDiv.classList.add('past');
                dayDiv.onclick = () => this.showAlert("Past Date","Cannot book in the past.");
            } else if (isToday && allSlotsPassed) {
                dayDiv.classList.add('past');
                dayDiv.innerHTML += '<div style="font-size:8px;">No slots</div>';
                dayDiv.onclick = () => this.showAlert("Today","All time slots passed.");
            } else if (myAppt && myAppt.date === checkDateStr && myAppt.status !== 'Cancelled') {
                dayDiv.classList.add('user-booked');
                if (myAppt.status === "Completed") {
                    dayDiv.style.backgroundColor="#e0e0e0"; dayDiv.style.color="#666";
                    dayDiv.innerHTML += '<div style="font-size:9px;">DONE</div>';
                    dayDiv.onclick = () => this.showAlert("Finished","Appointment completed.");
                } else {
                    dayDiv.onclick = () => this.showAlert("My Appointment",`Booked @ ${myAppt.time}`);
                }
            } else if (isFull) {
                dayDiv.classList.add('full-booked');
                dayDiv.onclick = () => this.showAlert("Full","No slots available.");
            } else {
                dayDiv.onclick = () => this.openBookingModal(i);
            }

            if (isToday) dayDiv.classList.add('today');
            grid.appendChild(dayDiv);
        }
    },

    changeMonth: function(step) {
        AppState.currentDate.setMonth(AppState.currentDate.getMonth() + step);
        this.renderCalendar();
    },

    isTimePassed: function(timeSlot, currentHour, currentMinute) {
        let [time, period] = timeSlot.split(' ');
        let [hours, minutes] = time.split(':').map(Number);
        if (period === 'PM' && hours !== 12) hours += 12;
        else if (period === 'AM' && hours === 12) hours = 0;
        if (timeSlot === '12:00 NN') hours = 12;
        if (hours < currentHour) return true;
        if (hours === currentHour && minutes <= currentMinute) return true;
        return false;
    },

    // ----- BOOKING FLOW -----
    openBookingModal: function(day) {
    this.closeAllModals();
    const existingAppt = JSON.parse(localStorage.getItem(`appt_${AppState.currentUser.email}`));
    if (existingAppt && existingAppt.status !== "Completed" && existingAppt.status !== "Cancelled") {
        this.showAlert("Active Booking","You already have an active appointment."); 
        return;
    }
    if (!AppState.currentUser.phone || !AppState.currentUser.age) {
        this.showAlert("Incomplete","Please complete your profile first.");
        return;
    }
    
    AppState.selectedDateObj = new Date(AppState.currentDate.getFullYear(), AppState.currentDate.getMonth(), day);
    const dateStr = AppState.selectedDateObj.toDateString();
    document.getElementById('selectedDateDisplay').innerText = dateStr;
    document.getElementById('bookingNotes').value = "";
    
    // Reset file input and visual feedback
    const designInput = document.getElementById('designImage');
    if (designInput) {
        designInput.value = "";
        
        // Reattach the change event listener
        designInput.removeEventListener('change', this.handleImageUploadBound);
        this.handleImageUploadBound = (e) => this.handleImageUpload(e, 'booking');
        designInput.addEventListener('change', this.handleImageUploadBound);
    }
    
    AppState.uploadedImage = null;

    // Reset visual feedback for file upload - consolidated in one place
const previewContainer = document.getElementById('uploadPreviewContainer');
const previewImg = document.getElementById('uploadPreview');
const uploadArea = document.querySelector('.file-upload');
const uploadStatus = document.getElementById('uploadStatus');
const uploadIcon = document.querySelector('.file-upload i.fa-image');
const uploadLabel = document.querySelector('.file-upload label');
const uploadSuccessMessage = document.getElementById('uploadSuccessMessage');

if (previewContainer) previewContainer.style.display = 'none';
if (previewImg) previewImg.src = '';
if (uploadSuccessMessage) uploadSuccessMessage.style.display = 'none';

// Show the logo, label, and optional text again - remove !important if it was set
if (uploadIcon) {
    uploadIcon.style.display = 'block';
    uploadIcon.className = 'fa-regular fa-image';
    uploadIcon.style.color = 'var(--accent-blue)';
    // Remove any !important that might have been set
    uploadIcon.style.removeProperty('display');
}

if (uploadLabel) {
    uploadLabel.style.display = 'block';
    uploadLabel.style.removeProperty('display');
}

if (uploadStatus) {
    uploadStatus.style.display = 'block';
    uploadStatus.innerHTML = 'Optional - show us your dream design';
    uploadStatus.style.color = 'var(--text-grey)';
    uploadStatus.style.removeProperty('display');
}

if (uploadArea) {
    uploadArea.style.borderColor = 'rgba(10, 12, 107, 0.1)';
    uploadArea.style.background = '#f8f9ff';
}
    
    // Reset service selection - remove selected class from all service cards
    document.querySelectorAll('.service-card').forEach(c => c.classList.remove('selected'));
    
    // Show the modal
    document.getElementById('bookingModal').style.display = 'flex';

    // Update time slots based on availability
    const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
    const activeBookings = allBookings.filter(b => b.date === dateStr && b.status !== 'Cancelled');
    const takenTimes = activeBookings.map(b => b.time);
    const today = new Date(); 
    today.setHours(0,0,0,0);
    const isToday = AppState.selectedDateObj.toDateString() === today.toDateString();
    const now = new Date(); 
    const currH = now.getHours(); 
    const currM = now.getMinutes();

    AppConfig.slots.forEach(slot => {
        const btn = document.getElementById(`slot-${slot}`);
        if (btn) {
            if (takenTimes.includes(slot)) {
                btn.disabled = true; 
                btn.innerText = "Taken";
            } else if (isToday && this.isTimePassed(slot, currH, currM)) {
                btn.disabled = true; 
                btn.innerText = "Passed";
            } else {
                btn.disabled = false; 
                btn.innerText = slot;
            }
            btn.classList.remove('selected');
        }
    });
    AppState.selectedTime = null;
},

    selectTime: function(btn, time) {
        AppState.selectedTime = time;
        document.querySelectorAll('.time-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
    },

    proceedToPaymentPage: function() {
    // 1. Validate selection
    if (!AppState.selectedTime) { 
        this.showAlert("Required", "Please select a time slot."); 
        return; 
    }
    
    // 2. Get selected service from the service card
    let serviceName = 'Classic Manicure';
    let servicePrice = 150;
    
    const selectedService = document.querySelector('.service-card.selected');
    if (selectedService) {
        serviceName = selectedService.dataset.service;
        servicePrice = parseInt(selectedService.dataset.price);
    } else {
        // If no service selected, show alert
        this.showAlert("Required", "Please select a service.");
        return;
    }
    
    // 3. Package the booking data with price as a number
    const bookingData = {
        date: AppState.selectedDateObj.toDateString(),
        time: AppState.selectedTime,
        service: serviceName,
        price: servicePrice, // Make sure this is a number
        notes: document.getElementById('bookingNotes').value,
        referenceImage: AppState.uploadedImage || null,
        clientName: AppState.currentUser.fullName,
        clientEmail: AppState.currentUser.email,
        clientPhone: AppState.currentUser.phone,
        clientAge: AppState.currentUser.age,
        clientAddress: AppState.currentUser.address || "",
        amount: servicePrice // Add amount field as well
    };
    
    // 4. Save to sessionStorage so client_payment.html can read it
    sessionStorage.setItem('tempBooking', JSON.stringify(bookingData));
    
    // 5. Now redirect
    window.location.href = 'client_payment.html';
},

    confirmBooking: function() {
    const payBtn = document.querySelector('#paymentModal .btn-confirm');
    const originalText = payBtn.innerText;
    payBtn.innerText = "Processing..."; payBtn.disabled = true;

    setTimeout(() => {
        const dateStr = AppState.selectedDateObj.toDateString();
        const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
        
        // More thorough check for existing bookings
        const existingBooking = allBookings.find(b => 
            b.date === dateStr && 
            b.time === AppState.selectedTime && 
            b.clientEmail === AppState.currentUser.email &&
            b.status !== 'Cancelled' // Only consider non-cancelled as duplicates
        );

        if (existingBooking) {
            this.showAlert("Error", "You already have a booking at this time.");
            this.closeModals();
            this.resetPayButton(payBtn, originalText);
            return;
        }

        // Check if slot is taken by others
        const activeBookings = allBookings.filter(b => b.date === dateStr && b.status !== 'Cancelled');
        if (activeBookings.some(b => b.time === AppState.selectedTime)) {
            this.showAlert("Error", "This time slot is already taken.");
            this.closeModals();
            this.resetPayButton(payBtn, originalText);
            return;
        }

        if (activeBookings.length >= 3) {
            this.showAlert("Error", "This date is now fully booked.");
            this.closeModals();
            this.resetPayButton(payBtn, originalText);
            return;
        }

        // Get the selected service price
        let servicePrice = 150;
        const selectedService = document.querySelector('.service-card.selected');
        if (selectedService) {
            servicePrice = parseInt(selectedService.dataset.price);
        }

        const newBooking = {
            id: Date.now(), // Use timestamp for more unique IDs
            date: dateStr,
            time: AppState.selectedTime,
            service: document.getElementById('serviceType')?.value || selectedService?.dataset.service || 'Classic Manicure',
            clientName: AppState.currentUser.fullName,
            clientEmail: AppState.currentUser.email,
            clientPhone: AppState.currentUser.phone,
            clientAge: AppState.currentUser.age,
            clientSex: AppState.currentUser.sex,
            clientAddress: AppState.currentUser.address || "",
            notes: document.getElementById('bookingNotes').value || AppState.currentUser.allergies,
            referenceImage: AppState.uploadedImage,
            paymentStatus: "Paid",
            status: "Confirmed",
            amount: servicePrice,
            price: servicePrice,
            createdAt: new Date().toISOString() // Add timestamp for tracking
        };

        // Save the booking
        localStorage.setItem(`appt_${AppState.currentUser.email}`, JSON.stringify(newBooking));
        allBookings.push(newBooking);
        localStorage.setItem('allBookings', JSON.stringify(allBookings));

        this.renderCalendar();
        this.updateAppointmentWidget();
        this.resetPayButton(payBtn, originalText);
        this.showReceipt(newBooking);
        this.renderBookingSummary();
    }, 1000);
},



    resetPayButton: function(btn, text) { btn.innerText = text; btn.disabled = false; },



    // Add to your app object
selectService: function(card, serviceName, price) {
    // Remove selected class from all service cards
    document.querySelectorAll('.service-card').forEach(c => c.classList.remove('selected'));
    
    // Add selected class to clicked card
    card.classList.add('selected');
    
    // Update the service select dropdown
    const serviceSelect = document.getElementById('serviceType');
    if (serviceSelect) {
        // Map service names to select options
        const serviceMap = {
            'Classic Manicure': 'Manicure',
            'Soft Gel Extensions': 'Soft Gel',
            'Nail Art Design': 'Nail Art',
            'Nail Removal': 'Removal'
        };
        serviceSelect.value = serviceMap[serviceName] || 'Manicure';
    }
    
    // Update and show the summary
    document.getElementById('selectedServiceName').innerText = serviceName;
    document.getElementById('selectedServicePrice').innerText = `₱${price}`;
    document.getElementById('selectedServiceSummary').style.display = 'block';
    
    // Store selected service info
    AppState.selectedService = {
        name: serviceName,
        price: price
    };
},


checkForNewBookingReceipt: function() {
    const bookingId = sessionStorage.getItem('showReceiptForBooking');
    if (bookingId) {
        // Clear it first to prevent showing again on refresh
        sessionStorage.removeItem('showReceiptForBooking');
        
        // Find the booking and show receipt
        const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
        const booking = allBookings.find(b => b.id == bookingId);
        
        if (booking) {
            // Small delay to ensure everything is loaded
            setTimeout(() => {
                this.showReceipt(booking);
            }, 500);
        }
    }
},




    cleanupDuplicateBookings: function() {
    const all = JSON.parse(localStorage.getItem('allBookings')) || [];
    const uniqueBookings = [];
    const seen = new Set();
    
    // Sort by ID descending (to keep the most recent if there are duplicates)
    const sorted = [...all].sort((a, b) => {
        // Try to keep the one with more complete data
        const aComplete = (a.id && a.date && a.time) ? 1 : 0;
        const bComplete = (b.id && b.date && b.time) ? 1 : 0;
        if (aComplete !== bComplete) return bComplete - aComplete;
        
        // Otherwise keep the one with larger ID (more recent)
        const aId = a.id || 0;
        const bId = b.id || 0;
        return bId - aId;
    });
    
    // Use a combination of fields to detect duplicates
    sorted.forEach(booking => {
        // Create a unique key based on multiple fields
        const key = `${booking.date}_${booking.time}_${booking.service}_${booking.clientEmail}`;
        
        if (!seen.has(key)) {
            seen.add(key);
            uniqueBookings.push(booking);
        } else {
            console.log("Removing duplicate booking:", booking);
        }
    });
    
    if (uniqueBookings.length !== all.length) {
        console.log(`Cleaned up ${all.length - uniqueBookings.length} duplicate bookings`);
        localStorage.setItem('allBookings', JSON.stringify(uniqueBookings));
        
        // Also check and update the user's active appointment if needed
        const userApptKey = `appt_${AppState.currentUser?.email}`;
        const userAppt = JSON.parse(localStorage.getItem(userApptKey));
        
        if (userAppt) {
            // Find the correct version in uniqueBookings
            const correctVersion = uniqueBookings.find(b => 
                b.date === userAppt.date && 
                b.time === userAppt.time && 
                b.clientEmail === userAppt.clientEmail
            );
            
            if (correctVersion) {
                localStorage.setItem(userApptKey, JSON.stringify(correctVersion));
            } else {
                // If not found, remove it
                localStorage.removeItem(userApptKey);
            }
        }
    }
    
    return uniqueBookings;
},


    checkUrlParameters: function() {
    const urlParams = new URLSearchParams(window.location.search);
    
    if (urlParams.get('payment') === 'success') {
        console.log("Payment success detected in URL");
        
        // Clear URL parameters first to prevent reprocessing
        window.history.replaceState({}, document.title, window.location.pathname);
        
        setTimeout(() => {
            // First check if there's a tempBooking in sessionStorage
            const tempBooking = sessionStorage.getItem('tempBooking');
            console.log("tempBooking from sessionStorage:", tempBooking);
            
            if (tempBooking) {
                try {
                    const bookingData = JSON.parse(tempBooking);
                    console.log("Parsed bookingData:", bookingData);
                    
                    // Ensure price/amount is properly set
                    if (!bookingData.amount && bookingData.price) {
                        bookingData.amount = bookingData.price;
                    }
                    if (!bookingData.price && bookingData.amount) {
                        bookingData.price = bookingData.amount;
                    }
                    
                    // Check if this booking already exists in localStorage
                    const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
                    const exists = allBookings.some(b => 
                        b.id === bookingData.id || 
                        (b.date === bookingData.date && 
                         b.time === bookingData.time && 
                         b.clientEmail === bookingData.clientEmail &&
                         b.status !== 'Cancelled')
                    );
                    
                    if (!exists) {
                        // Save to localStorage
                        allBookings.push(bookingData);
                        localStorage.setItem('allBookings', JSON.stringify(allBookings));
                        
                        // Save as user's appointment
                        if (AppState.currentUser && AppState.currentUser.email) {
                            localStorage.setItem(`appt_${AppState.currentUser.email}`, JSON.stringify(bookingData));
                        }
                        
                        console.log("Booking saved to localStorage:", bookingData);
                    }
                    
                    // Show receipt with this data
                    setTimeout(() => {
                        console.log("Attempting to show receipt with:", bookingData);
                        this.showReceipt(bookingData);
                        this.renderBookingSummary();
                    }, 300);
                    
                } catch (e) {
                    console.error("Error processing tempBooking:", e);
                }
                
                // Clear tempBooking
                sessionStorage.removeItem('tempBooking');
            } else {
                console.log("No tempBooking found, checking for recent bookings");
                
                // Try to find the most recent booking for this user
                if (AppState.currentUser && AppState.currentUser.email) {
                    const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
                    const userBookings = allBookings
                        .filter(b => b.clientEmail === AppState.currentUser.email && b.status === 'Confirmed')
                        .sort((a, b) => (b.id || 0) - (a.id || 0));
                    
                    if (userBookings.length > 0) {
                        console.log("Found recent booking:", userBookings[0]);
                        this.showReceipt(userBookings[0]);
                    } else {
                        console.log("No recent bookings found");
                    }
                }
            }
        }, 500);
    }
},


    autoCleanDuplicates: function() {
    const all = JSON.parse(localStorage.getItem('allBookings')) || [];
    const uniqueBookings = [];
    const seen = new Set();
    
    // Use a more specific key to identify duplicates
    all.forEach(booking => {
        // Create a key using date, time, and email (excluding cancelled bookings from duplicate check)
        if (booking.status === 'Cancelled') {
            // Keep cancelled bookings as they are
            uniqueBookings.push(booking);
        } else {
            const key = `${booking.date}_${booking.time}_${booking.clientEmail}`;
            if (!seen.has(key)) {
                seen.add(key);
                uniqueBookings.push(booking);
            } else {
                console.log("Auto-removed duplicate booking:", booking);
            }
        }
    });
    
    if (uniqueBookings.length !== all.length) {
        console.log(`Auto-cleaned ${all.length - uniqueBookings.length} duplicate bookings`);
        localStorage.setItem('allBookings', JSON.stringify(uniqueBookings));
        
        // Also update user's active appointment if needed
        if (AppState.currentUser) {
            const userApptKey = `appt_${AppState.currentUser.email}`;
            const userAppt = JSON.parse(localStorage.getItem(userApptKey));
            
            if (userAppt) {
                const stillExists = uniqueBookings.some(b => 
                    b.id === userAppt.id || 
                    (b.date === userAppt.date && b.time === userAppt.time && b.clientEmail === userAppt.clientEmail)
                );
                
                if (!stillExists) {
                    localStorage.removeItem(userApptKey);
                }
            }
        }
        
        // Refresh the UI
        this.renderBookingSummary();
        this.renderCalendar();
        this.updateAppointmentWidget();
    }
},


    showReceipt: function(booking) {
    // Close any open modals first
    this.closeAllModals();
    
    console.log("=== SHOWING RECEIPT ===");
    console.log("Full booking object:", JSON.stringify(booking, null, 2));
    
    // If no booking provided, try to get from sessionStorage or localStorage
    if (!booking) {
        const tempBooking = sessionStorage.getItem('tempBooking');
        if (tempBooking) {
            booking = JSON.parse(tempBooking);
            console.log("Using tempBooking:", booking);
        } else if (AppState.currentUser) {
            booking = JSON.parse(localStorage.getItem(`appt_${AppState.currentUser.email}`));
            console.log("Using user appointment:", booking);
        }
    }
    
    if (!booking) {
        console.error("No booking data available for receipt");
        this.showAlert("Error", "No receipt data available.");
        return;
    }
    
    console.log("Service from booking:", booking.service);
    console.log("Price from booking:", booking.price);
    console.log("Amount from booking:", booking.amount);
    
    // Format the date properly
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
    
    // Get the correct amount - check all possible fields where price might be stored
    let amount = booking.amount || booking.price || 150;
    
    // Make sure it's a number and format it properly
    if (typeof amount === 'string') {
        amount = parseFloat(amount) || 150;
    }
    
    // Format as currency with 2 decimal places
    const formattedAmount = `₱${amount.toFixed(2)}`;
    
    console.log("Final formatted amount:", formattedAmount);
    console.log("Final service:", booking.service);
    
    // Get all the span elements
    const recIdSpan = document.getElementById('recId');
    const recDateSpan = document.getElementById('recDate');
    const recTimeSpan = document.getElementById('recTime');
    const recNameSpan = document.getElementById('recName');
    const recServiceSpan = document.getElementById('recService');
    const recTotalSpan = document.getElementById('recTotal');
    
    // Update receipt fields with ACTUAL booking data
    if (recIdSpan) recIdSpan.innerText = "#" + (booking.id || Date.now());
    if (recDateSpan) recDateSpan.innerText = formattedDate;
    if (recTimeSpan) recTimeSpan.innerText = booking.time || 'N/A';
    if (recNameSpan) recNameSpan.innerText = booking.clientName || AppState.currentUser?.fullName || 'Customer';
    if (recServiceSpan) recServiceSpan.innerText = booking.service || 'Nail Service';
    if (recTotalSpan) recTotalSpan.innerText = formattedAmount;
    
    // Store the current receipt data for download
    AppState.currentReceiptData = {
        booking: booking,
        formattedDate: formattedDate,
        amount: formattedAmount
    };
    
    // Show the receipt modal
    document.getElementById('receiptModal').style.display = 'flex';
    
    console.log("Receipt displayed with:");
    console.log("- Service:", recServiceSpan?.innerText);
    console.log("- Amount:", recTotalSpan?.innerText);
    console.log("=== RECEIPT DISPLAYED ===");
},

    closeReceipt: function() {
    document.getElementById('receiptModal').style.display = 'none';
    // Refresh the dashboard data
    this.renderCalendar();
    this.updateAppointmentWidget();
    this.renderBookingSummary();
    
    // Clear stored receipt data
    AppState.currentReceiptData = null;
},


    downloadReceiptPDF: function() {
    if (!AppState.currentReceiptData) {
        this.showAlert("Error", "No receipt data available.");
        return;
    }
    
    const data = AppState.currentReceiptData;
    const booking = data.booking;
    
    // Create receipt content
    const receiptContent = `
        BLÉUM NAILS
        Official Receipt
        
        Receipt No.: #${booking.id}
        Date: ${data.formattedDate}
        Time: ${booking.time}
        
        Client: ${booking.clientName || AppState.currentUser?.fullName}
        Service: ${booking.service}
        
        Total Amount: ${data.amount}
        
        Paid via GCash
        ${new Date().toLocaleString()}
    `;
    
    // Create blob and download
    const blob = new Blob([receiptContent], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `receipt_${booking.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    
    this.showAlert("Downloaded", "Receipt has been downloaded.");
},

    // Replace your cancelBookingRequest function with this enhanced version
cancelBookingRequest: function() {
    this.showConfirm("Cancel Appointment", "Are you sure you want to cancel? The booking fee is non-refundable.", () => {
        const userApptKey = `appt_${AppState.currentUser.email}`;
        const myAppt = JSON.parse(localStorage.getItem(userApptKey));
        
        console.log("Cancelling appointment:", myAppt); // Debug log
        
        if (myAppt) {
            // Get all bookings
            let allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
            console.log("All bookings before cancellation:", allBookings); // Debug log
            
            // Find and update the specific booking in allBookings
            const bookingIndex = allBookings.findIndex(b => b.id == myAppt.id);
            
            if (bookingIndex !== -1) {
                console.log("Found booking at index:", bookingIndex); // Debug log
                
                // Update the status to Cancelled
                allBookings[bookingIndex].status = 'Cancelled';
                
                // Save back to localStorage
                localStorage.setItem('allBookings', JSON.stringify(allBookings));
                
                console.log("All bookings after cancellation:", allBookings); // Debug log
            } else {
                console.log("Booking not found in allBookings"); // Debug log
            }
            
            // Remove from user's active appointment
            localStorage.removeItem(userApptKey);
            
            // Force refresh all UI components
            console.log("Refreshing UI components..."); // Debug log
            this.renderBookingSummary();  // This will update the table
            this.renderCalendar();         // This will update the calendar
            this.updateAppointmentWidget(); // This will update the widget
            
            this.showAlert("Cancelled", "Your appointment has been cancelled successfully.");
        } else {
            console.log("No active appointment found"); // Debug log
            this.showAlert("Error", "No active appointment found.");
        }
    });
},


    // ----- BOOKING SUMMARY -----
    renderBookingSummary: function() {
    const tbody = document.getElementById('bookingTableBody');
    const countSpan = document.getElementById('bookingCount');
    const tableContainer = document.querySelector('.table-container');
    
    // Clear the table first
    tbody.innerHTML = '';
    
    // Get all bookings for current user
    const all = JSON.parse(localStorage.getItem('allBookings')) || [];
    const user = all.filter(b => b.clientEmail === AppState.currentUser?.email);
    
    // Update count
    countSpan.innerText = `${user.length} appointment(s)`;
    
    // Set max height and scrolling based on number of appointments
    if (user.length > 15) {
        tableContainer.style.maxHeight = '500px';
        tableContainer.style.overflowY = 'auto';
        tableContainer.classList.add('has-scroll');
    } else {
        tableContainer.style.maxHeight = 'none';
        tableContainer.style.overflowY = 'visible';
        tableContainer.classList.remove('has-scroll');
    }
    
    // Remove scroll indicator if it exists (from previous implementation)
    const scrollIndicator = document.querySelector('.scroll-indicator');
    if (scrollIndicator) {
        scrollIndicator.remove();
    }
    
    // Show empty state if no bookings
    if (user.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:40px;color:var(--text-grey);font-style:italic;">No appointments booked yet.</td></tr>';
        tableContainer.style.maxHeight = 'none';
        return;
    }
    
    // Sort bookings (most recent first)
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
    
    // Build table rows
    user.forEach(b => {
        const d = new Date(b.date);
        const fDate = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
        
        // Determine status class and text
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

        // Build action buttons based on status
        let actions = `<button class="btn-action btn-view" onclick="app.viewBookingDetails('${b.id}')"><i class="fa-solid fa-eye"></i> View</button>`;
        
        // Only show Cancel and Reschedule for non-completed, non-cancelled bookings
        if (b.status !== 'Completed' && b.status !== 'Cancelled') {
            actions += `<button class="btn-action btn-cancel-table" onclick="app.cancelBookingFromTable('${b.id}')"><i class="fa-solid fa-xmark"></i> Cancel</button>`;
            actions += `<button class="btn-action btn-rebooking" onclick="app.initiateRebooking('${b.id}')"><i class="fa-solid fa-calendar-check"></i> Reschedule</button>`;
        }
        
        // Show receipt button for paid bookings
        if (b.paymentStatus === 'Paid' || b.status === 'Confirmed' || b.status === 'Completed') {
            actions += `<button class="btn-action btn-receipt" onclick="app.downloadReceipt('${b.id}')"><i class="fa-solid fa-receipt"></i> Receipt</button>`;
        }

        // Get the amount (use price field if available)
        const amount = b.amount || b.price || 150;
        
        // Create the row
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
    
    // Format date nicely
    const d = new Date(b.date);
    const fDate = d.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    
    // Check for existing notes
    const hasNotes = b.notes && b.notes.trim() !== "";
    
    // Determine status class
    let statusClass = 'status-pending';
    if (b.status === 'Confirmed') statusClass = 'status-confirmed';
    else if (b.status === 'Completed') statusClass = 'status-completed';
    else if (b.status === 'Cancelled') statusClass = 'status-cancelled';
    
    // Create modal content with proper structure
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
                
                <!-- Client Information -->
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
                
                <!-- Message/Notes Section -->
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
    
    // Create and show modal - MODIFY THIS PART
    const modal = document.createElement('div');
    modal.className = 'popup-overlay';
    modal.style.display = 'flex';
    modal.style.zIndex = '5000'; // Ensure it's above other elements
    modal.innerHTML = `
        <div class="popup-box" style="max-width: 600px; max-height: 720px; overflow-y: auto; padding: 30px; scrollbar-width: thin; scrollbar-color: var(--accent-blue) #f1f1f1;">
            <style>
                .popup-box::-webkit-scrollbar {
                    width: 6px;
                }
                .popup-box::-webkit-scrollbar-track {
                    background: #f1f1f1;
                    border-radius: 10px;
                }
                .popup-box::-webkit-scrollbar-thumb {
                    background: var(--accent-blue);
                    border-radius: 10px;
                }
                .popup-box::-webkit-scrollbar-thumb:hover {
                    background: var(--deep-navy);
                }
            </style>
            ${modalContent}
            <div class="popup-actions" style="margin-top: 25px; border-top: 1px solid rgba(10, 12, 107, 0.1); padding-top: 20px;">
                <button class="btn-popup btn-confirm" onclick="this.closest('.popup-overlay').remove()">
                    Close
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Add click event to close when clicking outside
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            modal.remove();
        }
    });
},

    cancelBookingFromTable: function(id) {
    this.showConfirm("Cancel Appointment", "Are you sure you want to cancel this appointment? This action cannot be undone.", () => {
        // Get all bookings
        const all = JSON.parse(localStorage.getItem('allBookings')) || [];
        
        // Find and update the booking status
        const bookingIndex = all.findIndex(x => x.id == id);
        if (bookingIndex !== -1) {
            all[bookingIndex].status = 'Cancelled';
            localStorage.setItem('allBookings', JSON.stringify(all));
        }
        
        // Remove from user's active appointment if it exists
        const userApptKey = `appt_${AppState.currentUser.email}`;
        const userAppt = JSON.parse(localStorage.getItem(userApptKey));
        if (userAppt && userAppt.id == id) {
            localStorage.removeItem(userApptKey);
        }
        
        // Force refresh all UI components
        this.renderBookingSummary();
        this.renderCalendar();
        this.updateAppointmentWidget();
        
        // Show success message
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



    checkProfileStatus: function() {
    if (!AppState.currentUser || !AppState.currentUser.email) return;
    const email = AppState.currentUser.email;
    const isSkipped = localStorage.getItem(`profile_skipped_${email}`);
    const isCompleted = localStorage.getItem(`profile_completed_${email}`);

    // Calculate completion percentage
    let count = 0;
    if (AppState.currentUser.fullName) count++;
    if (AppState.currentUser.phone) count++;
    if (AppState.currentUser.age) count++;
    if (AppState.currentUser.sex) count++;
    const percentage = (count / 4) * 100;

    // Show modal if profile is incomplete, not skipped, not completed, and no appointments
    const hasAppointments = localStorage.getItem(`appt_${AppState.currentUser.email}`);
    
    if (percentage < 100 && !isSkipped && !isCompleted && !hasAppointments) {
        // Reset step to 1
        AppState.currentStep = 1;
        AppState.tempProfileImage = null;
        
        // Pre-fill existing data
        this.prefillModalData();
        
        // Show modal
        document.getElementById('profileCompletionModal').style.display = 'flex';
        this.updateStepIndicators();
    }
},

    // Add this new function to pre-fill modal data
prefillModalData: function() {
    document.getElementById('modalName').value = AppState.currentUser.fullName || "";
    document.getElementById('modalAge').value = AppState.currentUser.age || "";
    document.getElementById('modalPhone').value = AppState.currentUser.phone || "";
    document.getElementById('modalAddress').value = AppState.currentUser.address || "";
    document.getElementById('modalAllergies').value = AppState.currentUser.allergies || "";
    
    // If user already has profile image
    if (AppState.currentUser.profileImage) {
        AppState.tempProfileImage = AppState.currentUser.profileImage;
        document.getElementById('profilePreviewImg').src = AppState.currentUser.profileImage;
        document.getElementById('profilePreviewImg').style.display = 'block';
        document.querySelector('#profileImagePreview i').style.display = 'none';
    }
},

    nextStep: function() {
    // Validate current step before proceeding
    if (AppState.currentStep === 1) {
        const name = document.getElementById('modalName').value.trim();
        const age = document.getElementById('modalAge').value.trim();
        const phone = document.getElementById('modalPhone').value.trim();
        
        if (!name || !age || !phone) {
            this.showAlert("Required", "Please fill in all required fields (Name, Age, and Phone Number).");
            return;
        }
        
        // Basic phone validation
        const phoneRegex = /^[0-9\s\-\(\)]+$/;
        if (!phoneRegex.test(phone) || phone.replace(/\D/g, '').length < 10) {
            this.showAlert("Invalid", "Please enter a valid phone number.");
            return;
        }
        
        this.updateSummary();
    }
    
    if (AppState.currentStep < 3) {
        // Hide current step
        document.getElementById(`step${AppState.currentStep}`).classList.remove('active-step');
        
        // Increment step
        AppState.currentStep++;
        
        // Show next step
        document.getElementById(`step${AppState.currentStep}`).classList.add('active-step');
        this.updateStepIndicators();
    }
},

    prevStep: function() {
    if (AppState.currentStep > 1) {
        // Hide current step
        document.getElementById(`step${AppState.currentStep}`).classList.remove('active-step');
        
        // Decrement step
        AppState.currentStep--;
        
        // Show previous step
        document.getElementById(`step${AppState.currentStep}`).classList.add('active-step');
        this.updateStepIndicators();
    }
},

    updateStepIndicators: function() {
    const indicators = document.querySelectorAll('.step-indicator');
    const progressLine = document.getElementById('progressLine');
    
    // Update progress line width (0%, 50%, or 100%)
    progressLine.style.width = ((AppState.currentStep - 1) / 2 * 100) + "%";

    indicators.forEach(ind => {
        const step = parseInt(ind.dataset.step);
        ind.classList.remove('active', 'completed');
        
        if (step === AppState.currentStep) {
            ind.classList.add('active');
        } else if (step < AppState.currentStep) {
            ind.classList.add('completed');
        }
    });
},

    triggerProfileImageUpload: function() {
        document.getElementById('profileImageUpload').click();
    },

    // Handle the image preview in step 2
    setupProfileImageListener: function() {
    const uploadInput = document.getElementById('profileImageUpload');
    if (uploadInput) {
        uploadInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                // Validate file type
                if (!file.type.match('image.*')) {
                    this.showAlert("Error", "Please select an image file.");
                    return;
                }
                
                // Validate file size (max 5MB)
                if (file.size > 5 * 1024 * 1024) {
                    this.showAlert("Error", "Image size should be less than 5MB.");
                    return;
                }
                
                const reader = new FileReader();
                reader.onload = (event) => {
                    AppState.tempProfileImage = event.target.result;
                    document.getElementById('profilePreviewImg').src = event.target.result;
                    document.getElementById('profilePreviewImg').style.display = 'block';
                    document.querySelector('#profileImagePreview i').style.display = 'none';
                };
                reader.readAsDataURL(file);
            }
        });
    }
},

    updateSummary: function() {
        document.getElementById('summaryName').innerText = document.getElementById('modalName').value;
        document.getElementById('summaryAgePhone').innerText = `${document.getElementById('modalAge').value} years • ${document.getElementById('modalPhone').value}`;
        document.getElementById('summaryAddress').innerText = document.getElementById('modalAddress').value || "Not provided";
        document.getElementById('summaryAllergies').innerText = document.getElementById('modalAllergies').value || "None";
        
        if (AppState.tempProfileImage) {
            document.getElementById('summaryPreviewImg').src = AppState.tempProfileImage;
            document.getElementById('summaryPreviewImg').style.display = 'block';
            document.querySelector('#summaryImage i').style.display = 'none';
        }
    },

    completeProfile: function() {
        // 1. Update Current User Object
        AppState.currentUser.fullName = document.getElementById('modalName').value;
        AppState.currentUser.age = document.getElementById('modalAge').value;
        AppState.currentUser.phone = document.getElementById('modalPhone').value;
        AppState.currentUser.address = document.getElementById('modalAddress').value;
        AppState.currentUser.allergies = document.getElementById('modalAllergies').value;
        if (AppState.tempProfileImage) AppState.currentUser.profileImage = AppState.tempProfileImage;

        // 2. Save to Session and Local Storage
        sessionStorage.setItem('currentUser', JSON.stringify(AppState.currentUser));
        
        let allUsers = JSON.parse(localStorage.getItem('registeredUsers')) || [];
        const idx = allUsers.findIndex(u => u.email === AppState.currentUser.email);
        if (idx !== -1) {
            allUsers[idx] = { ...allUsers[idx], ...AppState.currentUser };
            localStorage.setItem('registeredUsers', JSON.stringify(allUsers));
        }

        localStorage.setItem(`profile_completed_${AppState.currentUser.email}`, "true");
        
        // 3. UI Updates
        this.updateProfileAvatar();
        document.getElementById('dashName').innerText = AppState.currentUser.fullName.split(' ')[0];
        document.getElementById('profileCompletionModal').style.display = 'none';
        this.showAlert("Success", "Profile completed! You can now book appointments.");
    },

    skipProfileCompletion: function() {
        localStorage.setItem(`profile_skipped_${AppState.currentUser.email}`, "true");
        document.getElementById('profileCompletionModal').style.display = 'none';
    },





    // ----- REBOOKING (minimal implementation for dashboard) -----
initiateRebooking: function(id) {
    const all = JSON.parse(localStorage.getItem('allBookings')) || [];
    const booking = all.find(b => b.id == id);
    if (!booking || booking.status==='Completed'||booking.status==='Cancelled') {
        this.showAlert("Cannot reschedule","This appointment cannot be rescheduled."); return;
    }
    AppState.rebooking.currentBookingId = id;
    AppState.rebooking.currentBookingDateStr = booking.date;
    AppState.rebooking.currentBookingTime = booking.time; // Store current time
    AppState.rebooking.selectedDate = new Date(booking.date);
    AppState.rebooking.selectedTime = null;
    AppState.rebooking.rebookingMonth = new Date();
    const d = new Date(booking.date);
    document.getElementById('rebookingCurrentInfo').innerHTML = `<div><strong>Date:</strong> ${d.toDateString()}</div><div><strong>Time:</strong> ${booking.time}</div>`;
    document.getElementById('rebookingModal').style.display = 'flex';
    this.renderRebookingDatePicker();
    this.updateRebookingTimeSlots(AppState.rebooking.selectedDate);
},

renderRebookingDatePicker: function() {
    const month = AppState.rebooking.rebookingMonth;
    const year = month.getFullYear();
    const m = month.getMonth();
    
    document.getElementById('rebookingMonthDisplay').innerText = month.toLocaleString('default', { month: 'long', year: 'numeric' });
    
    const firstDay = new Date(year, m, 1).getDay();
    const daysInMonth = new Date(year, m + 1, 0).getDate();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const currentBookingDate = new Date(AppState.rebooking.currentBookingDateStr);
    const all = JSON.parse(localStorage.getItem('allBookings')) || [];
    const active = all.filter(b => b.status !== 'Cancelled');
    
    let html = '';
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDay; i++) {
        html += '<div style="visibility: hidden;"></div>';
    }
    
    // Add cells for each day of the month
    for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(year, m, d);
        const dateStr = date.toDateString();
        const isCurrent = dateStr === currentBookingDate.toDateString();
        const isPast = date < today;
        const full = active.filter(b => b.date === dateStr).length >= 3;
        const selected = AppState.rebooking.selectedDate && 
                        date.toDateString() === AppState.rebooking.selectedDate.toDateString();
        
        // Determine styles based on date state
        let styles = '';
        let cursor = 'pointer';
        let clickHandler = '';
        
        if (isCurrent) {
            styles = 'border: 2px solid var(--accent-blue); background: white; font-weight: bold;';
        } else if (selected) {
            styles = 'background: var(--deep-navy); color: white; border: 2px solid var(--deep-navy); font-weight: bold;';
        } else if (isPast) {
            styles = 'background: #f8f9fa; color: #b0b0b0; border: 2px solid #f0f0f0; cursor: not-allowed;';
            cursor = 'not-allowed';
        } else if (full) {
            styles = 'background: #fff5f5; color: #ff9999; border: 2px solid #ffcccc; cursor: not-allowed;';
            cursor = 'not-allowed';
        } else {
            styles = 'background: white; color: var(--deep-navy); border: 2px solid #e0e0e0;';
        }
        
        if (!isPast && !full && !selected) {
            clickHandler = `onclick="app.selectRebookingDate(new Date(${year}, ${m}, ${d}))"`;
        } else if (isCurrent) {
            clickHandler = `onclick="app.selectRebookingDate(new Date(${year}, ${m}, ${d}))"`;
        }
        
        html += `<div class="date-number" style="width: 100%; aspect-ratio: 1; display: flex; align-items: center; justify-content: center; border-radius: 8px; font-size: 14px; font-weight: 500; transition: all 0.2s ease; ${styles}" ${clickHandler} ${cursor === 'not-allowed' ? 'title="Not available"' : ''}>${d}</div>`;
    }
    
    // Fill the rebooking-date-picker container
    const datePicker = document.querySelector('.rebooking-date-picker');
    if (datePicker) {
        datePicker.innerHTML = html;
    }
},


    selectRebookingDate: function(date) {
    AppState.rebooking.selectedDate = date;
    document.getElementById('rebookingSelectedDateDisplay').innerHTML = `
        <div style="color: var(--text-grey); font-size: 11px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 5px;">Selected Date</div>
        <div style="color: var(--deep-navy); font-weight: bold; font-size: 16px;">${date.toDateString()}</div>
    `;
    
    // Reset time selection
    AppState.rebooking.selectedTime = null;
    document.querySelectorAll('.minimalist-time-btn').forEach(b => {
        b.classList.remove('selected');
        b.style.background = '';
        b.style.color = '';
    });
    
    // Update time slots for the selected date
    this.updateRebookingTimeSlots(date);
    
    // Re-render the date picker to update visual selection
    this.renderRebookingDatePicker();
},


    updateRebookingTimeSlots: function(date) {
    if (!date) return;
    
    const dateStr = date.toDateString();
    const all = JSON.parse(localStorage.getItem('allBookings')) || [];
    const current = all.find(b => b.id == AppState.rebooking.currentBookingId);
    
    // Get taken times excluding current booking
    const taken = all.filter(b => 
        b.date === dateStr && 
        b.status !== 'Cancelled' && 
        b.id !== current?.id
    ).map(b => b.time);
    
    const isToday = date.toDateString() === new Date().toDateString();
    const now = new Date();
    const currH = now.getHours();
    const currM = now.getMinutes();

    const slots = [
        { id: '08:00-AM', val: '08:00 AM', h: 8, m: 0 },
        { id: '12:00-NN', val: '12:00 NN', h: 12, m: 0 },
        { id: '04:00-PM', val: '04:00 PM', h: 16, m: 0 }
    ];
    
    slots.forEach(s => {
        const btn = document.getElementById(`rebook-slot-${s.id}`);
        if (!btn) return;
        
        // Reset button state
        btn.disabled = false;
        btn.classList.remove('selected');
        btn.style.background = '';
        btn.style.color = '';
        
        // Check if this is the current time slot of the booking
        const isCurrentTimeSlot = current && 
                                 dateStr === AppState.rebooking.currentBookingDateStr && 
                                 s.val === current.time;
        
        if (isCurrentTimeSlot) {
            btn.disabled = true;
            btn.innerText = 'Current Slot';
            btn.style.background = '#f0f4ff';
            btn.style.color = '#6c99e8';
            btn.style.border = '1px solid #6c99e8';
            btn.style.textDecoration = 'none';
            btn.title = 'This is your current appointment time';
        } else if (taken.includes(s.val)) {
            btn.disabled = true;
            btn.innerText = 'Taken';
            btn.style.background = '#f8f9fa';
            btn.style.color = '#b0b0b0';
            btn.style.border = '1px solid #f0f0f0';
            btn.style.textDecoration = 'line-through';
        } else if (isToday && this.isTimePassed(s.val, currH, currM)) {
            btn.disabled = true;
            btn.innerText = 'Passed';
            btn.style.background = '#f8f9fa';
            btn.style.color = '#b0b0b0';
            btn.style.border = '1px solid #f0f0f0';
            btn.style.textDecoration = 'line-through';
        } else {
            btn.disabled = false;
            btn.innerText = s.val;
            btn.style.background = 'white';
            btn.style.color = 'var(--deep-navy)';
            btn.style.border = '1px solid #e0e0e0';
            btn.style.textDecoration = 'none';
        }
    });
},


    selectRebookTime: function(btn, time) {
    if (btn.disabled) return;
    
    // Remove selected class and styles from all time buttons
    document.querySelectorAll('.minimalist-time-btn').forEach(b => {
        b.classList.remove('selected');
        b.style.background = '';
        b.style.color = '';
        b.style.border = '1px solid #e0e0e0';
    });
    
    // Add selected class and styles to clicked button
    btn.classList.add('selected');
    btn.style.background = 'var(--deep-navy)';
    btn.style.color = 'white';
    btn.style.border = '1px solid var(--deep-navy)';
    
    // Store selected time
    AppState.rebooking.selectedTime = time;
    
    console.log("Time selected:", time); // Debug log
},


    confirmRebooking: function() {
    if (!AppState.rebooking.selectedDate) {
        this.showAlert("Required", "Please select a new date.");
        return;
    }
    
    if (!AppState.rebooking.selectedTime) {
        this.showAlert("Required", "Please select a new time slot.");
        return;
    }
    
    const newDate = AppState.rebooking.selectedDate;
    const newTime = AppState.rebooking.selectedTime;
    
    // Prevent selecting the same date and time
    if (newDate.toDateString() === AppState.rebooking.currentBookingDateStr && 
        newTime === AppState.rebooking.currentBookingTime) {
        this.showAlert("Invalid Selection", "You cannot reschedule to the same date and time. Please select a different time slot or date.");
        return;
    }
    
    const all = JSON.parse(localStorage.getItem('allBookings')) || [];
    const idx = all.findIndex(b => b.id == AppState.rebooking.currentBookingId);
    
    if (idx === -1) {
        this.showAlert("Error", "Booking not found.");
        return;
    }
    
    // Check if the new slot is still available
    const dateStr = newDate.toDateString();
    const current = all[idx];
    const taken = all.filter(b => 
        b.date === dateStr && 
        b.status !== 'Cancelled' && 
        b.id !== current?.id &&
        b.time === newTime
    );
    
    if (taken.length > 0) {
        this.showAlert("Error", "This time slot has just been taken. Please select another.");
        this.updateRebookingTimeSlots(newDate);
        return;
    }
    
    // Update booking
    all[idx].date = dateStr;
    all[idx].time = newTime;
    all[idx].rescheduledReason = document.getElementById('rebookingReason').value;
    all[idx].status = 'Confirmed';
    all[idx].rescheduledAt = new Date().toISOString();
    
    localStorage.setItem('allBookings', JSON.stringify(all));
    
    // Update user's active appointment if it exists
    const userApptKey = `appt_${AppState.currentUser.email}`;
    const userAppt = JSON.parse(localStorage.getItem(userApptKey));
    if (userAppt && userAppt.id == AppState.rebooking.currentBookingId) {
        userAppt.date = dateStr;
        userAppt.time = newTime;
        userAppt.rescheduledReason = document.getElementById('rebookingReason').value;
        userAppt.rescheduledAt = new Date().toISOString();
        localStorage.setItem(userApptKey, JSON.stringify(userAppt));
    }
    
    this.closeRebookingModal();
    this.showAlert("Success", "Your appointment has been rescheduled successfully.");
    
    // Refresh UI
    this.updateAppointmentWidget();
    this.renderCalendar();
    this.renderBookingSummary();
},

    changeRebookMonth: function(step) {
    AppState.rebooking.rebookingMonth.setMonth(AppState.rebooking.rebookingMonth.getMonth() + step);
    this.renderRebookingDatePicker();
},

closeRebookingModal: function() {
    document.getElementById('rebookingModal').style.display = 'none';
    AppState.rebooking.currentBookingId = null; 
    AppState.rebooking.currentBookingTime = null;
    AppState.rebooking.selectedTime = null; 
    AppState.rebooking.selectedDate = null;
    document.getElementById('rebookingReason').value = '';
    
    // Reset time buttons
    document.querySelectorAll('.minimalist-time-btn').forEach(b => {
        b.classList.remove('selected');
        b.style.background = '';
        b.style.color = '';
        b.style.border = '1px solid #e0e0e0';
        b.disabled = false;
        b.innerText = b.id.includes('08') ? '08:00 AM' : 
                     b.id.includes('12') ? '12:00 NN' : '04:00 PM';
    });
    
    // Reset selected date display
    document.getElementById('rebookingSelectedDateDisplay').innerHTML = `
        <div style="color: var(--text-grey); font-size: 11px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 5px;">Selected Date</div>
        <div style="color: var(--deep-navy); font-weight: bold; font-size: 16px;">No date selected</div>
    `;
},

    // ----- UTILITY -----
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
        newBtn.addEventListener('click', () => { this.closeAllModals(); if (callback) callback(); });
        document.getElementById('confirmPopup').style.display = 'flex';
    },
    closeConfirm: function() { document.getElementById('confirmPopup').style.display = 'none'; },

    closeAllModals: function() {
        document.querySelectorAll('.popup-overlay').forEach(m => m.style.display = 'none');
    },
    closeModals: function() {
        document.querySelectorAll('.popup-overlay').forEach(m => {
            if (m.id !== 'alertPopup' && m.id !== 'confirmPopup') m.style.display = 'none';
        });
    },

    cleanupOldCancelledAppointments: function() {
        const all = JSON.parse(localStorage.getItem('allBookings')) || [];
        const updated = all.filter(b => {
            if (b.status === 'Cancelled') {
                const d = new Date(b.date); const diff = (new Date() - d) / (1000*60*60*24);
                return diff <= 30;
            }
            return true;
        });
        if (updated.length !== all.length) localStorage.setItem('allBookings', JSON.stringify(updated));
    },

    logoutRequest: function() {
        this.showConfirm("Log Out","Are you sure?",()=>{ sessionStorage.clear(); window.location.href="../auth/login.html"; });
    }
};
document.addEventListener('DOMContentLoaded', () => app.init());

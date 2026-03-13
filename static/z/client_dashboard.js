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
                AppState.selectedProvider = {};

                AppState.currentDate.setDate(1);
                this.checkAuth();
                this.autoCleanDuplicates();
                this.renderCalendar();
                this.setupListeners();

                this.cleanupOldCancelledAppointments();
                this.updateProfileAvatar();
                this.checkForNewBookingReceipt();
                this.checkUrlParameters();
                
                setTimeout(() => {
                    this.checkProfileStatus();
                }, 500);
                
                this.setupProfileImageListener();
            },

            setupListeners: function() {
                const bookingInput = document.getElementById('designImage');
                if (bookingInput) {
                    this.handleImageUploadBound = (e) => this.handleImageUpload(e, 'booking');
                    bookingInput.addEventListener('change', this.handleImageUploadBound);
                }
            },

            handleImageUpload: function(e, type) {
                if (!e || !e.target) return;
                
                const file = e.target.files[0];
                if (file) {
                    if (!file.type.match('image.*')) {
                        this.showAlert("Error", "Please select an image file.");
                        return;
                    }
                    
                    if (file.size > 5 * 1024 * 1024) {
                        this.showAlert("Error", "Image size should be less than 5MB.");
                        return;
                    }
                    
                    const reader = new FileReader();
                    reader.onloadend = () => {
                        if (type === 'booking') {
                            AppState.uploadedImage = reader.result;
                            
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
                            
                            if (uploadIcon) {
                                uploadIcon.style.setProperty('display', 'none', 'important');
                            }
                            
                            if (uploadLabel) {
                                uploadLabel.style.setProperty('display', 'none', 'important');
                            }
                            
                            if (uploadStatus) {
                                uploadStatus.style.setProperty('display', 'none', 'important');
                            }
                            
                            if (uploadArea) {
                                uploadArea.style.borderColor = 'var(--success-green)';
                                uploadArea.style.background = 'rgba(46, 125, 50, 0.05)';
                            }
                            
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
                            dayDiv.onclick = () => this.showAppointmentDetails(myAppt);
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
                this.resetNailRemovalOrigin();
    
                // Reset selected service name and price
                document.getElementById('selectedServiceName').innerText = 'None selected';
                document.getElementById('selectedServicePrice').innerText = '₱0';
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
                
                const designInput = document.getElementById('designImage');
                if (designInput) {
                    designInput.value = "";
                    
                    designInput.removeEventListener('change', this.handleImageUploadBound);
                    this.handleImageUploadBound = (e) => this.handleImageUpload(e, 'booking');
                    designInput.addEventListener('change', this.handleImageUploadBound);
                }
                
                AppState.uploadedImage = null;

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

                if (uploadIcon) {
                    uploadIcon.style.display = 'block';
                    uploadIcon.className = 'fa-regular fa-image';
                    uploadIcon.style.color = 'var(--accent-blue)';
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
                
                document.querySelectorAll('.service-card').forEach(c => c.classList.remove('selected'));
                
                document.getElementById('bookingModal').style.display = 'flex';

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



selectNailRemovalOrigin: function(button, origin) {
    // Prevent event bubbling
    if (event) event.stopPropagation();
    
    // Find the parent service card
    const serviceCard = button.closest('.service-card');
    
    // Get both origin buttons within the same service card
    const buttons = serviceCard.querySelectorAll('button');
    const otherButton = buttons[0] === button ? buttons[1] : buttons[0];
    
    // Update button styles
    button.style.background = 'var(--deep-navy)';
    button.style.color = 'white';
    button.style.border = '2px solid var(--deep-navy)';
    
    otherButton.style.background = 'white';
    otherButton.style.color = 'var(--deep-navy)';
    otherButton.style.border = '2px solid var(--deep-navy)';
    
    // Store the selected origin in AppState
    if (!AppState.selectedOrigin) AppState.selectedOrigin = {};
    AppState.selectedOrigin.nailRemoval = origin;
    
    // Store in the hidden field
    const originField = document.getElementById('nailRemovalOrigin');
    if (originField) originField.value = origin;
    
    // Remove any existing origin display
    const existingDisplay = document.getElementById('originDisplay');
    if (existingDisplay) existingDisplay.remove();
    
    // Add professional origin display to summary
    const originDisplay = document.createElement('div');
    originDisplay.id = 'originDisplay';
    originDisplay.style.marginTop = '12px';
    originDisplay.style.padding = '8px 12px';
    originDisplay.style.background = 'rgba(108, 153, 232, 0.08)';
    originDisplay.style.borderRadius = '8px';
    originDisplay.style.border = '1px solid rgba(108, 153, 232, 0.2)';
    originDisplay.style.fontSize = '12px';
    originDisplay.style.color = 'var(--deep-navy)';
    originDisplay.style.display = 'flex';
    originDisplay.style.alignItems = 'center';
    originDisplay.style.gap = '8px';
    originDisplay.style.justifyContent = 'space-between';
    originDisplay.innerHTML = `
        <span style="display: flex; align-items: center; gap: 5px;">
            <i class="fa-regular fa-circle-check" style="color: var(--accent-blue);"></i>
            <span style="color: var(--text-grey);">Nails made by:</span>
        </span>
        <span style="font-weight: 600; color: var(--deep-navy); background: white; padding: 4px 12px; border-radius: 20px; border: 1px solid var(--accent-blue);">
            ${origin}
        </span>
    `;
    
    document.getElementById('selectedServiceSummary').appendChild(originDisplay);
    
    console.log("Nail Removal origin selected:", origin);
},


// Add method to reset nail removal provider
resetNailRemovalOrigin: function() {
    if (AppState.selectedOrigin) {
        AppState.selectedOrigin.nailRemoval = null;
    }
    
    const originDisplay = document.getElementById('originDisplay');
    if (originDisplay) originDisplay.remove();
    
    const originField = document.getElementById('nailRemovalOrigin');
    if (originField) originField.value = '';
    
    // Hide nail removal options
    const nailRemovalOptions = document.getElementById('nailRemovalOptions');
    if (nailRemovalOptions) {
        nailRemovalOptions.style.display = 'none';
    }
    
    // Reset button styles in the Nail Removal card
    const nailRemovalCard = document.querySelector('.service-card[data-service="Nail Removal"]');
    if (nailRemovalCard) {
        const buttons = nailRemovalCard.querySelectorAll('button');
        if (buttons.length >= 2) {
            // Reset to default state
            buttons[0].style.background = 'var(--deep-navy)';
            buttons[0].style.color = 'white';
            buttons[1].style.background = 'white';
            buttons[1].style.color = 'var(--deep-navy)';
        }
    }
},



            proceedToPaymentPage: function() {
    if (!AppState.selectedTime) { 
        this.showAlert("Required", "Please select a time slot."); 
        return; 
    }
    
    let serviceName = 'Classic Manicure';
    let servicePrice = 150;
    let provider = null;
    
    const selectedService = document.querySelector('.service-card.selected');
    if (selectedService) {
        serviceName = selectedService.dataset.service;
        servicePrice = parseInt(selectedService.dataset.price);
        
        // Get provider for Nail Removal
        if (serviceName === 'Nail Removal') {
            provider = AppState.selectedProvider?.nailRemoval || 
                      document.getElementById('nailRemovalProvider')?.value || 
                      'Admin/Owner'; // Default to Admin/Owner if not specified
        }
    } else {
        this.showAlert("Required", "Please select a service.");
        return;
    }
    
    if (serviceName === 'Nail Removal') {
    origin = AppState.selectedProvider?.nailRemoval || 
              document.getElementById('nailRemovalOrigin')?.value || 
              'Our Business'; // Default to Our Business if not specified
}
    
    const bookingData = {
        date: AppState.selectedDateObj.toDateString(),
        time: AppState.selectedTime,
        service: serviceName,
        price: servicePrice,
        notes: document.getElementById('bookingNotes').value,
        referenceImage: AppState.uploadedImage || null,
        clientName: AppState.currentUser.fullName,
        clientEmail: AppState.currentUser.email,
        clientPhone: AppState.currentUser.phone,
        clientAge: AppState.currentUser.age,
        clientAddress: AppState.currentUser.address || "",
        amount: servicePrice,
        // Add provider information for Nail Removal
        nailOrigin: origin
    };
    
    // Log for debugging
    if (serviceName === 'Nail Removal') {
        console.log("Nail Removal booking with provider:", provider);
    }
    
    sessionStorage.setItem('tempBooking', JSON.stringify(bookingData));
    
    window.location.href = 'client_payment.html';
},

            confirmBooking: function() {
                const payBtn = document.querySelector('#paymentModal .btn-confirm');
                const originalText = payBtn.innerText;
                payBtn.innerText = "Processing..."; payBtn.disabled = true;

                setTimeout(() => {
                    const dateStr = AppState.selectedDateObj.toDateString();
                    const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
                    
                    const existingBooking = allBookings.find(b => 
                        b.date === dateStr && 
                        b.time === AppState.selectedTime && 
                        b.clientEmail === AppState.currentUser.email &&
                        b.status !== 'Cancelled'
                    );

                    if (existingBooking) {
                        this.showAlert("Error", "You already have a booking at this time.");
                        this.closeModals();
                        this.resetPayButton(payBtn, originalText);
                        return;
                    }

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

                    let servicePrice = 150;
                    const selectedService = document.querySelector('.service-card.selected');
                    if (selectedService) {
                        servicePrice = parseInt(selectedService.dataset.price);
                    }

                    const newBooking = {
                        id: Date.now(),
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
                        createdAt: new Date().toISOString()
                    };

                    localStorage.setItem(`appt_${AppState.currentUser.email}`, JSON.stringify(newBooking));
                    allBookings.push(newBooking);
                    localStorage.setItem('allBookings', JSON.stringify(allBookings));

                    this.renderCalendar();
                    this.updateAppointmentWidget();
                    this.resetPayButton(payBtn, originalText);
                    this.showReceipt(newBooking);
                }, 1000);
            },

            resetPayButton: function(btn, text) { 
                btn.innerText = text; 
                btn.disabled = false; 
            },

            selectService: function(card, serviceName, price) {
    document.querySelectorAll('.service-card').forEach(c => c.classList.remove('selected'));
    
    card.classList.add('selected');
    
    // Show the selected service summary
    document.getElementById('selectedServiceSummary').style.display = 'block';
    
    // Update service name and price
    document.getElementById('selectedServiceName').innerText = serviceName;
    document.getElementById('selectedServicePrice').innerText = `₱${price}`;
    
    // Hide all nail removal options first
    document.querySelectorAll('.service-card .nail-removal-options').forEach(el => {
        el.style.display = 'none';
    });
    
    // If this is Nail Removal, show the origin options
    if (serviceName === 'Nail Removal') {
        const nailRemovalOptions = card.querySelector('#nailRemovalOptions');
        if (nailRemovalOptions) {
            nailRemovalOptions.style.display = 'block';
        }
        
        // Automatically select "Made by Us" by default
        const madeByUsBtn = card.querySelector('button[onclick*="Our Business"]');
        if (madeByUsBtn) {
            this.selectNailRemovalOrigin(madeByUsBtn, 'Our Business');
        }
    } else {
        // Remove any origin display from summary for non-Nail Removal services
        const existingDisplay = document.getElementById('originDisplay');
        if (existingDisplay) existingDisplay.remove();
    }
    
    AppState.selectedService = {
        name: serviceName,
        price: price
    };
},

            checkForNewBookingReceipt: function() {
                const bookingId = sessionStorage.getItem('showReceiptForBooking');
                if (bookingId) {
                    sessionStorage.removeItem('showReceiptForBooking');
                    
                    const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
                    const booking = allBookings.find(b => b.id == bookingId);
                    
                    if (booking) {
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
                
                const sorted = [...all].sort((a, b) => {
                    const aComplete = (a.id && a.date && a.time) ? 1 : 0;
                    const bComplete = (b.id && b.date && b.time) ? 1 : 0;
                    if (aComplete !== bComplete) return bComplete - aComplete;
                    
                    const aId = a.id || 0;
                    const bId = b.id || 0;
                    return bId - aId;
                });
                
                sorted.forEach(booking => {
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
                    
                    const userApptKey = `appt_${AppState.currentUser?.email}`;
                    const userAppt = JSON.parse(localStorage.getItem(userApptKey));
                    
                    if (userAppt) {
                        const correctVersion = uniqueBookings.find(b => 
                            b.date === userAppt.date && 
                            b.time === userAppt.time && 
                            b.clientEmail === userAppt.clientEmail
                        );
                        
                        if (correctVersion) {
                            localStorage.setItem(userApptKey, JSON.stringify(correctVersion));
                        } else {
                            localStorage.removeItem(userApptKey);
                        }
                    }
                }
                
                return uniqueBookings;
            },

            checkUrlParameters: function() {
                const urlParams = new URLSearchParams(window.location.search);
                console.log("URL Parameters:", urlParams.toString());
                
                if (urlParams.get('payment') === 'success') {
                    console.log("Payment success detected in URL");
                    
                    window.history.replaceState({}, document.title, window.location.pathname);
                    
                    setTimeout(() => {
                        const tempBooking = sessionStorage.getItem('tempBooking');
                        console.log("tempBooking from sessionStorage:", tempBooking);
                        
                        if (tempBooking) {
                            try {
                                const bookingData = JSON.parse(tempBooking);
                                console.log("Parsed bookingData:", bookingData);
                                
                                if (!bookingData.amount && bookingData.price) {
                                    bookingData.amount = bookingData.price;
                                }
                                if (!bookingData.price && bookingData.amount) {
                                    bookingData.price = bookingData.amount;
                                }
                                
                                const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
                                const exists = allBookings.some(b => 
                                    b.id === bookingData.id || 
                                    (b.date === bookingData.date && 
                                     b.time === bookingData.time && 
                                     b.clientEmail === bookingData.clientEmail &&
                                     b.status !== 'Cancelled')
                                );
                                
                                if (!exists) {
                                    allBookings.push(bookingData);
                                    localStorage.setItem('allBookings', JSON.stringify(allBookings));
                                    
                                    if (AppState.currentUser && AppState.currentUser.email) {
                                        localStorage.setItem(`appt_${AppState.currentUser.email}`, JSON.stringify(bookingData));
                                    }
                                    
                                    console.log("Booking saved to localStorage:", bookingData);
                                }
                                
                                setTimeout(() => {
                                    console.log("Attempting to show receipt with:", bookingData);
                                    this.showReceipt(bookingData);
                                }, 300);
                                
                            } catch (e) {
                                console.error("Error processing tempBooking:", e);
                            }
                            
                            sessionStorage.removeItem('tempBooking');
                        } else {
                            console.log("No tempBooking found, checking for recent bookings");
                            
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
                
                all.forEach(booking => {
                    if (booking.status === 'Cancelled') {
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
                    
                    this.renderCalendar();
                    this.updateAppointmentWidget();
                }
            },

            showReceipt: function(booking) {
                this.closeAllModals();
                
                console.log("=== SHOWING RECEIPT ===");
                console.log("Full booking object:", JSON.stringify(booking, null, 2));
                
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
                
                console.log("Final formatted amount:", formattedAmount);
                console.log("Final service:", booking.service);
                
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
                
                console.log("Receipt displayed with:");
                console.log("- Service:", recServiceSpan?.innerText);
                console.log("- Amount:", recTotalSpan?.innerText);
                console.log("=== RECEIPT DISPLAYED ===");
            },

            closeReceipt: function() {
                document.getElementById('receiptModal').style.display = 'none';
                this.renderCalendar();
                this.updateAppointmentWidget();
                
                AppState.currentReceiptData = null;
            },

            downloadReceiptPDF: function() {
                if (!AppState.currentReceiptData) {
                    this.showAlert("Error", "No receipt data available.");
                    return;
                }
                
                const data = AppState.currentReceiptData;
                const booking = data.booking;
                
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

            cancelBookingRequest: function() {
                this.showConfirm("Cancel Appointment", "Are you sure you want to cancel? The booking fee is non-refundable.", () => {
                    const userApptKey = `appt_${AppState.currentUser.email}`;
                    const myAppt = JSON.parse(localStorage.getItem(userApptKey));
                    
                    console.log("Cancelling appointment:", myAppt);
                    
                    if (myAppt) {
                        let allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
                        console.log("All bookings before cancellation:", allBookings);
                        
                        const bookingIndex = allBookings.findIndex(b => b.id == myAppt.id);
                        
                        if (bookingIndex !== -1) {
                            console.log("Found booking at index:", bookingIndex);
                            
                            allBookings[bookingIndex].status = 'Cancelled';
                            
                            localStorage.setItem('allBookings', JSON.stringify(allBookings));
                            
                            console.log("All bookings after cancellation:", allBookings);
                        } else {
                            console.log("Booking not found in allBookings");
                        }
                        
                        localStorage.removeItem(userApptKey);
                        
                        console.log("Refreshing UI components...");
                        this.renderCalendar();
                        this.updateAppointmentWidget();
                        
                        this.showAlert("Cancelled", "Your appointment has been cancelled successfully.");
                    } else {
                        console.log("No active appointment found");
                        this.showAlert("Error", "No active appointment found.");
                    }
                });
            },

            // ----- BOOKING SUMMARY -----
            renderBookingSummary: function() {
                const tbody = document.getElementById('bookingTableBody');
                const countSpan = document.getElementById('bookingCount');
                const tableContainer = document.querySelector('.table-container');
                
                tbody.innerHTML = '';
                
                const all = JSON.parse(localStorage.getItem('allBookings')) || [];
                const user = all.filter(b => b.clientEmail === AppState.currentUser?.email);
                
                console.log("Rendering booking summary. User bookings:", user);
                
                countSpan.innerText = `${user.length} appointment(s)`;
                
                if (user.length > 15) {
                    tableContainer.style.maxHeight = '500px';
                    tableContainer.style.overflowY = 'auto';
                    tableContainer.classList.add('has-scroll');
                } else {
                    tableContainer.style.maxHeight = 'none';
                    tableContainer.style.overflowY = 'visible';
                    tableContainer.classList.remove('has-scroll');
                }
                
                const scrollIndicator = document.querySelector('.scroll-indicator');
                if (scrollIndicator) {
                    scrollIndicator.remove();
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
                        actions += `<button class="btn-action btn-rebooking" onclick="app.initiateRebooking('${b.id}')"><i class="fa-solid fa-calendar-check"></i> Reschedule</button>`;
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
                    
                    this.renderCalendar();
                    this.updateAppointmentWidget();
                    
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
                if (!AppState.currentUser || !AppState.currentUser.email) {
                    console.log("No current user found");
                    return;
                }
                
                const email = AppState.currentUser.email;
                
                const isSkipped = localStorage.getItem(`profile_skipped_${email}`);
                const isCompleted = localStorage.getItem(`profile_completed_${email}`);
                
                if (isCompleted || isSkipped) {
                    console.log("Profile already completed or skipped");
                    return;
                }

                let missingFields = [];
                
                if (!AppState.currentUser.fullName || AppState.currentUser.fullName.trim() === '') {
                    missingFields.push('fullName');
                }
                
                if (!AppState.currentUser.phone || AppState.currentUser.phone.trim() === '') {
                    missingFields.push('phone');
                }
                
                if (!AppState.currentUser.age || AppState.currentUser.age.toString().trim() === '') {
                    missingFields.push('age');
                }
                
                console.log("Current user data:", AppState.currentUser);
                console.log("Missing fields:", missingFields);
                
                if (missingFields.length > 0) {
                    console.log("Profile incomplete. Showing modal...");
                    
                    AppState.currentStep = 1;
                    AppState.tempProfileImage = null;
                    
                    this.prefillModalData();
                    
                    const modal = document.getElementById('profileCompletionModal');
                    if (modal) {
                        modal.style.display = 'flex';
                        this.updateStepIndicators();
                        console.log("Modal displayed");
                    } else {
                        console.error("Profile completion modal not found in DOM");
                    }
                } else {
                    console.log("Profile is complete");
                }
            },

            prefillModalData: function() {
                const nameInput = document.getElementById('modalName');
                const ageInput = document.getElementById('modalAge');
                const phoneInput = document.getElementById('modalPhone');
                const addressInput = document.getElementById('modalAddress');
                const allergiesInput = document.getElementById('modalAllergies');
                
                if (nameInput) nameInput.value = AppState.currentUser.fullName || "";
                if (ageInput) ageInput.value = AppState.currentUser.age || "";
                if (phoneInput) phoneInput.value = AppState.currentUser.phone || "";
                if (addressInput) addressInput.value = AppState.currentUser.address || "";
                if (allergiesInput) allergiesInput.value = AppState.currentUser.allergies || "";
                
                if (AppState.currentUser.profileImage) {
                    AppState.tempProfileImage = AppState.currentUser.profileImage;
                    
                    const profileImg = document.getElementById('profilePreviewImg');
                    const profileIcon = document.querySelector('#profileImagePreview i');
                    
                    if (profileImg) {
                        profileImg.src = AppState.currentUser.profileImage;
                        profileImg.style.display = 'block';
                    }
                    if (profileIcon) {
                        profileIcon.style.display = 'none';
                    }
                }
            },



            startCamera: function() {
    const video = document.getElementById('cameraPreview');
    const placeholder = document.getElementById('cameraPlaceholder');
    const startBtn = document.getElementById('startCameraBtn');
    const captureBtn = document.getElementById('capturePhotoBtn');
    const cameraError = document.getElementById('cameraError');
    
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })
            .then(function(stream) {
                AppState.cameraStream = stream;
                video.srcObject = stream;
                video.style.display = 'block';
                placeholder.style.display = 'none';
                startBtn.style.display = 'none';
                captureBtn.style.display = 'inline-block';
                cameraError.style.display = 'none';
                
                // Stop camera when modal closes
                video.addEventListener('loadedmetadata', function() {
                    video.play();
                });
            })
            .catch(function(err) {
                console.error("Camera error: ", err);
                cameraError.style.display = 'block';
                cameraError.innerText = 'Unable to access camera. Please ensure camera permissions are granted.';
            });
    } else {
        cameraError.style.display = 'block';
        cameraError.innerText = 'Camera not supported on this device.';
    }
},

capturePhoto: function() {
    const video = document.getElementById('cameraPreview');
    const canvas = document.getElementById('cameraCanvas');
    const capturedPreview = document.getElementById('capturedPreview');
    const capturedContainer = document.getElementById('capturedPreviewContainer');
    const cameraContainer = document.getElementById('cameraContainer');
    const captureBtn = document.getElementById('capturePhotoBtn');
    const retakeBtn = document.getElementById('retakePhotoBtn');
    const nextBtn = document.getElementById('nextFromPhotoBtn');
    const startBtn = document.getElementById('startCameraBtn');
    
    // Set canvas dimensions to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    // Draw video frame to canvas
    const context = canvas.getContext('2d');
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Convert to data URL
    const imageDataURL = canvas.toDataURL('image/jpeg');
    
    // Store in AppState
    AppState.tempProfileImage = imageDataURL;
    
    // Show preview
    capturedPreview.src = imageDataURL;
    capturedContainer.style.display = 'block';
    cameraContainer.style.display = 'none';
    
    // Update buttons
    captureBtn.style.display = 'none';
    retakeBtn.style.display = 'inline-block';
    startBtn.style.display = 'none';
    
    // Enable next button
    nextBtn.disabled = false;
    
    // Stop camera stream
    if (AppState.cameraStream) {
        AppState.cameraStream.getTracks().forEach(track => track.stop());
        AppState.cameraStream = null;
    }
    
    video.style.display = 'none';
},

retakePhoto: function() {
    const capturedContainer = document.getElementById('capturedPreviewContainer');
    const cameraContainer = document.getElementById('cameraContainer');
    const captureBtn = document.getElementById('capturePhotoBtn');
    const retakeBtn = document.getElementById('retakePhotoBtn');
    const startBtn = document.getElementById('startCameraBtn');
    const nextBtn = document.getElementById('nextFromPhotoBtn');
    const video = document.getElementById('cameraPreview');
    const placeholder = document.getElementById('cameraPlaceholder');
    
    // Hide preview, show camera container
    capturedContainer.style.display = 'none';
    cameraContainer.style.display = 'block';
    
    // Reset buttons
    captureBtn.style.display = 'none';
    retakeBtn.style.display = 'none';
    startBtn.style.display = 'inline-block';
    
    // Disable next button
    nextBtn.disabled = true;
    
    // Clear preview
    video.style.display = 'none';
    placeholder.style.display = 'flex';
    
    // Clear captured image
    AppState.tempProfileImage = null;
},

stopCamera: function() {
    if (AppState.cameraStream) {
        AppState.cameraStream.getTracks().forEach(track => track.stop());
        AppState.cameraStream = null;
    }
},



            nextStep: function() {
                if (AppState.currentStep === 1) {
                    const name = document.getElementById('modalName').value.trim();
                    const age = document.getElementById('modalAge').value.trim();
                    const phone = document.getElementById('modalPhone').value.trim();
                    
                    if (!name || !age || !phone) {
                        this.showAlert("Required", "Please fill in all required fields (Name, Age, and Phone Number).");
                        return;
                    }
                    
                    const phoneRegex = /^[0-9\s\-\(\)]+$/;
                    if (!phoneRegex.test(phone) || phone.replace(/\D/g, '').length < 10) {
                        this.showAlert("Invalid", "Please enter a valid phone number.");
                        return;
                    }
                    
                    this.updateSummary();
                }
                
                if (AppState.currentStep < 3) {
                    document.getElementById(`step${AppState.currentStep}`).classList.remove('active-step');
                    
                    AppState.currentStep++;
                    
                    document.getElementById(`step${AppState.currentStep}`).classList.add('active-step');
                    this.updateStepIndicators();
                }
            },

            prevStep: function() {
                if (AppState.currentStep > 1) {
                    document.getElementById(`step${AppState.currentStep}`).classList.remove('active-step');
                    
                    AppState.currentStep--;
                    
                    document.getElementById(`step${AppState.currentStep}`).classList.add('active-step');
                    this.updateStepIndicators();
                }
            },

            updateStepIndicators: function() {
                const indicators = document.querySelectorAll('.step-indicator');
                const progressLine = document.getElementById('progressLine');
                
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

            setupProfileImageListener: function() {
                const uploadInput = document.getElementById('profileImageUpload');
                if (uploadInput) {
                    uploadInput.addEventListener('change', (e) => {
                        const file = e.target.files[0];
                        if (file) {
                            if (!file.type.match('image.*')) {
                                this.showAlert("Error", "Please select an image file.");
                                return;
                            }
                            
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
                AppState.currentUser.fullName = document.getElementById('modalName').value;
                AppState.currentUser.age = document.getElementById('modalAge').value;
                AppState.currentUser.phone = document.getElementById('modalPhone').value;
                AppState.currentUser.address = document.getElementById('modalAddress').value;
                AppState.currentUser.allergies = document.getElementById('modalAllergies').value;
                if (AppState.tempProfileImage) AppState.currentUser.profileImage = AppState.tempProfileImage;

                sessionStorage.setItem('currentUser', JSON.stringify(AppState.currentUser));
                
                let allUsers = JSON.parse(localStorage.getItem('registeredUsers')) || [];
                const idx = allUsers.findIndex(u => u.email === AppState.currentUser.email);
                if (idx !== -1) {
                    allUsers[idx] = { ...allUsers[idx], ...AppState.currentUser };
                    localStorage.setItem('registeredUsers', JSON.stringify(allUsers));
                }

                localStorage.setItem(`profile_completed_${AppState.currentUser.email}`, "true");
                
                this.updateProfileAvatar();
                document.getElementById('dashName').innerText = AppState.currentUser.fullName.split(' ')[0];
                document.getElementById('profileCompletionModal').style.display = 'none';
                this.showAlert("Success", "Profile completed! You can now book appointments.");
            },

            skipProfileCompletion: function() {
                localStorage.setItem(`profile_skipped_${AppState.currentUser.email}`, "true");
                document.getElementById('profileCompletionModal').style.display = 'none';
            },

            showAppointmentDetails: function(appointment) {
                const d = new Date(appointment.date);
                const fDate = d.toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                });
                
                let statusClass = 'status-confirmed';
                let statusText = appointment.status || 'Confirmed';
                
                const modalContent = `
                    <div class="booking-details-modal">
                        <h3 style="color: var(--deep-navy); text-align: center; font-weight: bold;">Your Appointment</h3>
                        
                        <div style="background: linear-gradient(135deg, #f8f9ff 0%, #ffffff 100%); padding: 25px; border-radius: 15px; margin-bottom: 20px;">
                            <div style="display: flex; align-items: center; gap: 15px; margin-bottom: 20px;">
                                <div style="width: 50px; height: 50px; background: var(--accent-blue); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-size: 20px;">
                                    <i class="fa-solid fa-calendar-check"></i>
                                </div>
                                <div>
                                    <div style="color: var(--text-grey); font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Appointment Details</div>
                                    <div style="color: var(--deep-navy); font-size: 18px; font-weight: bold;">${fDate}</div>
                                </div>
                            </div>
                            
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 15px;">
                                <div style="background: white; padding: 15px; border-radius: 12px; text-align: center;">
                                    <div style="color: var(--text-grey); font-size: 11px; text-transform: uppercase; margin-bottom: 5px;">Time</div>
                                    <div style="color: var(--deep-navy); font-size: 16px; font-weight: bold;">${appointment.time}</div>
                                </div>
                                <div style="background: white; padding: 15px; border-radius: 12px; text-align: center;">
                                    <div style="color: var(--text-grey); font-size: 11px; text-transform: uppercase; margin-bottom: 5px;">Service</div>
                                    <div style="color: var(--deep-navy); font-size: 16px; font-weight: bold;">${appointment.service}</div>
                                </div>
                            </div>
                            
                            <div style="background: white; padding: 15px; border-radius: 12px; margin-bottom: 15px;">
                                <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                                    <span style="color: var(--text-grey);">Status:</span>
                                    <span class="status-badge ${statusClass}">${statusText}</span>
                                </div>
                                <div style="display: flex; justify-content: space-between;">
                                    <span style="color: var(--text-grey);">Amount:</span>
                                    <span style="color: var(--deep-navy); font-weight: bold;">₱${appointment.amount || appointment.price || 150}</span>
                                </div>
                            </div>
                            
                            ${appointment.notes ? `
                            <div style="background: #f0f4ff; padding: 15px; border-radius: 12px;">
                                <div style="color: var(--text-grey); font-size: 11px; text-transform: uppercase; margin-bottom: 8px;">Notes</div>
                                <div style="color: var(--deep-navy); font-style: italic;">"${appointment.notes}"</div>
                            </div>
                            ` : ''}
                        </div>
                    </div>
                `;
                
                const modal = document.createElement('div');
                modal.className = 'popup-overlay';
                modal.style.display = 'flex';
                modal.style.zIndex = '5000';
                modal.innerHTML = `
                    <div class="popup-box" style="max-width: 450px; padding: 30px;">
                        ${modalContent}
                        <div class="popup-actions" style="display: flex; gap: 15px; margin-top: 10px;">
                            <button class="btn-popup btn-cancel-popup" onclick="this.closest('.popup-overlay').remove()" style="flex: 1;">
                                Close
                            </button>
                            <button class="btn-popup btn-confirm" onclick="app.initiateRebookingFromCalendar('${appointment.id}'); this.closest('.popup-overlay').remove();" style="flex: 1; background: var(--deep-navy);">
                                <i class="fa-solid fa-calendar-check"></i> Reschedule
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

            initiateRebookingFromCalendar: function(id) {
                const all = JSON.parse(localStorage.getItem('allBookings')) || [];
                const booking = all.find(b => b.id == id);
                if (!booking || booking.status === 'Completed' || booking.status === 'Cancelled') {
                    this.showAlert("Cannot reschedule", "This appointment cannot be rescheduled.");
                    return;
                }
                
                AppState.rebooking.currentBookingId = id;
                AppState.rebooking.currentBookingDateStr = booking.date;
                AppState.rebooking.currentBookingTime = booking.time;
                AppState.rebooking.selectedDate = new Date(booking.date);
                AppState.rebooking.selectedTime = null;
                AppState.rebooking.rebookingMonth = new Date();
                
                const d = new Date(booking.date);
                document.getElementById('rebookingCurrentInfo').innerHTML = `
                    <div><strong>Date:</strong> ${d.toDateString()}</div>
                    <div><strong>Time:</strong> ${booking.time}</div>
                `;
                
                document.getElementById('rebookingModal').style.display = 'flex';
                this.renderRebookingDatePicker();
                this.updateRebookingTimeSlots(AppState.rebooking.selectedDate);
            },

            initiateRebooking: function(id) {
                const all = JSON.parse(localStorage.getItem('allBookings')) || [];
                const booking = all.find(b => b.id == id);
                if (!booking || booking.status==='Completed'||booking.status==='Cancelled') {
                    this.showAlert("Cannot reschedule","This appointment cannot be rescheduled."); 
                    return;
                }
                AppState.rebooking.currentBookingId = id;
                AppState.rebooking.currentBookingDateStr = booking.date;
                AppState.rebooking.currentBookingTime = booking.time;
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
                
                for (let i = 0; i < firstDay; i++) {
                    html += '<div style="visibility: hidden;"></div>';
                }
                
                for (let d = 1; d <= daysInMonth; d++) {
                    const date = new Date(year, m, d);
                    const dateStr = date.toDateString();
                    const isCurrent = dateStr === currentBookingDate.toDateString();
                    const isPast = date < today;
                    const full = active.filter(b => b.date === dateStr).length >= 3;
                    const selected = AppState.rebooking.selectedDate && 
                                    date.toDateString() === AppState.rebooking.selectedDate.toDateString();
                    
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
                
                AppState.rebooking.selectedTime = null;
                document.querySelectorAll('.minimalist-time-btn').forEach(b => {
                    b.classList.remove('selected');
                    b.style.background = '';
                    b.style.color = '';
                });
                
                this.updateRebookingTimeSlots(date);
                
                this.renderRebookingDatePicker();
            },

            updateRebookingTimeSlots: function(date) {
                if (!date) return;
                
                const dateStr = date.toDateString();
                const all = JSON.parse(localStorage.getItem('allBookings')) || [];
                const current = all.find(b => b.id == AppState.rebooking.currentBookingId);
                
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
                    
                    btn.disabled = false;
                    btn.classList.remove('selected');
                    btn.style.background = '';
                    btn.style.color = '';
                    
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
                
                document.querySelectorAll('.minimalist-time-btn').forEach(b => {
                    b.classList.remove('selected');
                    b.style.background = '';
                    b.style.color = '';
                    b.style.border = '1px solid #e0e0e0';
                });
                
                btn.classList.add('selected');
                btn.style.background = 'var(--deep-navy)';
                btn.style.color = 'white';
                btn.style.border = '1px solid var(--deep-navy)';
                
                AppState.rebooking.selectedTime = time;
                
                console.log("Time selected:", time);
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
                
                all[idx].date = dateStr;
                all[idx].time = newTime;
                all[idx].rescheduledReason = document.getElementById('rebookingReason').value;
                all[idx].status = 'Confirmed';
                all[idx].rescheduledAt = new Date().toISOString();
                
                localStorage.setItem('allBookings', JSON.stringify(all));
                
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
                
                this.updateAppointmentWidget();
                this.renderCalendar();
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
                
                document.querySelectorAll('.minimalist-time-btn').forEach(b => {
                    b.classList.remove('selected');
                    b.style.background = '';
                    b.style.color = '';
                    b.style.border = '1px solid #e0e0e0';
                    b.disabled = false;
                    b.innerText = b.id.includes('08') ? '08:00 AM' : 
                                 b.id.includes('12') ? '12:00 NN' : '04:00 PM';
                });
                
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
            closeModals: function() {
                document.querySelectorAll('.popup-overlay').forEach(m => {
                    if (m.id !== 'alertPopup' && m.id !== 'confirmPopup') m.style.display = 'none';
                });
            },

            cleanupOldCancelledAppointments: function() {
                const all = JSON.parse(localStorage.getItem('allBookings')) || [];
                const updated = all.filter(b => {
                    if (b.status === 'Cancelled') {
                        const d = new Date(b.date); 
                        const diff = (new Date() - d) / (1000*60*60*24);
                        return diff <= 30;
                    }
                    return true;
                });
                if (updated.length !== all.length) localStorage.setItem('allBookings', JSON.stringify(updated));
            },

            logoutRequest: function() {
                this.showConfirm("Log Out","Are you sure?",()=>{ 
                    sessionStorage.clear(); 
                    window.location.href="../../templates/auth/login.html"; 
                });
            }
        };
        document.addEventListener('DOMContentLoaded', () => app.init());
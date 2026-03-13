window.app = window.app || {};

Object.assign(window.app, {

    // --- HELPER: Get Slots (Unchanged) ---
    getSlotsForDate: function(dateObj) {
        const dateStr = dateObj.toDateString();
        const dayOfWeek = dateObj.getDay(); 
        
        let baseSlots = [];
        if (dayOfWeek === 0) {
            baseSlots = ["11:00 AM", "02:30 PM"]; 
        } else if (dayOfWeek === 1) {
            baseSlots = ["09:00 AM", "12:00 NN"]; 
        } else {
            baseSlots = ["08:00 AM", "12:00 NN", "04:00 PM"]; 
        }

        let customSlots = JSON.parse(localStorage.getItem('bleumCustomSlots')) || [];
        let dateCustom = customSlots.filter(s => s.date === dateStr).map(s => s.time);
        
        let removedSlots = JSON.parse(localStorage.getItem('bleumRemovedSlots')) || [];
        let dateRemoved = removedSlots.filter(s => s.date === dateStr).map(s => s.time);

        let combined = [...new Set([...baseSlots, ...dateCustom])];
        combined = combined.filter(time => !dateRemoved.includes(time));
        
        combined.sort((a, b) => this.parseTimeStr(a) - this.parseTimeStr(b));
        return combined;
    },

    // --- UPDATED: Check for Pending Booking + Image + Title ---
    checkPendingBooking: function() {
        const pendingService = sessionStorage.getItem('pendingBookingService');
        const pendingImage = sessionStorage.getItem('pendingBookingImage');
        const pendingTitle = sessionStorage.getItem('pendingBookingTitle'); // NEW: Get Title
        
        if (pendingService) {
            const services = JSON.parse(localStorage.getItem('bleumServices')) || [];
            let serviceData = services.find(s => s.name === pendingService);
            
            if (!serviceData) {
                serviceData = services.find(s => s.name === "Soft Gel Extensions") || { name: pendingService, price: "0", desc: "Custom Service" };
            }

            if (serviceData) {
                document.getElementById('previewServiceName').innerText = serviceData.name;
                
                // NEW: Show Design Title in Preview
                const titleEl = document.getElementById('previewDesignTitle');
                if (pendingTitle) {
                    titleEl.innerText = `Design: ${pendingTitle}`;
                    titleEl.style.display = 'block';
                } else {
                    titleEl.style.display = 'none';
                }

                document.getElementById('previewServicePrice').innerText = `₱${parseFloat(serviceData.price).toFixed(2)}`;
                document.getElementById('previewServiceDesc').innerText = serviceData.desc || "Selected from Gallery";
                
                const imgContainer = document.getElementById('previewImageContainer');
                const imgEl = document.getElementById('previewServiceImg');
                if (pendingImage) {
                    imgEl.src = pendingImage;
                    imgContainer.style.display = 'block';
                } else {
                    imgContainer.style.display = 'none';
                }

                const modal = document.getElementById('servicePreviewModal');
                modal.style.display = 'flex';
            }
        }
    },

    closeServicePreview: function() {
        document.getElementById('servicePreviewModal').style.display = 'none';
    },

    // --- RENDER SERVICES ---
    renderServices: function() {
        const container = document.getElementById('servicesGrid'); 
        if (!container) return;

        container.innerHTML = '';
        
        // Fetch services managed by admin_services.js
        let services = [];
        try {
            services = JSON.parse(localStorage.getItem('bleumServices')) || [];
        } catch (e) {
            console.error("Error parsing bleumServices:", e);
        }

        // Filter only Active services
        const activeServices = services.filter(s => s.status === 'Active');

        if (activeServices.length === 0) {
            container.innerHTML = '<p style="text-align:center; width:100%; color:#888;">No active services available at the moment.</p>';
            return;
        }

        // Render each active service as a selectable card
        activeServices.forEach(service => {
            const card = document.createElement('div');
            card.className = 'service-card'; 
            card.dataset.serviceName = service.name;
            card.dataset.price = service.price || "0";
            card.dataset.downpayment = service.downpayment || "0";
            
            const priceDisplay = parseFloat(service.price || 0).toFixed(0);
            const dpVal = parseFloat(service.downpayment || 0);
            const dpDisplay = dpVal.toFixed(0);
            
            const dpHtml = dpVal > 0 
                ? `<span class="dp-label">DP: ₱${dpDisplay}</span>`
                : `<span class="no-dp-label">No DP</span>`;

            card.innerHTML = `
                <div class="service-name">${service.name}</div>
                <div class="service-price-wrapper">
                    <div class="service-price-main">₱${priceDisplay}</div>
                    ${dpHtml}
                </div>
            `;
            
            card.onclick = () => this.selectService(card);
            container.appendChild(card);
        });
    },

    // --- MAIN BOOKING MODAL LOGIC (UPDATED PERSISTENCE) ---
    openBookingModal: function(day) {
        const user = this.state.currentUser;

        // 1. Profile Completion Check
        // We check for: First Name + Surname (via fullName split), Phone, Age, Sex, and Profile Photo
        const nameParts = (user.fullName || "").trim().split(' ');
        const hasBothNames = nameParts.length >= 2 && nameParts[0] !== "" && nameParts[1] !== "";
        
        const requiredFields = ['phone', 'age', 'sex', 'profileImage'];
        const otherFieldsIncomplete = requiredFields.some(field => {
            const value = user[field];
            return !value || value.toString().trim() === "";
        });

        if (!hasBothNames || otherFieldsIncomplete) {
            this.showConfirm(
                "Profile Incomplete (Action Required)",
                "You must reach 100% profile completion to book. Please ensure your First Name, Surname, Phone, Age, Sex, and Profile Photo are updated.",
                () => {
                    // Redirect to the account page so they can finish their profile
                    window.location.href = 'client_account.html';
                }
            );
            return; // Halt the booking process
        }

        // 2. Existing Active Booking Check
        const currentUserEmail = user?.email;
        const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
        
        const hasActiveBooking = allBookings.some(b => 
            b.clientEmail === currentUserEmail && 
            ['Pending', 'Confirmed', 'Reschedule Pending'].includes(b.status)
        );

        if (hasActiveBooking) {
            this.showAlert("Action Denied", "You already have an active appointment.");
            sessionStorage.removeItem('pendingBookingService');
            sessionStorage.removeItem('pendingBookingImage');
            sessionStorage.removeItem('pendingBookingTitle');
            return;
        }

        // 3. Open Modal and Setup Date
        this.closeModals(); 
        this.renderServices();
        
        this.state.selectedDateObj = new Date(this.state.currentDate.getFullYear(), this.state.currentDate.getMonth(), day);
        const dateStr = this.state.selectedDateObj.toDateString();
        
        const dateDisplay = document.getElementById('selectedDateDisplay');
        if (dateDisplay) dateDisplay.innerText = dateStr;
        
        // --- Logic to generate slots ---
        const slotsContainer = document.getElementById('timeSlotsContainer');
        if(slotsContainer) {
            slotsContainer.innerHTML = ''; 
            const potentialSlots = this.getSlotsForDate(this.state.selectedDateObj);
            const dayBookings = allBookings.filter(b => b.date === dateStr && b.status !== 'Cancelled');
            const takenTimes = dayBookings.map(b => b.time);
            const now = new Date();
            const isToday = dateStr === now.toDateString();
            const currentHour = now.getHours() + (now.getMinutes() / 60);

            potentialSlots.forEach(slot => {
                const btn = document.createElement('button');
                btn.className = 'time-btn';
                btn.innerText = slot;
                const isTaken = takenTimes.includes(slot);
                let slotHour = this.parseTimeStr(slot);
                let cutoffHour = slotHour - 1; 
                const isPastCutoff = isToday && (currentHour >= cutoffHour);
                const isPastDate = this.state.selectedDateObj < new Date(now.getFullYear(), now.getMonth(), now.getDate());

                if (isTaken || isPastCutoff || isPastDate) {
                    btn.disabled = true;
                    btn.style.opacity = '0.5';
                    btn.style.textDecoration = 'line-through';
                } else {
                    btn.onclick = () => this.selectTime(btn, slot);
                }
                slotsContainer.appendChild(btn);
            });
        }

        this.state.selectedTime = null;
        document.getElementById('bookingModal').style.display = 'flex';

        // 4. Auto-Apply Pending Items (from Gallery/Services page)
        const pendingService = sessionStorage.getItem('pendingBookingService');
        const pendingImage = sessionStorage.getItem('pendingBookingImage');
        const pendingTitle = sessionStorage.getItem('pendingBookingTitle');

        if (pendingService) {
            setTimeout(() => {
                const cards = document.querySelectorAll('.service-card');
                let targetCard = null;
                cards.forEach(card => {
                    if (card.dataset.serviceName === pendingService) targetCard = card;
                });

                if (targetCard) {
                    this.selectService(targetCard);
                    const titleEl = document.getElementById('selectedDesignTitle');
                    if (pendingTitle && titleEl) {
                        titleEl.innerText = `Design: ${pendingTitle}`;
                        titleEl.style.display = 'block';
                    }
                }

                if (pendingImage) {
                    this.state.uploadedImage = pendingImage;
                    const previewImg = document.getElementById('designPreview');
                    const previewContainer = document.getElementById('imagePreviewContainer');
                    if(previewImg && previewContainer) {
                        previewImg.src = pendingImage;
                        previewContainer.style.display = 'block';
                    }
                }
            }, 50);
        }
    },

    selectTime: function(btn, time) {
        if(btn.disabled) return;
        this.state.selectedTime = time;
        const container = document.getElementById('timeSlotsContainer');
        if(container) container.querySelectorAll('.time-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
    },

    selectService: function(card) {
        document.querySelectorAll('.service-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');

        const name = card.dataset.serviceName;
        const price = parseFloat(card.dataset.price);
        const dp = parseFloat(card.dataset.downpayment);

        document.getElementById('selectedServiceSummary').style.display = 'block';
        document.getElementById('selectedServiceName').innerText = name;
        
        const pStr = price.toFixed(0);
        const dStr = dp.toFixed(0);
        
        const proceedBtn = document.querySelector('#bookingModal .btn-confirm');
        if (proceedBtn) {
            proceedBtn.innerText = dp > 0 ? "Proceed to Payment" : "Book Now";
        }
        
        const priceEl = document.getElementById('selectedServicePrice');
        if (dp > 0) {
            priceEl.innerHTML = `Total: ₱${pStr} <span style='color:#d32f2f; margin-left:10px;'>(DP: ₱${dStr})</span>`;
        } else {
            priceEl.innerHTML = `Total: ₱${pStr}`;
        }
    },

    handleImageUpload: function(input) {
        if (input.files && input.files[0]) {
            const file = input.files[0];
            const reader = new FileReader();
            reader.onload = (e) => {
                this.state.uploadedImage = e.target.result;
                const previewImg = document.getElementById('designPreview');
                const previewContainer = document.getElementById('imagePreviewContainer');
                const uploadText = document.getElementById('uploadText');
                if(previewImg) {
                    previewImg.src = e.target.result;
                    previewContainer.style.display = 'block';
                    if(uploadText) uploadText.innerText = "Change Image";
                }
            };
            reader.readAsDataURL(file);
        }
    },

    clearUpload: function() {
        const input = document.getElementById('designImage');
        if(input) input.value = '';
        this.state.uploadedImage = null;
        document.getElementById('imagePreviewContainer').style.display = 'none';
        document.getElementById('uploadText').innerText = "Upload Design (JPG/PNG only)";
    },

    proceedToPaymentPage: function() {
        if (!this.state.selectedTime) { 
            this.showAlert("Missing Information", "Please select a time slot."); 
            return; 
        }
        const selectedServiceCard = document.querySelector('.service-card.selected');
        if (!selectedServiceCard) { 
            this.showAlert("Missing Information", "Please select a service."); 
            return; 
        }

        const serviceName = selectedServiceCard.dataset.serviceName;
        const totalCost = parseFloat(selectedServiceCard.dataset.price);
        const downpayment = parseFloat(selectedServiceCard.dataset.downpayment || 0);
        
        const payNowAmount = downpayment > 0 ? downpayment : totalCost;

        // NEW: Get Design Title if available
        const pendingTitle = sessionStorage.getItem('pendingBookingTitle') || '';
        const notes = document.getElementById('bookingNotes').value;
        const finalNotes = pendingTitle ? `(Design: ${pendingTitle}) ${notes}` : notes;

        const bookingData = {
            id: Date.now(),
            date: this.state.selectedDateObj.toDateString(),
            time: this.state.selectedTime,
            service: serviceName,
            price: totalCost,
            downpayment: downpayment,
            amount: payNowAmount,    
            notes: finalNotes,
            referenceImage: this.state.uploadedImage,
            clientName: this.state.currentUser.fullName,
            clientEmail: this.state.currentUser.email,
            clientPhone: this.state.currentUser.phone
        };

        if (downpayment <= 0) {
            this.showConfirm(
                "Confirm Booking",
                `You are booking ${serviceName} on ${bookingData.date} at ${bookingData.time}.\n\nTotal: ₱${totalCost.toFixed(2)}`,
                () => {
                    this.finalizeDirectBooking(bookingData);
                }
            );
        } else {
            // Clear storage if going to payment page (assuming payment success cleans up or redirect happens)
            sessionStorage.removeItem('pendingBookingService');
            sessionStorage.removeItem('pendingBookingImage');
            sessionStorage.removeItem('pendingBookingTitle');
            
            sessionStorage.setItem('tempBooking', JSON.stringify(bookingData));
            window.location.href = 'client_payment.html';
        }
    },

    finalizeDirectBooking: function(bookingData) {
        // Clear Storage on Success
        sessionStorage.removeItem('pendingBookingService');
        sessionStorage.removeItem('pendingBookingImage');
        sessionStorage.removeItem('pendingBookingTitle');

        const refNum = 'BLM' + Date.now().toString().slice(-6) + Math.floor(Math.random() * 100);
        
        const finalBooking = {
            ...bookingData,
            referenceNumber: refNum,
            status: 'Confirmed',
            paymentStatus: 'Pending', 
            amountPaid: 0,
            balance: bookingData.price,
            paymentMethod: 'Cash',
            bookedAt: new Date().toISOString()
        };

        let allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
        allBookings.push(finalBooking);
        localStorage.setItem('allBookings', JSON.stringify(allBookings));

        const transactionRecord = {
            referenceNumber: refNum,
            timestamp: new Date().toISOString(),
            clientName: bookingData.clientName,
            service: bookingData.service,
            method: 'Cash (Salon)',
            amount: 0, 
            type: 'Booking (Pay at Salon)',
            status: 'Pending'
        };
        let adminReceipts = JSON.parse(localStorage.getItem('adminReceipts')) || [];
        adminReceipts.push(transactionRecord);
        localStorage.setItem('adminReceipts', JSON.stringify(adminReceipts));

        this.closeModals();
        this.showAlert("Success", "Appointment Booked Successfully!");
        this.updateAppointmentWidget();
        this.renderCalendar();
    },

    cancelBookingRequest: function(id) {
        this.showConfirm(
            "Cancel Appointment",
            "Are you sure you want to cancel?\n\nIMPORTANT: Downpayments are NON-REFUNDABLE.",
            () => {
                let allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
                const idx = allBookings.findIndex(b => b.id == id);
                
                if(idx !== -1) {
                    const booking = allBookings[idx];
                    let adminReceipts = JSON.parse(localStorage.getItem('adminReceipts')) || [];
                    
                    const cancellationReceipt = {
                        referenceNumber: booking.referenceNumber || ('REF-' + booking.id),
                        timestamp: new Date().toISOString(),
                        clientName: booking.clientName,
                        service: booking.service,
                        method: booking.paymentMethod || 'GCash',
                        amount: 0, 
                        type: 'Cancellation',
                        status: 'Cancelled (Non-Refundable)', 
                        notes: 'Booking cancelled by client via Dashboard.'
                    };

                    adminReceipts.push(cancellationReceipt);
                    localStorage.setItem('adminReceipts', JSON.stringify(adminReceipts));

                    booking.status = 'Cancelled';
                    booking.cancelledAt = new Date().toISOString();
                    
                    localStorage.setItem('allBookings', JSON.stringify(allBookings));
                    
                    this.showAlert("Success", "Appointment cancelled.");
                    this.updateAppointmentWidget(); 
                    this.renderCalendar(); 
                }
            }
        );
    }
});
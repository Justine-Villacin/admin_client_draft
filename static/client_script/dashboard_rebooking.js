window.app = window.app || {};

Object.assign(window.app, {
    
    rebookingState: {
        bookingId: null,
        selectedDateObj: null,
        selectedTime: null
    },

    openRebookingModal: function(bookingId) {
        const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
        const booking = allBookings.find(b => b.id == bookingId);
        
        if(!booking) {
            this.showAlert("Error", "Booking not found.");
            return;
        }

        // --- ENFORCE ONE-TIME REBOOKING POLICY ---
        if(booking.hasRescheduled) {
            this.showAlert(
                "Reschedule Limit Reached", 
                "You have already rescheduled this appointment once.\n\nIf you wish to rebook again, please coordinate or contact the admin via our Facebook page or contact number for assistance."
            );
            return;
        }

        this.rebookingState.bookingId = bookingId;
        
        const displayEl = document.getElementById('rebookingCurrentInfo');
        if(displayEl) {
            displayEl.innerHTML = `
                <div style="font-weight: 700; margin-bottom: 5px; ">Current Schedule:</div>
                <div style="font-size: 15px; margin-bottom: 12px;">${booking.date} @ ${booking.time}</div>
                <div style="font-size: 11px; color: #d32f2f; background: #fff5f5; padding: 10px; border-radius: 6px; border: 1px dashed #feb2b2; text-align: left; line-height: 1.4;">
                    <i class="fa-solid fa-circle-info" style="margin-right: 5px;"></i>
                    <strong>Note:</strong> You are only allowed to reschedule an appointment <strong>ONCE</strong>.
                </div>
            `;
        }

        const modal = document.getElementById('rebookingModal');
        if(modal) {
            modal.style.display = 'flex';
            this.renderRebookingDateSelector(); 
        }
    },

    closeRebookingModal: function() {
        const modal = document.getElementById('rebookingModal');
        if(modal) modal.style.display = 'none';
        this.rebookingState.selectedTime = null;
        this.rebookingState.selectedDateObj = null;
    },

    renderRebookingDateSelector: function() {
        const dateInput = document.getElementById('rebookDateInput');
        if(dateInput) {
            const now = new Date();
            // Format YYYY-MM-DD for input min attribute (prevent past dates)
            const localISO = new Date(now.getTime() - (now.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
            dateInput.min = localISO;
            dateInput.value = ''; 
            
            dateInput.onchange = (e) => {
                if(e.target.value) {
                    const parts = e.target.value.split('-');
                    // Create date object (Month is 0-indexed)
                    const dateObj = new Date(parts[0], parts[1]-1, parts[2]);

                    this.rebookingState.selectedDateObj = dateObj;
                    this.renderRebookingSlots(dateObj);
                }
            };
        }
        const container = document.getElementById('rebookSlotsContainer');
        if (container) {
            container.innerHTML = '<p style="color: var(--text-grey, #718096); font-size: 13px; grid-column: span 3; text-align: center; padding: 10px 0;">Select a date to view times.</p>';
        }
    },

    renderRebookingSlots: function(dateObj) {
        const container = document.getElementById('rebookSlotsContainer');
        if(!container) return;
        container.innerHTML = '';

        const potentialSlots = typeof this.getSlotsForDate === 'function' ? 
            this.getSlotsForDate(dateObj) : 
            ["08:00 AM", "12:00 NN", "04:00 PM"];
        
        const dateStr = dateObj.toDateString();
        const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
        
        // --- Get the current booking to mark the specific time they are currently holding ---
        const currentBooking = allBookings.find(b => b.id == this.rebookingState.bookingId);

        // Find bookings for that day to block taken slots
        const dayBookings = allBookings.filter(b => b.date === dateStr && b.status !== 'Cancelled');
        
        // Filter out current booking ID from taken times (so they don't block themselves from the day)
        const takenTimes = dayBookings
            .filter(b => b.id != this.rebookingState.bookingId) 
            .map(b => b.time);

        const now = new Date();
        const isToday = dateStr === now.toDateString();
        const currentHour = now.getHours() + (now.getMinutes() / 60);

        if (potentialSlots.length === 0) {
            container.innerHTML = '<p style="color:#d32f2f; font-size:13px; grid-column: span 3; text-align: center; padding: 10px 0;">No slots available on this date.</p>';
            return;
        }

        // Generate clean, outlined buttons
        potentialSlots.forEach(slot => {
            const btn = document.createElement('button');
            btn.className = 'time-btn'; 
            btn.innerText = slot;
            
            btn.style.padding = '12px 10px';
            btn.style.border = '1px solid #e2e8f0';
            btn.style.borderRadius = '8px';
            btn.style.background = '#ffffff';
            btn.style.color = 'var(--deep-navy, #1a237e)';
            btn.style.fontSize = '12px';
            btn.style.fontWeight = '600';
            btn.style.cursor = 'pointer';
            btn.style.transition = 'all 0.2s';

            // Check if this slot belongs to the user's current exact booking
            const isCurrentSlot = (currentBooking && dateStr === currentBooking.date && slot === currentBooking.time);

            const isTaken = takenTimes.includes(slot);
            let slotHour = typeof this.parseTimeStr === 'function' ? this.parseTimeStr(slot) : parseInt(slot.split(':')[0]) + (slot.includes('PM') && !slot.includes('12') ? 12 : 0);
            let cutoffHour = slotHour - 1;
            
            const isPastCutoff = isToday && (currentHour >= cutoffHour);
            const isPastDate = dateObj < new Date(now.getFullYear(), now.getMonth(), now.getDate());

            if (isCurrentSlot) {
                // Mark the specific currently booked time
                btn.innerText = slot + "\n(Current)";
                btn.style.fontSize = '10px';
                btn.style.lineHeight = '1.3';
                btn.disabled = true;
                btn.style.opacity = '0.7';
                btn.style.background = '#e0e7ff'; // Gentle highlight to differentiate
                btn.style.borderColor = '#c7d2fe';
                btn.style.cursor = 'not-allowed';
            } else if (isTaken || isPastCutoff || isPastDate) {
                // Standard disabled times
                btn.disabled = true;
                btn.style.opacity = '0.4';
                btn.style.background = '#f8f9ff';
                btn.style.cursor = 'not-allowed';
            } else {
                // Active, available times
                btn.onmouseover = () => { 
                    if(!btn.classList.contains('selected')) { 
                        btn.style.borderColor = 'var(--deep-navy, #1a237e)'; 
                    } 
                };
                btn.onmouseout = () => { 
                    if(!btn.classList.contains('selected')) { 
                        btn.style.borderColor = '#e2e8f0'; 
                    } 
                };
                
                btn.onclick = () => {
                    container.querySelectorAll('.time-btn').forEach(b => {
                        b.classList.remove('selected');
                        if(!b.disabled) {
                            b.style.background = '#ffffff';
                            b.style.color = 'var(--deep-navy, #1a237e)';
                            b.style.borderColor = '#e2e8f0';
                        }
                    });
                    
                    btn.classList.add('selected');
                    btn.style.background = 'var(--deep-navy, #1a237e)';
                    btn.style.color = 'white';
                    btn.style.borderColor = 'var(--deep-navy, #1a237e)';
                    
                    this.rebookingState.selectedTime = slot;
                };
            }
            container.appendChild(btn);
        });
    },

    confirmRebooking: function() {
        if(!this.rebookingState.selectedTime || !this.rebookingState.selectedDateObj) {
            this.showAlert("Missing Information", "Please select a new date and time to continue.");
            return;
        }

        const newDate = this.rebookingState.selectedDateObj.toDateString();
        const newTime = this.rebookingState.selectedTime;

        let allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
        const idx = allBookings.findIndex(b => b.id == this.rebookingState.bookingId);

        if(idx !== -1) {
            // --- STORE ORIGINAL DATA FOR SAFE ADMIN REVERTING ---
            allBookings[idx].originalDate = allBookings[idx].date;
            allBookings[idx].originalTime = allBookings[idx].time;

            // Update the Booking to the new requested details
            allBookings[idx].date = newDate;
            allBookings[idx].time = newTime;
            
            // --- SET FLAG TO PREVENT FUTURE REBOOKING ---
            allBookings[idx].hasRescheduled = true;
            
            // Set status to Reschedule Pending so Admin knows it requires approval
            allBookings[idx].status = 'Reschedule Pending';
            
            // Add an internal note for history
            const reschedNote = `[Rescheduled by Client on ${new Date().toLocaleDateString()}: Moved from ${allBookings[idx].originalDate} @ ${allBookings[idx].originalTime}]`;
            allBookings[idx].notes = allBookings[idx].notes ? allBookings[idx].notes + "\n" + reschedNote : reschedNote;

            localStorage.setItem('allBookings', JSON.stringify(allBookings));
            
            // Alert user of successful reschedule request
            this.showAlert("Reschedule Requested", `Your request to move your appointment to ${newDate} at ${newTime} has been submitted.\n\nStatus is now PENDING. Please wait for Admin approval.`);
            
            this.closeRebookingModal();
            
            // Refresh Dashboard UI
            if(typeof this.updateAppointmentWidget === 'function') this.updateAppointmentWidget(); 
            if(typeof this.renderCalendar === 'function') this.renderCalendar(); 
        } else {
            this.showAlert("Error", "Original booking could not be found.");
        }
    }
});
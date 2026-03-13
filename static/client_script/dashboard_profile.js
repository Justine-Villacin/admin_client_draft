window.profileManager = {
    step: 1,
    stream: null,
    tempImage: null,

    // Helper to get user consistently with client_account.js logic
    getCurrentUser: function() {
        if (window.app && window.app.state && window.app.state.currentUser) {
            return window.app.state.currentUser;
        }
        const stored = sessionStorage.getItem('currentUser');
        return stored ? JSON.parse(stored) : {};
    },

    // Helper function to use the custom alert popup instead of native browser alerts
    showAlert: function(message, title = "Notification") {
        const alertBox = document.getElementById('alertPopup');
        if (alertBox) {
            const titleEl = document.getElementById('alertTitle');
            const msgEl = document.getElementById('alertMessage');
            if(titleEl) titleEl.innerText = title;
            if(msgEl) msgEl.innerText = message;
            alertBox.style.display = 'flex';
        } else {
            // Fallback if alert modal doesn't exist in DOM
            alert(title + ": " + message);
        }
    },

    showModal: function() {
        // Reset state
        this.step = 1;
        this.tempImage = null;
        this.updateUI();
        
        // Prefill all available data from account/session
        const user = this.getCurrentUser();
        if(user) {
            if(document.getElementById('modalName')) document.getElementById('modalName').value = user.fullName || "";
            if(document.getElementById('modalPhone')) document.getElementById('modalPhone').value = user.phone || "";
            if(document.getElementById('modalAge')) document.getElementById('modalAge').value = user.age || "";
            if(document.getElementById('modalSex')) document.getElementById('modalSex').value = user.sex || "";
            if(document.getElementById('modalAddress')) document.getElementById('modalAddress').value = user.address || "";
            if(document.getElementById('modalAllergies')) document.getElementById('modalAllergies').value = user.allergies || "";
        }
        
        const modal = document.getElementById('profileCompletionModal');
        if(modal) modal.style.display = 'flex';
    },

    nextStep: function() {
        if(this.step === 1) {
            // Validation
            const name = document.getElementById('modalName') ? document.getElementById('modalName').value.trim() : '';
            const phone = document.getElementById('modalPhone') ? document.getElementById('modalPhone').value.trim() : '';
            const age = document.getElementById('modalAge') ? document.getElementById('modalAge').value.trim() : '';
            
            if(!name || !phone || !age) { 
                this.showAlert("Please fill in your Full Name, Age, and Phone Number to continue.", "Required Fields"); 
                return; 
            }
            
            // Save to temporary session state to align with account logic
            const user = this.getCurrentUser();
            user.fullName = name;
            user.phone = phone;
            user.age = age;
            
            if(document.getElementById('modalSex')) user.sex = document.getElementById('modalSex').value;
            if(document.getElementById('modalAddress')) user.address = document.getElementById('modalAddress').value.trim();
            if(document.getElementById('modalAllergies')) user.allergies = document.getElementById('modalAllergies').value.trim();
            
            // Sync back to whichever state container is active
            if (window.app && window.app.state) window.app.state.currentUser = user;
            sessionStorage.setItem('currentUser', JSON.stringify(user));
            
            // Update Summary UI
            if(document.getElementById('summaryName')) document.getElementById('summaryName').innerText = name;
            if(document.getElementById('summaryAgePhone')) document.getElementById('summaryAgePhone').innerText = `${age} yrs • ${phone}`;
        }
        
        this.step++;
        this.updateUI();
        
        // Progress Line Update
        const progressLine = document.getElementById('profileProgressLine');
        if(progressLine) progressLine.style.width = (this.step === 2 ? '50%' : '100%');
    },

    prevStep: function() {
        this.step--;
        this.updateUI();
        const progressLine = document.getElementById('profileProgressLine');
        if(progressLine) progressLine.style.width = (this.step === 1 ? '0%' : '50%');
    },

    updateUI: function() {
        // Hide all steps
        document.querySelectorAll('.step-content').forEach(el => {
            el.classList.remove('active-step');
            el.style.display = 'none';
        });
        document.querySelectorAll('.step-indicator').forEach(el => el.classList.remove('active', 'completed'));

        // Show current
        const currentContent = document.getElementById(`profStep${this.step}`);
        if(currentContent) {
            currentContent.classList.add('active-step');
            currentContent.style.display = 'block';
        }
        
        // Update indicator states logically
        document.querySelectorAll('.step-indicator').forEach(el => {
            const stepNum = parseInt(el.getAttribute('data-step') || el.innerText); 
            if (stepNum === this.step) {
                el.classList.add('active');
            } else if (stepNum < this.step) {
                el.classList.add('completed');
            }
        });
    },

    // Camera Logic mapped closely to client_account behavior
    startCamera: function() {
        const video = document.getElementById('cameraPreview');
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            this.showAlert("Your browser does not support camera access.", "Not Supported");
            return;
        }

        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
            .then(stream => {
                this.stream = stream;
                if(video) {
                    video.srcObject = stream;
                    video.style.display = 'block';
                    video.play();
                }
                
                const placeholder = document.getElementById('cameraPlaceholder');
                const startBtn = document.getElementById('startCameraBtn');
                const captureBtn = document.getElementById('capturePhotoBtn');
                const capturedPreview = document.getElementById('capturedPreview');
                
                if(placeholder) placeholder.style.display = 'none';
                if(startBtn) startBtn.style.display = 'none';
                if(captureBtn) captureBtn.style.display = 'inline-block';
                if(capturedPreview) capturedPreview.style.display = 'none';
            })
            .catch(err => {
                this.showAlert("Unable to access the camera. Please check your browser permissions.", "Camera Error");
                console.error("Camera error: ", err);
            });
    },

    capturePhoto: function() {
        const video = document.getElementById('cameraPreview');
        const canvas = document.getElementById('cameraCanvas');
        if(!video || !canvas || video.videoWidth === 0) return;

        canvas.width = video.videoWidth; 
        canvas.height = video.videoHeight;
        canvas.getContext('2d').drawImage(video, 0, 0);
        
        this.tempImage = canvas.toDataURL('image/png'); // Syncing format with client_account
        
        const capturedPreview = document.getElementById('capturedPreview');
        if(capturedPreview) capturedPreview.src = this.tempImage;
        
        const summaryImg = document.getElementById('summaryPreviewImg');
        if(summaryImg) {
            summaryImg.src = this.tempImage;
            summaryImg.style.display = 'block';
        }
        
        // UI toggle
        video.style.display = 'none';
        if(capturedPreview) capturedPreview.style.display = 'block';
        
        const captureBtn = document.getElementById('capturePhotoBtn');
        const retakeBtn = document.getElementById('retakePhotoBtn');
        const nextBtn = document.getElementById('nextFromPhotoBtn');
        
        if(captureBtn) captureBtn.style.display = 'none';
        if(retakeBtn) retakeBtn.style.display = 'inline-block';
        if(nextBtn) nextBtn.disabled = false;
        
        this.stopCameraStream();
    },

    retakePhoto: function() {
        this.startCamera();
        const retakeBtn = document.getElementById('retakePhotoBtn');
        const nextBtn = document.getElementById('nextFromPhotoBtn');
        
        if(retakeBtn) retakeBtn.style.display = 'none';
        if(nextBtn) nextBtn.disabled = true;
    },
    
    stopCameraStream: function() {
        if(this.stream) {
            this.stream.getTracks().forEach(t => t.stop());
            this.stream = null;
        }
    },

    completeProfile: function() {
        const user = this.getCurrentUser();
        
        if(this.tempImage) {
            user.profileImage = this.tempImage;
        }
        
        // Update SessionStorage deeply
        sessionStorage.setItem('currentUser', JSON.stringify(user));
        
        // Update App state if present
        if (window.app && window.app.state) {
            window.app.state.currentUser = user;
        }
        
        // Update LocalStorage (Database Sim) mirroring client_account logic using spread
        let users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
        const idx = users.findIndex(u => u.email === user.email);
        if(idx !== -1) {
            users[idx] = { ...users[idx], ...user };
            localStorage.setItem('registeredUsers', JSON.stringify(users));
        }
        
        if(user.email) {
            localStorage.setItem(`profile_completed_${user.email}`, "true");
        }
        
        const modal = document.getElementById('profileCompletionModal');
        if(modal) modal.style.display = 'none';
        
        // Trigger external UI updates if they exist
        if(window.app && typeof window.app.updateProfileAvatar === 'function') {
            window.app.updateProfileAvatar(); 
        }
        if(window.app && typeof window.app.updateProgressBar === 'function') {
            window.app.updateProgressBar();
        }
        
        this.tempImage = null; // Clean up memory
        this.showAlert("Your profile setup is complete! You can update these details anytime in your Account settings.", "Success");
    },

    skip: function() {
        const user = this.getCurrentUser();
        if(user && user.email) {
            localStorage.setItem(`profile_skipped_${user.email}`, "true");
        }
        this.stopCameraStream(); // Safety stop
        const modal = document.getElementById('profileCompletionModal');
        if(modal) modal.style.display = 'none';
    }
};
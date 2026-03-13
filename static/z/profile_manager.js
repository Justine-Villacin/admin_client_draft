const profileManager = {
    state: {
        step: 1,
        currentUser: null,
        tempImage: null,
        stream: null
    },

    init: function() {
        const stored = sessionStorage.getItem('currentUser');
        if (!stored) window.location.href = 'login.html';
        this.state.currentUser = JSON.parse(stored);
        
        // Prefill
        if(document.getElementById('modalName')) {
            document.getElementById('modalName').value = this.state.currentUser.fullName || "";
            document.getElementById('modalPhone').value = this.state.currentUser.phone || "";
        }
    },

    nextStep: function() {
        if(this.state.step === 1) {
            // Validation
            const name = document.getElementById('modalName').value;
            const phone = document.getElementById('modalPhone').value;
            const age = document.getElementById('modalAge').value;
            
            if(!name || !phone || !age) { alert("Please fill required fields"); return; }
            
            // Update state object
            this.state.currentUser.fullName = name;
            this.state.currentUser.phone = phone;
            this.state.currentUser.age = age;
            this.state.currentUser.address = document.getElementById('modalAddress').value;
            this.state.currentUser.allergies = document.getElementById('modalAllergies').value;
            
            // Update Summary UI
            document.getElementById('summaryName').innerText = name;
            document.getElementById('summaryAgePhone').innerText = `${age} • ${phone}`;
        }
        
        document.getElementById(`step${this.state.step}`).classList.remove('active-step');
        document.querySelector(`.step-indicator[data-step="${this.state.step}"]`).classList.remove('active');
        
        this.state.step++;
        
        document.getElementById(`step${this.state.step}`).classList.add('active-step');
        document.querySelector(`.step-indicator[data-step="${this.state.step}"]`).classList.add('active');
        
        // Progress Line
        document.getElementById('progressLine').style.width = (this.state.step === 2 ? '50%' : '100%');
    },

    prevStep: function() {
        document.getElementById(`step${this.state.step}`).classList.remove('active-step');
        document.querySelector(`.step-indicator[data-step="${this.state.step}"]`).classList.remove('active');
        
        this.state.step--;
        
        document.getElementById(`step${this.state.step}`).classList.add('active-step');
        document.querySelector(`.step-indicator[data-step="${this.state.step}"]`).classList.add('active');
        document.getElementById('progressLine').style.width = (this.state.step === 1 ? '0%' : '50%');
    },

    // Camera Logic
    startCamera: function() {
        const video = document.getElementById('cameraPreview');
        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })
            .then(stream => {
                this.state.stream = stream;
                video.srcObject = stream;
                video.style.display = 'block';
                document.getElementById('cameraPlaceholder').style.display = 'none';
                document.getElementById('startCameraBtn').style.display = 'none';
                document.getElementById('capturePhotoBtn').style.display = 'inline-block';
                document.getElementById('capturedPreview').style.display = 'none';
            });
    },

    capturePhoto: function() {
        const video = document.getElementById('cameraPreview');
        const canvas = document.getElementById('cameraCanvas');
        canvas.width = video.videoWidth; 
        canvas.height = video.videoHeight;
        canvas.getContext('2d').drawImage(video, 0, 0);
        
        this.state.tempImage = canvas.toDataURL('image/jpeg');
        document.getElementById('capturedPreview').src = this.state.tempImage;
        document.getElementById('summaryPreviewImg').src = this.state.tempImage;
        
        // UI toggle
        video.style.display = 'none';
        document.getElementById('capturedPreview').style.display = 'block';
        document.getElementById('capturePhotoBtn').style.display = 'none';
        document.getElementById('retakePhotoBtn').style.display = 'inline-block';
        
        // Stop stream
        this.state.stream.getTracks().forEach(t => t.stop());
        
        document.getElementById('nextFromPhotoBtn').disabled = false;
    },

    retakePhoto: function() {
        this.startCamera();
        document.getElementById('retakePhotoBtn').style.display = 'none';
    },

    completeProfile: function() {
        if(this.state.tempImage) this.state.currentUser.profileImage = this.state.tempImage;
        
        // Save to Session
        sessionStorage.setItem('currentUser', JSON.stringify(this.state.currentUser));
        
        // Save to Local DB (Simulated)
        let users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
        const idx = users.findIndex(u => u.email === this.state.currentUser.email);
        if(idx !== -1) {
            users[idx] = this.state.currentUser;
            localStorage.setItem('registeredUsers', JSON.stringify(users));
        }
        
        // Mark completed
        localStorage.setItem(`profile_completed_${this.state.currentUser.email}`, "true");
        
        // Return to Dashboard
        window.location.href = 'client_dashboard.html';
    },

    skip: function() {
        localStorage.setItem(`profile_skipped_${this.state.currentUser.email}`, "true");
        window.location.href = 'client_dashboard.html';
    }
};
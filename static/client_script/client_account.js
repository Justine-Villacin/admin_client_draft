
    const AppState = {
        currentUser: null,
        profileImageData: null,
        cameraStream: null,
        capturedPhoto: null,
        currentStep: 1
    };

    const app = {
        init: function() {
            this.checkAuth();
            this.setupListeners();
            this.setupProfileImageUpload();
            this.setupPasswordToggles();
            this.updateProfileAvatar();
            this.updateCurrentProfilePreview();
            this.updateProgressBar();
        },

        setupListeners: function() {
            // No need for extra listeners besides those already attached via onclick
        },

        checkAuth: function() {
            const storedUser = sessionStorage.getItem('currentUser');
            if (!storedUser || storedUser === 'null' || storedUser === 'undefined') {
                window.location.href = 'login.html';
                return;
            }
            try {
                AppState.currentUser = JSON.parse(storedUser);
                if (!AppState.currentUser || !AppState.currentUser.email) throw new Error('invalid');

                const firstName = (AppState.currentUser.fullName || "Client").split(' ')[0];
                const initial = firstName.charAt(0).toUpperCase();
                const userEmail = AppState.currentUser.email || "No email provided";

                // Set nav avatar
                const navAvatar = document.getElementById('navAvatar');
                if (AppState.currentUser.profileImage) {
                    navAvatar.style.backgroundImage = `url(${AppState.currentUser.profileImage})`;
                    navAvatar.style.backgroundSize = 'cover';
                    navAvatar.innerText = '';
                } else {
                    navAvatar.innerText = initial;
                    navAvatar.style.backgroundImage = 'none';
                }

                // Fill profile fields
                document.getElementById('profileName').innerText = AppState.currentUser.fullName || "Guest";
                document.getElementById('profileEmail').innerText = userEmail;
                document.getElementById('editEmail').value = userEmail;
                document.getElementById('editName').value = AppState.currentUser.fullName || "";
                document.getElementById('editPhone').value = AppState.currentUser.phone || "";
                document.getElementById('editAge').value = AppState.currentUser.age || "";
                document.getElementById('editSex').value = AppState.currentUser.sex || "";
                document.getElementById('editAddress').value = AppState.currentUser.address || "";
                document.getElementById('editAllergies').value = AppState.currentUser.allergies || "";

                this.updateProgressBar();
            } catch (e) {
                window.location.href = 'login.html';
            }
        },

        updateProfileAvatar: function() {
            const avatarImg = document.getElementById('profileAvatarImg');
            const avatarPhoto = document.getElementById('profileAvatarPhoto');
            const avatarInitial = document.getElementById('profileAvatarInitial');
            
            if (AppState.currentUser?.profileImage) {
                avatarImg.style.display = 'flex';
                avatarInitial.style.display = 'none';
                avatarPhoto.src = AppState.currentUser.profileImage;
                
                const navAvatar = document.getElementById('navAvatar');
                navAvatar.style.backgroundImage = `url(${AppState.currentUser.profileImage})`;
                navAvatar.style.backgroundSize = 'cover';
                navAvatar.innerText = '';
            } else {
                avatarImg.style.display = 'none';
                avatarInitial.style.display = 'flex';
                const initial = (AppState.currentUser?.fullName || "U").charAt(0).toUpperCase();
                avatarInitial.innerText = initial;
                
                const navAvatar = document.getElementById('navAvatar');
                navAvatar.innerText = initial;
                navAvatar.style.backgroundImage = 'none';
                navAvatar.style.backgroundColor = 'var(--deep-navy)';
            }
        },

        updateProgressBar: function() {
            let count = 0;
            // Total is now 5 (Name, Phone, Age, Sex, Profile Image)
            // Address and Allergies are excluded as they are optional
            const total = 5; 

            if (AppState.currentUser?.fullName) count++;
            if (AppState.currentUser?.phone) count++;
            if (AppState.currentUser?.age) count++;
            if (AppState.currentUser?.sex) count++;
            if (AppState.currentUser?.profileImage) count++;

            const percentage = (count / total) * 100;
            
            // Ensure it doesn't exceed 100% and update the UI
            const finalPercentage = Math.min(Math.round(percentage), 100);
            
            const bar = document.getElementById('completionBar');
            const text = document.getElementById('completionPercentage');
            
            if (bar) bar.style.width = finalPercentage + "%";
            if (text) text.textContent = finalPercentage + "%";
        },

        saveProfile: function() {
            if (!AppState.currentUser) return;

            // Get values from inputs
            const updatedData = {
                fullName: document.getElementById('editName').value.trim(),
                phone: document.getElementById('editPhone').value.trim(),
                age: document.getElementById('editAge').value.trim(),
                sex: document.getElementById('editSex').value.trim(),
                address: document.getElementById('editAddress').value.trim(), // Still saved, but optional
                allergies: document.getElementById('editAllergies').value.trim() // Still saved, but optional
            };

            // Validation for the 100% required fields (excluding image, handled separately)
            if (!updatedData.fullName || !updatedData.phone || !updatedData.age || !updatedData.sex) {
                this.showAlert("Incomplete Profile", "Name, Phone, Age, and Sex are required to reach 100% completion.");
                return;
            }

            // Merge and save
            Object.assign(AppState.currentUser, updatedData);
            sessionStorage.setItem('currentUser', JSON.stringify(AppState.currentUser));
            
            let allUsers = JSON.parse(localStorage.getItem('registeredUsers')) || [];
            const idx = allUsers.findIndex(u => u.email === AppState.currentUser.email);
            if (idx !== -1) {
                allUsers[idx] = { ...allUsers[idx], ...AppState.currentUser };
                localStorage.setItem('registeredUsers', JSON.stringify(allUsers));
            }

            this.updateProfileAvatar();
            this.updateProgressBar();
            this.showAlert("Success", "Profile updated! You are now closer to booking eligibility.");
        },

        // ----- Email change -----
        showChangeEmailModal: function() {
            document.getElementById('currentEmail').value = AppState.currentUser.email;
            document.getElementById('newEmail').value = '';
            document.getElementById('confirmNewEmail').value = '';
            document.getElementById('emailPassword').value = '';
            document.getElementById('changeEmailModal').style.display = 'flex';
        },
        closeEmailModal: function() {
            document.getElementById('changeEmailModal').style.display = 'none';
        },
        processEmailChange: function() {
            const newEmail = document.getElementById('newEmail').value.trim();
            const confirmEmail = document.getElementById('confirmNewEmail').value.trim();
            const password = document.getElementById('emailPassword').value;

            if (!newEmail || !confirmEmail || !password) {
                this.closeEmailModal(); setTimeout(() => this.showAlert("Error","All fields required."),100); return;
            }
            if (newEmail !== confirmEmail) {
                this.closeEmailModal(); setTimeout(() => this.showAlert("Error","Emails don't match."),100); return;
            }
            if (newEmail === AppState.currentUser.email) {
                this.closeEmailModal(); setTimeout(() => this.showAlert("Notice","Same as current email."),100); return;
            }
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(newEmail)) {
                this.closeEmailModal(); setTimeout(() => this.showAlert("Error","Invalid email."),100); return;
            }

            const allUsers = JSON.parse(localStorage.getItem('registeredUsers')) || [];
            const currentUser = allUsers.find(u => u.email === AppState.currentUser.email);
            if (!currentUser || currentUser.password !== password) {
                this.closeEmailModal(); setTimeout(() => this.showAlert("Error","Incorrect password."),100); return;
            }
            if (allUsers.some(u => u.email === newEmail)) {
                this.closeEmailModal(); setTimeout(() => this.showAlert("Error","Email already registered."),100); return;
            }

            // update
            const idx = allUsers.findIndex(u => u.email === AppState.currentUser.email);
            if (idx !== -1) {
                allUsers[idx].email = newEmail;
                localStorage.setItem('registeredUsers', JSON.stringify(allUsers));
                AppState.currentUser.email = newEmail;
                sessionStorage.setItem('currentUser', JSON.stringify(AppState.currentUser));
                this.closeEmailModal();
                this.showAlert("Success", "Email changed! Please use new email next time.");
                this.checkAuth(); // refresh display
            }
        },

        // ----- Password change -----
        showChangePasswordModal: function() {
            document.getElementById('currentPassword').value = '';
            document.getElementById('newPassword').value = '';
            document.getElementById('confirmNewPassword').value = '';
            document.getElementById('passwordStrength').style.display = 'none';
            document.getElementById('changePasswordModal').style.display = 'flex';
        },
        closePasswordModal: function() {
            document.getElementById('changePasswordModal').style.display = 'none';
        },
        checkPasswordStrength: function() {
            const pwd = document.getElementById('newPassword').value;
            const div = document.getElementById('passwordStrength');
            const bar = document.getElementById('strengthBar');
            const txt = document.getElementById('strengthText');
            if (pwd.length === 0) { div.style.display = 'none'; return; }
            div.style.display = 'block';
            let strength = 0;
            if (pwd.length >= 6) strength += 25;
            if (pwd.length >= 8) strength += 15;
            if (/[A-Z]/.test(pwd)) strength += 20;
            if (/[0-9]/.test(pwd)) strength += 20;
            if (/[^A-Za-z0-9]/.test(pwd)) strength += 20;
            bar.style.width = strength + '%';
            if (strength < 40) { bar.style.background = 'var(--error-red)'; txt.textContent = 'Weak'; txt.style.color = 'var(--error-red)'; }
            else if (strength < 70) { bar.style.background = '#FF9800'; txt.textContent = 'Fair'; txt.style.color = '#FF9800'; }
            else { bar.style.background = 'var(--success-green)'; txt.textContent = 'Strong'; txt.style.color = 'var(--success-green)'; }
        },
        processPasswordChange: function() {
            const cur = document.getElementById('currentPassword').value;
            const newP = document.getElementById('newPassword').value;
            const conf = document.getElementById('confirmNewPassword').value;
            if (!cur || !newP || !conf) {
                this.closePasswordModal(); setTimeout(() => this.showAlert("Error","All fields required."),100); return;
            }
            if (newP !== conf) {
                this.closePasswordModal(); setTimeout(() => this.showAlert("Error","New passwords don't match."),100); return;
            }
            if (newP.length < 6) {
                this.closePasswordModal(); setTimeout(() => this.showAlert("Error","Password min 6 characters."),100); return;
            }
            if (cur === newP) {
                this.closePasswordModal(); setTimeout(() => this.showAlert("Error","Must be different from current."),100); return;
            }
            const allUsers = JSON.parse(localStorage.getItem('registeredUsers')) || [];
            const user = allUsers.find(u => u.email === AppState.currentUser.email);
            if (!user || user.password !== cur) {
                this.closePasswordModal(); setTimeout(() => this.showAlert("Error","Current password incorrect."),100); return;
            }
            const idx = allUsers.findIndex(u => u.email === AppState.currentUser.email);
            if (idx !== -1) {
                allUsers[idx].password = newP;
                localStorage.setItem('registeredUsers', JSON.stringify(allUsers));
                AppState.currentUser.password = newP;
                sessionStorage.setItem('currentUser', JSON.stringify(AppState.currentUser));
                this.closePasswordModal();
                setTimeout(() => this.showAlert("Success","Password changed!"),300);
            }
        },

        // ----- Account deletion -----
        requestAccountDeletion: function() {
            document.getElementById('deletePassword').value = '';
            document.getElementById('deleteConfirmation').value = '';
            document.getElementById('deleteAccountModal').style.display = 'flex';
            const delBtn = document.getElementById('deleteAccountBtn');
            const pwd = document.getElementById('deletePassword');
            const conf = document.getElementById('deleteConfirmation');
            const validate = () => {
                const valid = pwd.value && conf.value === 'DELETE';
                delBtn.disabled = !valid;
                delBtn.style.opacity = valid ? '1' : '0.7';
            };
            pwd.addEventListener('input', validate);
            conf.addEventListener('input', validate);
            validate();
        },
        closeDeleteModal: function() {
            document.getElementById('deleteAccountModal').style.display = 'none';
        },
        processAccountDeletion: function() {
            const pwd = document.getElementById('deletePassword').value;
            const conf = document.getElementById('deleteConfirmation').value;
            if (!pwd) { this.closeDeleteModal(); setTimeout(()=>this.showAlert("Error","Enter password."),100); return; }
            if (conf !== 'DELETE') { this.closeDeleteModal(); setTimeout(()=>this.showAlert("Error","Type DELETE."),100); return; }
            const allUsers = JSON.parse(localStorage.getItem('registeredUsers')) || [];
            const idx = allUsers.findIndex(u => u.email === AppState.currentUser.email);
            if (idx === -1) { this.closeDeleteModal(); setTimeout(()=>this.showAlert("Error","User not found."),100); return; }
            if (allUsers[idx].password !== pwd) { this.closeDeleteModal(); setTimeout(()=>this.showAlert("Error","Incorrect password."),100); return; }

            this.closeDeleteModal();
            setTimeout(() => {
                this.showConfirm("Final Warning","This will permanently delete all your data. Are you absolutely sure?", () => {
                    this.executeAccountDeletion(idx);
                });
            }, 300);
        },
        executeAccountDeletion: function(userIndex) {
            const email = AppState.currentUser.email;
            try {
                let allUsers = JSON.parse(localStorage.getItem('registeredUsers')) || [];
                allUsers.splice(userIndex, 1);
                localStorage.setItem('registeredUsers', JSON.stringify(allUsers));
                localStorage.removeItem(`appt_${email}`);
                let allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
                allBookings = allBookings.filter(b => b.clientEmail !== email);
                localStorage.setItem('allBookings', JSON.stringify(allBookings));
                let reviews = JSON.parse(localStorage.getItem('clientReviews')) || [];
                reviews = reviews.filter(r => r.email !== email);
                localStorage.setItem('clientReviews', JSON.stringify(reviews));
                localStorage.removeItem(`profile_completed_${email}`);
                localStorage.removeItem(`profile_skipped_${email}`);
                sessionStorage.removeItem('currentUser');
                this.closeDeleteModal();
                this.showCustomAlert("Account Deleted","Your account has been permanently deleted.","success");
                setTimeout(() => window.location.href = "../entry/login.html", 3000);
            } catch (e) {
                this.showAlert("Error","Something went wrong.");
            }
        },

        // ----- Photo modals (essential parts) -----
        setupProfileImageUpload: function() {
            document.getElementById('photoFileInput').addEventListener('change', (e) => this.handleProfilePhotoUpload(e));
        },
        triggerFileUpload: function() { document.getElementById('photoFileInput').click(); },
        handleProfilePhotoUpload: function(ev) {
            const file = ev.target.files[0];
            if (!file) return;
            if (!file.type.match('image.*')) { this.showAlert("Error","Select an image file."); return; }
            if (file.size > 5*1024*1024) { this.showAlert("Error","Image size <5MB."); return; }
            const reader = new FileReader();
            reader.onload = (e) => {
                AppState.profileImageData = e.target.result;
                this.showPhotoPreview(AppState.profileImageData);
            };
            reader.readAsDataURL(file);
        },
        showPhotoPreview: function(data) {
            AppState.profileImageData = data;
            this.closePhotoModal();
            setTimeout(() => {
                document.getElementById('finalPhotoPreview').src = data;
                document.getElementById('photoPreviewModal').style.display = 'flex';
            }, 300);
        },
        saveProfilePhoto: function() {
            const photo = AppState.capturedPhoto || AppState.profileImageData;
            if (!photo) { this.showAlert("Error","No photo selected."); return; }
            AppState.currentUser.profileImage = photo;
            sessionStorage.setItem('currentUser', JSON.stringify(AppState.currentUser));
            let allUsers = JSON.parse(localStorage.getItem('registeredUsers')) || [];
            const idx = allUsers.findIndex(u => u.email === AppState.currentUser.email);
            if (idx !== -1) { allUsers[idx].profileImage = photo; localStorage.setItem('registeredUsers', JSON.stringify(allUsers)); }
            this.updateProfileAvatar();
            this.updateProgressBar();
            this.updateCurrentProfilePreview();
            this.closePhotoModal();
            this.closePreviewModal();
            AppState.capturedPhoto = null; AppState.profileImageData = null;
            this.showAlert("Success","Profile photo updated!");
        },
        showChangePhotoModal: function() {
            AppState.profileImageData = null; AppState.capturedPhoto = null;
            document.getElementById('photoPreviewContainer').style.display = 'none';
            document.getElementById('photoPreview').src = '';
            document.getElementById('savePhotoBtn').style.display = 'none';
            document.getElementById('confirmationSection').style.display = 'none';
            document.getElementById('photoFileInput').value = '';
            this.updateCurrentProfilePreview();
            document.getElementById('changePhotoModal').style.display = 'flex';
        },
        closePhotoModal: function() {
            this.stopCamera();
            document.getElementById('changePhotoModal').style.display = 'none';
            document.getElementById('photoFileInput').value = '';
        },

        updateCurrentProfilePreview: function() {
            const div = document.querySelector('.current-preview');
            if (!div) return;
            if (AppState.currentUser?.profileImage) {
                div.innerHTML = `
                    <div style="text-align:center;">
                        <div id="currentProfilePreview" style="display:inline-block;">
                            <img src="${AppState.currentUser.profileImage}" style="width:240px; height:240px; border-radius:50%; object-fit:cover; border:6px solid white; box-shadow:var(--shadow-hover);">
                        </div>
                        <div class="button-container"><button class="preview-btn remove" onclick="app.removeCurrentProfilePhoto()"><i class="fa-solid fa-trash-can"></i> Remove Photo</button></div>
                    </div>
                `;
            } else {
                div.innerHTML = `
                    <div class="no-photo-placeholder">
                        <i class="fa-solid fa-user"></i>
                    </div>
                    <p style="color: var(--text-grey); font-size: 12px; margin-top: 10px;">No profile photo set</p>
                `;
            }
        },

        removeCurrentProfilePhoto: function() {
            this.showConfirm("Remove Profile Photo","Are you sure?", () => {
                delete AppState.currentUser.profileImage;
                sessionStorage.setItem('currentUser', JSON.stringify(AppState.currentUser));
                let allUsers = JSON.parse(localStorage.getItem('registeredUsers')) || [];
                const idx = allUsers.findIndex(u => u.email === AppState.currentUser.email);
                if (idx !== -1) { delete allUsers[idx].profileImage; localStorage.setItem('registeredUsers', JSON.stringify(allUsers)); }
                this.updateProfileAvatar();
                this.updateProgressBar();
                this.updateCurrentProfilePreview();
                this.showAlert("Success","Profile photo removed!");
            });
        },

        // ----- Camera functions -----
        openCameraModal: function() {
            this.closePhotoModal();
            document.getElementById('cameraCaptureModal').style.display = 'flex';
            this.startCamera();
        },

        startCamera: function() {
            const self = this;
            self.resetCameraUI();
            document.getElementById('cameraStatus').innerHTML = `<small style="color: var(--accent-blue);"><i class="fa-solid fa-circle"></i> Starting camera...</small>`;
            const captureBtn = document.getElementById('captureBtn');
            if (captureBtn) captureBtn.disabled = true;
            
            if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
                // Use front camera only
                const constraints = {
                    video: { facingMode: 'user' },
                    audio: false
                };
                
                navigator.mediaDevices.getUserMedia(constraints)
                .then(stream => {
                    AppState.cameraStream = stream;
                    const video = document.getElementById('cameraVideo');
                    video.srcObject = stream;
                    video.onloadedmetadata = () => {
                        video.play()
                        .then(() => {
                            document.getElementById('cameraStatus').innerHTML = `<small style="color: var(--success-green);"><i class="fa-solid fa-circle"></i> Camera ready</small>`;
                            if (captureBtn) captureBtn.disabled = false;
                        });
                    };
                })
                .catch(err => {
                    console.error("Camera error:", err);
                    document.getElementById('cameraStatus').innerHTML = `<small style="color: var(--error-red);"><i class="fa-solid fa-circle-xmark"></i> Camera error</small>`;
                    if (err.name === 'NotAllowedError') {
                        self.showAlert("Permission Denied", "Please allow camera access in your browser settings.");
                    }
                });
            } else {
                self.showAlert("Not Supported", "Your browser does not support camera access.");
            }
        },

        stopCamera: function() {
            if (AppState.cameraStream) {
                AppState.cameraStream.getTracks().forEach(track => track.stop());
                AppState.cameraStream = null;
            }
            const video = document.getElementById('cameraVideo');
            if (video) video.srcObject = null;
        },

        resetCameraUI: function() {
            document.getElementById('previewControls').style.display = 'none';
            document.getElementById('mainCameraControls').style.display = 'flex';
            document.getElementById('captureOverlay').classList.remove('active');
            document.getElementById('capturePreviewImg').src = '';
            document.getElementById('cameraCountdown').classList.remove('active');
            document.getElementById('flashEffect').style.animation = 'none';
            const cb = document.getElementById('captureBtn');
            if (cb) { cb.innerHTML = '<i class="fa-solid fa-camera"></i> Take Photo'; cb.style.background = 'var(--accent-blue)'; }
        },
        capturePhotoWithCountdown: function() {
            const countdown = document.getElementById('cameraCountdown');
            const flash = document.getElementById('flashEffect');
            const btn = document.getElementById('captureBtn');
            const video = document.getElementById('cameraVideo');
            btn.disabled = true;
            let count = 3;
            countdown.textContent = count;
            countdown.classList.add('active');
            const interval = setInterval(() => {
                count--;
                if (count > 0) countdown.textContent = count;
                else {
                    clearInterval(interval);
                    countdown.classList.remove('active');
                    flash.style.animation = 'flash 0.5s ease-out';
                    setTimeout(() => {
                        flash.style.animation = 'none';
                        if (video && video.videoWidth > 0) {
                            const canvas = document.createElement('canvas');
                            canvas.width = video.videoWidth;
                            canvas.height = video.videoHeight;
                            canvas.getContext('2d').drawImage(video, 0, 0);
                            AppState.capturedPhoto = canvas.toDataURL('image/png');
                            AppState.profileImageData = AppState.capturedPhoto;
                        }
                        this.stopCamera();
                        this.closeCameraModal();
                        setTimeout(() => {
                            if (AppState.capturedPhoto) {
                                document.getElementById('finalPhotoPreview').src = AppState.capturedPhoto;
                                document.getElementById('photoPreviewModal').style.display = 'flex';
                            } else this.showAlert("Error","Failed to capture.");
                        }, 500);
                        btn.disabled = false;
                    }, 500);
                }
            }, 1000);
        },
        usePhoto: function() {
            if (!AppState.capturedPhoto) return;
            AppState.profileImageData = AppState.capturedPhoto;
            this.closeCameraModal();
            setTimeout(() => {
                document.getElementById('finalPhotoPreview').src = AppState.profileImageData;
                document.getElementById('photoPreviewModal').style.display = 'flex';
            }, 300);
        },
        retakePhoto: function() {
            if (document.getElementById('photoPreviewModal').style.display === 'flex') {
                this.closePreviewModal();
                setTimeout(() => this.openCameraModal(), 300);
            } else this.resetCameraUI();
        },
        closeCameraModal: function() {
            this.stopCamera();
            document.getElementById('cameraCaptureModal').style.display = 'none';
            this.resetCameraUI();
            // Clear any lingering camera status
            document.getElementById('cameraStatus').innerHTML = '';
        },
        closePreviewModal: function() {
            this.stopCamera();
            document.getElementById('photoPreviewModal').style.display = 'none';
            document.getElementById('finalPhotoPreview').src = '';
        },
        removeAndClose: function() {
            AppState.profileImageData = null;
            this.closePreviewModal();
            setTimeout(() => this.showChangePhotoModal(), 300);
        },
        removePhotoPreview: function() {
            AppState.profileImageData = null;
            document.getElementById('photoPreviewContainer').style.display = 'none';
            document.getElementById('savePhotoBtn').style.display = 'none';
            document.getElementById('confirmationSection').style.display = 'none';
            document.getElementById('photoFileInput').value = '';
        },

        // ----- Password toggle -----
        setupPasswordToggles: function() {
            ['currentPassword','newPassword','confirmNewPassword','emailPassword','deletePassword'].forEach(id => {
                const input = document.getElementById(id);
                if (input && !input.parentElement.classList.contains('password-wrapper')) {
                    const wrap = document.createElement('div'); wrap.className = 'password-wrapper';
                    input.parentNode.insertBefore(wrap, input); wrap.appendChild(input);
                    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'password-toggle';
                    btn.innerHTML = '<i class="fa-regular fa-eye"></i>';
                    btn.addEventListener('click', () => {
                        const type = input.type === 'password' ? 'text' : 'password';
                        input.type = type;
                        btn.querySelector('i').className = type === 'password' ? 'fa-regular fa-eye' : 'fa-regular fa-eye-slash';
                    });
                    wrap.appendChild(btn);
                }
            });
        },
        togglePasswordVisibility: function(fieldId) {
            const input = document.getElementById(fieldId);
            const btn = input.nextElementSibling;
            if (!btn || !btn.classList.contains('password-toggle')) return;
            const icon = btn.querySelector('i');
            if (input.type === 'password') {
                input.type = 'text';
                icon.className = 'fa-regular fa-eye-slash';
            } else {
                input.type = 'password';
                icon.className = 'fa-regular fa-eye';
            }
        },

        // ----- Alert / Confirm -----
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

        showCustomAlert: function(title, msg, type) {
            const div = document.createElement('div');
            div.innerHTML = `
                <div class="popup-overlay" style="display: flex; z-index: 4000;">
                    <div class="popup-box" style="max-width: 400px;">
                        <div style="text-align: center;">
                            <div style="width: 70px; height: 70px; background: ${type==='success'?'#e8f5e9':'#ffebee'}; color: ${type==='success'?'var(--success-green)':'var(--error-red)'}; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 15px auto; font-size: 30px;">
                                <i class="fa-solid ${type==='success'?'fa-check':'fa-exclamation'}"></i>
                            </div>
                            <h3 class="popup-title">${title}</h3>
                            <p class="popup-msg">${msg}</p>
                        </div>
                        <div class="popup-actions"><button class="btn-popup btn-confirm" onclick="this.parentElement.parentElement.parentElement.parentElement.remove();">OK</button></div>
                    </div>
                </div>
            `;
            document.body.appendChild(div);
        },

        logoutRequest: function() {
        this.showConfirm("Log Out","Are you sure?",()=>{ sessionStorage.clear(); window.location.href="../../templates/auth/login.html"; });
    }
    };

    document.addEventListener('DOMContentLoaded', () => app.init());

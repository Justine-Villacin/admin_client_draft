document.addEventListener('DOMContentLoaded', () => {
    
    // --- Elements ---
    const step1 = document.getElementById('step1-container');
    const step2 = document.getElementById('step2-container');
    const step3 = document.getElementById('step3-container');

    const form1 = document.getElementById('resetRequestForm');
    const form2 = document.getElementById('verifyCodeForm');
    const form3 = document.getElementById('newPasswordForm');

    const emailInput = document.getElementById('resetEmail');
    const codeInput = document.getElementById('resetCode');
    const newPassInput = document.getElementById('newPassword');
    const confirmPassInput = document.getElementById('confirmNewPassword');
    
    // --- State ---
    let currentEmail = "";
    let generatedCode = null;

    // ==========================================
    //  MOCK BACKEND (Password Reset)
    // ==========================================
    const MockBackend = {
        async sendResetCode(email) {
            return new Promise((resolve, reject) => {
                setTimeout(() => {
                    // 1. Check Restricted Admins (Cannot reset via web)
                    const restrictedEmails = ["admin@bleumnails.com", "micah@bleumnails.com", "justine@bleumnails.com"];
                    if (restrictedEmails.includes(email)) {
                        reject("For security, Admin passwords cannot be reset here. Please contact IT Support.");
                        return;
                    }

                    // 2. Check User Existence in LocalStorage
                    const users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
                    const user = users.find(u => u.email === email);

                    if (!user) {
                        reject("No account found with this email. Please check your spelling.");
                    } else if (user.provider && user.provider !== 'Local') {
                        reject(`This account uses ${user.provider} Login. Please reset via ${user.provider}.`);
                    } else {
                        // Generate Code
                        const code = Math.floor(100000 + Math.random() * 900000);
                        resolve(code);
                    }
                }, 1000);
            });
        },

        async updatePassword(email, newPassword) {
            return new Promise((resolve) => {
                setTimeout(() => {
                    let users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
                    const idx = users.findIndex(u => u.email === email);
                    
                    if (idx !== -1) {
                        // Update the password in the array
                        users[idx].password = newPassword;
                        // Save back to LocalStorage
                        localStorage.setItem('registeredUsers', JSON.stringify(users));
                        resolve(true);
                    } else {
                        resolve(false);
                    }
                }, 800);
            });
        }
    };

    // ==========================================
    //  STEP 1: SEND CODE
    // ==========================================
    if (form1) {
        form1.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = emailInput.value.trim().toLowerCase();
            
            setLoading('sendCodeBtn', true, 'Sending...');

            try {
                const code = await MockBackend.sendResetCode(email);
                generatedCode = String(code);
                currentEmail = email;

                // Show Simulation Alert
                showCustomAlert(`SIMULATION: Verification Code sent to ${email}.\n\nCode: ${code}`, "Check Email", () => {
                    switchStep(step1, step2);
                });

            } catch (error) {
                showCustomAlert(error, "Request Failed");
            } finally {
                setLoading('sendCodeBtn', false, 'Send Code');
            }
        });
    }

    // ==========================================
    //  STEP 2: VERIFY CODE
    // ==========================================
    if (form2) {
        form2.addEventListener('submit', (e) => {
            e.preventDefault();
            const inputCode = codeInput.value.trim();

            setLoading('verifyBtn', true, 'Verifying...');

            setTimeout(() => { // Simulate verification delay
                if (inputCode === generatedCode) {
                    showCustomAlert("Identity Verified.", "Success", () => {
                        switchStep(step2, step3);
                    });
                } else {
                    showCustomAlert("Invalid code. Please try again.", "Error");
                    setLoading('verifyBtn', false, 'Verify Code');
                }
            }, 600);
        });

        document.getElementById('resendLink').addEventListener('click', (e) => {
            e.preventDefault();
            // Simulate Resend
            generatedCode = String(Math.floor(100000 + Math.random() * 900000));
            showCustomAlert(`New code sent: ${generatedCode}`, "Resend");
        });
    }

    // ==========================================
    //  STEP 3: NEW PASSWORD
    // ==========================================
    if (form3) {
        form3.addEventListener('submit', async (e) => {
            e.preventDefault();
            const pass = newPassInput.value;
            const confirm = confirmPassInput.value;

            // Validation
            if (pass.length < 6) {
                showCustomAlert("Password must be at least 6 characters.", "Weak Password");
                return;
            }
            if (pass !== confirm) {
                showCustomAlert("Passwords do not match.", "Error");
                return;
            }

            setLoading('resetBtn', true, 'Updating...');

            await MockBackend.updatePassword(currentEmail, pass);

            setLoading('resetBtn', false, 'Update Password');

            showCustomAlert("Password reset successful! Please login with your new password.", "Success", () => {
                window.location.href = "login.html";
            });
        });
    }

    // --- UTILS ---

    function switchStep(hideEl, showEl) {
        // Fade out
        hideEl.style.opacity = '0';
        setTimeout(() => {
            hideEl.style.display = 'none';
            // Fade in
            showEl.style.display = 'block';
            // Trigger reflow
            void showEl.offsetWidth; 
            showEl.style.opacity = '1';
        }, 300); // Matches CSS transition time roughly
    }

    function setLoading(btnId, isLoading, text) {
        const btn = document.getElementById(btnId);
        if (btn) {
            btn.innerHTML = isLoading ? '<i class="fas fa-spinner fa-spin"></i> ' + text : text;
            btn.disabled = isLoading;
        }
    }

    // Toggle Visibility Logic
    function setupToggle(inputId, iconId) {
        const input = document.getElementById(inputId);
        const icon = document.getElementById(iconId);
        if (input && icon) {
            icon.addEventListener('click', () => {
                const type = input.type === 'password' ? 'text' : 'password';
                input.type = type;
                icon.classList.toggle('fa-eye');
                icon.classList.toggle('fa-eye-slash');
            });
        }
    }
    setupToggle('newPassword', 'toggleNewPass');
    setupToggle('confirmNewPassword', 'toggleConfirmPass');

    // Modal Alert
    function showCustomAlert(message, title, callback) {
        const modal = document.getElementById('customAlertModal');
        document.getElementById('alertMessage').textContent = message;
        document.getElementById('alertTitle').textContent = title;
        modal.style.display = 'flex';
        
        const okBtn = document.getElementById('alertOkBtn');
        const newBtn = okBtn.cloneNode(true);
        okBtn.parentNode.replaceChild(newBtn, okBtn);
        newBtn.focus();

        newBtn.addEventListener('click', () => {
            modal.style.display = 'none';
            if (callback) callback();
        });
    }
});
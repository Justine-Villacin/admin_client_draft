document.addEventListener('DOMContentLoaded', () => {
    
    const loginForm = document.getElementById('loginForm');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const rememberMeCheckbox = document.getElementById('rememberMe');
    const toggleIcon = document.getElementById('togglePassword');
    const forgotLink = document.getElementById('forgotPasswordLink');

    // --- CAPTCHA STATE VARIABLES ---
    let currentCaptchaAnswer = "";

    // --- 0. CHECK FOR SAVED CREDENTIALS ON LOAD ---
    const savedCreds = JSON.parse(localStorage.getItem('bleum_remembered_user'));
    if (savedCreds) {
        emailInput.value = savedCreds.email;
        passwordInput.value = savedCreds.password;
        if (rememberMeCheckbox) rememberMeCheckbox.checked = true;
        
        const event = new Event('input', { bubbles: true });
        emailInput.dispatchEvent(event);
        passwordInput.dispatchEvent(event);
    }

    // --- INIT IMAGE CAPTCHA ---
    generateCaptcha();

    document.getElementById('refreshCaptcha').addEventListener('click', generateCaptcha);

    function generateCaptcha() {
        const canvas = document.getElementById('captchaCanvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        
        // Characters to use (removed confusing ones like 0, O, I, 1, l)
        const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz";
        const length = 5;
        let captchaText = "";
        
        for (let i = 0; i < length; i++) {
            captchaText += chars[Math.floor(Math.random() * chars.length)];
        }
        currentCaptchaAnswer = captchaText;

        // Draw Background
        ctx.fillStyle = "#fcfcfc";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw Noise Lines (to confuse bots)
        for (let i = 0; i < 6; i++) {
            ctx.beginPath();
            ctx.moveTo(Math.random() * canvas.width, Math.random() * canvas.height);
            ctx.lineTo(Math.random() * canvas.width, Math.random() * canvas.height);
            ctx.strokeStyle = `rgba(${Math.random()*150}, ${Math.random()*150}, ${Math.random()*150}, 0.5)`;
            ctx.lineWidth = Math.random() * 2;
            ctx.stroke();
        }

        // Draw Text with slight rotation and distortion
        ctx.font = "24px 'Courier New', Courier, monospace";
        ctx.fillStyle = "#0a0c6b"; // Deep Navy
        ctx.textBaseline = "middle";
        
        for (let i = 0; i < length; i++) {
            const char = captchaText[i];
            const xOffset = 15 + (i * 20);
            const yOffset = 20 + (Math.random() * 6 - 3); // Jiggle Y position
            const angle = Math.random() * 0.4 - 0.2; // Slight random rotation
            
            ctx.save();
            ctx.translate(xOffset, yOffset);
            ctx.rotate(angle);
            ctx.fillText(char, 0, 0);
            ctx.restore();
        }

        document.getElementById('captchaInput').value = ''; 
    }

    // --- HELPER: CUSTOM ALERTS ---
    function showCustomAlert(message, title = "Notification", callback = null) {
        const modal = document.getElementById('customAlertModal');
        const msgElem = document.getElementById('alertMessage');
        const titleElem = document.getElementById('alertTitle');
        const okBtn = document.getElementById('alertOkBtn');

        msgElem.textContent = message;
        titleElem.textContent = title;
        modal.style.display = 'flex';
        
        okBtn.focus();

        const handleOk = () => {
            modal.style.display = 'none';
            window.removeEventListener('keydown', enterKeyHandler);
            if (callback) callback();
        };

        const enterKeyHandler = (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                handleOk();
            }
        };

        const newOkBtn = okBtn.cloneNode(true);
        okBtn.parentNode.replaceChild(newOkBtn, okBtn);
        
        newOkBtn.addEventListener('click', handleOk);
        window.addEventListener('keydown', enterKeyHandler);
    }

    // --- HELPER: CUSTOM PROMPT ---
    function showCustomPrompt(title, defaultValue = "", inputType = "text") {
        return new Promise((resolve) => {
            const modal = document.getElementById('customPromptModal');
            const titleElem = document.getElementById('promptTitle');
            const inputElem = document.getElementById('promptInput');
            const confirmBtn = document.getElementById('promptConfirmBtn');
            const cancelBtn = document.getElementById('promptCancelBtn');

            titleElem.textContent = title;
            inputElem.value = defaultValue;
            inputElem.type = inputType; 
            
            modal.style.display = 'flex';
            inputElem.focus();

            const handleConfirm = () => { 
                if (inputElem.value.trim() === "") return;
                cleanup(); 
                resolve(inputElem.value.trim()); 
            };
            
            const handleCancel = () => { 
                cleanup(); 
                resolve(null); 
            };

            const enterKeyHandler = (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    handleConfirm();
                }
                if (e.key === 'Escape') handleCancel();
            };

            function cleanup() {
                modal.style.display = 'none';
                inputElem.type = "text"; 
                confirmBtn.removeEventListener('click', handleConfirm);
                cancelBtn.removeEventListener('click', handleCancel);
                window.removeEventListener('keydown', enterKeyHandler);
            }

            confirmBtn.addEventListener('click', handleConfirm);
            cancelBtn.addEventListener('click', handleCancel);
            window.addEventListener('keydown', enterKeyHandler);
        });
    }

    // --- HELPER: HANDLE REMEMBER ME ---
    function handleRememberMe(email, password) {
        if (rememberMeCheckbox && rememberMeCheckbox.checked) {
            localStorage.setItem('bleum_remembered_user', JSON.stringify({
                email: email,
                password: password
            }));
        } else {
            localStorage.removeItem('bleum_remembered_user');
        }
    }

    // --- HELPER: HANDLE SUCCESSFUL LOGIN ---
    function handleSuccessfulLogin(user, role) {
        sessionStorage.setItem("currentUser", JSON.stringify(user));
        sessionStorage.setItem("userRole", role);

        if (role !== 'admin') {
            let allUsers = JSON.parse(localStorage.getItem('registeredUsers')) || [];
            const userIndex = allUsers.findIndex(u => u.email === user.email);
            if(userIndex !== -1) {
                allUsers[userIndex].lastLogin = new Date().toISOString();
                localStorage.setItem('registeredUsers', JSON.stringify(allUsers));
            }
        }

        if (role === 'admin') {
            window.location.href = "../admin/admin_dashboard.html";
        } else {
            window.location.href = "../client/client_dashboard.html";
        }
    }

    // --- 1. SECURED FORGOT PASSWORD LOGIC ---
    if (forgotLink) {
        forgotLink.addEventListener('click', async (e) => {
            e.preventDefault();

            const emailReset = await showCustomPrompt("Enter your email to reset password:", "", "email");
            if (!emailReset) return;

            const targetEmail = emailReset.toLowerCase();
            
            if (targetEmail === "admin@bleumnails.com" || targetEmail === "micah@bleumnails.com") {
                showCustomAlert("Please contact system support to reset Admin credentials.", "Access Denied");
                return;
            }

            let users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
            const userIndex = users.findIndex(u => u.email === targetEmail);

            if (userIndex !== -1) {
                const user = users[userIndex];

                if (user.provider && user.provider !== 'Local') {
                    showCustomAlert(`This account uses ${user.provider} login.`, "Social Account");
                    return;
                }

                const code = Math.floor(100000 + Math.random() * 900000); 
                
                await new Promise(resolve => {
                    showCustomAlert(
                        `We have sent a verification code to ${targetEmail}.\n\n[SIMULATION CODE: ${code}]`, 
                        "Verify Identity", 
                        resolve
                    );
                });

                const inputCode = await showCustomPrompt("Enter the 6-digit verification code:", "", "number");
                
                if (inputCode !== String(code)) {
                    showCustomAlert("Incorrect verification code.", "Security Alert");
                    return;
                }

                const newPass = await showCustomPrompt(`Identity Verified. Enter new password:`, "", "password");
                
                if (newPass && newPass.length >= 6) {
                    users[userIndex].password = newPass;
                    localStorage.setItem('registeredUsers', JSON.stringify(users));
                    showCustomAlert("Your password has been reset successfully. Please login.", "Success");
                } else {
                    showCustomAlert("Password must be at least 6 characters.", "Error");
                }

            } else {
                showCustomAlert("No account found with that email address.", "Error");
            }
        });
    }

    // --- 2. SOCIAL LOGIN LOGIC ---
    const socialBtns = document.querySelectorAll('.social-btn');
    socialBtns.forEach(btn => {
        btn.addEventListener('click', async function() {
            let provider = "Unknown";
            if (this.classList.contains('google')) provider = "Google";
            if (this.classList.contains('facebook')) provider = "Facebook";
            if (this.classList.contains('apple')) provider = "Apple";

            const mockEmail = await showCustomPrompt(
                `Enter your ${provider} email to login:`, 
                `user@${provider.toLowerCase()}.com`
            );

            if (mockEmail) {
                const users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
                const user = users.find(u => u.email === mockEmail.trim().toLowerCase());

                if (user) {
                    if (user.provider === provider) {
                        showCustomAlert(`Login Successful via ${user.provider}!`, "Success", () => {
                            handleSuccessfulLogin(user, user.role || 'client');
                        });
                    } else {
                        showCustomAlert(`This email is registered via ${user.provider}. Please use that instead.`, "Wrong Provider");
                    }
                } else {
                    showCustomAlert("No account found. Please Sign Up first.", "Account Not Found", () => {
                        window.location.href = "signup.html";
                    });
                }
            }
        });
    });

    // --- 3. STANDARD LOGIN LOGIC ---
    if (loginForm) {
        loginForm.addEventListener('submit', function (e) {
            e.preventDefault();

            // --- STRICT CAPTCHA VALIDATION (Case Sensitive) ---
            const userCaptchaInput = document.getElementById('captchaInput').value.trim();
            if (userCaptchaInput !== currentCaptchaAnswer) {
                showCustomAlert("Incorrect CAPTCHA text. Please make sure capitalization matches exactly.", "Verification Failed");
                generateCaptcha(); 
                return; 
            }

            const emailValue = emailInput.value.trim().toLowerCase();
            const passwordValue = passwordInput.value.trim();
            
            const admins = [
                { email: "admin@bleumnails.com", pass: "admin123" },
                { email: "micah@bleumnails.com", pass: "micah123" },
                { email: "justine@bleumnails.com", pass: "justine123" }
            ];

            const adminAccount = admins.find(a => a.email === emailValue);
            if (adminAccount) {
                if (passwordValue === adminAccount.pass) {
                    handleRememberMe(emailValue, passwordValue);
                    showCustomAlert("Welcome, Admin!", "Access Granted", () => {
                        const adminUser = { fullName: "Admin User", email: emailValue, role: "admin" };
                        handleSuccessfulLogin(adminUser, "admin");
                    });
                } else {
                    showCustomAlert("Incorrect Admin Password.", "Error");
                    generateCaptcha(); 
                }
                return;
            }

            const users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
            const user = users.find(u => u.email === emailValue);

            if (user) {
                if (user.provider !== 'Local') {
                    showCustomAlert(`This email is linked to ${user.provider}. Please use the social login button.`, "Social Login Required");
                    generateCaptcha();
                } else if (user.password === passwordValue) {
                    handleRememberMe(emailValue, passwordValue);
                    showCustomAlert("Login successful!", "Success", () => {
                        handleSuccessfulLogin(user, user.role || "client");
                    });
                } else {
                    showCustomAlert("Incorrect Password.", "Error");
                    generateCaptcha();
                }
            } else {
                showCustomAlert("Account not found. Please Sign Up.", "Error");
                generateCaptcha();
            }
        });
    }

    // --- 4. EYE ICON TOGGLE ---
    if (toggleIcon) {
        toggleIcon.addEventListener('click', function () {
            const isPassword = passwordInput.getAttribute('type') === 'password';
            passwordInput.setAttribute('type', isPassword ? 'text' : 'password');
            this.classList.toggle('fa-eye');
            this.classList.toggle('fa-eye-slash');
        });
    }
});
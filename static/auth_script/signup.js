document.addEventListener('DOMContentLoaded', () => {

    const signupForm = document.getElementById('signupForm');
    const firstNameInput = document.getElementById('firstName');
    const lastNameInput = document.getElementById('lastName');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const confirmInput = document.getElementById('confirmPassword');
    const googleBtn = document.getElementById('googleSignupBtn');
    const signupBtn = document.getElementById('signupBtn');

    // ==========================================
    //  MOCK BACKEND (Registration)
    // ==========================================
    const MockBackend = {
        async checkEmailExists(email) {
            const users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
            const inStorage = users.some(u => u.email === email);

            const restrictedEmails = [
                "admin@bleumnails.com", 
                "micah@bleumnails.com", 
                "justine@bleumnails.com"
            ];
            const inRestricted = restrictedEmails.includes(email);

            return inStorage || inRestricted;
        },

        async registerUser(userData) {
            return new Promise((resolve) => {
                setTimeout(() => {
                    const users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
                    users.push(userData);
                    localStorage.setItem('registeredUsers', JSON.stringify(users));
                    resolve({ success: true });
                }, 800);
            });
        }
    };

    // ==========================================
    //  LOGIC
    // ==========================================

    if (signupForm) {
        signupForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            
            const firstName = firstNameInput.value.trim();
            const lastName = lastNameInput.value.trim();
            const email = emailInput.value.trim().toLowerCase();
            const password = passwordInput.value.trim();
            const confirm = confirmInput.value.trim();

            if (!isValidEmail(email)) {
                showCustomAlert("Please enter a valid email address.", "Invalid Email");
                return;
            }

            if (!isStrongPassword(password)) {
                showCustomAlert("Password must be at least 6 characters and include a number or symbol.", "Weak Password");
                return;
            }

            if (password !== confirm) {
                showCustomAlert("Passwords do not match.", "Error");
                return;
            }

            setLoading(true);

            const exists = await MockBackend.checkEmailExists(email);
            if (exists) {
                setLoading(false);
                showCustomAlert("This email is already registered or restricted. Please login.", "Account Exists", () => {
                    window.location.href = "login.html";
                });
                return;
            }

            const code = Math.floor(100000 + Math.random() * 900000);
            setLoading(false); 
            
            showCustomAlert(`Verification code sent to ${email}.\n\n[SIMULATION CODE: ${code}]`, "Verify Email", async () => {
                const inputCode = await showCustomPrompt("Enter Verification Code:", "", "number");
                
                if (inputCode === String(code)) {
                    setLoading(true);
                    
                    const newUser = {
                        firstName: firstName,
                        lastName: lastName,
                        fullName: `${firstName} ${lastName}`, 
                        email: email,
                        password: password,
                        provider: 'Local',
                        role: 'client',
                        dateJoined: new Date().toISOString()
                    };

                    await MockBackend.registerUser(newUser);
                    setLoading(false);

                    showCustomAlert("Account created successfully! You can now log in.", "Welcome", () => {
                        window.location.href = "login.html";
                    });

                } else {
                    showCustomAlert("Incorrect code. Registration cancelled.", "Failed");
                }
            });
        });
    }

    if (googleBtn) {
        googleBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            
            const mockEmail = await showCustomPrompt(
                "Simulating Google Sign Up...\nEnter email:", 
                "newuser@gmail.com", "email"
            );

            if (mockEmail) {
                const emailFixed = mockEmail.trim().toLowerCase();
                const exists = await MockBackend.checkEmailExists(emailFixed);
                
                if (exists) {
                    showCustomAlert("Account already exists. Please Login.", "Exists", () => {
                        window.location.href = "login.html";
                    });
                } else {
                    const newUser = {
                        firstName: "Google",
                        lastName: "User",
                        fullName: "Google User",
                        email: emailFixed,
                        provider: 'Google',
                        role: 'client',
                        dateJoined: new Date().toISOString()
                    };
                    await MockBackend.registerUser(newUser);
                    showCustomAlert("Successfully registered via Google!", "Success", () => {
                        window.location.href = "login.html";
                    });
                }
            }
        });
    }

    // --- HELPERS ---
    function isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    function isStrongPassword(password) {
        return password.length >= 6 && /[\d!@#$%^&*]/.test(password);
    }

    function setLoading(isLoading) {
        if (signupBtn) {
            signupBtn.innerHTML = isLoading ? '<i class="fas fa-spinner fa-spin"></i> Creating...' : 'Sign Up';
            signupBtn.disabled = isLoading;
        }
    }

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
    setupToggle('password', 'togglePassword');
    setupToggle('confirmPassword', 'toggleConfirmPassword');

    // --- KEYBOARD ACCESSIBILITY HANDLER FOR MODALS ---
    let currentOkBtn = null;
    let currentConfirmBtn = null;
    let currentCancelBtn = null;

    function setupAlertKeys(okBtn) {
        currentOkBtn = okBtn;
        document.removeEventListener('keydown', handleModalKeys);
        document.addEventListener('keydown', handleModalKeys);
    }

    function setupPromptKeys(confirmBtn, cancelBtn) {
        currentConfirmBtn = confirmBtn;
        currentCancelBtn = cancelBtn;
        document.removeEventListener('keydown', handleModalKeys);
        document.addEventListener('keydown', handleModalKeys);
    }

    function cleanupModalKeys() {
        document.removeEventListener('keydown', handleModalKeys);
        currentOkBtn = null;
        currentConfirmBtn = null;
        currentCancelBtn = null;
    }

    function handleModalKeys(e) {
        const alertModal = document.getElementById('customAlertModal');
        const promptModal = document.getElementById('customPromptModal');
        
        const isAlertActive = alertModal && alertModal.style.display === 'flex';
        const isPromptActive = promptModal && promptModal.style.display === 'flex';

        if (!isAlertActive && !isPromptActive) return;

        if (e.key === 'Enter') {
            e.preventDefault();
            if (isAlertActive && currentOkBtn) currentOkBtn.click();
            else if (isPromptActive && currentConfirmBtn) currentConfirmBtn.click();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            if (isAlertActive && currentOkBtn) currentOkBtn.click();
            else if (isPromptActive && currentCancelBtn) currentCancelBtn.click();
        }
    }

    // --- STANDARDIZED MODAL UTILS ---
    function showCustomAlert(message, title = "Notification", callback = null, autoRedirect = false) {
        const modal = document.getElementById('customAlertModal');
        if (!modal) return;
        
        const btnContainer = document.getElementById('alertButtonContainer'); 
        const msgEl = document.getElementById('alertMessage');
        const titleEl = document.getElementById('alertTitle');
        
        if(msgEl) msgEl.textContent = message;
        if(titleEl) titleEl.textContent = title;
        
        modal.style.display = 'flex';
        
        if (autoRedirect) {
            if(btnContainer) btnContainer.style.display = 'none';
            setTimeout(() => {
                modal.style.display = 'none';
                cleanupModalKeys();
                if (callback) callback();
            }, 1500);
        } else {
            if(btnContainer) btnContainer.style.display = 'block';
            const okBtn = document.getElementById('alertOkBtn');
            if (okBtn) {
                const newBtn = okBtn.cloneNode(true);
                okBtn.parentNode.replaceChild(newBtn, okBtn);
                newBtn.focus();

                setupAlertKeys(newBtn); // Bind keys

                newBtn.addEventListener('click', () => {
                    modal.style.display = 'none';
                    cleanupModalKeys(); // Unbind keys
                    if (callback) callback();
                });
            } else {
                modal.onclick = () => {
                    modal.style.display = 'none';
                    cleanupModalKeys();
                    if (callback) callback();
                };
            }
        }
    }

    function showCustomPrompt(title, defaultValue = "", inputType = "text") {
        return new Promise((resolve) => {
            const modal = document.getElementById('customPromptModal');
            if (!modal) { resolve(null); return; }
            
            const input = document.getElementById('promptInput');
            const confirmBtn = document.getElementById('promptConfirmBtn');
            const cancelBtn = document.getElementById('promptCancelBtn');
            const titleEl = document.getElementById('promptTitle');
            
            if(titleEl) titleEl.textContent = title;
            if(input) {
                input.value = defaultValue;
                input.type = inputType;
            }
            
            modal.style.display = 'flex';
            if(input) input.focus();

            if (confirmBtn && cancelBtn) {
                const newConfirm = confirmBtn.cloneNode(true);
                const newCancel = cancelBtn.cloneNode(true);
                confirmBtn.parentNode.replaceChild(newConfirm, confirmBtn);
                cancelBtn.parentNode.replaceChild(newCancel, cancelBtn);

                setupPromptKeys(newConfirm, newCancel); // Bind keys

                const cleanup = () => { 
                    modal.style.display = 'none'; 
                    cleanupModalKeys(); // Unbind keys
                };

                newConfirm.addEventListener('click', () => {
                    if(input && input.value.trim() === "") return;
                    cleanup();
                    resolve(input ? input.value.trim() : null);
                });

                newCancel.addEventListener('click', () => {
                    cleanup();
                    resolve(null);
                });
            }
        });
    }
});
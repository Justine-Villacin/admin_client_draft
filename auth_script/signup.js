document.addEventListener('DOMContentLoaded', () => {

    const signupForm = document.getElementById('signupForm');
    const nameInput = document.getElementById('fullName');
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
            // 1. Check LocalStorage
            const users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
            const inStorage = users.some(u => u.email === email);

            // 2. Check Hardcoded Admins (To prevent registering as an admin email)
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
            
            const name = nameInput.value.trim();
            const email = emailInput.value.trim().toLowerCase();
            const password = passwordInput.value.trim();
            const confirm = confirmInput.value.trim();

            // --- VALIDATION ---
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

            // Check Existence
            const exists = await MockBackend.checkEmailExists(email);
            if (exists) {
                setLoading(false);
                showCustomAlert("This email is already registered or restricted. Please login.", "Account Exists", () => {
                    window.location.href = "login.html";
                });
                return;
            }

            // Verify Email (Simulated)
            const code = Math.floor(100000 + Math.random() * 900000);
            setLoading(false); 
            
            showCustomAlert(`Verification code sent to ${email}.\n\n[SIMULATION CODE: ${code}]`, "Verify Email", async () => {
                const inputCode = await showCustomPrompt("Enter Verification Code:", "", "number");
                
                if (inputCode === String(code)) {
                    setLoading(true);
                    
                    const newUser = {
                        fullName: name,
                        email: email,
                        password: password,
                        provider: 'Local',
                        role: 'client', // FORCE ROLE TO CLIENT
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

    // --- MODAL UTILS ---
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

function showCustomPrompt(title, defaultValue = "", inputType = "text") {
    return new Promise((resolve) => {
        const modal = document.getElementById('customPromptModal');
        const input = document.getElementById('promptInput');
        const confirmBtn = document.getElementById('promptConfirmBtn');
        const cancelBtn = document.getElementById('promptCancelBtn');
        const titleEl = document.getElementById('promptTitle');
        
        titleEl.textContent = title;
        input.value = defaultValue;
        input.type = inputType;
        
        modal.style.display = 'flex';
        input.focus();

        // Clone buttons to remove old event listeners
        const newConfirm = confirmBtn.cloneNode(true);
        const newCancel = cancelBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(newConfirm, confirmBtn);
        cancelBtn.parentNode.replaceChild(newCancel, cancelBtn);

        const cleanup = () => { modal.style.display = 'none'; };

        newConfirm.addEventListener('click', () => {
            if(input.value.trim() === "") return;
            cleanup();
            resolve(input.value.trim());
        });

        newCancel.addEventListener('click', () => {
            cleanup();
            resolve(null);
        });
    });
}
});
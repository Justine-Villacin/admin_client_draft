document.addEventListener('DOMContentLoaded', () => {
    
    // --- DOM ELEMENTS ---
    const loginForm = document.getElementById('loginForm');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const rememberMeCheckbox = document.getElementById('rememberMe');
    const toggleIcon = document.getElementById('togglePassword');
    const googleBtn = document.getElementById('googleLoginBtn');
    const loginBtn = document.getElementById('loginBtn');
    const refreshCaptchaBtn = document.getElementById('refreshCaptcha');
    const captchaInput = document.getElementById('captchaInput');

    // --- CAPTCHA STATE ---
    let currentCaptchaAnswer = "";

    // ==========================================
    //  MOCK BACKEND SERVICE
    // ==========================================
    const MockBackend = {
        async login(email, password) {
            return new Promise((resolve, reject) => {
                setTimeout(() => {
                    // 1. HARDCODED ADMINS (Strict List)
                    // ONLY these accounts go to Admin Dashboard
                    const admins = [
                        { email: "admin@bleumnails.com", pass: "admin123", role: 'admin', fullName: "System Admin" },
                        { email: "micah@bleumnails.com", pass: "micah123", role: 'admin', fullName: "Micah Admin" },
                        { email: "justine@bleumnails.com", pass: "justine123", role: 'admin', fullName: "Justine Admin" }
                    ];

                    // Strict comparison (case-sensitive) is now effective because we stopped lowercasing input
                    const adminMatch = admins.find(a => a.email === email);

                    if (adminMatch) {
                        if (adminMatch.pass === password) {
                            resolve({ success: true, user: adminMatch, token: "mock_admin_token_" + Date.now() });
                        } else {
                            reject({ success: false, message: "Invalid admin password." });
                        }
                        return;
                    }

                    // 2. CHECK REGISTERED USERS (LocalStorage)
                    // These accounts go to Client Dashboard
                    const users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
                    const userMatch = users.find(u => u.email === email);

                    if (!userMatch) {
                        reject({ success: false, message: "Account not found. Please Sign Up first." });
                        return;
                    } 
                    
                    // User found, check provider and password
                    if (userMatch.provider && userMatch.provider !== 'Local') {
                        reject({ success: false, message: `Please use ${userMatch.provider} to login.` });
                    } else if (userMatch.password !== password) {
                        reject({ success: false, message: "Invalid password." });
                    } else {
                        // Success - Regular Client
                        resolve({ success: true, user: userMatch, token: "mock_client_token_" + Date.now() });
                    }
                }, 800); 
            });
        },

        async googleLogin(email) {
            return new Promise((resolve, reject) => {
                setTimeout(() => {
                    const users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
                    let user = users.find(u => u.email === email);

                    // If user exists as Local, deny Google login
                    if (user && user.provider !== 'Google') {
                        reject({ success: false, message: "Email registered with password. Use standard login." });
                        return;
                    }

                    // If user doesn't exist, create new Google user (Auto-signup)
                    if (!user) {
                        user = {
                            fullName: "Google User",
                            email: email,
                            provider: "Google",
                            role: 'client', // Always client
                            dateJoined: new Date().toISOString()
                        };
                        users.push(user);
                        localStorage.setItem('registeredUsers', JSON.stringify(users));
                    }
                    
                    resolve({ success: true, user: user, token: "mock_google_token_" + Date.now() });
                }, 800);
            });
        }
    };

    // ==========================================
    //  UI LOGIC
    // ==========================================

    // Initialize
    generateCaptcha();
    checkSavedCredentials();

    if (refreshCaptchaBtn) {
        refreshCaptchaBtn.addEventListener('click', () => {
            // Spin animation
            refreshCaptchaBtn.style.transition = "transform 0.4s ease";
            refreshCaptchaBtn.style.transform = "rotate(360deg)";
            setTimeout(() => {
                refreshCaptchaBtn.style.transition = "none";
                refreshCaptchaBtn.style.transform = "rotate(0deg)";
            }, 400);
            
            generateCaptcha();
            captchaInput.value = ""; // Clear input on refresh
        });
    }

    // --- LOGIN SUBMIT ---
    if (loginForm) {
        loginForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            setLoading(true);

            // 1. CAPTCHA CHECK 
            const userCaptcha = captchaInput.value.trim();
            
            if (userCaptcha !== currentCaptchaAnswer) {
                showCustomAlert("Incorrect security code. Please match the case (A vs a).", "Security Check");
                generateCaptcha();
                captchaInput.value = "";
                setLoading(false);
                return;
            }

            // *** FIX: Removed .toLowerCase() to ensure strict case matching ***
            const email = emailInput.value.trim(); 
            const password = passwordInput.value.trim();

            try {
                // 2. BACKEND CALL
                const response = await MockBackend.login(email, password);
                
                if (response.success) {
                    handleRememberMe(email, password);
                    showCustomAlert("Login successful! Redirecting...", "Success", () => {
                        handleRedirect(response.user, response.token);
                    });
                }
            } catch (error) {
                showCustomAlert(error.message || "Login failed.", "Error");
                // Optional: Regenerate captcha on failed login to prevent brute force
                generateCaptcha();
                captchaInput.value = "";
            } finally {
                setLoading(false);
            }
        });
    }

    // --- GOOGLE LOGIN ---
    if (googleBtn) {
        googleBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            const mockEmail = await showCustomPrompt(
                "Simulating Google Auth...\nEnter email:", 
                "demo@gmail.com", "email"
            );

            if (mockEmail) {
                setLoading(true);
                try {
                    // *** FIX: Removed .toLowerCase() here as well for consistency ***
                    const response = await MockBackend.googleLogin(mockEmail.trim());
                    if (response.success) {
                        showCustomAlert(`Authenticated as ${response.user.email}`, "Google Login", () => {
                            handleRedirect(response.user, response.token);
                        });
                    }
                } catch (error) {
                    showCustomAlert(error.message, "Login Failed");
                } finally {
                    setLoading(false);
                }
            }
        });
    }

    // --- HELPER FUNCTIONS ---

    function generateCaptcha() {
        const displayEl = document.getElementById('captchaCodeDisplay');
        if (!displayEl) return;

        // Mix of Upper, Lower, and Numbers (No confusing chars like I, l, 1, O, 0)
        const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"; 
        let result = "";
        const length = 6; // 6 Characters length

        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        
        currentCaptchaAnswer = result;
        displayEl.textContent = result;
    }

    function setLoading(isLoading) {
        if (loginBtn) {
            loginBtn.innerHTML = isLoading ? '<i class="fas fa-spinner fa-spin"></i> Processing...' : 'Login';
            loginBtn.disabled = isLoading;
            loginBtn.style.cursor = isLoading ? 'not-allowed' : 'pointer';
        }
    }

    function handleRedirect(user, token) {
        // Save Session
        sessionStorage.setItem("authToken", token); 
        sessionStorage.setItem("currentUser", JSON.stringify(user));
        sessionStorage.setItem("userRole", user.role);

        // Update Last Login in DB (Local Storage)
        if (user.role !== 'admin') {
            updateLastLogin(user.email);
        }

        // --- THE REDIRECT LOGIC ---
        // Double check against 'admin' role
        if (user.role === 'admin') {
            window.location.href = "../admin/admin_dashboard.html";
        } else {
            window.location.href = "../client/client_dashboard.html";
        }
    }

    function updateLastLogin(email) {
        let users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
        // Note: findIndex is strict equality, so this works with our case-sensitive logic
        const idx = users.findIndex(u => u.email === email);
        if (idx !== -1) {
            users[idx].lastLogin = new Date().toISOString();
            localStorage.setItem('registeredUsers', JSON.stringify(users));
        }
    }

    function checkSavedCredentials() {
        const saved = JSON.parse(localStorage.getItem('bleum_remembered_user'));
        if (saved) {
            emailInput.value = saved.email;
            passwordInput.value = saved.password;
            rememberMeCheckbox.checked = true;
            // Visual fix for label floating
            const label = emailInput.parentNode.querySelector('label');
            if(label) { 
                // Add a class or style to keep label floating
                emailInput.classList.add('has-value'); 
            }
        }
    }

    function handleRememberMe(email, password) {
        if (rememberMeCheckbox.checked) {
            localStorage.setItem('bleum_remembered_user', JSON.stringify({ email, password }));
        } else {
            localStorage.removeItem('bleum_remembered_user');
        }
    }

    // --- TOGGLE PASSWORD VISIBILITY ---
    if (toggleIcon) {
        toggleIcon.addEventListener('click', () => {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            toggleIcon.classList.toggle('fa-eye');
            toggleIcon.classList.toggle('fa-eye-slash');
        });
    }

    // --- MODALS ---
    function showCustomAlert(message, title = "Notification", callback = null) {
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
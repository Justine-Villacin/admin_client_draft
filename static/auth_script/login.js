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
                    const admins = [
                        { email: "admin@bleumnails.com", pass: "admin123", role: 'admin', fullName: "System Admin" },
                        { email: "micah@bleumnails.com", pass: "micah123", role: 'admin', fullName: "Micah Admin" },
                        { email: "justine@bleumnails.com", pass: "justine123", role: 'admin', fullName: "Justine Admin" }
                    ];

                    const adminMatch = admins.find(a => a.email === email);

                    if (adminMatch) {
                        if (adminMatch.pass === password) {
                            resolve({ success: true, user: adminMatch, token: "mock_admin_token_" + Date.now() });
                        } else {
                            reject({ success: false, message: "Invalid admin password." });
                        }
                        return;
                    }

                    const users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
                    const userMatch = users.find(u => u.email === email);

                    if (!userMatch) {
                        reject({ success: false, message: "Account not found. Please Sign Up first." });
                        return;
                    } 
                    
                    if (userMatch.provider && userMatch.provider !== 'Local') {
                        reject({ success: false, message: `Please use ${userMatch.provider} to login.` });
                    } else if (userMatch.password !== password) {
                        reject({ success: false, message: "Invalid password." });
                    } else {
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

                    if (user && user.provider !== 'Google') {
                        reject({ success: false, message: "Email registered with password. Use standard login." });
                        return;
                    }

                    if (!user) {
                        user = {
                            fullName: "Google User",
                            email: email,
                            provider: "Google",
                            role: 'client',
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

    generateCaptcha();
    checkSavedCredentials();

    if (refreshCaptchaBtn) {
        refreshCaptchaBtn.addEventListener('click', () => {
            refreshCaptchaBtn.style.transition = "transform 0.4s ease";
            refreshCaptchaBtn.style.transform = "rotate(360deg)";
            setTimeout(() => {
                refreshCaptchaBtn.style.transition = "none";
                refreshCaptchaBtn.style.transform = "rotate(0deg)";
            }, 400);
            
            generateCaptcha();
            captchaInput.value = ""; 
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

            const email = emailInput.value.trim(); 
            const password = passwordInput.value.trim();

            try {
                // 2. BACKEND CALL
                const response = await MockBackend.login(email, password);
                
                if (response.success) {
                    handleRememberMe(email, password);
                    showCustomAlert("Login successful! Redirecting...", "Success", () => {
                        handleRedirect(response.user, response.token);
                    }, true); 
                }
            } catch (error) {
                showCustomAlert(error.message || "Login failed.", "Error");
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
                    const response = await MockBackend.googleLogin(mockEmail.trim());
                    if (response.success) {
                        showCustomAlert(`Authenticated as ${response.user.email}`, "Google Login", () => {
                            handleRedirect(response.user, response.token);
                        }, true);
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
        const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"; 
        let result = "";
        const length = 6; 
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
        sessionStorage.setItem("authToken", token); 
        sessionStorage.setItem("currentUser", JSON.stringify(user));
        sessionStorage.setItem("userRole", user.role);

        if (user.role !== 'admin') {
            updateLastLogin(user.email);
        }

        if (user.role === 'admin') {
            window.location.href = "../admin/admin_dashboard.html";
        } else {
            window.location.href = "../client/client_dashboard.html";
        }
    }

    function updateLastLogin(email) {
        let users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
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
            const label = emailInput.parentNode.querySelector('label');
            if(label) { 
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

    if (toggleIcon) {
        toggleIcon.addEventListener('click', () => {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            toggleIcon.classList.toggle('fa-eye');
            toggleIcon.classList.toggle('fa-eye-slash');
        });
    }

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
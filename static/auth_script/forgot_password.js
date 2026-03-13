document.addEventListener('DOMContentLoaded', () => {
    
    // --- Elements ---
    const step1 = document.getElementById('step1-container');
    const step2 = document.getElementById('step2-container');
    const step3 = document.getElementById('step3-container');

    const form1 = document.getElementById('resetRequestForm');
    const form2 = document.getElementById('verifyCodeForm');
    const form3 = document.getElementById('newPasswordForm');

    const emailInput = document.getElementById('resetEmail');
    const vFirstInput = document.getElementById('verifyFirstName');
    const vLastInput = document.getElementById('verifyLastName');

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
        async sendResetCode(email, fName, lName) {
            return new Promise((resolve, reject) => {
                setTimeout(() => {
                    const restrictedEmails = ["admin@bleumnails.com", "micah@bleumnails.com", "justine@bleumnails.com"];
                    if (restrictedEmails.includes(email)) {
                        reject("For security, Admin passwords cannot be reset here. Please contact IT Support.");
                        return;
                    }

                    const users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
                    const user = users.find(u => u.email === email);

                    if (!user) {
                        reject("No account found with this email.");
                    } else if (user.provider && user.provider !== 'Local') {
                        reject(`This account uses ${user.provider} Login. Please reset via ${user.provider}.`);
                    } else {
                        const storedF = (user.firstName || "").toLowerCase();
                        const storedL = (user.lastName || "").toLowerCase();
                        const inputF = fName.toLowerCase();
                        const inputL = lName.toLowerCase();

                        if (storedF !== inputF || storedL !== inputL) {
                            reject("Security Check Failed: The name provided does not match our records for this email.");
                            return;
                        }
                        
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
                        users[idx].password = newPassword;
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
            const fName = vFirstInput.value.trim();
            const lName = vLastInput.value.trim();
            
            setLoading('sendCodeBtn', true, 'Verifying...');

            try {
                const code = await MockBackend.sendResetCode(email, fName, lName);
                generatedCode = String(code);
                currentEmail = email;

                showCustomAlert(`SIMULATION: Verification Code sent to ${email}.\n\nCode: ${code}`, "Check Email", () => {
                    switchStep(step1, step2);
                });

            } catch (error) {
                showCustomAlert(error, "Verification Failed");
            } finally {
                setLoading('sendCodeBtn', false, 'Verify & Send Code');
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

            setTimeout(() => {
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
        hideEl.style.opacity = '0';
        setTimeout(() => {
            hideEl.style.display = 'none';
            showEl.style.display = 'block';
            void showEl.offsetWidth; 
            showEl.style.opacity = '1';
        }, 300);
    }

    function setLoading(btnId, isLoading, text) {
        const btn = document.getElementById(btnId);
        if (btn) {
            btn.innerHTML = isLoading ? '<i class="fas fa-spinner fa-spin"></i> ' + text : text;
            btn.disabled = isLoading;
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
    setupToggle('newPassword', 'toggleNewPass');
    setupToggle('confirmNewPassword', 'toggleConfirmPass');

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
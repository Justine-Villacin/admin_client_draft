document.addEventListener('DOMContentLoaded', () => {
    
    const loginForm = document.getElementById('loginForm');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');

    // --- HELPER FUNCTIONS FOR CUSTOM MODALS ---

    function showCustomAlert(message, title = "Notification", callback = null) {
        const modal = document.getElementById('customAlertModal');
        const msgElem = document.getElementById('alertMessage');
        const titleElem = document.getElementById('alertTitle');
        const okBtn = document.getElementById('alertOkBtn');

        msgElem.textContent = message;
        titleElem.textContent = title;
        modal.style.display = 'flex';

        // Clean up old event listeners to prevent duplicates
        const newOkBtn = okBtn.cloneNode(true);
        okBtn.parentNode.replaceChild(newOkBtn, okBtn);

        newOkBtn.addEventListener('click', () => {
            modal.style.display = 'none';
            if (callback) callback();
        });
    }

    function showCustomPrompt(title, defaultValue = "") {
        return new Promise((resolve) => {
            const modal = document.getElementById('customPromptModal');
            const titleElem = document.getElementById('promptTitle');
            const inputElem = document.getElementById('promptInput');
            const confirmBtn = document.getElementById('promptConfirmBtn');
            const cancelBtn = document.getElementById('promptCancelBtn');

            titleElem.textContent = title;
            inputElem.value = defaultValue;
            modal.style.display = 'flex';
            inputElem.focus();

            // Handle Confirm
            const handleConfirm = () => {
                cleanup();
                resolve(inputElem.value);
            };

            // Handle Cancel
            const handleCancel = () => {
                cleanup();
                resolve(null);
            };

            // Cleanup event listeners and hide modal
            function cleanup() {
                modal.style.display = 'none';
                confirmBtn.removeEventListener('click', handleConfirm);
                cancelBtn.removeEventListener('click', handleCancel);
            }

            confirmBtn.addEventListener('click', handleConfirm);
            cancelBtn.addEventListener('click', handleCancel);
        });
    }

    // --- 1. SOCIAL LOGIN LOGIC ---
    const socialBtns = document.querySelectorAll('.social-btn');
    
    socialBtns.forEach(btn => {
        btn.addEventListener('click', async function() {
            let provider = "Unknown";
            if (this.querySelector('.fa-google')) provider = "Google";
            if (this.querySelector('.fa-facebook-f')) provider = "Facebook";
            if (this.querySelector('.fa-apple')) provider = "Apple";

            // Use Custom Prompt (await ensures we wait for user input)
            const mockEmail = await showCustomPrompt(
                `Enter your ${provider} email to login:`, 
                `user@${provider.toLowerCase()}.com`
            );

            if (mockEmail) {
                const users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
                const user = users.find(u => u.email === mockEmail);

                if (user) {
                    showCustomAlert(`Login Successful via ${user.provider}!`, "Success", () => {
                        sessionStorage.setItem("userRole", user.role);
                        if(user.role === 'admin') window.location.href = "admin_dashboard.html";
                        else window.location.href = "client_dashboard.html";
                    });
                } else {
                    showCustomAlert("No account found. Please Sign Up first.", "Account Not Found", () => {
                        window.location.href = "signup.html";
                    });
                }
            }
        });
    });

    // --- 2. STANDARD LOGIN LOGIC ---
    if (loginForm) {
        loginForm.addEventListener('submit', function (e) {
            e.preventDefault();

            const emailValue = emailInput.value.trim();
            const passwordValue = passwordInput.value.trim();
            const adminEmails = ["admin@bleumnails.com", "micah@bleumnails.com"];

            // Admin Bypass
            if (adminEmails.includes(emailValue)) {
                showCustomAlert("Welcome, Admin!", "Access Granted", () => {
                    sessionStorage.setItem("userRole", "admin");
                    window.location.href = "admin_dashboard.html";
                });
                return;
            }

            // Check Local Database
            const users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
            const user = users.find(u => u.email === emailValue);

            if (user) {
                if (user.provider !== 'Local') {
                    showCustomAlert(`Please login using the ${user.provider} button.`, "Social Login Required");
                } else if (user.password === passwordValue) {
                    showCustomAlert("Login successful!", "Success", () => {
                        sessionStorage.setItem("userRole", "client");
                        window.location.href = "client_dashboard.html";
                    });
                } else {
                    showCustomAlert("Incorrect Password.", "Error");
                }
            } else {
                showCustomAlert("Account not found. Please Sign Up.", "Error");
            }
        });
    }

    // --- 3. EYE ICON TOGGLE ---
    const toggleIcon = document.getElementById('togglePassword');
    if (toggleIcon) {
        toggleIcon.addEventListener('click', function () {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            this.classList.toggle('fa-eye');
            this.classList.toggle('fa-eye-slash');
        });
    }
});
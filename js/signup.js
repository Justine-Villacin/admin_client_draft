document.addEventListener('DOMContentLoaded', () => {

    const signupForm = document.getElementById('signupForm');
    const nameInput = document.getElementById('fullName');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const confirmInput = document.getElementById('confirmPassword');
    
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
            inputElem.type = inputType; // Support 'number' for codes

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
                inputElem.type = 'text'; // reset
                confirmBtn.removeEventListener('click', handleConfirm);
                cancelBtn.removeEventListener('click', handleCancel);
                window.removeEventListener('keydown', enterKeyHandler);
            }

            confirmBtn.addEventListener('click', handleConfirm);
            cancelBtn.addEventListener('click', handleCancel);
            window.addEventListener('keydown', enterKeyHandler);
        });
    }

    // --- 1. SOCIAL SIGNUP LOGIC ---
    const socialBtns = document.querySelectorAll('.social-btn');
    
    socialBtns.forEach(btn => {
        btn.addEventListener('click', async function() {
            let provider = "Unknown";
            if (this.classList.contains('google')) provider = "Google";
            if (this.classList.contains('facebook')) provider = "Facebook";
            if (this.classList.contains('apple')) provider = "Apple";

            const mockEmail = await showCustomPrompt(
                `Enter your ${provider} email to sign up:`, 
                `user@${provider.toLowerCase()}.com`,
                "email"
            );
            
            if (mockEmail) {
                handleSocialRegistration(mockEmail, provider);
            }
        });
    });

    function handleSocialRegistration(email, provider) {
        const users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
        const userExists = users.find(user => user.email === email);

        if (userExists) {
            showCustomAlert(
                `An account with ${email} already exists via ${userExists.provider}. Please log in.`, 
                "Account Exists",
                () => { window.location.href = "login.html"; }
            );
        } else {
            const newUser = {
                fullName: "Social User",
                email: email,
                password: null, 
                provider: provider,
                role: 'client', 
                dateJoined: new Date().toISOString()
            };
            
            users.push(newUser);
            localStorage.setItem('registeredUsers', JSON.stringify(users));
            
            showCustomAlert(
                `Successfully connected with ${provider}! Please log in to continue.`, 
                "Success",
                () => { window.location.href = "login.html"; }
            );
        }
    }

    // --- 2. SECURE EMAIL SIGNUP LOGIC ---
    if (signupForm) {
        signupForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            const nameValue = nameInput.value.trim();
            const emailValue = emailInput.value.trim().toLowerCase();
            const passwordValue = passwordInput.value.trim();
            const confirmValue = confirmInput.value.trim();

            // Basic Validation
            if (passwordValue !== confirmValue) {
                showCustomAlert("Passwords do not match!", "Validation Error");
                return;
            }
            if (passwordValue.length < 6) {
                showCustomAlert("Password must be at least 6 characters long.", "Weak Password");
                return;
            }

            // Check Existence
            const users = JSON.parse(localStorage.getItem('registeredUsers')) || [];
            if (users.some(user => user.email === emailValue)) {
                showCustomAlert(
                    "This email is already registered. Please login.", 
                    "Account Exists", 
                    () => window.location.href = "login.html"
                );
                return;
            }

            // --- SECURITY STEP: VERIFY EMAIL ---
            const code = Math.floor(100000 + Math.random() * 900000); // 6 digits
                
            await new Promise(resolve => {
                showCustomAlert(
                    `We need to verify your email.\nSending code to ${emailValue}...\n\n[SIMULATION CODE: ${code}]`, 
                    "Verify Email", 
                    resolve
                );
            });

            const inputCode = await showCustomPrompt("Enter the verification code:", "", "number");

            if (inputCode !== String(code)) {
                showCustomAlert("Incorrect code. Registration cancelled.", "Verification Failed");
                return;
            }

            // Create User if code matches
            users.push({
                fullName: nameValue,
                email: emailValue,
                password: passwordValue,
                provider: 'Local',
                role: 'client',
                dateJoined: new Date().toISOString()
            });
            
            localStorage.setItem('registeredUsers', JSON.stringify(users));
            
            showCustomAlert(
                "Account verified and created successfully!", 
                "Success", 
                () => window.location.href = "login.html"
            );
        });
    }

    // --- 3. EYE ICON TOGGLE ---
    function toggleVisibility(inputId, iconId) {
        const input = document.getElementById(inputId);
        const icon = document.getElementById(iconId);
        
        if (input && icon) {
            icon.addEventListener('click', () => {
                const type = input.getAttribute('type') === 'password' ? 'text' : 'password';
                input.setAttribute('type', type);
                icon.classList.toggle('fa-eye');
                icon.classList.toggle('fa-eye-slash');
            });
        }
    }

    toggleVisibility('password', 'togglePassword');
    toggleVisibility('confirmPassword', 'toggleConfirmPassword');
});
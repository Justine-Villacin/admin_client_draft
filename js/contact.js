         // --- Mobile Menu Toggle ---
        const hamburgerBtn = document.getElementById('hamburgerBtn');
        const navMenu = document.getElementById('navMenu');
        const icon = hamburgerBtn.querySelector('i');

        hamburgerBtn.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            if (navMenu.classList.contains('active')) {
                icon.classList.remove('fa-bars');
                icon.classList.add('fa-xmark');
            } else {
                icon.classList.remove('fa-xmark');
                icon.classList.add('fa-bars');
            }
        });

        // --- Contact Form Logic ---
        document.getElementById('contactForm').addEventListener('submit', function(e) {
            e.preventDefault();
            
            const name = document.getElementById('contactName').value;
            const email = document.getElementById('contactEmail').value;
            const msg = document.getElementById('contactMessage').value;

            // Retrieve existing messages or initialize empty array
            const messages = JSON.parse(localStorage.getItem('contactMessages')) || [];
            
            // Add new message
            messages.push({
                id: Date.now(),
                name: name,
                email: email,
                message: msg,
                date: new Date().toISOString()
            });

            // Save back to LocalStorage
            localStorage.setItem('contactMessages', JSON.stringify(messages));
            
            // Clear form
            this.reset();
            
            // Show custom modal
            document.getElementById('contactAlert').style.display = 'flex';
        });

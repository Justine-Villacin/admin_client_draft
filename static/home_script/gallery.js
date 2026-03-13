// --- 1. Before/After Slider Logic ---
function updateSlider(val) {
    const overlay = document.getElementById('baOverlay');
    const handle = document.getElementById('sliderHandle');
    const lblAfter = document.getElementById('labelAfter');
    const lblBefore = document.getElementById('labelBefore');

    if(overlay && handle) {
        overlay.style.width = val + "%";
        handle.style.left = val + "%";

        if (val < 15) {
            lblBefore.style.opacity = "0";
            lblBefore.style.transform = "translateY(10px)";
        } else {
            lblBefore.style.opacity = "1";
            lblBefore.style.transform = "translateY(0)";
        }

        if (val > 85) {
            lblAfter.style.opacity = "0";
            lblAfter.style.transform = "translateY(10px)";
        } else {
            lblAfter.style.opacity = "1";
            lblAfter.style.transform = "translateY(0)";
        }
    }
}

function resizeFrontImage() {
    const container = document.getElementById('baContainer');
    const frontImg = document.getElementById('baFrontImg');
    if (container && frontImg) {
        frontImg.style.width = container.offsetWidth + 'px'; 
    }
}

window.addEventListener('load', () => {
    resizeFrontImage();
    updateSlider(50);
});
window.addEventListener('resize', resizeFrontImage);


// --- 2. Dynamic Gallery Data (Admin Uploads Only) ---
document.addEventListener('DOMContentLoaded', () => {
    const galleryGrid = document.getElementById('galleryGrid');
    if (!galleryGrid) return;

    // Fetch from local storage safely
    let adminUploads = [];
    try {
        adminUploads = JSON.parse(localStorage.getItem('siteGallery')) || [];
    } catch (e) {
        console.error("Error loading gallery data:", e);
        adminUploads = [];
    }

    if (!Array.isArray(adminUploads) || adminUploads.length === 0) {
        galleryGrid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 40px;">
                <p style="color: #999; font-style: italic; font-size: 16px;">
                    No featured works uploaded yet. Check back soon!
                </p>
            </div>`;
    } else {
        galleryGrid.innerHTML = '';
        
        // Map data ensuring fallbacks for missing fields
        const formattedAdminUploads = adminUploads.map(img => ({
            id: img.id,
            title: img.title || "Custom Design",
            image: img.src,
            service: img.service || "Soft Gel Extensions", 
            started: img.started || "N/A",
            duration: img.duration || "N/A",
            longevity: img.longevity || "N/A",
            artist: img.artist || "Micah"
        }));

        formattedAdminUploads.forEach(item => {
            const card = document.createElement('div');
            card.className = 'gallery-card';
            
            // Assign onclick this way to pass the item data cleanly
            card.onclick = function() { openModal(item); };
            
            card.innerHTML = `
                <div class="gallery-img-wrapper">
                    <img src="${item.image}" alt="${item.title}">
                    <div class="view-overlay">
                        <span class="btn-view">View Details</span>
                    </div>
                </div>
                <div class="gallery-info">
                    <h3>${item.title}</h3>
                    <p>${item.service}</p>
                </div>
            `;
            galleryGrid.appendChild(card);
        });
    }
});


// --- 3. Modal Logic & Booking Redirect ---
function openModal(item) {
    const modal = document.getElementById('galleryModal');
    if (!modal) return;
    
    // Populate modal fields safely
    const imgEl = document.getElementById('modalImage');
    if (imgEl) imgEl.src = item.image;
    
    const titleEl = document.getElementById('modalTitle');
    if (titleEl) titleEl.innerText = item.title;
    
    const serviceEl = document.getElementById('modalService');
    if (serviceEl) serviceEl.innerText = item.service;
    
    const startedEl = document.getElementById('modalStarted');
    if (startedEl) startedEl.innerText = item.started;
    
    const durationEl = document.getElementById('modalDuration');
    if (durationEl) durationEl.innerText = item.duration;
    
    const longevityEl = document.getElementById('modalLongevity');
    if (longevityEl) longevityEl.innerText = item.longevity;
    
    const artistEl = document.getElementById('modalArtist');
    if (artistEl) artistEl.innerText = item.artist;
    
    // --- UPDATED BOOKING LOGIC ---

    const bookBtn = document.getElementById('bookThisLookBtn');

    if (bookBtn) {
        // Clone to remove old event listeners
        const newBtn = bookBtn.cloneNode(true);
        bookBtn.parentNode.replaceChild(newBtn, bookBtn);
        
        newBtn.onclick = () => {
            // 1. Save Service, Image, and Title to session
            sessionStorage.setItem('pendingBookingService', item.service);
            sessionStorage.setItem('pendingBookingImage', item.image); 
            sessionStorage.setItem('pendingBookingTitle', item.title);

            // 2. Force redirect to login page
            // Users must authenticate before seeing the client_dashboard
            window.location.href = '../../templates/auth/login.html';
        };
    }

    modal.style.display = 'flex';
}

function closeModal() {
    const modal = document.getElementById('galleryModal');
    if (modal) modal.style.display = 'none';
}

// Close when clicking outside the modal content
window.addEventListener('click', function(event) {
    const modal = document.getElementById('galleryModal');
    // Ensure we only close if the target is exactly the modal overlay
    if (modal && event.target === modal) {
        closeModal();
    }
});

// --- 4. Mobile Menu ---
const hamburgerBtn = document.getElementById('hamburgerBtn');
const navMenu = document.getElementById('navMenu');

if (hamburgerBtn && navMenu) {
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
}
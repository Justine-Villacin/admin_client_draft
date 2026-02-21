// --- 1. Before/After Slider Logic ---
function updateSlider(val) {
    const overlay = document.getElementById('baOverlay');
    const handle = document.getElementById('sliderHandle');
    const lblAfter = document.getElementById('labelAfter');
    const lblBefore = document.getElementById('labelBefore');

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

    const adminUploads = JSON.parse(localStorage.getItem('siteGallery')) || [];

    const formattedAdminUploads = adminUploads.map(img => ({
        id: img.id,
        title: img.title || "Custom Design",
        image: img.src,
        service: img.service || "N/A",
        started: img.started || "N/A",
        duration: img.duration || "N/A",
        longevity: img.longevity || "N/A",
        artist: img.artist || "Micah"
    }));

    if (formattedAdminUploads.length === 0) {
        galleryGrid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 40px;">
                <p style="color: #999; font-style: italic; font-size: 16px;">
                    No featured works uploaded yet. Check back soon!
                </p>
            </div>`;
    } else {
        galleryGrid.innerHTML = '';
        formattedAdminUploads.forEach(item => {
            const card = document.createElement('div');
            card.className = 'gallery-card';
            card.onclick = () => openModal(item);
            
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
const modal = document.getElementById('galleryModal');

function openModal(item) {
    if (!modal) return;
    
    document.getElementById('modalImage').src = item.image;
    document.getElementById('modalTitle').innerText = item.title;
    document.getElementById('modalService').innerText = item.service;
    document.getElementById('modalStarted').innerText = item.started;
    document.getElementById('modalDuration').innerText = item.duration;
    document.getElementById('modalLongevity').innerText = item.longevity;
    document.getElementById('modalArtist').innerText = item.artist;
    
    // NEW: Pass data to the Booking button
    document.getElementById('bookThisLookBtn').onclick = () => {
        sessionStorage.setItem('pendingBookingService', item.service);
        sessionStorage.setItem('pendingBookingImage', item.image); // Save the image!
        
        const currentUser = sessionStorage.getItem('currentUser');
        if (currentUser) {
            window.location.href = '../client/client_dashboard.html';
        } else {
            window.location.href = '../entry/login.html';
        }
    };

    modal.style.display = 'flex';
}

function closeModal() {
    if (modal) modal.style.display = 'none';
}

window.onclick = function(event) {
    if (event.target == modal) {
        closeModal();
    }
}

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
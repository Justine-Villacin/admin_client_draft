document.addEventListener('DOMContentLoaded', () => {
    loadGallery();
    populateGalleryServices(); // FIX: Dynamically load services on boot
});

let currentImageFile = null; 
let currentSelectedId = null; 

// --- 0. DYNAMICALLY LOAD SERVICES ---
function populateGalleryServices() {
    const serviceSelect = document.getElementById('galService');
    serviceSelect.innerHTML = '<option value="" disabled selected>Select Service...</option>';
    
    // Pull the exact services from local storage that the admin manages
    const services = JSON.parse(localStorage.getItem('bleumServices')) || [];
    
    // Optional: Only show "Active" services in the dropdown (removes Hidden/Coming Soon)
    const activeServices = services.filter(s => s.status === 'Active');
    
    activeServices.forEach(s => {
        const option = document.createElement('option');
        option.value = s.name;
        option.textContent = s.name;
        serviceSelect.appendChild(option);
    });
}

// --- 1. HANDLE FILE SELECTION ---
window.previewImage = function(event) {
    const file = event.target.files[0];
    if (file) {
        document.getElementById('fileNameDisplay').innerText = file.name;
        const reader = new FileReader();
        reader.onloadend = () => {
            currentImageFile = reader.result;
        };
        reader.readAsDataURL(file);
    }
}

// --- 2. SAVE TO LOCAL STORAGE ---
window.saveGalleryImage = function() {
    const title = document.getElementById('galTitle').value;
    const service = document.getElementById('galService').value;
    const started = document.getElementById('galStarted').value;
    const duration = document.getElementById('galDuration').value;
    const longevity = document.getElementById('galLongevity').value;
    const artist = document.getElementById('galArtist').value;

    if (!title || !service || !currentImageFile) {
        showAlert("Missing Info", "Please provide a Title, Service Type, and an Image.");
        return;
    }

    const newItem = {
        id: Date.now(),
        title: title,
        service: service,
        src: currentImageFile,
        image: currentImageFile, 
        started: started || "N/A",
        duration: duration || "N/A",
        longevity: longevity || "N/A",
        artist: artist || "Micah",
        dateAdded: new Date().toLocaleDateString()
    };

    const gallery = JSON.parse(localStorage.getItem('siteGallery')) || [];
    gallery.unshift(newItem); 
    localStorage.setItem('siteGallery', JSON.stringify(gallery));

    clearForm();
    loadGallery();
    showAlert("Success", "Design posted to Home Gallery!");
}

function clearForm() {
    document.getElementById('galTitle').value = '';
    document.getElementById('galService').value = '';
    document.getElementById('galStarted').value = '';
    document.getElementById('galDuration').value = '';
    document.getElementById('galLongevity').value = '';
    document.getElementById('galleryInput').value = '';
    document.getElementById('fileNameDisplay').innerText = 'No file selected';
    currentImageFile = null;
}

// --- 3. RENDER GALLERY ---
function loadGallery() {
    const grid = document.getElementById('adminGalleryGrid');
    grid.innerHTML = '';
    
    const gallery = JSON.parse(localStorage.getItem('siteGallery')) || [];

    if (gallery.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: #999; font-style: italic; padding: 20px;">No designs in gallery yet.</p>';
        return;
    }

    gallery.forEach(item => {
        const card = document.createElement('div');
        card.className = 'gallery-card';
        card.setAttribute('onclick', `window.openGalleryModal(${item.id})`);

        const imgSrc = item.src || item.image;

        card.innerHTML = `
            <div class="gallery-img-wrapper">
                <img src="${imgSrc}" alt="${item.title}">
                <div class="view-overlay">
                    <span class="btn-view">View Details</span>
                </div>
            </div>
            <div class="gallery-info">
                <h3>${item.title}</h3>
                <p>${item.service}</p>
            </div>
        `;
        grid.appendChild(card);
    });
}

// --- 4. MODAL LOGIC (Detail View) ---
window.openGalleryModal = function(id) {
    const gallery = JSON.parse(localStorage.getItem('siteGallery')) || [];
    const item = gallery.find(g => g.id === id);
    
    if (!item) return;

    currentSelectedId = id;
    const imgSrc = item.src || item.image;

    document.getElementById('modalImg').src = imgSrc;
    document.getElementById('modalTitle').innerText = item.title;
    document.getElementById('modalService').innerText = item.service;
    
    document.getElementById('modalArtist').innerText = item.artist || "Micah";
    document.getElementById('modalStarted').innerText = item.started || "--";
    document.getElementById('modalDuration').innerText = item.duration || "--";
    document.getElementById('modalLongevity').innerText = item.longevity || "--";

    const modal = document.getElementById('galleryModal');
    modal.classList.add('active');
}

window.closeModal = function(id, event) {
    if(event && event.target.id !== id) return;
    const m = document.getElementById(id);
    m.classList.remove('active');
}

// --- 5. DELETE LOGIC ---
window.requestDelete = function() {
    showConfirm("Delete Design", "Are you sure you want to remove this from the portfolio?", () => {
        let gallery = JSON.parse(localStorage.getItem('siteGallery')) || [];
        gallery = gallery.filter(g => g.id !== currentSelectedId);
        localStorage.setItem('siteGallery', JSON.stringify(gallery));
        
        const detailModal = document.getElementById('galleryModal');
        detailModal.classList.remove('active');
        
        loadGallery();
        showAlert("Deleted", "Design removed successfully.");
    });
}
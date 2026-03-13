document.addEventListener('DOMContentLoaded', () => {
    initializeDefaultServices();
    renderServices();
    
    // Accessibility: Close modals with ESC key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeServiceModal();
            document.getElementById('customAlertModal').style.display = 'none';
            document.getElementById('customConfirmModal').style.display = 'none';
        }
    });

    // Header Date
    const dateEl = document.getElementById('headerDate');
    if(dateEl) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateEl.innerText = new Date().toLocaleDateString('en-US', options);
    }
});

// Default Services Data
const DEFAULT_SERVICES = [
    { id: 1, name: "Soft Gel Extensions", price: "650.00", downpayment: "200.00", desc: "Full cover tip made of soft gel adhered to natural nail. Adds length and strength.", icon: "fa-solid fa-hand-sparkles", status: "Active" },
    { id: 2, name: "Gel Manicure", price: "450.00", downpayment: "150.00", desc: "Long-lasting manicure using gel polish cured under UV lamp. High-gloss finish.", icon: "fa-solid fa-paintbrush", status: "Active" },
    { id: 3, name: "Nail Removal", price: "150.00", downpayment: "0.00", desc: "Safe and gentle removal of gel extensions or gel polish.", icon: "fa-solid fa-soap", status: "Active" },
    { id: 4, name: "Nail Art Tiers", price: "0.00", downpayment: "0.00", desc: "Various tiers of nail art complexity.", icon: "fa-solid fa-wand-magic-sparkles", status: "Coming Soon" },
    { id: 5, name: "Builder In A Bottle", price: "550.00", downpayment: "200.00", desc: "Strengthening builder gel overlay.", icon: "fa-solid fa-pump-soap", status: "Coming Soon" },
    { id: 6, name: "Loyalty Perks", price: "0.00", downpayment: "0.00", desc: "Rewards program for recurring clients.", icon: "fa-regular fa-star", status: "Coming Soon" }
];

function initializeDefaultServices() {
    const stored = localStorage.getItem('bleumServices');
    if (!stored || stored === '[]') {
        localStorage.setItem('bleumServices', JSON.stringify(DEFAULT_SERVICES));
    }
}

// --- RENDER LOGIC ---
function renderServices() {
    let services = [];
    try {
        services = JSON.parse(localStorage.getItem('bleumServices')) || [];
    } catch (e) {
        services = [];
    }

    const container = document.getElementById('servicesGrid');
    const searchVal = document.getElementById('searchInput').value.toLowerCase();
    const filterVal = document.getElementById('filterStatus').value; // Get selected filter

    // Stats (Always calculate on TOTAL dataset, not filtered)
    document.getElementById('totalServicesCount').innerText = services.length;
    document.getElementById('activeServicesCount').innerText = services.filter(s => s.status === 'Active').length;
    document.getElementById('comingSoonCount').innerText = services.filter(s => s.status === 'Coming Soon').length;

    container.innerHTML = '';

    // Combined Filtering (Search Text + Status Dropdown)
    const filtered = services.filter(s => {
        const matchesSearch = s.name.toLowerCase().includes(searchVal);
        const matchesFilter = filterVal === 'All' || s.status === filterVal;
        return matchesSearch && matchesFilter;
    });

    if (filtered.length === 0) {
        container.innerHTML = `<div style="width: 100%; text-align:center; color:#999; padding:40px;">No services found matching your criteria.</div>`;
        return;
    }

    filtered.forEach((s) => {
        let badgeClass = 'badge-active';
        if (s.status === 'Coming Soon') badgeClass = 'badge-soon';
        if (s.status === 'Hidden') badgeClass = 'badge-hidden';

        const displayPrice = parseFloat(s.price || 0).toFixed(2);
        const displayDP = parseFloat(s.downpayment || 0).toFixed(2);

        const card = document.createElement('div');
        card.className = 'admin-service-card';
        card.innerHTML = `
            <span class="card-badge ${badgeClass}">${s.status}</span>
            <div class="card-icon"><i class="${s.icon}"></i></div>
            <div class="card-title">${s.name}</div>
            <div class="card-price">₱${displayPrice}</div>
            
            <div class="card-dp-label" style="font-size:11px; color:#888; margin-bottom:10px; font-weight:bold;">
                REQ. DP: <span style="color:#0a0c6b;">₱${displayDP}</span>
            </div>

            <div class="card-desc" title="${s.desc}">${s.desc}</div>
            <div class="card-actions">
                <button class="btn-card-action" onclick="openEditModal(${s.id})"><i class="fas fa-edit"></i> Edit</button>
                <button class="btn-card-action btn-delete-card" onclick="deleteService(${s.id})"><i class="fas fa-trash"></i> Delete</button>
            </div>
        `;
        container.appendChild(card);
    });
}

// Used by both Search Input and Filter Dropdown
function filterServices() { renderServices(); }

// --- MODAL & FORM LOGIC ---
const modal = document.getElementById('serviceModal');
const form = document.getElementById('serviceForm');

function openServiceModal() {
    form.reset();
    document.getElementById('serviceId').value = '';
    document.getElementById('serviceDownpayment').value = ''; 
    document.getElementById('modalTitle').innerText = 'Add New Service';
    modal.style.display = 'flex'; 
}

function closeServiceModal() {
    modal.style.display = 'none';
}

function openEditModal(id) {
    const services = JSON.parse(localStorage.getItem('bleumServices')) || [];
    const s = services.find(x => x.id == id);
    if (!s) return;

    document.getElementById('serviceId').value = s.id;
    document.getElementById('serviceName').value = s.name;
    document.getElementById('servicePrice').value = s.price;
    document.getElementById('serviceDownpayment').value = s.downpayment || 0; 
    document.getElementById('serviceDesc').value = s.desc;
    document.getElementById('serviceIcon').value = s.icon;
    document.getElementById('serviceStatus').value = s.status;

    document.getElementById('modalTitle').innerText = 'Edit Service';
    modal.style.display = 'flex';
}

// Handle Form Submit
form.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('serviceId').value;
    let services = JSON.parse(localStorage.getItem('bleumServices')) || [];

    const newService = {
        id: id ? parseInt(id) : Date.now(),
        name: document.getElementById('serviceName').value,
        price: document.getElementById('servicePrice').value,
        downpayment: document.getElementById('serviceDownpayment').value || "0", 
        desc: document.getElementById('serviceDesc').value,
        icon: document.getElementById('serviceIcon').value || 'fa-solid fa-hand-sparkles',
        status: document.getElementById('serviceStatus').value
    };

    if (id) {
        const index = services.findIndex(s => s.id == id);
        if (index !== -1) services[index] = newService;
    } else {
        services.push(newService);
    }

    localStorage.setItem('bleumServices', JSON.stringify(services));
    closeServiceModal();
    renderServices();
    showCustomAlert(id ? "Service updated successfully!" : "New service added!");
});

async function deleteService(id) {
    const confirmed = await showCustomConfirm("Are you sure you want to delete this service?");
    if (confirmed) {
        let services = JSON.parse(localStorage.getItem('bleumServices')) || [];
        services = services.filter(s => s.id != id);
        localStorage.setItem('bleumServices', JSON.stringify(services));
        renderServices();
        showCustomAlert("Service deleted.");
    }
}

function showCustomAlert(message) {
    const m = document.getElementById('customAlertModal');
    document.getElementById('alertMessage').innerText = message;
    m.style.display = 'flex';
    
    const okBtn = document.getElementById('alertOkBtn');
    const newOkBtn = okBtn.cloneNode(true);
    okBtn.parentNode.replaceChild(newOkBtn, okBtn);
    
    newOkBtn.onclick = () => m.style.display = 'none';
    newOkBtn.focus();
}

function showCustomConfirm(message) {
    const m = document.getElementById('customConfirmModal');
    document.getElementById('confirmMessage').innerText = message;
    m.style.display = 'flex';
    
    const cancelBtn = document.getElementById('confirmCancelBtn');
    const okBtn = document.getElementById('confirmOkBtn');
    
    const newCancel = cancelBtn.cloneNode(true);
    const newOk = okBtn.cloneNode(true);
    cancelBtn.parentNode.replaceChild(newCancel, cancelBtn);
    okBtn.parentNode.replaceChild(newOk, okBtn);

    newCancel.focus();

    return new Promise(resolve => {
        newOk.onclick = () => { m.style.display = 'none'; resolve(true); };
        newCancel.onclick = () => { m.style.display = 'none'; resolve(false); };
    });
}

window.onclick = function(event) {
    if (event.target.classList.contains('modal-overlay')) {
        event.target.style.display = 'none';
    }
}
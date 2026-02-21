document.addEventListener('DOMContentLoaded', () => {
    loadDashboardData();
    setupChart();
});

function loadDashboardData() {
    const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
    const reviews = JSON.parse(localStorage.getItem('clientReviews')) || [];
    const messages = JSON.parse(localStorage.getItem('contactMessages')) || [];
    const receipts = JSON.parse(localStorage.getItem('adminReceipts')) || [];

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // --- PENDING BOOKINGS ---
    const pendingCount = allBookings.filter(b => {
        const bookingDate = new Date(b.date);
        const today = new Date();
        today.setHours(0,0,0,0);
        return bookingDate >= today && 
               b.status !== 'Completed' && 
               b.status !== 'Cancelled' && 
               b.status !== 'Blocked'; 
    }).length;
    document.getElementById('totalBookings').innerText = pendingCount;

    // --- MONTHLY CLIENTS (RESTORED) ---
    // Counts distinct clients who had a 'Completed' booking this month
    const monthlyBookings = allBookings.filter(b => {
        const d = new Date(b.date);
        return d.getMonth() === currentMonth && 
               d.getFullYear() === currentYear && 
               b.status === 'Completed'; 
    });
    const uniqueClients = new Set(monthlyBookings.map(b => b.clientEmail || b.clientName)).size;
    document.getElementById('monthlyClients').innerText = uniqueClients;

    // --- TOTAL REVENUE ---
    const revenue = receipts.reduce((sum, r) => sum + parseFloat(r.amount), 0);
    document.getElementById('totalRevenueDash').innerText = `₱${revenue.toLocaleString()}`;

    // --- UNREAD MESSAGES ---
    const unreadCount = messages.filter(m => !m.read).length;
    document.getElementById('unreadMessages').innerText = unreadCount;

    // --- AVERAGE RATING ---
    let avgRating = 0;
    if(reviews.length > 0) {
        const totalStars = reviews.reduce((sum, r) => sum + parseInt(r.rating), 0);
        avgRating = (totalStars / reviews.length).toFixed(1); 
    }
    document.getElementById('averageRating').innerText = avgRating;

    // --- LOAD TABLE ---
    loadTodaySchedule(allBookings);
}

function loadTodaySchedule(bookings) {
    const tbody = document.getElementById('todayTableBody');
    const todayStr = new Date().toDateString(); 
    
    // Filter for Today AND Exclude Blocked/Cancelled
    const todaysBookings = bookings.filter(b => b.date === todayStr && b.status !== 'Blocked' && b.status !== 'Cancelled');
    
    // Sort by Time
    todaysBookings.sort((a, b) => a.time.localeCompare(b.time));

    tbody.innerHTML = '';

    if(todaysBookings.length === 0) {
        document.getElementById('emptyScheduleMsg').style.display = 'block';
        document.getElementById('slotIndicator').innerText = "0 / 3 Slots";
        return;
    }

    document.getElementById('emptyScheduleMsg').style.display = 'none';
    document.getElementById('slotIndicator').innerText = `${todaysBookings.length} / 3 Slots Taken`;

    todaysBookings.forEach(booking => {
        const row = document.createElement('tr');
        
        let imgHtml = '<span class="no-design">None</span>';
        if(booking.referenceImage) {
            imgHtml = `<img src="${booking.referenceImage}" class="table-thumb" onclick="openRefModal('${booking.referenceImage}')" title="View Design">`;
        }

        const isRegistered = booking.clientEmail ? true : false;
        const statusText = isRegistered ? "Registered" : "Not Registered";
        const statusClass = isRegistered ? "registered" : "not-registered";
        const phone = booking.clientPhone || "N/A";
        const notes = booking.notes || "None";
        const statusDisplay = booking.status === 'Completed' ? 
            '<span class="status-pill registered" style="background:#e8f5e9; color:#2e7d32">Completed</span>' : 
            `<span class="status-pill ${statusClass}">${statusText}</span>`;

        row.innerHTML = `
            <td style="font-weight:bold; color:var(--accent-blue)">${booking.time}</td>
            <td style="font-weight:600;">${booking.clientName}</td>
            <td>${booking.service}</td>
            <td style="font-size:12px; color:#666;">${phone}</td>
            <td style="font-style:italic; color:#555;">${notes}</td>
            <td>${statusDisplay}</td>
            <td style="text-align:center;">${imgHtml}</td>
        `;
        tbody.appendChild(row);
    });
}

// --- CHART LOGIC ---
let bookingChart;
function setupChart() {
    const ctx = document.getElementById('bookingTrendChart').getContext('2d');
    const allBookings = JSON.parse(localStorage.getItem('allBookings')) || [];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const labels = [];
    const dataPoints = [];
    const today = new Date();
    
    for(let i = 5; i >= 0; i--) {
        const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const monthIndex = d.getMonth();
        const year = d.getFullYear();
        labels.push(months[monthIndex]);
        const count = allBookings.filter(b => {
            const bd = new Date(b.date);
            return bd.getMonth() === monthIndex && bd.getFullYear() === year && b.status !== 'Cancelled' && b.status !== 'Blocked';
        }).length;
        dataPoints.push(count);
    }

    bookingChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Total Bookings',
                data: dataPoints,
                borderColor: '#6c99e8', 
                backgroundColor: 'rgba(108, 153, 232, 0.1)',
                borderWidth: 2,
                tension: 0.4, 
                pointBackgroundColor: '#0a0c6b', 
                pointRadius: 4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { beginAtZero: true, grid: { borderDash: [5, 5], color: '#f0f0f0' }, ticks: { precision: 0 } },
                x: { grid: { display: false } }
            }
        }
    });
}

function openRefModal(imgSrc) {
    const modal = document.getElementById('referenceModal');
    const img = document.getElementById('referenceImgDisplay');
    const dl = document.getElementById('downloadLink');
    img.src = imgSrc;
    dl.href = imgSrc;
    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('active'), 10);
}

function closeRefModal(e) {
    if(e.target.id === 'referenceModal') {
        const modal = document.getElementById('referenceModal');
        modal.classList.remove('active');
        setTimeout(() => modal.style.display = 'none', 300);
    }
}
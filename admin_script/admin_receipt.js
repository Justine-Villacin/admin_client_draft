document.addEventListener('DOMContentLoaded', () => {
    loadReceipts();
    
    // Listen for typing in the search bar for real-time filtering
    document.getElementById('receiptSearch').addEventListener('input', loadReceipts);
});

function loadReceipts() {
    // 1. Fetch Data
    const rawReceipts = JSON.parse(localStorage.getItem('adminReceipts')) || [];
    const tbody = document.getElementById('receiptTableBody');
    const noMsg = document.getElementById('noReceiptsMsg');
    const searchVal = document.getElementById('receiptSearch').value.toLowerCase();

    tbody.innerHTML = '';

    // 2. STRICT FILTER: Only show receipts that have an E-Wallet Reference Number
    // (This ensures pending/unpaid bookings don't accidentally show up here)
    const validReceipts = rawReceipts.filter(r => r.referenceNumber && r.referenceNumber.trim() !== "");

    // 3. Calculate Total Revenue (Only from valid, referenced payments)
    const total = validReceipts.reduce((sum, r) => sum + parseFloat(r.amount || 0), 0);
    document.getElementById('totalRevenueDisplay').innerText = `₱${total.toFixed(2)}`;

    // 4. Search Filter & Sort (Newest First)
    const filtered = validReceipts.filter(r => {
        // We compile all text into one string to make it easily searchable
        const str = `${r.referenceNumber} ${r.clientName} ${r.service} ${r.method}`.toLowerCase();
        return str.includes(searchVal);
    }).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    // Display Empty State if no matches
    if(filtered.length === 0) {
        noMsg.style.display = 'block';
        return;
    }
    noMsg.style.display = 'none';

    // 5. Render Rows
    filtered.forEach(r => {
        const row = document.createElement('tr');
        
        const dateObj = new Date(r.timestamp);
        const dateStr = dateObj.toLocaleDateString() + ' ' + dateObj.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});

        // Determine icon based on method (optional nice touch for UI)
        let methodIcon = "fa-mobile-alt";
        if (r.method && r.method.toLowerCase().includes("bank")) methodIcon = "fa-university";

        row.innerHTML = `
            <td><span class="receipt-id">${r.referenceNumber}</span></td>
            <td style="color:#666; font-size:13px;">${dateStr}</td>
            <td style="font-weight:600; color:var(--deep-navy);">${r.clientName}</td>
            <td>${r.service}</td>
            <td>
                <div class="pay-method">
                    <i class="fas ${methodIcon}"></i> ${r.method || 'E-Wallet'}
                </div>
            </td>
            <td style="font-weight:bold; color:var(--deep-navy);">₱${parseFloat(r.amount).toFixed(2)}</td>
            <td style="text-align: right;">
                <span class="status-badge st-completed" style="background:#e8f5e9; color:#2e7d32; border:1px solid #c8e6c9;">
                    <i class="fas fa-check-circle"></i> PAID
                </span>
            </td>
        `;
        tbody.appendChild(row);
    });
}
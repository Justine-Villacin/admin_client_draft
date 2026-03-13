document.addEventListener('DOMContentLoaded', () => {
    loadReceipts();
    
    // Real-time search listener
    const searchInput = document.getElementById('receiptSearch');
    if(searchInput) {
        searchInput.addEventListener('input', loadReceipts);
    }
});

function loadReceipts() {
    // 1. Fetch Data
    let rawReceipts = [];
    try {
        rawReceipts = JSON.parse(localStorage.getItem('adminReceipts')) || [];
    } catch (e) {
        console.error("Error reading receipts", e);
        rawReceipts = [];
    }

    const tbody = document.getElementById('receiptTableBody');
    const noMsg = document.getElementById('noReceiptsMsg');
    const totalDisplay = document.getElementById('totalRevenueDisplay');
    const searchVal = document.getElementById('receiptSearch') ? document.getElementById('receiptSearch').value.toLowerCase() : '';

    // Clear current table
    if(tbody) tbody.innerHTML = '';

    // 2. Validate Data
    // Ensure records have a reference number and a valid amount
    const validReceipts = rawReceipts.filter(r => 
        r.referenceNumber && 
        r.referenceNumber.trim() !== "" &&
        !isNaN(parseFloat(r.amount))
    );

    // 3. Calculate Total Revenue
    const total = validReceipts.reduce((sum, r) => sum + parseFloat(r.amount), 0);
    if(totalDisplay) {
        totalDisplay.innerText = `₱${total.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    }

    // 4. Filter & Sort (Newest First)
    const filtered = validReceipts.filter(r => {
        const dateStr = new Date(r.timestamp).toLocaleDateString().toLowerCase();
        const searchStr = `${r.referenceNumber} ${r.clientName} ${r.service} ${r.method} ${dateStr}`.toLowerCase();
        return searchStr.includes(searchVal);
    }).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    // Display Empty State
    if(filtered.length === 0) {
        if(noMsg) noMsg.style.display = 'block';
        return;
    }
    if(noMsg) noMsg.style.display = 'none';

    // 5. Render Rows
    filtered.forEach(r => {
        const row = document.createElement('tr');
        
        // Format Date
        const dateObj = new Date(r.timestamp);
        const dateFormatted = dateObj.toLocaleDateString('en-US', {
            year: 'numeric', month: 'short', day: 'numeric'
        });
        const timeFormatted = dateObj.toLocaleTimeString('en-US', {
            hour: '2-digit', minute:'2-digit'
        });

        // Icon Logic
        let methodIcon = "fa-wallet"; // Default wallet
        const methodLower = (r.method || '').toLowerCase();
        if (methodLower.includes("bank") || methodLower.includes("card")) methodIcon = "fa-credit-card";
        if (methodLower.includes("cash")) methodIcon = "fa-money-bill-wave";
        if (methodLower.includes("gcash")) methodIcon = "fa-mobile-screen";

        row.innerHTML = `
            <td>
                <span class="receipt-id">${r.referenceNumber}</span>
            </td>
            <td>
                <div style="font-weight:bold; color:var(--deep-navy); font-size:12px;">${dateFormatted}</div>
                <div style="color:#888; font-size:11px;">${timeFormatted}</div>
            </td>
            <td style="font-weight:600; color:var(--deep-navy);">${r.clientName}</td>
            <td>
                <span style="background:#f8fbff; color:var(--accent-blue); padding:4px 8px; border-radius:4px; font-size:11px; font-weight:bold;">
                    ${r.service}
                </span>
            </td>
            <td>
                <div class="pay-method" style="display:flex; align-items:center; gap:8px;">
                    <i class="fas ${methodIcon}" style="color:#666;"></i> 
                    ${r.method || 'E-Wallet'}
                </div>
            </td>
            <td style="font-weight:bold; color:var(--deep-navy);">
                ₱${parseFloat(r.amount).toLocaleString('en-US', {minimumFractionDigits: 2})}
            </td>
            <td style="text-align: right;">
                <span class="status-badge st-completed" style="background:#e8f5e9; color:#2e7d32; border:1px solid #c8e6c9; padding: 5px 10px; border-radius:15px; font-size:11px; font-weight:bold;">
                    <i class="fas fa-check-circle"></i> PAID
                </span>
            </td>
        `;
        
        if(tbody) tbody.appendChild(row);
    });
}
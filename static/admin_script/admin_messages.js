document.addEventListener('DOMContentLoaded', () => { 
    renderMessages(); 
});

let allMessages = []; 

function renderMessages() {
    const container = document.getElementById('messagesContainer');
    const searchVal = document.getElementById('searchInput').value.trim().toLowerCase();
    const filterVal = document.getElementById('filterStatus').value;

    let msgs = JSON.parse(localStorage.getItem('contactMessages')) || [];
    allMessages = msgs; 

    // Filter by Status
    if(filterVal === 'unread') msgs = msgs.filter(m => !m.read);
    else if(filterVal === 'read') msgs = msgs.filter(m => m.read);

    // Filter by Search
    if(searchVal) {
        msgs = msgs.filter(m => 
            m.name.toLowerCase().includes(searchVal) || 
            m.email.toLowerCase().includes(searchVal)
        );
    }

    // Sort Newest First
    msgs.sort((a,b) => new Date(b.date) - new Date(a.date));

    if(msgs.length === 0) {
        container.innerHTML = `
            <div style="text-align:center; padding:40px; color:#999;">
                <p>No messages found.</p>
            </div>`;
        return;
    }

    container.innerHTML = msgs.map(msg => {
        const isRead = msg.read;
        const btnText = isRead ? 'Mark Unread' : 'Mark Read';
        const btnIcon = isRead ? 'fa-envelope' : 'fa-envelope-open';
        
        return `
        <div class="message-card ${!isRead ? 'unread' : ''}" id="card-${msg.id}" onclick="toggleMessage(${msg.id})">
            <div class="card-header-view">
                <div class="header-left">
                    <h4 class="msg-name">
                        ${msg.name} 
                        ${!isRead ? '<span class="badge-new">New</span>' : ''}
                    </h4>
                    <span class="msg-email-inline">(${msg.email})</span>
                </div>
                <div class="header-right">
                    <span class="msg-date">${new Date(msg.date).toLocaleDateString()}</span>
                    <i class="fas fa-chevron-down expand-icon"></i>
                </div>
            </div>

            <div class="card-content-hidden">
                <div class="msg-text">${msg.message}</div>
                <div class="card-footer">
                    <button class="action-btn btn-reply" onclick="replyMessage(event, '${msg.email}', '${msg.name}')">
                        <i class="fas fa-reply"></i> Reply
                    </button>
                    <button class="action-btn btn-toggle" id="btn-toggle-${msg.id}" onclick="toggleRead(event, ${msg.id})">
                        <i class="fas ${btnIcon}"></i> <span>${btnText}</span>
                    </button>
                    <button class="action-btn btn-delete" onclick="deleteMessage(event, ${msg.id})">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        </div>
    `}).join('');
}

// --- LOGIC: CLICK CARD TO READ ---
function toggleMessage(id) {
    const card = document.getElementById(`card-${id}`);
    const isExpanded = card.classList.contains('active');
    
    // 1. Accordion: Close others
    document.querySelectorAll('.message-card.active').forEach(c => {
        if (c.id !== `card-${id}`) c.classList.remove('active');
    });

    // 2. Toggle Current
    if (!isExpanded) {
        card.classList.add('active');

        // 3. Mark as Read automatically
        const msgs = JSON.parse(localStorage.getItem('contactMessages')) || [];
        const msgIndex = msgs.findIndex(m => m.id === id);

        if (msgIndex !== -1 && !msgs[msgIndex].read) {
            // Update Data
            msgs[msgIndex].read = true;
            localStorage.setItem('contactMessages', JSON.stringify(msgs));

            // Update UI Immediately (without full re-render)
            card.classList.remove('unread');
            
            // Remove Badge
            const badge = card.querySelector('.badge-new');
            if(badge) badge.remove();

            // Update the Toggle Button Text/Icon
            updateToggleButtonUI(id, true);
        }
    } else {
        card.classList.remove('active');
    }
}

// --- LOGIC: CLICK BUTTON TO TOGGLE ---
function toggleRead(event, id) {
    event.stopPropagation(); // Prevent card expansion/collapse

    let msgs = JSON.parse(localStorage.getItem('contactMessages')) || [];
    const idx = msgs.findIndex(m => m.id === id);
    
    if(idx !== -1) {
        // Toggle State
        const newState = !msgs[idx].read;
        msgs[idx].read = newState;
        localStorage.setItem('contactMessages', JSON.stringify(msgs));

        // Update UI
        const card = document.getElementById(`card-${id}`);
        const nameHeader = card.querySelector('.msg-name');

        if (newState) {
            // Marked as Read
            card.classList.remove('unread');
            const badge = card.querySelector('.badge-new');
            if(badge) badge.remove();
        } else {
            // Marked as Unread
            card.classList.add('unread');
            if(!card.querySelector('.badge-new')) {
                nameHeader.innerHTML += ' <span class="badge-new">New</span>';
            }
        }

        updateToggleButtonUI(id, newState);
    }
}

// Helper to update just the button
function updateToggleButtonUI(id, isRead) {
    const btn = document.getElementById(`btn-toggle-${id}`);
    if (btn) {
        btn.innerHTML = isRead 
            ? '<i class="fas fa-envelope"></i> <span>Mark Unread</span>' 
            : '<i class="fas fa-envelope-open"></i> <span>Mark Read</span>';
    }
}

// --- DELETE ---
function deleteMessage(event, id) {
    event.stopPropagation(); // Stop bubble

    if(confirm("Are you sure you want to delete this message?")) {
        let msgs = JSON.parse(localStorage.getItem('contactMessages')) || [];
        msgs = msgs.filter(m => m.id !== id);
        localStorage.setItem('contactMessages', JSON.stringify(msgs));
        
        // Animate removal
        const card = document.getElementById(`card-${id}`);
        card.style.opacity = '0';
        setTimeout(() => renderMessages(), 300);
    }
}

// --- REPLY ---
function replyMessage(event, email, name) {
    event.stopPropagation(); // Stop bubble
    const subject = `Re: Inquiry from ${name}`;
    const body = `Hi ${name},\n\nThank you for reaching out to Bléum Nails.\n\n`;
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
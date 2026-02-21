document.addEventListener('DOMContentLoaded', () => { 
    renderMessages(); 
});

let allMessages = []; 

function renderMessages() {
    const container = document.getElementById('messagesContainer');
    const searchVal = document.getElementById('searchInput').value.toLowerCase();
    const filterVal = document.getElementById('filterStatus').value;

    let msgs = JSON.parse(localStorage.getItem('contactMessages')) || [];
    allMessages = msgs; 

    if(filterVal === 'unread') msgs = msgs.filter(m => !m.read);
    else if(filterVal === 'read') msgs = msgs.filter(m => m.read);

    if(searchVal) {
        msgs = msgs.filter(m => 
            m.name.toLowerCase().includes(searchVal) || 
            m.email.toLowerCase().includes(searchVal)
        );
    }

    msgs.sort((a,b) => new Date(b.date) - new Date(a.date));

    if(msgs.length === 0) {
        container.innerHTML = `
            <div style="text-align:center; padding:40px; color:#999;">
                <p>No messages found.</p>
            </div>`;
        return;
    }

    container.innerHTML = msgs.map(msg => `
        <div class="message-card ${!msg.read ? 'unread' : ''}" id="card-${msg.id}" onclick="toggleMessage(${msg.id})">
            <div class="card-header-view">
                <div class="header-left">
                    <h4 class="msg-name">
                        ${msg.name} 
                        ${!msg.read ? '<span class="badge-new">New</span>' : ''}
                    </h4>
                    <span class="msg-email-inline">(${msg.email})</span>
                </div>
                <div class="header-right">
                    <span class="msg-date">${new Date(msg.date).toLocaleDateString()}</span>
                    <i class="fas fa-chevron-down expand-icon"></i>
                </div>
            </div>

            <div class="card-content-hidden" onclick="event.stopPropagation();">
                <div class="msg-text">${msg.message}</div>
                <div class="card-footer">
                    <button class="action-btn btn-reply" onclick="replyMessage('${msg.email}', '${msg.name}')">
                        <i class="fas fa-reply"></i> Reply
                    </button>
                    <button class="action-btn btn-toggle" onclick="toggleRead(${msg.id})">
                        <i class="fas ${msg.read ? 'fa-envelope' : 'fa-envelope-open'}"></i> 
                        ${msg.read ? 'Mark Unread' : 'Mark Read'}
                    </button>
                    <button class="action-btn btn-delete" onclick="deleteMessage(${msg.id})">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function toggleMessage(id) {
    const card = document.getElementById(`card-${id}`);
    const isExpanded = card.classList.contains('active');
    
    document.querySelectorAll('.message-card').forEach(c => c.classList.remove('active'));

    if (!isExpanded) {
        card.classList.add('active');
        const msgs = JSON.parse(localStorage.getItem('contactMessages')) || [];
        const msg = msgs.find(m => m.id === id);
        if (msg && !msg.read) {
            msg.read = true;
            localStorage.setItem('contactMessages', JSON.stringify(msgs));
            card.classList.remove('unread');
            const badge = card.querySelector('.badge-new');
            if(badge) badge.remove();
        }
    }
}

function filterMessages() { renderMessages(); }

function toggleRead(id) {
    let msgs = JSON.parse(localStorage.getItem('contactMessages')) || [];
    const idx = msgs.findIndex(m => m.id === id);
    if(idx !== -1) {
        msgs[idx].read = !msgs[idx].read;
        localStorage.setItem('contactMessages', JSON.stringify(msgs));
        renderMessages();
    }
}

// --- DELETE MESSAGE (Using admin_core.js unified popups) ---
function deleteMessage(id) {
    showConfirm("Delete Message", "Are you sure you want to delete this message?", () => {
        let msgs = JSON.parse(localStorage.getItem('contactMessages')) || [];
        msgs = msgs.filter(m => m.id !== id);
        localStorage.setItem('contactMessages', JSON.stringify(msgs));
        
        renderMessages();
        showAlert("Deleted", "Message has been successfully removed.");
    });
}

// --- DIRECT EMAIL REPLY ---
function replyMessage(email, name) {
    const subject = `Re: Inquiry from ${name}`;
    const body = `Hi ${name},\n\nThank you for reaching out to Bléum Nails.\n\n`;
    
    // Construct the mailto link
    const mailtoLink = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    
    // Open default email client
    window.location.href = mailtoLink;
}
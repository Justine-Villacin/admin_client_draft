        // Mobile Menu Toggle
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

        // Append this to your existing home.js

document.addEventListener('DOMContentLoaded', () => {
    loadHomeFeedbacks();
});

function loadHomeFeedbacks() {
    const container = document.getElementById('homeFeedbackGrid');
    if (!container) return;

    const reviews = JSON.parse(localStorage.getItem('clientReviews')) || [];
    
    // Show only latest 3 reviews
    const latestReviews = reviews.slice(0, 3);

    if (latestReviews.length === 0) {
        container.innerHTML = '<p style="text-align:center; grid-column:1/-1; color:#999;">No reviews yet.</p>';
        return;
    }

    container.innerHTML = latestReviews.map(r => `
        <div style="background:white; padding:30px; border-radius:15px; box-shadow:0 10px 30px rgba(0,0,0,0.05); border:1px solid rgba(255,255,255,0.8);">
            <div style="color:#FFD700; margin-bottom:15px; font-size:14px;">
                ${'<i class="fas fa-star"></i>'.repeat(r.rating)}${'<i class="far fa-star"></i>'.repeat(5 - r.rating)}
            </div>
            <p style="color:#555; font-style:italic; line-height:1.6; margin-bottom:20px; font-size:14px;">"${r.comment}"</p>
            <div style="display:flex; align-items:center; gap:10px;">
                <div style="width:40px; height:40px; background:#f0f0f0; border-radius:50%; display:flex; align-items:center; justify-content:center; color:var(--deep-navy); font-weight:bold;">
                    ${r.name.charAt(0).toUpperCase()}
                </div>
                <div>
                    <h4 style="color:var(--deep-navy); font-size:14px; margin:0;">${r.name}</h4>
                    <span style="font-size:11px; color:#999;">Verified Client</span>
                </div>
            </div>
        </div>
    `).join('');
}

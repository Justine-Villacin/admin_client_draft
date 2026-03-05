// Global State for "Show More" functionality
let isExpanded = false;

// --- 1. Mobile Menu Logic ---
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

// --- 2. Initialize Page ---
document.addEventListener('DOMContentLoaded', () => {
    loadReviews();
});

// --- 3. Toggle Reviews Function (Arrow Click) ---
function toggleReviews() {
    isExpanded = !isExpanded; // Switch state
    loadReviews(); // Re-render list
}

// --- 4. Load Reviews & Stats ---
function loadReviews() {
    const container = document.getElementById('reviewsList');
    const toggleBtn = document.getElementById('toggleContainer');
    const toggleIcon = document.getElementById('toggleIcon');
    const toggleText = document.getElementById('toggleText');

    // Get all reviews
    const allReviews = JSON.parse(localStorage.getItem('clientReviews')) || [];
    
    // 1. Calculate Stats
    calculateAndRenderStats(allReviews);

    // 2. Handle "No Reviews" case
    if (allReviews.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:#999; font-style:italic;">No reviews yet.</p>';
        document.getElementById('ratingSummaryCard').style.display = 'none';
        toggleBtn.style.display = 'none';
        return;
    }

    // 3. Show Stats Card
    document.getElementById('ratingSummaryCard').style.display = 'block';

    // 4. Determine which reviews to show
    let visibleReviews = [];
    if (isExpanded) {
        visibleReviews = allReviews; 
        toggleIcon.className = "fas fa-chevron-up"; 
        toggleText.textContent = "Show Less";
    } else {
        visibleReviews = allReviews.slice(0, 2); 
        toggleIcon.className = "fas fa-chevron-down"; 
        toggleText.textContent = "See All";
    }

    // 5. Hide toggle button if total reviews <= 2
    if (allReviews.length <= 2) {
        toggleBtn.style.display = 'none';
    } else {
        toggleBtn.style.display = 'block';
    }

    // 6. Render the List
    container.innerHTML = visibleReviews.map(r => {
        const serviceTag = r.service ? 
            `<div style="font-size:11px; font-weight:bold; color:#6c99e8; margin-bottom:8px;">Verified Service: ${r.service}</div>` 
            : '';

        return `
        <div class="review-item">
            <div class="review-header">
                <span class="reviewer-name">${r.name}</span>
                <span class="review-date">${new Date(r.date).toLocaleDateString()}</span>
            </div>
            ${serviceTag}
            
            <div style="margin-bottom:10px; display:flex; align-items:center; gap:10px;">
                <div style="color:#FFD700;">
                    ${generateStars(r.rating)}
                </div>
                <span style="font-size:12px; font-weight:bold; color:#666; background:#f0f0f0; padding:2px 8px; border-radius:10px;">
                    ${r.rating}.0 / 5.0
                </span>
            </div>

            <div class="review-text">"${r.comment}"</div>
            
            ${r.image ? `<img src="${r.image}" class="feedback-image" onclick="viewImage('${r.image}')" alt="Client Photo">` : ''}
        </div>
    `}).join('');
}

// --- 5. Helper: Calculate Statistics ---
function calculateAndRenderStats(reviews) {
    if (!reviews || reviews.length === 0) return;

    // Calculate Average
    const total = reviews.length;
    const sum = reviews.reduce((acc, curr) => acc + curr.rating, 0);
    const avg = (sum / total).toFixed(1);

    document.getElementById('averageRatingNum').textContent = avg;
    document.getElementById('totalReviewsNum').textContent = `${total} reviews`;
    document.getElementById('averageRatingStars').innerHTML = generateStars(Math.round(avg));

    // Calculate Breakdown
    const counts = {5:0, 4:0, 3:0, 2:0, 1:0};
    reviews.forEach(r => counts[r.rating] = (counts[r.rating] || 0) + 1);

    const breakdownContainer = document.getElementById('ratingBreakdown');
    breakdownContainer.innerHTML = '';

    // Create Progress Bars
    for (let i = 5; i >= 1; i--) {
        const count = counts[i];
        const percentage = (count / total) * 100;
        
        const row = document.createElement('div');
        row.style.cssText = 'display: flex; align-items: center; margin-bottom: 8px; font-size: 13px; color: var(--text-grey);';
        
        row.innerHTML = `
            <div style="width: 50px;">${i} <i class="fas fa-star" style="font-size: 10px; color: var(--gold);"></i></div>
            <div style="flex: 1; height: 8px; background: #eee; border-radius: 4px; margin: 0 10px; overflow: hidden;">
                <div style="width: ${percentage}%; height: 100%; background: var(--accent-blue);"></div>
            </div>
            <div style="width: 30px; text-align: right;">${count}</div>
        `;
        breakdownContainer.appendChild(row);
    }
}

// --- 6. Helper: Generate Star Icons ---
function generateStars(count) {
    let stars = '';
    for(let i=1; i<=5; i++) {
        // fa-solid for filled, fa-regular for empty
        const type = i <= count ? 'fa-solid' : 'fa-regular';
        stars += `<i class="${type} fa-star static-stars"></i>`;
    }
    return stars;
}

// --- 7. Helper: View Image Modal ---
function viewImage(src) {
    document.getElementById('largeImgDisplay').src = src;
    document.getElementById('imgModal').style.display = 'flex';
}
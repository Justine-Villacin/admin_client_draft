let isExpanded = false;

document.addEventListener('DOMContentLoaded', () => { renderReviews(); });

function toggleAdminReviews() {
    isExpanded = !isExpanded;
    renderReviews();
}

function renderReviews() {
    const allReviews = JSON.parse(localStorage.getItem('clientReviews')) || [];
    const container = document.getElementById('reviewsContainer');
    const summaryCard = document.getElementById('adminRatingSummary');
    const toggleBtn = document.getElementById('adminToggleContainer');

    if(allReviews.length === 0) {
        container.innerHTML = '<p style="text-align:center;color:#999; padding:20px;">No reviews yet.</p>';
        summaryCard.style.display = 'none';
        return;
    }

    summaryCard.style.display = 'block';
    renderStats(allReviews);

    // Slice Logic: Show 2 if not expanded, otherwise show all
    const visible = isExpanded ? allReviews : allReviews.slice(0, 2);
    
    // Toggle Button Visibility
    if(allReviews.length <= 2) {
        toggleBtn.style.display = 'none';
    } else {
        toggleBtn.style.display = 'block';
        // Only update the icon class
        const icon = document.getElementById('adminToggleIcon');
        if (icon) {
            icon.className = isExpanded ? 'fas fa-chevron-up' : 'fas fa-chevron-down';
        }
    }

    container.innerHTML = visible.map(r => `
        <div class="review-item">
            <div class="review-header">
                <span class="reviewer-name">${r.name}</span>
                <span class="review-date">${new Date(r.date).toLocaleDateString()}</span>
            </div>
            
            <div class="rating-badge-row">
                <div style="color:#FFD700; font-size:12px;">
                    ${generateStars(r.rating)}
                </div>
                <span class="rating-pill">
                    ${r.rating}.0 / 5.0
                </span>
            </div>

            <div class="review-text">"${r.comment}"</div>
            
            ${r.image ? `<img src="${r.image}" class="feedback-image" onclick="viewImage('${r.image}')" alt="Feedback Photo">` : ''}
        </div>
    `).join('');
}

function renderStats(reviews) {
    const total = reviews.length;
    const avg = (reviews.reduce((a,b)=>a+b.rating,0) / total).toFixed(1);
    
    document.getElementById('adminAvgNum').innerText = avg;
    document.getElementById('adminAvgStars').innerHTML = generateStars(Math.round(avg));
    document.getElementById('adminTotalReviews').innerText = total + " reviews";

    const counts = {5:0,4:0,3:0,2:0,1:0};
    reviews.forEach(r => counts[r.rating]++);
    
    document.getElementById('adminRatingBars').innerHTML = [5,4,3,2,1].map(star => {
        const count = counts[star];
        const percentage = (count / total) * 100;
        return `
        <div class="bar-row">
            <div class="star-label">${star} <i class="fas fa-star"></i></div>
            <div class="progress-track">
                <div class="progress-fill" style="width:${percentage}%;"></div>
            </div>
            <div class="count-label">${count}</div>
        </div>
        `;
    }).join('');
}

function generateStars(count) {
    let stars = '';
    for(let i=0; i<5; i++) {
        stars += `<i class="${i < count ? 'fas' : 'far'} fa-star"></i>`;
    }
    return stars;
}

function viewImage(src) {
    document.getElementById('largeImgDisplay').src = src;
    document.getElementById('imgModal').style.display = 'flex';
}
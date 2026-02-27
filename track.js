document.addEventListener('DOMContentLoaded', () => {
    const trackingList = document.getElementById('tracking-list');
    const complaints = getComplaints();

    function renderList() {
        if (complaints.length === 0) {
            trackingList.innerHTML = `
        <div class="text-center mt-4">
          <div style="font-size: 3rem; margin-bottom: 1rem;">📭</div>
          <h3 class="text-secondary">No reports yet</h3>
          <p class="mt-2 text-secondary">நீங்கள் இன்னும் எந்த புகாரும் பதிவு செய்யவில்லை.</p>
          <a href="report.html" class="btn btn-primary mt-4">Report Now</a>
        </div>
      `;
            return;
        }

        // Sort by newest first
        const sorted = [...complaints].sort((a, b) => new Date(b.timeFiled) - new Date(a.timeFiled));

        trackingList.innerHTML = sorted.map((c, i) => {
            const dateStr = new Date(c.timeFiled).toLocaleString();

            let statusClass = 'status-open';
            let statusText = 'Processing';
            let cardClass = '';

            if (c.status === 'Resolved') {
                statusClass = 'status-resolved';
                statusText = 'Resolved (சுத்தம் செய்யப்பட்டது)';
                cardClass = 'resolved';
            } else if (c.isUrgent) {
                statusClass = 'status-urgent';
                statusText = 'URGENT';
                cardClass = 'urgent';
            }

            // For Thank You Logic
            // Simulate that worker "Muthu" implicitly resolved this
            let thankBtnHTML = '';
            if (c.status === 'Resolved') {
                // If already thanked (we store thanked property)
                if (c.thanked) {
                    thankBtnHTML = `<button class="thank-you-btn" disabled>🙏 Thanked (நன்றி தெரிவிக்கப்பட்டது)</button>`;
                } else {
                    thankBtnHTML = `<button class="thank-you-btn" onclick="sayThankYou('${c.id}', 'w1')">🙏 Thank Worker (நன்றி)</button>`;
                }
            }

            // Before / After Slider Logic
            let imageSectionHTML = '';
            if (c.photo) {
                if (c.status === 'Resolved' && c.after_image_url) {
                    imageSectionHTML = `
                        <div class="comparison-slider" data-id="${c.id}">
                            <div class="comparison-label label-after">Cleaned</div>
                            <img src="${c.after_image_url}" class="img-after" alt="Cleaned area">
                            
                            <div class="comparison-label label-before">Before</div>
                            <img src="${c.photo}" class="img-before" alt="Original complaint">
                            
                            <div class="slider-handle">
                                <div class="slider-button">↔</div>
                            </div>
                        </div>
                    `;
                } else {
                    imageSectionHTML = `<img src="${c.photo}" class="c-img" alt="Report Photo">`;
                }
            }

            return `
        <div class="card complaint-card ${cardClass} animate-slide-up" style="animation-delay: ${i * 0.1}s">
          <div class="c-header">
            <span class="c-id">${c.id}</span>
            <span class="c-status ${statusClass}">${statusText}</span>
          </div>
          <div class="c-meta mt-1">📍 ${c.ward} <br> 🕒 ${dateStr}</div>
          ${imageSectionHTML}
          ${thankBtnHTML}
        </div>
      `;
        }).join('');

        // Attach event listeners for all sliders rendered
        attachSliderEvents();
    }

    function attachSliderEvents() {
        const sliders = document.querySelectorAll('.comparison-slider');
        sliders.forEach(slider => {
            const handle = slider.querySelector('.slider-handle');
            const beforeImg = slider.querySelector('.img-before');
            let isDragging = false;

            function slide(clientX) {
                const rect = slider.getBoundingClientRect();
                let x = clientX - rect.left;
                if (x < 0) x = 0;
                if (x > rect.width) x = rect.width;
                const percent = (x / rect.width) * 100;
                handle.style.left = percent + '%';
                beforeImg.style.clipPath = `polygon(0 0, ${percent}% 0, ${percent}% 100%, 0 100%)`;
            }

            // Mouse Events
            handle.addEventListener('mousedown', () => isDragging = true);
            window.addEventListener('mouseup', () => isDragging = false);
            window.addEventListener('mousemove', (e) => {
                if (!isDragging) return;
                slide(e.clientX);
            });

            // Touch Events for Mobile
            handle.addEventListener('touchstart', () => isDragging = true);
            window.addEventListener('touchend', () => isDragging = false);
            window.addEventListener('touchmove', (e) => {
                if (!isDragging) return;
                slide(e.touches[0].clientX);
            });
        });
    }

    // Global function for onclick
    window.sayThankYou = function (complaintId, workerId) {
        const cIdx = complaints.findIndex(c => c.id === complaintId);
        if (cIdx > -1) {
            complaints[cIdx].thanked = true;
            localStorage.setItem(STORAGE_COMPLAINTS, JSON.stringify(complaints));

            // Give worker a point
            const heroes = getHeroes();
            const hero = heroes.find(h => h.id === workerId);
            if (hero) {
                hero.thanks += 1;
                localStorage.setItem(STORAGE_HEROES, JSON.stringify(heroes));
            }

            alert("நன்றி தெரிவிக்கப்பட்டது! (Thank you recorded!)");
            renderList(); // Re-render to disable button
        }
    };

    renderList();
});

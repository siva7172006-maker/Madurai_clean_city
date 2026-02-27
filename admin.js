document.addEventListener('DOMContentLoaded', () => {
    // Login System
    const loginOverlay = document.getElementById('login-overlay');
    const appContent = document.getElementById('app-content');
    const btnLogin = document.getElementById('btn-login');
    const pwdInput = document.getElementById('login-pwd');

    btnLogin.addEventListener('click', () => {
        if (pwdInput.value === '1234') {
            loginOverlay.style.display = 'none';
            appContent.style.display = 'block';
            initDashboard();
        } else {
            alert('Incorrect passcode. Hint: 1234');
        }
    });

    // Dashboard Data Variables
    let complaints = [];
    const tableBody = document.getElementById('table-body');
    const filterStatus = document.getElementById('filter-status');
    const filterWard = document.getElementById('filter-ward');

    // Core Init Function
    function initDashboard() {
        complaints = getComplaints();
        updateCounters();
        renderTable();
        renderCharts();

        // Wait briefly for UI to be visible before rendering map properly
        setTimeout(initMap, 100);
    }

    // Handlers
    filterStatus.addEventListener('change', renderTable);
    filterWard.addEventListener('change', renderTable);

    // Handle Resolve Flow with After Image
    const resolveModal = document.getElementById('resolve-modal');
    const resolvePhotoInput = document.getElementById('resolve-photo-input');
    const resolvePreview = document.getElementById('resolve-preview');
    const btnConfirmResolve = document.getElementById('btn-confirm-resolve');
    let currentResolveId = null;
    let afterPhotoDataUrl = null;

    window.markResolved = function (id) {
        currentResolveId = id;
        afterPhotoDataUrl = null;
        resolvePreview.style.display = 'none';
        resolvePhotoInput.value = '';
        resolveModal.classList.add('show');
    };

    // Photo input handling for modal
    document.getElementById('resolve-dropzone').addEventListener('click', () => {
        resolvePhotoInput.click();
    });

    resolvePhotoInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                afterPhotoDataUrl = e.target.result;
                resolvePreview.src = afterPhotoDataUrl;
                resolvePreview.style.display = 'block';
            };
            reader.readAsDataURL(file);
        }
    });

    btnConfirmResolve.addEventListener('click', () => {
        if (!afterPhotoDataUrl) {
            alert('Please upload an after photo.');
            return;
        }

        const idx = complaints.findIndex(c => c.id === currentResolveId);
        if (idx > -1) {
            complaints[idx].status = 'Resolved';
            complaints[idx].after_image_url = afterPhotoDataUrl;
            localStorage.setItem(STORAGE_COMPLAINTS, JSON.stringify(complaints));
            resolveModal.classList.remove('show');
            initDashboard();
        }
    });

    function updateCounters() {
        let uCount = 0;
        let oCount = 0;
        complaints.forEach(c => {
            if (c.status === 'Open') oCount++;
            if (c.status === 'Open' && c.isUrgent) uCount++;
        });
        document.getElementById('dash-urgent-count').textContent = uCount;
        document.getElementById('dash-open-count').textContent = oCount;
    }

    function renderTable() {
        const sFilter = filterStatus.value;
        const wFilter = filterWard.value;

        // Filter
        let filtered = complaints.filter(c => {
            let sMatch = sFilter === 'All' || c.status === sFilter;
            let wMatch = wFilter === 'All' || c.ward.includes(wFilter);
            return sMatch && wMatch;
        });

        // Sort: URGENT first, then newest first
        filtered.sort((a, b) => {
            if (a.isUrgent && !b.isUrgent) return -1;
            if (!a.isUrgent && b.isUrgent) return 1;
            return new Date(b.timeFiled) - new Date(a.timeFiled);
        });

        if (filtered.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-secondary); padding: 2rem;">No complaints found for current filters.</td></tr>`;
            return;
        }

        tableBody.innerHTML = filtered.map(c => {
            let statusBadge = `<span class="badge badge-open">Open</span>`;
            if (c.status === 'Resolved') statusBadge = `<span class="badge badge-resolved">Resolved</span>`;

            let hazardBadge = c.isUrgent
                ? `<span class="badge badge-urgent animate-pulse">⚠️ Lvl ${c.hazard}</span>`
                : `<span class="badge" style="background:#e2e8f0; color:var(--text-primary)">Lvl ${c.hazard}</span>`;

            let btnAction = c.status === 'Open'
                ? `<button class="btn-sm btn-resolve" onclick="markResolved('${c.id}')">Resolve</button>`
                : `<span class="text-secondary" style="font-size:0.85rem">✓ Done</span>`;

            return `
                <tr>
                    <td data-label="ID"><strong>${c.id}</strong><br><img src="${c.photo}" style="width:40px; height:40px; object-fit:cover; border-radius:4px; margin-top:0.25rem;"></td>
                    <td data-label="Location / Ward"><div style="font-size:0.9rem;">${c.ward}</div><small class="text-secondary" style="font-size:0.75rem;">${c.location.substring(0, 25)}...</small></td>
                    <td data-label="Issue"><div style="max-height: 3rem; overflow:hidden; text-overflow:ellipsis; max-width: 250px; font-size: 0.85rem;" title="${c.description}">${c.description || 'No description'}</div>
                        <div style="font-size:0.8rem; margin-top:0.25rem;">🧬 ${c.dna ? c.dna.join(', ') : 'Unknown'}</div></td>
                    <td data-label="Hazard">${hazardBadge}</td>
                    <td data-label="Status">${statusBadge}</td>
                    <td data-label="Filed"><div style="font-size:0.85rem;">${new Date(c.timeFiled).toLocaleDateString()}</div><small class="text-secondary">${new Date(c.timeFiled).toLocaleTimeString()}</small></td>
                    <td data-label="Action">${btnAction}</td>
                </tr>
            `;
        }).join('');
    }

    // Charting using Chart.js CDN
    let dnaChartInst = null;
    let hazardChartInst = null;

    function renderCharts() {
        if (!window.Chart) return;

        // DNA Chart Data
        const dnaCounts = {};
        complaints.forEach(c => {
            if (c.dna) {
                c.dna.forEach(d => {
                    dnaCounts[d] = (dnaCounts[d] || 0) + 1;
                });
            }
        });

        const dnaCtx = document.getElementById('dnaChart').getContext('2d');
        if (dnaChartInst) dnaChartInst.destroy();
        dnaChartInst = new Chart(dnaCtx, {
            type: 'doughnut',
            data: {
                labels: Object.keys(dnaCounts).length ? Object.keys(dnaCounts) : ['None'],
                datasets: [{
                    data: Object.keys(dnaCounts).length ? Object.values(dnaCounts) : [1],
                    backgroundColor: ['#00B8A9', '#0F4C75', '#F4A261', '#E63946', '#2A9D8F', '#E9C46A']
                }]
            },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right' } } }
        });

        // Hazard Chart Data
        const hazardCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
        complaints.forEach(c => { hazardCounts[c.hazard] = (hazardCounts[c.hazard] || 0) + 1; });

        const hazCtx = document.getElementById('hazardChart').getContext('2d');
        if (hazardChartInst) hazardChartInst.destroy();
        hazardChartInst = new Chart(hazCtx, {
            type: 'bar',
            data: {
                labels: ['Lvl 1', 'Lvl 2', 'Lvl 3', 'Lvl 4', 'Lvl 5 (Urgent)'],
                datasets: [{
                    label: 'Reports',
                    data: [hazardCounts[1], hazardCounts[2], hazardCounts[3], hazardCounts[4], hazardCounts[5]],
                    backgroundColor: ['#81c784', '#aed581', '#ffb74d', '#ff8a65', '#E63946']
                }]
            },
            options: { responsive: true, maintainAspectRatio: false }
        });
    }

    // Leaflet Map Logic
    let dashboardMap = null;
    let markersLayer = null;
    let heatLayer = null;
    let currentMapMode = 'normal'; // 'normal' | 'heat'

    const btnMapNormal = document.getElementById('btn-map-normal');
    const btnMapHeat = document.getElementById('btn-map-heat');

    function initMap() {
        if (!document.getElementById('map-container')) return;

        // Madurai Center coordinates approx
        const defaultLat = 9.9252;
        const defaultLng = 78.1198;

        if (!dashboardMap) {
            dashboardMap = L.map('map-container').setView([defaultLat, defaultLng], 12);
            L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
                attribution: '&copy; OpenStreetMap contributors, &copy; CARTO'
            }).addTo(dashboardMap);

            markersLayer = L.layerGroup().addTo(dashboardMap);

            // Map Toggle Listeners
            btnMapNormal.addEventListener('click', () => {
                currentMapMode = 'normal';
                btnMapNormal.classList.add('active');
                btnMapHeat.classList.remove('active');
                updateMapDisplay();
            });

            btnMapHeat.addEventListener('click', () => {
                currentMapMode = 'heat';
                btnMapHeat.classList.add('active');
                btnMapNormal.classList.remove('active');
                updateMapDisplay();
            });
        }

        // Redraw everytime data updates
        updateMapDisplay();
    }

    // Attempt to parse out lat/lng from the location string
    // Our reports save as: "9.92520, 78.11980 (Ward 10 - Anna Nagar)" OR just store lat/lng directly later.
    function extractLatLng(locationStr, c) {
        // In the future version, we store c.lat and c.lng natively
        if (c.lat !== undefined && c.lng !== undefined) {
            return [parseFloat(c.lat), parseFloat(c.lng)];
        }
        // Fallback backward compat string parsing
        if (!locationStr) return null;
        const parts = locationStr.split('(')[0].split(',');
        if (parts.length === 2) {
            const lat = parseFloat(parts[0].trim());
            const lng = parseFloat(parts[1].trim());
            if (!isNaN(lat) && !isNaN(lng)) return [lat, lng];
        }
        return null;
    }

    function updateMapDisplay() {
        if (!dashboardMap) return;

        // Clear existing
        markersLayer.clearLayers();
        if (heatLayer) {
            dashboardMap.removeLayer(heatLayer);
            heatLayer = null;
        }

        const heatPoints = [];

        complaints.forEach(c => {
            if (c.status === 'Resolved' && currentMapMode === 'normal') return; // Hide resolved naturally in normal mode

            const coords = extractLatLng(c.location, c);
            if (coords) {
                // Determine color/icon based on hazard roughly
                let iconColor = c.isUrgent ? 'red' : 'blue';

                // Normal Mode -> Pins
                if (currentMapMode === 'normal') {
                    const markerHtml = `<div style="background-color:${iconColor}; width:16px; height:16px; border-radius:50%; border:2px solid white; box-shadow:0 0 4px rgba(0,0,0,0.5);"></div>`;
                    const customIcon = L.divIcon({ html: markerHtml, className: 'custom-leaflet-marker', iconSize: [16, 16], iconAnchor: [8, 8] });

                    const marker = L.marker(coords, { icon: customIcon });
                    marker.bindPopup(`<b>${c.id}</b><br>${c.ward}<br>Hazard: ${c.hazard}`);
                    markersLayer.addLayer(marker);
                }

                // Collect points for heat map (Intensity roughly scaling with hazard)
                let intensity = (c.hazard / 5); // 0.2 to 1.0
                if (c.status === 'Resolved') intensity = 0.1; // Dim resolved in heat
                heatPoints.push([coords[0], coords[1], intensity]);
            }
        });

        if (currentMapMode === 'heat' && window.L.heatLayer) {
            heatLayer = L.heatLayer(heatPoints, {
                radius: 35,
                blur: 25,
                maxZoom: 14,
                gradient: { 0.3: 'yellow', 0.6: 'orange', 1: 'red' }
            }).addTo(dashboardMap);
        }
    }

    // Append CSS for pulse animation for urgent items
    const style = document.createElement('style');
    style.innerHTML = `
      @keyframes pulseAlert { 0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(230, 57, 70, 0.7); } 70% { transform: scale(1.05); box-shadow: 0 0 0 10px rgba(230, 57, 70, 0); } 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(230, 57, 70, 0); } }
      .animate-pulse { animation: pulseAlert 2s infinite; display: inline-block; }
    `;
    document.head.appendChild(style);
});

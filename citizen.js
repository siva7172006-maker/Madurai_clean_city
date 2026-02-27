document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const form = document.getElementById('report-form');
    const photoInput = document.getElementById('photo-input');
    const photoPreview = document.getElementById('photo-preview');
    const photoPlaceholder = document.getElementById('photo-placeholder');

    const locInput = document.getElementById('loc-input');
    const btnGps = document.getElementById('btn-gps');
    const locStatus = document.getElementById('loc-status');

    const descInput = document.getElementById('desc-input');
    const btnVoice = document.getElementById('btn-voice');
    const voiceStatus = document.getElementById('voice-status');

    const smellSlider = document.getElementById('smell-slider');
    const smellVal = document.getElementById('smell-val');

    const hazardSlider = document.getElementById('hazard-slider');
    const hazardVal = document.getElementById('hazard-val');
    const hazardWarning = document.getElementById('hazard-warning');

    const dnaBtns = document.querySelectorAll('.dna-btn');
    const successModal = document.getElementById('success-modal');
    const modalId = document.getElementById('modal-id');

    // State
    let selectedDNA = [];
    let photoDataUrl = null;
    let simulatedWard = null;

    // 1. Photo handling
    photoInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                photoDataUrl = e.target.result;
                photoPreview.src = photoDataUrl;
                photoPreview.style.display = 'block';
                photoPlaceholder.style.display = 'none';
            };
            reader.readAsDataURL(file);
        }
    });

    // 2. Geolocation & Mini Map
    let miniMap = null;
    let miniMarker = null;
    let currentLat = null;
    let currentLng = null;

    const maduraiWards = ['Ward 10 - Anna Nagar', 'Ward 42 - Kk Nagar', 'Ward 15 - Sellur', 'Ward 8 - Tallakulam', 'Ward 60 - Thiruparankundram'];

    function initMiniMap(lat, lng) {
        const mapContainer = document.getElementById('mini-map');
        mapContainer.style.display = 'block';

        if (!miniMap) {
            miniMap = L.map('mini-map').setView([lat, lng], 15);
            L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
                attribution: '&copy; OSB'
            }).addTo(miniMap);
            miniMarker = L.marker([lat, lng]).addTo(miniMap);
        } else {
            miniMap.setView([lat, lng], 15);
            miniMarker.setLatLng([lat, lng]);
        }
    }

    function getLocation() {
        locStatus.textContent = 'Fetching location...';
        locStatus.style.color = 'var(--text-secondary)';
        btnGps.disabled = true;

        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    currentLat = position.coords.latitude;
                    currentLng = position.coords.longitude;

                    // Simple reverse geocode simulation
                    simulatedWard = maduraiWards[Math.floor(Math.random() * maduraiWards.length)];
                    locInput.value = `${currentLat.toFixed(5)}, ${currentLng.toFixed(5)} (${simulatedWard})`;
                    locStatus.textContent = '✓ Active (துல்லியமான இடம்)';
                    locStatus.style.color = 'var(--secondary-color)';

                    initMiniMap(currentLat, currentLng);
                    btnGps.disabled = false;
                },
                (error) => {
                    console.warn('GPS Error:', error);
                    locInput.value = '';
                    locStatus.textContent = '❌ Location error. Please enable GPS and try again.';
                    locStatus.style.color = 'var(--danger-color)';
                    btnGps.disabled = false;
                },
                { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
            );
        } else {
            locInput.value = '';
            locStatus.textContent = '❌ Geolocation not supported by browser.';
            locStatus.style.color = 'var(--danger-color)';
            btnGps.disabled = false;
        }
    }

    btnGps.addEventListener('click', getLocation);
    // Auto fetch on load
    getLocation();

    // 3. Voice Input (Web Speech API)
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.lang = 'ta-IN'; // Tamil India
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        let isRecording = false;

        btnVoice.addEventListener('click', () => {
            if (isRecording) {
                recognition.stop();
                return;
            }
            try {
                recognition.start();
                isRecording = true;
                btnVoice.classList.add('pulse');
                document.body.insertAdjacentHTML('beforeend', '<style>.pulse { animation: pulse 1s infinite alternate; } @keyframes pulse { to { transform: scale(1.1); box-shadow: 0 0 10px red; } }</style>');
                voiceStatus.textContent = 'Listening (பேசவும்)...';
                voiceStatus.style.color = 'var(--danger-color)';
            } catch (e) {
                console.error('Speech error', e);
            }
        });

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            const currentVal = descInput.value;
            descInput.value = currentVal ? currentVal + ' ' + transcript : transcript;
        };

        recognition.onspeechend = () => {
            recognition.stop();
        };

        recognition.onend = () => {
            isRecording = false;
            btnVoice.classList.remove('pulse');
            voiceStatus.textContent = '✓ Voice Captured';
            voiceStatus.style.color = 'var(--secondary-color)';
        };

        recognition.onerror = (e) => {
            isRecording = false;
            btnVoice.classList.remove('pulse');
            voiceStatus.textContent = 'Error: ' + e.error;
            voiceStatus.style.color = 'var(--danger-color)';
        };

    } else {
        btnVoice.style.display = 'none';
        voiceStatus.textContent = 'Voice input not supported in this browser.';
    }

    // 4. Sliders
    smellSlider.addEventListener('input', (e) => smellVal.textContent = e.target.value);
    hazardSlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value);
        hazardVal.textContent = val;
        if (val >= 4) {
            hazardWarning.style.display = 'block';
        } else {
            hazardWarning.style.display = 'none';
        }
    });

    // 5. DNA Buttons
    dnaBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            btn.classList.toggle('active');
            const type = btn.getAttribute('data-type');
            if (btn.classList.contains('active')) {
                selectedDNA.push(type);
            } else {
                selectedDNA = selectedDNA.filter(t => t !== type);
            }
        });
    });

    // 6. Submit Logic
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        if (!photoDataUrl) {
            alert('Please upload a photo / புகைப்படம் பதிவேற்றவும்');
            return;
        }

        if (!currentLat || !currentLng) {
            alert('Location is required. Please enable GPS and click "Use My Current Location" / இருப்பிட அனுமதி தேவை.');
            return;
        }

        const hazardLvl = parseInt(hazardSlider.value);
        const generatedId = 'MC-' + Math.floor(1000 + Math.random() * 9000); // MC-XXXX

        const complaint = {
            id: generatedId,
            photo: photoDataUrl,
            location: locInput.value,
            lat: currentLat,    // Explicit numerical lat for Dashboard map parsing
            lng: currentLng,    // Explicit numerical lng for Dashboard map parsing
            ward: simulatedWard || 'Unassigned Ward',
            description: descInput.value,
            smell: parseInt(smellSlider.value),
            hazard: hazardLvl,
            sensitiveArea: document.getElementById('sensitive-input').value,
            dna: selectedDNA,
            status: 'Open',
            isUrgent: hazardLvl >= 4,
            timeFiled: new Date().toISOString()
        };

        // Save to local storage
        const complaints = getComplaints();
        complaints.push(complaint);
        localStorage.setItem(STORAGE_COMPLAINTS, JSON.stringify(complaints));

        // Show Success Modal
        modalId.textContent = generatedId;
        successModal.classList.add('show');
    });

});

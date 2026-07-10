// js/tuner.js

// --- DOM Elements ---
const startMicBtn = document.getElementById('startMicBtn');
const noteDisplay = document.getElementById('noteDisplay');
const hzDisplay = document.getElementById('hzDisplay');
const statusDisplay = document.getElementById('statusDisplay');
const meterNeedle = document.getElementById('meterNeedle');

// --- Audio Variables ---
let audioContext;
let analyser;
let microphone;
let isTuning = false;
let animationId;

// Needle Smoothing Variable 
let currentMeterValue = 50; 

// Standard Guitar Strings 
const guitarStrings = [
    { note: "E2", freq: 82.41 },
    { note: "A2", freq: 110.00 },
    { note: "D3", freq: 146.83 },
    { note: "G3", freq: 196.00 },
    { note: "B3", freq: 246.94 },
    { note: "E4", freq: 329.63 }
];

// --- IMPROVED Auto-Correlation Algorithm (Highly Accurate) ---
function autoCorrelate(buf, sampleRate) {
    let SIZE = buf.length;
    let rms = 0;

    // Volume check
    for (let i = 0; i < SIZE; i++) {
        let val = buf[i];
        rms += val * val;
    }
    rms = Math.sqrt(rms / SIZE);
    if (rms < 0.01) return -1; // Reduced slightly to catch high E sustain

    // Auto-correlation
    let r = new Array(SIZE).fill(0);
    for (let i = 0; i < SIZE; i++) {
        for (let j = 0; j < SIZE - i; j++) {
            r[i] += buf[j] * buf[j + i];
        }
    }

    // Find the first major peak to avoid octave jumps (Harmonic rejection)
    let d = 0;
    while (r[d] > r[d + 1]) d++;
    let maxval = -1, maxpos = -1;
    for (let i = d; i < SIZE; i++) {
        if (r[i] > maxval) {
            maxval = r[i];
            maxpos = i;
        }
    }
    let T0 = maxpos;

    // Interpolation for pinpoint precision
    let x1 = r[T0 - 1], x2 = r[T0], x3 = r[T0 + 1];
    let a = (x1 + x3 - 2 * x2) / 2;
    let b = (x3 - x1) / 2;
    if (a) T0 = T0 - b / (2 * a);

    return sampleRate / T0;
}

// --- Tuning Logic ---
function updatePitch() {
    let buffer = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(buffer);
    
    let ac = autoCorrelate(buffer, audioContext.sampleRate);
    
    if (ac !== -1) {
        let pitch = ac;
        hzDisplay.innerText = pitch.toFixed(2) + " Hz";
        
        // Find closest guitar string
        let closestString = guitarStrings[0];
        let minDiff = Math.abs(pitch - guitarStrings[0].freq);
        
        for (let i = 1; i < guitarStrings.length; i++) {
            let diff = Math.abs(pitch - guitarStrings[i].freq);
            if (diff < minDiff) {
                minDiff = diff;
                closestString = guitarStrings[i];
            }
        }
        
        noteDisplay.innerText = closestString.note;
        
        // Calculate cents difference
        let cents = 1200 * Math.log2(pitch / closestString.freq);
        
        // Meter Logic
        let targetMeterPercentage = 50 + (cents); 
        targetMeterPercentage = Math.max(0, Math.min(100, targetMeterPercentage));
        
        // Responsive but slightly smooth (0.2 factor)
        currentMeterValue = currentMeterValue + (targetMeterPercentage - currentMeterValue) * 0.2;
        meterNeedle.style.left = currentMeterValue + "%";
        
        // Status and Colors
        statusDisplay.className = "status-text"; 
        
        if (Math.abs(cents) < 4) { // Tightened the tuned threshold for accuracy
            statusDisplay.innerText = "TUNED!";
            statusDisplay.classList.add("status-tuned");
            noteDisplay.style.color = "#00f2fe";
            meterNeedle.style.backgroundColor = "#00f2fe";
        } else if (cents < 0) {
            statusDisplay.innerText = "Flat (Tune Up)";
            statusDisplay.classList.add("status-flat");
            noteDisplay.style.color = "#ff7675";
            meterNeedle.style.backgroundColor = "#ff7675";
        } else {
            statusDisplay.innerText = "Sharp (Tune Down)";
            statusDisplay.classList.add("status-sharp");
            noteDisplay.style.color = "#fdcb6e";
            meterNeedle.style.backgroundColor = "#fdcb6e";
        }
        
    } else {
        hzDisplay.innerText = "-- Hz";
        statusDisplay.innerText = "Awaiting signal...";
        statusDisplay.className = "status-text";
        noteDisplay.style.color = "#ffffff";
        meterNeedle.style.backgroundColor = "#ffffff";
        
        // Return needle smoothly to center when silent
        currentMeterValue = currentMeterValue + (50 - currentMeterValue) * 0.1;
        meterNeedle.style.left = currentMeterValue + "%";
    }
    
    if (isTuning) {
        animationId = requestAnimationFrame(updatePitch);
    }
}

// --- Start Microphone ---
startMicBtn.addEventListener('click', async () => {
    if (isTuning) {
        isTuning = false;
        cancelAnimationFrame(animationId);
        if (audioContext) audioContext.close();
        startMicBtn.innerHTML = "🎤 Start Tuner";
        startMicBtn.style.background = "linear-gradient(135deg, var(--accent), #4facfe)";
        noteDisplay.innerText = "--";
        hzDisplay.innerText = "0.00 Hz";
        currentMeterValue = 50;
        meterNeedle.style.left = "50%";
        statusDisplay.innerText = "Tuner Stopped.";
    } else {
        try {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
            
            // CRITICAL FIX: Disable built-in browser audio processing
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    echoCancellation: false,
                    autoGainControl: false,
                    noiseSuppression: false
                } 
            });
            
            analyser = audioContext.createAnalyser();
            // CRITICAL FIX: Increased buffer size for better resolution (esp on low strings)
            analyser.fftSize = 4096; 
            
            microphone = audioContext.createMediaStreamSource(stream);
            microphone.connect(analyser);
            
            isTuning = true;
            startMicBtn.innerHTML = "⏸ Stop Tuner";
            startMicBtn.style.background = "linear-gradient(135deg, #ff7675, #d63031)";
            
            updatePitch(); 
            
        } catch (err) {
            alert("Microphone access denied or not available! Error: " + err);
        }
    }
});
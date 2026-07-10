// js/metronome.js

let bpm = 120;
let isPlaying = false;
let timer = null;
let currentBeat = 0;
let nextNoteTime = 0.0;

// Audio Context
const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioContext;

// DOM Elements
const bpmText = document.getElementById('bpmText');
const tempoText = document.getElementById('tempoText');
const bpmSlider = document.getElementById('bpmSlider');
const playStopBtn = document.getElementById('playStopBtn');
const decreaseBpmBtn = document.getElementById('decreaseBpm');
const increaseBpmBtn = document.getElementById('increaseBpm');

// Time Signature Elements
const beatsPerMeasureSelect = document.getElementById('beatsPerMeasure');
const beatValueSelect = document.getElementById('beatValue');
const beatIndicatorsContainer = document.getElementById('beatIndicators');

// Variables for Time Signature
let beatsPerMeasure = parseInt(beatsPerMeasureSelect.value);
let beatValue = parseInt(beatValueSelect.value); 

// Initialize the visual beat circles based on the time signature
function generateBeatCircles() {
    beatIndicatorsContainer.innerHTML = ''; 
    for (let i = 0; i < beatsPerMeasure; i++) {
        const circle = document.createElement('div');
        circle.classList.add('beat-circle');
        circle.id = `beat-${i}`;
        beatIndicatorsContainer.appendChild(circle);
    }
}

// Update Tempo Text (Italian Terms)
function updateTempoText() {
    let text = "Moderato";
    if (bpm < 60) text = "Largo (Very Slow)";
    else if (bpm < 76) text = "Adagio (Slow)";
    else if (bpm < 108) text = "Andante (Walking)";
    else if (bpm < 120) text = "Moderato (Moderate)";
    else if (bpm < 156) text = "Allegro (Fast)";
    else if (bpm < 176) text = "Vivace (Lively)";
    else text = "Presto (Very Fast)";
    
    tempoText.textContent = text;
}

function updateBpmDisplay() {
    bpmText.innerHTML = `${bpm} <span style="font-size: 1.5rem; color: var(--text-muted);">BPM</span>`;
    bpmSlider.value = bpm;
    updateTempoText();
}

// Generate the Beep Sound
function playClick(time, isDownbeat) {
    const osc = audioContext.createOscillator();
    const envelope = audioContext.createGain();

    // High pitch for beat 1, lower pitch for other beats
    osc.frequency.value = isDownbeat ? 1200 : 800; 
    
    envelope.gain.value = 3;
    envelope.gain.exponentialRampToValueAtTime(0.001, time + 0.1);

    osc.connect(envelope);
    envelope.connect(audioContext.destination);

    osc.start(time);
    osc.stop(time + 0.1);
}

// Update the visual UI in sync with audio
function highlightBeat(beatNumber) {
    const circles = document.querySelectorAll('.beat-circle');
    circles.forEach(c => c.classList.remove('flash', 'flash-downbeat'));
    
    if (circles[beatNumber]) {
        if (beatNumber === 0) {
            circles[beatNumber].classList.add('flash-downbeat');
        } else {
            circles[beatNumber].classList.add('flash');
        }
    }
}

// The core logic for perfect timing
function scheduler() {
    // While there are notes that will need to play before the next interval, schedule them
    while (nextNoteTime < audioContext.currentTime + 0.1) {
        // Play the audio
        playClick(nextNoteTime, currentBeat === 0);
        
        // Use setTimeout to sync the UI highlight with the actual audio playback time
        const uiDelay = (nextNoteTime - audioContext.currentTime) * 1000;
        const beatToHighlight = currentBeat;
        setTimeout(() => highlightBeat(beatToHighlight), uiDelay);

        // Advance to next note
        currentBeat++;
        if (currentBeat >= beatsPerMeasure) {
            currentBeat = 0;
        }

        // Calculate time until next note based on BPM and Time Signature
        // Base math: (60 / BPM) gives seconds per quarter note (beat value 4)
        // We multiply by (4 / beatValue) to adjust for 1/8th or 1/2 notes
        let secondsPerBeat = (60.0 / bpm) * (4 / beatValue);
        nextNoteTime += secondsPerBeat;
    }
}

// Start / Stop Metronome
function toggleMetronome() {
    if (!audioContext) {
        audioContext = new AudioContext(); // Initialize only on user interaction
    }

    if (isPlaying) {
        clearInterval(timer);
        playStopBtn.innerHTML = "▶ PLAY";
        playStopBtn.style.background = "linear-gradient(135deg, var(--accent), #4facfe)";
        isPlaying = false;
        
        // Clear highlights
        const circles = document.querySelectorAll('.beat-circle');
        circles.forEach(c => c.classList.remove('flash', 'flash-downbeat'));
    } else {
        if (audioContext.state === 'suspended') audioContext.resume();
        
        currentBeat = 0;
        nextNoteTime = audioContext.currentTime + 0.05; // Start slightly in future for precision
        
        timer = setInterval(scheduler, 25); // Check frequently (every 25ms) if a note needs scheduling
        
        playStopBtn.innerHTML = "⏸ STOP";
        playStopBtn.style.background = "linear-gradient(135deg, #ff7675, #d63031)";
        isPlaying = true;
    }
}

// Event Listeners
bpmSlider.addEventListener('input', function() {
    bpm = this.value;
    updateBpmDisplay();
});

increaseBpmBtn.addEventListener('click', () => {
    if (bpm < 250) {
        bpm++;
        updateBpmDisplay();
    }
});

decreaseBpmBtn.addEventListener('click', () => {
    if (bpm > 40) {
        bpm--;
        updateBpmDisplay();
    }
});

// Update when time signature changes
beatsPerMeasureSelect.addEventListener('change', function() {
    beatsPerMeasure = parseInt(this.value);
    generateBeatCircles();
    if(isPlaying) {
        currentBeat = 0; // Reset to start of measure
    }
});

beatValueSelect.addEventListener('change', function() {
    beatValue = parseInt(this.value);
    if(isPlaying) {
        currentBeat = 0;
    }
});

playStopBtn.addEventListener('click', toggleMetronome);

// Initialize UI on load
generateBeatCircles();
updateBpmDisplay();
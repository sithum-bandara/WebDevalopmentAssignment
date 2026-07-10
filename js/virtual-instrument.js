// js/virtual-instrument.js

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
const keyboardContainer = document.getElementById('pianoKeyboard');
const toneSelect = document.getElementById('toneSelect');

// Define 3 Octaves (Octave 3, 4, and 5)
const octaves = [3, 4, 5];
const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// Map keyboard keys to the Middle Octave (Octave 4) for easy playing
const keyMap = {
    'a':'C4', 'w':'C#4', 's':'D4', 'e':'D#4', 'd':'E4', 'f':'F4', 
    't':'F#4', 'g':'G4', 'y':'G#4', 'h':'A4', 'u':'A#4', 'j':'B4'
};

function getFrequency(note, octave) {
    const noteIndex = notes.indexOf(note);
    const midiNumber = (octave + 1) * 12 + noteIndex;
    return 440 * Math.pow(2, (midiNumber - 69) / 12);
}

function buildKeyboard() {
    octaves.forEach(octave => {
        notes.forEach(note => {
            const isBlack = note.includes('#');
            const keyDiv = document.createElement('div');
            
            keyDiv.className = `key ${isBlack ? 'black' : 'white'}`;
            keyDiv.dataset.note = `${note}${octave}`;
            keyDiv.dataset.freq = getFrequency(note, octave);
            
            if (!isBlack) {
                keyDiv.innerText = `${note}${octave}`;
            }

            keyDiv.addEventListener('mousedown', () => startNote(keyDiv));
            keyDiv.addEventListener('mouseup', () => stopNote(keyDiv));
            keyDiv.addEventListener('mouseleave', () => stopNote(keyDiv)); 
            
            keyboardContainer.appendChild(keyDiv);
        });
    });
}

const activeNotes = {};

function startNote(keyElement) {
    if (activeNotes[keyElement.dataset.note]) return; 
    
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const freq = parseFloat(keyElement.dataset.freq);
    const toneType = toneSelect.value;
    
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    // ---> THE MISSING FIX IS HERE <---
    osc.frequency.value = freq; 
    
    if (toneType === 'piano') {
        osc.type = 'triangle'; 
        gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.8, audioCtx.currentTime + 0.02);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 2.5);
    } 
    else if (toneType === 'strings') {
        osc.type = 'sawtooth'; 
        gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.4, audioCtx.currentTime + 0.3); 
    } 
    else {
        osc.type = 'sine';
        gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.5, audioCtx.currentTime + 0.05);
    }

    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    osc.start();

    activeNotes[keyElement.dataset.note] = { osc, gainNode };
    keyElement.classList.add('active');
}

function stopNote(keyElement) {
    const noteData = activeNotes[keyElement.dataset.note];
    if (!noteData) return;

    const toneType = toneSelect.value;
    const { osc, gainNode } = noteData;

    if (toneType === 'strings') {
        gainNode.gain.cancelScheduledValues(audioCtx.currentTime);
        gainNode.gain.setValueAtTime(gainNode.gain.value, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.5);
        osc.stop(audioCtx.currentTime + 0.5);
    } else {
        gainNode.gain.cancelScheduledValues(audioCtx.currentTime);
        gainNode.gain.setValueAtTime(gainNode.gain.value, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.1);
        osc.stop(audioCtx.currentTime + 0.1);
    }

    delete activeNotes[keyElement.dataset.note];
    keyElement.classList.remove('active');
}

window.addEventListener('keydown', (e) => {
    if (e.repeat) return; 
    const note = keyMap[e.key.toLowerCase()];
    if (note) {
        const keyElement = document.querySelector(`[data-note="${note}"]`);
        if (keyElement) startNote(keyElement);
    }
});

window.addEventListener('keyup', (e) => {
    const note = keyMap[e.key.toLowerCase()];
    if (note) {
        const keyElement = document.querySelector(`[data-note="${note}"]`);
        if (keyElement) stopNote(keyElement);
    }
});

buildKeyboard();
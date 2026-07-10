// js/chords.js

const instSelect = document.getElementById('instSelect');
const keySelect = document.getElementById('keySelect');
const typeSelect = document.getElementById('typeSelect');
const chordNameTitle = document.getElementById('chordNameTitle');
const container = document.getElementById('chordDiagramContainer');

// --- 1. KEYBOARD LOGIC (Auto Calculated) ---
const notesList = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

function getKeyboardNotes(rootKey, type) {
    let rootIdx = notesList.indexOf(rootKey);
    let intervals = [];

    // Math formulas for chords
    if (type === 'Major') intervals = [0, 4, 7];
    else if (type === 'Minor') intervals = [0, 3, 7];
    else if (type === '7th') intervals = [0, 4, 7, 10];
    else if (type === 'Sus4') intervals = [0, 5, 7];

    return intervals.map(interval => notesList[(rootIdx + interval) % 12]);
}

// --- 2. GUITAR & UKULELE DATABASE ---

const chordDB = {
    guitar: {
        'C': { 'Major': ['x',3,2,0,1,0], 'Minor': ['x',3,5,5,4,3], '7th': ['x',3,2,3,1,0], 'Sus4': ['x',3,3,0,1,1] },
        'D': { 'Major': ['x','x',0,2,3,2], 'Minor': ['x','x',0,2,3,1], '7th': ['x','x',0,2,1,2], 'Sus4': ['x','x',0,2,3,3] },
        'E': { 'Major': [0,2,2,1,0,0], 'Minor': [0,2,2,0,0,0], '7th': [0,2,0,1,0,0], 'Sus4': [0,2,2,2,0,0] },
        'G': { 'Major': [3,2,0,0,0,3], 'Minor': [3,5,5,3,3,3], '7th': [3,2,0,0,0,1], 'Sus4': [3,3,0,0,1,3] },
        'A': { 'Major': ['x',0,2,2,2,0], 'Minor': ['x',0,2,2,1,0], '7th': ['x',0,2,0,2,0], 'Sus4': ['x',0,2,2,3,0] }
    },
    ukulele: {
        'C': { 'Major': [0,0,0,3], 'Minor': [0,3,3,3], '7th': [0,0,0,1], 'Sus4': [0,0,1,3] },
        'D': { 'Major': [2,2,2,0], 'Minor': [2,2,1,0], '7th': [2,2,2,3], 'Sus4': [2,2,3,0] },
        'G': { 'Major': [0,2,3,2], 'Minor': [0,2,3,1], '7th': [0,2,1,2], 'Sus4': [0,2,3,3] }
    }
};

// --- 3. DRAWING FUNCTIONS ---

function drawKeyboard(notesToPlay) {

    let html = `<div class="piano-keyboard" style="transform: scale(1.1); margin-top: 10px; margin-bottom: 20px;">`;
    let octaves = [4]; 
    
    octaves.forEach(octave => {
        notesList.forEach(note => {
            const isBlack = note.includes('#');
            const isActive = notesToPlay.includes(note);

            html += `<div class="key ${isBlack ? 'black' : 'white'} ${isActive ? 'active' : ''}" 
                          style="${isActive && isBlack ? 'background: #00f2fe;' : ''}
                                 ${isActive && !isBlack ? 'background: #00f2fe;' : ''}">
                          ${!isBlack ? note : ''}
                     </div>`;
        });
    });
    html += `</div>`;
    container.innerHTML = html;
}

function drawFretboard(stringsCount, positionsArray) {
    const stringSpacing = 30; 
    const fretSpacing = 45; 
    const numFrets = 5; 
    
    const width = (stringsCount - 1) * stringSpacing;
    const height = numFrets * fretSpacing;

    let html = `<div class="fretboard-container">
                    <div class="fretboard" style="width: ${width}px; height: ${height}px;">`;

    // Draw Frets (Horizontal lines)
    for (let i = 1; i <= numFrets; i++) {
        html += `<div class="fret-line" style="top: ${(i / numFrets) * 100}%;"></div>`;
    }

    // Draw Strings (Vertical lines) & Fingers/Markers
    for (let i = 0; i < stringsCount; i++) {
        const leftPos = (i / (stringsCount - 1)) * 100;
        html += `<div class="string-line" style="left: ${leftPos}%;"></div>`;

        let fretVal = positionsArray[i];
        
        if (fretVal === 'x') {
            html += `<div class="nut-marker mute" style="left: ${leftPos}%;">X</div>`;
        } else if (fretVal === 0) {
            html += `<div class="nut-marker open" style="left: ${leftPos}%;">O</div>`;
        } else if (fretVal > 0) {
            const topPos = ((fretVal - 0.5) / numFrets) * 100; // Center of the fret
            html += `<div class="finger-dot" style="left: ${leftPos}%; top: ${topPos}%;"></div>`;
        }
    }

    html += `</div></div>`;
    container.innerHTML = html;
}

// --- 4. MAIN UPDATE FUNCTION ---
function updateDisplay() {
    const inst = instSelect.value;
    const key = keySelect.value;
    const type = typeSelect.value;
    
    let displayTitle = `${key} ${type}`;
    if(type === 'Major') displayTitle = `${key} Major`;
    chordNameTitle.innerText = displayTitle;

    container.innerHTML = ''; 

    if (inst === 'keyboard') {
        const activeNotes = getKeyboardNotes(key, type);
        drawKeyboard(activeNotes);
    } else {
        if (chordDB[inst][key] && chordDB[inst][key][type]) {
            const stringsCount = inst === 'guitar' ? 6 : 4;
            drawFretboard(stringsCount, chordDB[inst][key][type]);
        } else {
            container.innerHTML = `<p style="color: #ff7675; font-size: 1.2rem;">Data for this chord is not added yet!<br>Please update the JS database.</p>`;
        }
    }
}

// Event Listeners
instSelect.addEventListener('change', updateDisplay);
keySelect.addEventListener('change', updateDisplay);
typeSelect.addEventListener('change', updateDisplay);

// Initial Render
updateDisplay();
// Sync & Workout Module
let syncCode = localStorage.getItem('gym_sync_code') || '';
let syncStatus = document.getElementById('syncStatus');

async function loadFromCloud(code) {
  try {
    const r = await fetch(`/api/sync?code=${encodeURIComponent(code)}`);
    const d = await r.json();
    if (d.selected && d.selected.length > 0) {
      selectedExercises = new Set(d.selected);
      renderExercises();
      updateProgress();
      generateRoutine(false);
      showNonGymAlternatives();
      showSyncMsg('✅ Loaded! ' + d.selected.length + ' exercises synced', 'ok');
    } else {
      showSyncMsg('ℹ️ No saved data for this code yet', 'info');
    }
  } catch(e) { showSyncMsg('⚠️ Offline — using local data', 'warn'); }
}

async function saveToCloud() {
  if (!syncCode) return;
  try {
    await fetch(`/api/sync?code=${encodeURIComponent(syncCode)}`, {
      method: 'PUT',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ selected: [...selectedExercises] })
    });
  } catch(e) { /* silent fail, local still works */ }
}

function showSyncMsg(msg, type) {
  const el = document.getElementById('syncMsg');
  el.textContent = msg;
  el.className = 'sync-msg ' + type;
  el.style.display = 'block';
  setTimeout(() => el.style.display = 'none', 3000);
}

function connectSync() {
  const input = document.getElementById('syncInput');
  const code = input.value.trim();
  if (!code) return;
  syncCode = code;
  localStorage.setItem('gym_sync_code', code);
  document.getElementById('syncConnected').style.display = 'flex';
  document.getElementById('syncCodeDisplay').textContent = code;
  loadFromCloud(code);
}

function disconnectSync() {
  syncCode = '';
  localStorage.removeItem('gym_sync_code');
  document.getElementById('syncConnected').style.display = 'none';
  document.getElementById('syncInput').value = '';
  showSyncMsg('Disconnected', 'info');
}

// Override toggleExercise to add sync
const _origToggle = toggleExercise;
toggleExercise = function(id) {
  _origToggle(id);
  saveToCloud();
};

// Generate workout routine
function generateRoutine(shouldScroll) {
  const panel = document.getElementById('routinePanel');
  const content = document.getElementById('routineContent');
  if (selectedExercises.size === 0) { 
    content.innerHTML = '<p style="color:var(--text-dim)">Select exercises first!</p>'; 
    panel.style.display = 'block'; 
    return; 
  }

  const selExs = EXERCISES.filter(e => selectedExercises.has(e.id))
    .sort((a, b) => b.skills.length - a.skills.length);

  // Categorize exercises for proper sets/reps
  const compound = []; // heavy multi-joint
  const power = [];    // explosive
  const carry = [];    // loaded carries
  const cardio = [];   // conditioning
  const mobility = []; // holds/balance
  const recovery = []; // sauna/cold

  const compoundNames = ['Squat','Deadlift','Press','Row','Pull-Up','Thrust','Get-Up'];
  const powerNames = ['Swing','Slam','Jump','Sprint','Burpee','Snatch','Clean','Sledgehammer','Woodchop','Prowler','Sled','Agility'];
  const carryNames = ['Carry','Walk','Farmer'];
  const cardioNames = ['Treadmill','Stairmaster','Rowing','Swimming','Jog','Laps','Rucked'];
  const mobilityNames = ['Hold','Hang','Bosu','Balance','Plank','Calf Raise','Band','Face Pull','Lunge'];
  const recoveryNames = ['Sauna','Cold','Shower'];

  selExs.forEach(ex => {
    const n = ex.name;
    if (recoveryNames.some(k => n.includes(k))) recovery.push(ex);
    else if (carryNames.some(k => n.includes(k))) carry.push(ex);
    else if (powerNames.some(k => n.includes(k))) power.push(ex);
    else if (cardioNames.some(k => n.includes(k))) cardio.push(ex);
    else if (mobilityNames.some(k => n.includes(k))) mobility.push(ex);
    else if (compoundNames.some(k => n.includes(k))) compound.push(ex);
    else compound.push(ex);
  });

  let html = `<div class="routine-header">
    <h3>🏋️ Your Full-Body Mountain Prep Routine</h3>
    <p>Perform this every gym day. ${selExs.length} exercises total. Rest 60-90s between sets.</p>
  </div>`;

  let order = 1;
  const sections = [
    { title: '🔥 Compound Lifts (Heavy — Build Raw Strength)', items: compound, sets: '4', reps: '6-8', rest: '90s' },
    { title: '⚡ Power & Explosives (Build Speed & Agility)', items: power, sets: '3', reps: '8-12 or 20-30s', rest: '60s' },
    { title: '🎒 Loaded Carries (Build Endurance Under Load)', items: carry, sets: '3', reps: '40m or 45s', rest: '60s' },
    { title: '❤️ Conditioning & Cardio (Build Aerobic Base)', items: cardio, sets: '1', reps: '20-40 min', rest: '—' },
    { title: '🧘 Mobility, Holds & Accessory', items: mobility, sets: '3', reps: '30-60s hold or 12-15', rest: '45s' },
    { title: '🧊 Recovery & Adaptation', items: recovery, sets: '1', reps: '5-20 min', rest: '—' }
  ];

  sections.forEach(sec => {
    if (sec.items.length === 0) return;
    html += `<div class="routine-section">
      <div class="routine-section-title">${sec.title}</div>`;
    sec.items.forEach(ex => {
      const skillNames = ex.skills.map(sid => { const s = SKILLS.find(sk => sk.id === sid); return s ? s.name : ''; }).join(', ');
      html += `<div class="routine-row">
        <div class="routine-num">${order++}</div>
        <div class="routine-info">
          <div class="routine-name">${ex.name}</div>
          <div class="routine-skills">→ ${skillNames}</div>
        </div>
        <div class="routine-prescription">
          <span class="rx-item"><strong>${sec.sets}</strong> sets</span>
          <span class="rx-item"><strong>${sec.reps}</strong></span>
          <span class="rx-item">Rest: ${sec.rest}</span>
        </div>
      </div>`;
    });
    html += `</div>`;
  });

  // Add non-gym alternatives for uncovered skills
  const covered = getCoveredSkills();
  const uncoveredGym = GYM_SKILL_IDS.filter(id => !covered.has(id));
  const nonGymAlts = {
    39: { name: 'Stream & River Crossing (Swimming)', alt: '🏊 Visit a public pool 2-3x/week. Practice freestyle & breaststroke for 20-40 min. If no pool, do 10-min cold water immersion in a bathtub to build water comfort.' },
    43: { name: 'Cold Exposure Tolerance', alt: '🧊 End every shower with 2-5 min of cold water (as cold as it goes). Progress from 30s → 5 min over weeks. On rest days, do 10-min cold baths if possible.' },
    44: { name: 'Heat Acclimatization', alt: '🔥 If your gym has a sauna, sit for 15-20 min post-workout. If not, train in an extra hoodie/layers to simulate heat stress (stay hydrated!). Take hot baths on rest days.' }
  };

  if (uncoveredGym.length > 0) {
    html += `<div class="routine-section">
      <div class="routine-section-title">🏠 Non-Gym Alternatives (Do These at Home)</div>`;
    uncoveredGym.forEach(sid => {
      const info = nonGymAlts[sid];
      if (info) {
        html += `<div class="routine-row" style="border-left:3px solid var(--amber)">
          <div class="routine-num" style="background:rgba(251,191,36,.15);color:var(--amber)">⚠️</div>
          <div class="routine-info">
            <div class="routine-name">${info.name}</div>
            <div class="routine-skills" style="color:var(--text-dim);font-size:.8rem;margin-top:4px">${info.alt}</div>
          </div>
          <div class="routine-prescription">
            <span class="rx-item"><strong>Daily</strong></span>
            <span class="rx-item">At home</span>
          </div>
        </div>`;
      }
    });
    html += `</div>`;
  }

  html += `<div class="routine-footer">
    <p>📅 <strong>Duration:</strong> ~90-120 min per gym session + daily home habits</p>
    <p>📈 <strong>Progression:</strong> Add weight/time each week</p>
    <p>⚡ <strong>Frequency:</strong> Full body every gym day</p>
    ${uncoveredGym.length > 0 ? '<p>🏠 <strong>Home tasks:</strong> Cold showers, heat exposure & swimming cover the remaining skills</p>' : '<p>✅ <strong>All gym skills covered!</strong></p>'}
  </div>`;

  content.innerHTML = html;
  panel.style.display = 'block';
  if (shouldScroll !== false) panel.scrollIntoView({ behavior: 'smooth' });
}

function showNonGymAlternatives() {
  // This is now integrated into generateRoutine
}

// Auto-connect on load if code exists
window.addEventListener('load', () => {
  if (syncCode) {
    document.getElementById('syncInput').value = syncCode;
    document.getElementById('syncConnected').style.display = 'flex';
    document.getElementById('syncCodeDisplay').textContent = syncCode;
    loadFromCloud(syncCode);
  }
});

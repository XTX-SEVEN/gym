// Sync & Workout Module
let syncCode = localStorage.getItem('gym_sync_code') || '';

// Always restore from localStorage first
const savedLocal = localStorage.getItem('gym_selected');
if (savedLocal) {
  try {
    selectedExercises = new Set(JSON.parse(savedLocal));
    renderExercises();
    updateProgress();
  } catch(e) {}
}

async function loadFromCloud(code) {
  try {
    const r = await fetch(`/api/sync?code=${encodeURIComponent(code)}`);
    const d = await r.json();
    if (d.selected && d.selected.length > 0) {
      selectedExercises = new Set(d.selected);
      localStorage.setItem('gym_selected', JSON.stringify(d.selected));
      renderExercises();
      updateProgress();
      generateRoutine(false);
      showSyncMsg('✅ Loaded! ' + d.selected.length + ' exercises synced', 'ok');
    } else {
      showSyncMsg('ℹ️ No saved data for this code yet', 'info');
      if (selectedExercises.size > 0) generateRoutine(false);
    }
  } catch(e) {
    showSyncMsg('⚠️ Offline — using local data', 'warn');
    if (selectedExercises.size > 0) generateRoutine(false);
  }
}

async function saveToCloud() {
  if (!syncCode) return;
  try {
    await fetch(`/api/sync?code=${encodeURIComponent(syncCode)}`, {
      method: 'PUT',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ selected: [...selectedExercises] })
    });
  } catch(e) {}
}

function saveLocal() {
  localStorage.setItem('gym_selected', JSON.stringify([...selectedExercises]));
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

// Override toggleExercise to add sync + localStorage
const _origToggle = toggleExercise;
toggleExercise = function(id) {
  _origToggle(id);
  saveLocal();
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

  const compound = [], power = [], carry = [], cardio = [], mobility = [];

  const compoundNames = ['Squat','Deadlift','Press','Row','Pull-Up','Thrust','Get-Up'];
  const powerNames = ['Swing','Slam','Jump','Sprint','Burpee','Snatch','Clean','Sledgehammer','Woodchop','Prowler','Sled','Agility'];
  const carryNames = ['Carry','Walk','Farmer'];
  const cardioNames = ['Treadmill','Stairmaster','Rowing','Jog','Rucked'];
  const mobilityNames = ['Hold','Hang','Bosu','Balance','Plank','Calf Raise','Band','Face Pull','Lunge'];

  selExs.forEach(ex => {
    const n = ex.name;
    if (carryNames.some(k => n.includes(k))) carry.push(ex);
    else if (powerNames.some(k => n.includes(k))) power.push(ex);
    else if (cardioNames.some(k => n.includes(k))) cardio.push(ex);
    else if (mobilityNames.some(k => n.includes(k))) mobility.push(ex);
    else if (compoundNames.some(k => n.includes(k))) compound.push(ex);
    else compound.push(ex);
  });

  // Per-exercise prescriptions
  const rxMap = {
    'Bulgarian Split Squat': { sets:'2', reps:'8 each leg', rest:'3 min' },
    'Overhead Press': { sets:'2', reps:'8', rest:'3 min' },
    'Weighted Step-Ups': { sets:'2', reps:'8 each leg', rest:'3 min' },
    'Barbell Back Squat': { sets:'2', reps:'8', rest:'5 min' },
    'Barbell Deadlift': { sets:'2', reps:'8', rest:'5 min' },
    'Barbell Row': { sets:'2', reps:'8', rest:'3 min' },
    'Zercher Squat': { sets:'2', reps:'8', rest:'5 min' },
    'Pull-Ups': { sets:'2', reps:'8', rest:'3 min' },
    'Trap Bar Deadlift': { sets:'2', reps:'8', rest:'5 min' },
    'Dumbbell Shoulder Press': { sets:'2', reps:'8', rest:'3 min' },
    'Hip Thrusts': { sets:'2', reps:'8', rest:'3 min' },
    'Landmine Press': { sets:'2', reps:'8', rest:'3 min' },
    'Turkish Get-Up': { sets:'2', reps:'3 each side', rest:'3 min' },
    'Cable Woodchop': { sets:'2', reps:'8 each side', rest:'3 min' },
    'Burpees': { sets:'2', reps:'8 explosive', rest:'3 min' },
    'Kettlebell Swing': { sets:'2', reps:'8', rest:'3 min' },
    'Box Jumps': { sets:'2', reps:'8', rest:'3 min' },
    'Medicine Ball Slam': { sets:'2', reps:'8', rest:'3 min' },
    'Sledgehammer Tire Hits': { sets:'2', reps:'8 each side', rest:'3 min' },
    'Agility Ladder Drills': { sets:'2', reps:'30s max speed', rest:'3 min' },
    'Sprint Intervals': { sets:'2', reps:'8 × 20s sprints', rest:'5 min' },
    'Sled Push/Pull': { sets:'2', reps:'30s all-out', rest:'5 min' },
    'Prowler Push': { sets:'2', reps:'30s all-out', rest:'5 min' },
    'Sandbag Ground-to-Shoulder': { sets:'2', reps:'8', rest:'3 min' },
    "Farmer's Walk": { sets:'2', reps:'MAX TIME', rest:'5 min' },
    'Sandbag Bear Hug Carry': { sets:'2', reps:'MAX TIME', rest:'5 min' },
    'Suitcase Carry': { sets:'2', reps:'MAX TIME each hand', rest:'3 min' },
    'Overhead Carry': { sets:'2', reps:'MAX TIME', rest:'3 min' },
    'Dead Hang': { sets:'2', reps:'Active → failure → Passive → failure', rest:'3 min' },
    'Plank Holds': { sets:'2', reps:'MAX TIME', rest:'3 min' },
    'Plate Pinch Hold': { sets:'2', reps:'MAX TIME', rest:'3 min' },
    'Deep Squat Hold': { sets:'2', reps:'MAX TIME', rest:'3 min' },
    'Bosu Ball Single-Leg Stand': { sets:'2', reps:'MAX TIME each leg', rest:'3 min' },
    'Calf Raises': { sets:'2', reps:'15-20', rest:'3 min' },
    'Lateral Lunges': { sets:'2', reps:'8 each side', rest:'3 min' },
    'Towel Pull-Ups': { sets:'2', reps:'MAX reps', rest:'3 min' },
    'Wrist Curls': { sets:'2', reps:'15-20', rest:'3 min' },
    'Face Pulls': { sets:'2', reps:'15-20', rest:'3 min' },
    'Resistance Band Pull-Apart': { sets:'2', reps:'15-20', rest:'3 min' },
    'Goblet Squat': { sets:'2', reps:'8 + hold bottom 10s', rest:'3 min' },
    'Single-Leg Romanian Deadlift': { sets:'2', reps:'8 each leg', rest:'3 min' },
    'Rowing Machine': { sets:'1', reps:'20-40 min steady', rest:'—' },
    'Stairmaster': { sets:'1', reps:'20-40 min steady', rest:'—' },
    'Weighted Incline Treadmill Walk': { sets:'1', reps:'20-40 min', rest:'—' },
    'Long Slow Treadmill Jog': { sets:'1', reps:'30-60 min', rest:'—' },
    'Rucked Stair Climbs': { sets:'1', reps:'20-30 min', rest:'—' },
    'Battle Ropes': { sets:'2', reps:'30s max effort', rest:'3 min' },
  };
  const defaultRx = { sets:'2', reps:'8', rest:'3 min' };

  function getRx(name) {
    for (const key in rxMap) { if (name.includes(key)) return rxMap[key]; }
    return defaultRx;
  }

  let html = `<div class="routine-header">
    <h3>🏋️ Your Full-Body Mountain Prep Routine</h3>
    <p>Perform this every gym day. ${selExs.length} exercises total. 2 sets each. Rest 3 min (5 min for heavy lifts & carries).</p>
  </div>`;

  let order = 1;
  const sections = [
    { title: '🔥 Compound Lifts (Build Strength & Endurance)', items: compound },
    { title: '⚡ Power & Explosives (Build Speed & Agility)', items: power },
    { title: '🎒 Loaded Carries (Build Endurance Under Load)', items: carry },
    { title: '❤️ Conditioning & Cardio (Build Aerobic Base)', items: cardio },
    { title: '🧘 Mobility, Holds & Accessory', items: mobility }
  ];

  sections.forEach(sec => {
    if (sec.items.length === 0) return;
    html += `<div class="routine-section">
      <div class="routine-section-title">${sec.title}</div>`;
    sec.items.forEach(ex => {
      const rx = getRx(ex.name);
      const skillNames = ex.skills.filter(sid => GYM_SKILL_IDS.includes(sid)).map(sid => { const s = SKILLS.find(sk => sk.id === sid); return s ? s.name : ''; }).join(', ');
      html += `<div class="routine-row">
        <div class="routine-num">${order++}</div>
        <div class="routine-info">
          <div class="routine-name">${ex.name}</div>
          <div class="routine-skills">→ ${skillNames}</div>
        </div>
        <div class="routine-prescription">
          <span class="rx-item"><strong>${rx.sets}</strong> sets</span>
          <span class="rx-item"><strong>${rx.reps}</strong></span>
          <span class="rx-item">Rest: ${rx.rest}</span>
        </div>
      </div>`;
    });
    html += `</div>`;
  });

  // Non-gym alternatives for uncovered skills
  const covered = getCoveredSkills();
  const uncoveredGym = GYM_SKILL_IDS.filter(id => !covered.has(id));

  html += `<div class="routine-footer">
    <p>📅 <strong>Duration:</strong> ~90-120 min per session</p>
    <p>📈 <strong>Progression:</strong> Add weight/time each week</p>
    <p>⚡ <strong>Frequency:</strong> Full body every gym day</p>
    ${uncoveredGym.length > 0 ? `<p>⚠️ <strong>${uncoveredGym.length} skills uncovered</strong> — select more exercises above</p>` : '<p>✅ <strong>All gym-trainable skills covered!</strong></p>'}
  </div>`;

  content.innerHTML = html;
  panel.style.display = 'block';
  if (shouldScroll !== false) panel.scrollIntoView({ behavior: 'smooth' });
}

// Auto-connect and restore on page load
window.addEventListener('load', () => {
  // Auto-generate routine from localStorage if we have selections
  if (selectedExercises.size > 0) {
    generateRoutine(false);
  }
  // Then try cloud sync
  if (syncCode) {
    document.getElementById('syncInput').value = syncCode;
    document.getElementById('syncConnected').style.display = 'flex';
    document.getElementById('syncCodeDisplay').textContent = syncCode;
    loadFromCloud(syncCode);
  }
});

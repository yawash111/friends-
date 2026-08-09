/* ==========================================================================
   7 Friends, 1 Day — app logic
   Data persists in localStorage under "sevenfriends_state".
   ========================================================================== */

const STORAGE_KEY = 'sevenfriends_state';
const FRIENDS = ['Yawa', 'Sanju', 'Raju', 'Charu', 'Mama', 'Namdhu', 'Swetha'];

const VOTE_OPTIONS = [
  { key: 'beach', label: 'Beach', emoji: '🏖️' },
  { key: 'waterpark', label: 'Water Park', emoji: '💦' },
  { key: 'movie', label: 'Movie + Mall', emoji: '🎬' },
  { key: 'resort', label: 'Resort', emoji: '🌴' },
  { key: 'trek', label: 'Adventure / Trekking', emoji: '🏕️' },
  { key: 'other', label: 'Other', emoji: '✨' }
];

const BEAD_COLORS = ['pink','yellow','blue','green','purple','orange','red'];

function uid(p){ return p + '_' + Math.random().toString(36).slice(2,9); }
function escapeHtml(str){
  return String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function beadClass(name){
  return 'bead-' + (FRIENDS.indexOf(name) % 7 + 7) % 7;
}
function initials(name){ return name.slice(0,2).toUpperCase(); }
function money(n){ return '₹' + Math.round(Number(n||0)).toLocaleString('en-IN'); }

/* ----------------------------- Default state ---------------------------- */
function defaultState(){
  const votes = {};
  const reasons = {};
  FRIENDS.forEach(f => { votes[f] = null; reasons[f] = ''; });
  return {
    votes,               // { name: optionKey|null }
    customVoteText: {},  // { name: 'their custom idea' } when they picked "other"
    reasons,             // { name: text }
    budget: { food:'', travel:'', tickets:'', activities:'', other:'' },
    finalPlan: { date:'', destination:'', start:'', ret:'', food:'', travel:'', activities:'' },
    memories: []          // [{id, dataUrl, caption}]
  };
}
let STATE = loadState();
function loadState(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw){
      const parsed = JSON.parse(raw);
      // make sure any newly-added friends/fields don't break old saved data
      const fresh = defaultState();
      return { ...fresh, ...parsed,
        votes: { ...fresh.votes, ...(parsed.votes||{}) },
        reasons: { ...fresh.reasons, ...(parsed.reasons||{}) },
        budget: { ...fresh.budget, ...(parsed.budget||{}) },
        finalPlan: { ...fresh.finalPlan, ...(parsed.finalPlan||{}) }
      };
    }
  }catch(e){ console.warn('Could not load saved data', e); }
  return defaultState();
}
function saveState(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(STATE)); }

/* ----------------------------- Toasts ---------------------------- */
function showToast(msg, icon){
  const stack = document.getElementById('toastStack');
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span>${icon || '🎉'}</span><span>${escapeHtml(msg)}</span>`;
  stack.appendChild(el);
  setTimeout(() => el.remove(), 2900);
}

/* ----------------------------- Navigation ---------------------------- */
function goToPage(pageId){
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + pageId));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.page === pageId));
  document.getElementById('mobileMenu').classList.remove('open');
  window.scrollTo({ top:0, behavior:'smooth' });
}
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-page]');
  if (btn) goToPage(btn.dataset.page);
});
document.getElementById('hamburger').addEventListener('click', () => {
  document.getElementById('mobileMenu').classList.toggle('open');
});

/* ----------------------------- Bead rows (signature motif) ---------------------------- */
function renderBeadRow(elId){
  const el = document.getElementById(elId);
  if (!el) return;
  el.innerHTML = FRIENDS.map((f,i) => `<span style="background: var(--${BEAD_COLORS[i]})" title="${escapeHtml(f)}"></span>`).join('');
}

/* ==========================================================================
   HOME
   ========================================================================== */
function renderHome(){
  const row = document.getElementById('friendChipRow');
  row.innerHTML = FRIENDS.map(f => `
    <div class="friend-chip">
      <span class="friend-avatar ${beadClass(f)}">${initials(f)}</span>
      <span class="friend-chip-name">${escapeHtml(f)}</span>
    </div>
  `).join('');

  const votedCount = FRIENDS.filter(f => STATE.votes[f]).length;
  const reasonCount = FRIENDS.filter(f => STATE.reasons[f] && STATE.reasons[f].trim()).length;
  document.getElementById('homeVoteCount').textContent = `${votedCount}/7`;
  document.getElementById('homeReasonCount').textContent = `${reasonCount}/7`;

  const daysEl = document.getElementById('homeCountdown');
  if (STATE.finalPlan.date){
    const diff = new Date(STATE.finalPlan.date + 'T00:00') - new Date(new Date().toDateString());
    const days = Math.ceil(diff / 86400000);
    daysEl.textContent = days > 0 ? days : (days === 0 ? 'Today!' : 'Done 🎉');
  } else {
    daysEl.textContent = '—';
  }
}

/* ==========================================================================
   VOTE
   ========================================================================== */
function tallyVotes(){
  const tally = {};
  VOTE_OPTIONS.forEach(o => tally[o.key] = 0);
  FRIENDS.forEach(f => { if (STATE.votes[f] && tally.hasOwnProperty(STATE.votes[f])) tally[STATE.votes[f]]++; });
  return tally;
}

function renderVote(){
  const container = document.getElementById('voteCards');
  container.innerHTML = FRIENDS.map(f => {
    const locked = !!STATE.votes[f];
    const selected = STATE.votes[f];
    const customVal = STATE.customVoteText[f] || '';
    return `
    <div class="vote-card" data-friend="${escapeHtml(f)}">
      <div class="vote-card-head">
        <span class="friend-avatar ${beadClass(f)}">${initials(f)}</span>
        <span class="vote-card-name">${escapeHtml(f)}</span>
        ${locked ? `<span class="vote-card-status">✓ voted</span>` : ''}
      </div>
      <div class="vote-options">
        ${VOTE_OPTIONS.map(o => `
          <button class="vote-option ${selected===o.key?'selected':''}" ${locked ? 'disabled':''}
                  data-vote-friend="${escapeHtml(f)}" data-vote-option="${o.key}">
            ${o.emoji} ${escapeHtml(o.label)}
          </button>
        `).join('')}
      </div>
      <input type="text" class="vote-custom-input ${selected==='other' ? 'show':''}" placeholder="What's your idea? 💡"
             data-custom-for="${escapeHtml(f)}" value="${escapeHtml(customVal)}" ${locked ? 'disabled':''}>
      <div class="vote-card-actions">
        ${locked
          ? `<button class="btn btn-tiny" data-edit-vote="${escapeHtml(f)}">✏️ edit vote</button>`
          : `<button class="btn btn-primary" style="padding:8px 18px;font-size:.82rem" data-submit-vote="${escapeHtml(f)}">Submit vote</button>`
        }
      </div>
    </div>`;
  }).join('');

  renderVoteResults();
}

function renderVoteResults(){
  const tally = tallyVotes();
  const total = Object.values(tally).reduce((a,b)=>a+b,0);
  const bars = document.getElementById('resultsBars');
  const empty = document.getElementById('resultsEmpty');
  empty.hidden = total > 0;
  bars.hidden = total === 0;

  const maxVotes = Math.max(...Object.values(tally));
  const colorFor = { beach:'var(--blue)', waterpark:'var(--green)', movie:'var(--purple)', resort:'var(--orange)', trek:'var(--red)', other:'var(--pink)' };

  bars.innerHTML = VOTE_OPTIONS.map(o => {
    const votes = tally[o.key];
    const pct = total ? Math.round((votes/total)*100) : 0;
    const isLeading = votes > 0 && votes === maxVotes;
    const voters = FRIENDS.filter(f => STATE.votes[f] === o.key);
    return `
    <div>
      <div class="result-row-top">
        <span>${o.emoji} ${escapeHtml(o.label)} ${isLeading ? '<span class="leading-tag">leading</span>':''}</span>
        <span>${votes} vote${votes===1?'':'s'} · ${pct}%</span>
      </div>
      <div class="result-track"><div class="result-fill" style="width:${pct}%;background:${colorFor[o.key]}"></div></div>
      ${voters.length ? `<div style="font-size:.72rem;color:var(--ink-soft);margin-top:4px;">${voters.map(escapeHtml).join(', ')}</div>` : ''}
    </div>`;
  }).join('');
}

document.getElementById('voteCards').addEventListener('click', (e) => {
  const optBtn = e.target.closest('[data-vote-option]');
  if (optBtn){
    const friend = optBtn.dataset.voteFriend;
    const card = optBtn.closest('.vote-card');
    card.querySelectorAll('.vote-option').forEach(b => b.classList.remove('selected'));
    optBtn.classList.add('selected');
    card.dataset.pendingVote = optBtn.dataset.voteOption;
    const customInput = card.querySelector('.vote-custom-input');
    customInput.classList.toggle('show', optBtn.dataset.voteOption === 'other');
    return;
  }
  const submitBtn = e.target.closest('[data-submit-vote]');
  if (submitBtn){
    const friend = submitBtn.dataset.submitVote;
    const card = submitBtn.closest('.vote-card');
    const chosen = card.dataset.pendingVote || card.querySelector('.vote-option.selected')?.dataset.voteOption;
    if (!chosen){ showToast('Pick an option first!', '⚠️'); return; }
    STATE.votes[friend] = chosen;
    if (chosen === 'other'){
      STATE.customVoteText[friend] = card.querySelector('.vote-custom-input').value.trim();
    }
    saveState();
    renderVote();
    renderHome();
    showToast(`${friend}'s vote is in! 🗳️`, '✅');
    return;
  }
  const editBtn = e.target.closest('[data-edit-vote]');
  if (editBtn){
    const friend = editBtn.dataset.editVote;
    STATE.votes[friend] = null;
    saveState();
    renderVote();
    renderHome();
    showToast(`${friend} can pick again`, '✏️');
  }
});

/* ==========================================================================
   WHY THIS TRIP
   ========================================================================== */
function renderWhy(){
  const grid = document.getElementById('whyCards');
  grid.innerHTML = FRIENDS.map(f => {
    const saved = STATE.reasons[f] || '';
    return `
    <div class="why-card">
      <div class="why-card-head">
        <span class="friend-avatar ${beadClass(f)}">${initials(f)}</span>
        <span class="why-card-name">${escapeHtml(f)}</span>
      </div>
      ${saved
        ? `<div class="why-quote">${escapeHtml(saved)}”</div>
           <div class="vote-card-actions"><button class="btn btn-tiny" data-edit-why="${escapeHtml(f)}">✏️ edit</button></div>`
        : `<textarea class="why-textarea" placeholder="Why do you want to join? 🥹" data-why-input="${escapeHtml(f)}"></textarea>
           <div class="vote-card-actions"><button class="btn btn-primary" style="padding:8px 18px;font-size:.82rem" data-why-submit="${escapeHtml(f)}">Save</button></div>`
      }
    </div>`;
  }).join('');
}
document.getElementById('whyCards').addEventListener('click', (e) => {
  const submit = e.target.closest('[data-why-submit]');
  if (submit){
    const friend = submit.dataset.whySubmit;
    const text = document.querySelector(`[data-why-input="${CSS.escape(friend)}"]`).value.trim();
    if (!text){ showToast('Write something first! 💌', '⚠️'); return; }
    STATE.reasons[friend] = text;
    saveState(); renderWhy(); renderHome();
    showToast(`Aww, thanks ${friend}! 🥹`, '💌');
    return;
  }
  const edit = e.target.closest('[data-edit-why]');
  if (edit){
    STATE.reasons[edit.dataset.editWhy] = '';
    saveState(); renderWhy(); renderHome();
  }
});

/* ==========================================================================
   BUDGET
   ========================================================================== */
const BUDGET_FIELDS = [
  { key:'food', label:'🍔 Food', input:'bFood' },
  { key:'travel', label:'🚗 Travel', input:'bTravel' },
  { key:'tickets', label:'🎟️ Tickets', input:'bTickets' },
  { key:'activities', label:'🎯 Activities', input:'bActivities' },
  { key:'other', label:'✨ Other', input:'bOther' }
];
const BUDGET_COLORS = ['var(--blue)','var(--green)','var(--purple)','var(--orange)','var(--pink)'];

function fillBudgetForm(){
  BUDGET_FIELDS.forEach(f => { document.getElementById(f.input).value = STATE.budget[f.key] || ''; });
}
function renderBudget(){
  const total = BUDGET_FIELDS.reduce((s,f) => s + Number(STATE.budget[f.key] || 0), 0);
  document.getElementById('budgetTotal').textContent = money(total);
  document.getElementById('budgetPerPerson').textContent = money(total / 7);

  const list = document.getElementById('budgetBreakdown');
  const empty = document.getElementById('budgetEmpty');
  empty.hidden = total > 0;
  list.hidden = total === 0;
  list.innerHTML = BUDGET_FIELDS.map((f,i) => {
    const val = Number(STATE.budget[f.key] || 0);
    const pct = total ? Math.round((val/total)*100) : 0;
    return `
    <div>
      <div class="breakdown-row-top"><span>${f.label}</span><span>${money(val)} (${pct}%)</span></div>
      <div class="breakdown-track"><div class="breakdown-fill" style="width:${pct}%;background:${BUDGET_COLORS[i]}"></div></div>
    </div>`;
  }).join('');
}
BUDGET_FIELDS.forEach(f => {
  document.getElementById(f.input).addEventListener('input', (e) => {
    STATE.budget[f.key] = e.target.value;
    saveState();
    renderBudget();
  });
});

/* ==========================================================================
   FINAL PLAN
   ========================================================================== */
function fillFinalForm(){
  document.getElementById('fDate').value = STATE.finalPlan.date || '';
  document.getElementById('fDestination').value = STATE.finalPlan.destination || '';
  document.getElementById('fStart').value = STATE.finalPlan.start || '';
  document.getElementById('fReturn').value = STATE.finalPlan.ret || '';
  document.getElementById('fFood').value = STATE.finalPlan.food || '';
  document.getElementById('fTravel').value = STATE.finalPlan.travel || '';
  document.getElementById('fActivities').value = STATE.finalPlan.activities || '';
}
document.getElementById('useWinningVoteBtn').addEventListener('click', () => {
  const tally = tallyVotes();
  const total = Object.values(tally).reduce((a,b)=>a+b,0);
  if (!total){ showToast('No votes yet!', '⚠️'); return; }
  const winnerKey = Object.keys(tally).reduce((a,b) => tally[b] > tally[a] ? b : a);
  const winnerOpt = VOTE_OPTIONS.find(o => o.key === winnerKey);
  let label = `${winnerOpt.emoji} ${winnerOpt.label}`;
  if (winnerKey === 'other'){
    const texts = Object.values(STATE.customVoteText).filter(Boolean);
    if (texts.length) label = `✨ ${texts[0]}`;
  }
  document.getElementById('fDestination').value = label;
});
document.getElementById('saveFinalPlanBtn').addEventListener('click', () => {
  STATE.finalPlan = {
    date: document.getElementById('fDate').value,
    destination: document.getElementById('fDestination').value.trim(),
    start: document.getElementById('fStart').value,
    ret: document.getElementById('fReturn').value,
    food: document.getElementById('fFood').value.trim(),
    travel: document.getElementById('fTravel').value.trim(),
    activities: document.getElementById('fActivities').value.trim()
  };
  saveState();
  renderFinalSummary();
  renderHome();
  showToast('Plan locked in! 🚀', '🎉');
});

let summaryCountdownInterval = null;
function renderFinalSummary(){
  const fp = STATE.finalPlan;
  const box = document.getElementById('finalSummary');
  const hasData = fp.date || fp.destination;
  if (!hasData){ box.innerHTML = ''; if (summaryCountdownInterval) clearInterval(summaryCountdownInterval); return; }

  const budgetTotal = BUDGET_FIELDS.reduce((s,f) => s + Number(STATE.budget[f.key] || 0), 0);

  box.innerHTML = `
    <div class="summary-ticket">
      <h2>Our One-Day Adventure 🚀</h2>
      <p class="summary-sub">Here's the plan — see you all there!</p>
      <div class="summary-grid">
        <div class="summary-item"><div class="summary-item-label">🗓️ Trip date</div><div class="summary-item-value">${fp.date ? new Date(fp.date+'T00:00').toLocaleDateString('en-IN',{weekday:'short', day:'numeric', month:'short', year:'numeric'}) : 'TBD'}</div></div>
        <div class="summary-item"><div class="summary-item-label">📍 Destination</div><div class="summary-item-value">${escapeHtml(fp.destination || 'TBD')}</div></div>
        <div class="summary-item"><div class="summary-item-label">👥 Squad</div><div class="summary-item-value">${FRIENDS.join(', ')}</div></div>
        <div class="summary-item"><div class="summary-item-label">💰 Per person</div><div class="summary-item-value">${money(budgetTotal/7)}</div></div>
        <div class="summary-item"><div class="summary-item-label">🍔 Food plan</div><div class="summary-item-value">${escapeHtml(fp.food || 'TBD')}</div></div>
        <div class="summary-item"><div class="summary-item-label">🚗 Travel plan</div><div class="summary-item-value">${escapeHtml(fp.travel || 'TBD')}</div></div>
        <div class="summary-item"><div class="summary-item-label">🎯 Activities</div><div class="summary-item-value">${escapeHtml(fp.activities || 'TBD')}</div></div>
        <div class="summary-item"><div class="summary-item-label">⏰ Time</div><div class="summary-item-value">${fp.start || '--:--'} → ${fp.ret || '--:--'}</div></div>
      </div>
      <div class="summary-countdown" id="summaryCountdown"></div>
    </div>
  `;

  if (summaryCountdownInterval) clearInterval(summaryCountdownInterval);
  if (fp.date){
    const tick = () => {
      const target = new Date(fp.date + 'T00:00:00').getTime();
      const diff = target - Date.now();
      const cd = document.getElementById('summaryCountdown');
      if (!cd) { clearInterval(summaryCountdownInterval); return; }
      if (diff <= 0){ cd.innerHTML = `<div class="summary-cd-unit"><div class="summary-cd-num">🎉</div><div class="summary-cd-label">it's here!</div></div>`; return; }
      const d = Math.floor(diff/86400000), h = Math.floor(diff%86400000/3600000), m = Math.floor(diff%3600000/60000), s = Math.floor(diff%60000/1000);
      cd.innerHTML = [['days',d],['hrs',h],['min',m],['sec',s]].map(([label,val]) => `
        <div class="summary-cd-unit"><div class="summary-cd-num">${String(val).padStart(2,'0')}</div><div class="summary-cd-label">${label}</div></div>
      `).join('');
    };
    tick();
    summaryCountdownInterval = setInterval(tick, 1000);
  }
}

/* ==========================================================================
   MEMORIES
   ========================================================================== */
function renderMemories(){
  const grid = document.getElementById('memoriesGrid');
  const empty = document.getElementById('memoriesEmpty');
  empty.hidden = STATE.memories.length > 0;
  grid.hidden = STATE.memories.length === 0;
  grid.innerHTML = STATE.memories.map(m => `
    <div class="polaroid">
      <img src="${m.dataUrl}" alt="Trip memory">
      <div class="polaroid-caption">${escapeHtml(m.caption || '')}</div>
      <button class="polaroid-del" data-del-memory="${m.id}" title="Remove">✕</button>
    </div>
  `).join('');
}
document.getElementById('memoryUpload').addEventListener('change', (e) => {
  const files = Array.from(e.target.files || []);
  if (!files.length) return;
  let loaded = 0;
  files.forEach(file => {
    const reader = new FileReader();
    reader.onload = () => {
      STATE.memories.push({ id: uid('m'), dataUrl: reader.result, caption: '' });
      loaded++;
      if (loaded === files.length){
        saveState();
        renderMemories();
        showToast(`Added ${files.length} photo${files.length===1?'':'s'}! 📸`, '📸');
      }
    };
    reader.readAsDataURL(file);
  });
  e.target.value = '';
});
document.getElementById('memoriesGrid').addEventListener('click', (e) => {
  const del = e.target.closest('[data-del-memory]');
  if (del){
    STATE.memories = STATE.memories.filter(m => m.id !== del.dataset.delMemory);
    saveState(); renderMemories();
  }
});

/* ==========================================================================
   RESET
   ========================================================================== */
document.getElementById('resetAllBtn').addEventListener('click', () => {
  if (confirm('This will clear all votes, reasons, budget, the final plan, and memories for everyone. Are you sure?')){
    STATE = defaultState();
    saveState();
    renderAll();
    showToast('Everything reset — fresh start! 🧹', '🧹');
  }
});

/* ==========================================================================
   Init
   ========================================================================== */
function renderAll(){
  renderBeadRow('beadRowHero');
  renderBeadRow('beadRowVote');
  renderBeadRow('beadRowWhy');
  renderHome();
  renderVote();
  renderWhy();
  fillBudgetForm();
  renderBudget();
  fillFinalForm();
  renderFinalSummary();
  renderMemories();
}
renderAll();
setInterval(renderHome, 60000);

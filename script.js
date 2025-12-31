(function(){
  const CAPTAIN_SPORTS = new Set(["Indoor Cricket","Box Cricket","Volleyball"]);
  const FEE = { regular: 15, captain: 25 };
  // Paste your Google Apps Script Web App URL here
  // Example: const SUBMIT_ENDPOINT = "https://script.google.com/macros/s/AKfycb.../exec";
  const SUBMIT_ENDPOINT = "";

  const form = document.getElementById('registrationForm');
  const nameInput = document.getElementById('fullName');
  const roomInput = document.getElementById('roomNumber');
  const mobileInput = document.getElementById('mobileNumber');
  const nameError = document.getElementById('nameError');
  const roomError = document.getElementById('roomError');
  const mobileError = document.getElementById('mobileError');
  const sportsError = document.getElementById('sportsError');
  const submitBtn = document.getElementById('submitBtn');
  const feeList = document.getElementById('feeBreakdown');
  const totalAmountInput = document.getElementById('totalAmount');
  let lastTotal = 0;
  const statusBar = document.getElementById('formStatus');
  const sportChecks = Array.from(document.querySelectorAll('.sport-checkbox'));
  // Success overlay elements
  const overlay = document.getElementById('successOverlay');
  const successSports = document.getElementById('successSports');
  const successTotal = document.getElementById('successTotal');
  const successClose = document.getElementById('successClose');
  const successReset = document.getElementById('successReset');
  const confettiCanvas = document.getElementById('confettiCanvas');

  function formatINR(n){ return '₹' + n; }

  function sanitizeName(value){
    return value.replace(/\s+/g,' ').trim();
  }

  function validateName(){
    const v = sanitizeName(nameInput.value);
    const ok = v.length >= 3 && /^[A-Za-z ]+$/.test(v);
    nameError.textContent = ok ? '' : 'Name must be at least 3 letters (A–Z)';
    nameInput.classList.toggle('invalid', !ok);
    return ok;
  }

  function validateRoom(){
    const n = Number(roomInput.value);
    const ok = Number.isInteger(n) && n > 0;
    roomError.textContent = ok ? '' : 'Room number must be a positive integer';
    roomInput.classList.toggle('invalid', !ok);
    return ok;
  }

  function validateMobile(){
    // keep only digits as user types
    mobileInput.value = mobileInput.value.replace(/\D+/g,'').slice(0,10);
    const ok = /^\d{10}$/.test(mobileInput.value);
    mobileError.textContent = ok ? '' : 'Mobile must be exactly 10 digits';
    mobileInput.classList.toggle('invalid', !ok);
    return ok;
  }

  function selectedSports(){
    return sportChecks.filter(cb => cb.checked);
  }

  function roleSelectedFor(key){
    const role = document.querySelector(`input[name="role-${key}"]:checked`);
    return role ? role.value : null;
  }

  function toggleRolesVisibility(){
    sportChecks.forEach(cb => {
      const key = cb.id.replace('sport-',''); // e.g., indoor-cricket
      const roles = document.getElementById(`roles-${key}`);
      const item = cb.closest('.sport-item');
      if(!roles) return;
      if(cb.checked && cb.dataset.captain === 'true'){
        roles.classList.remove('hidden');
        roles.setAttribute('aria-hidden','false');
      }else{
        roles.classList.add('hidden');
        roles.setAttribute('aria-hidden','true');
        // Clear selection if hidden
        const selected = roles.querySelector('input[type=radio]:checked');
        if(selected) selected.checked = false;
      }
      if(item) item.classList.toggle('active', cb.checked);
    });
  }

  function renderFees(){
    feeList.innerHTML = '';
    let total = 0;
    selectedSports().forEach(cb => {
      const name = cb.dataset.name;
      const isCaptainSport = CAPTAIN_SPORTS.has(name);
      let label = name;
      let feeText = '';
      let counted = true;

      if(isCaptainSport){
        const key = cb.id.replace('sport-','');
        const role = roleSelectedFor(key);
        if(role === 'captain'){
          feeText = formatINR(FEE.captain) + ' • Captain';
          total += FEE.captain;
        }else if(role === 'regular'){
          feeText = formatINR(FEE.regular) + ' • Regular';
          total += FEE.regular;
        }else{
          feeText = 'Select role';
          counted = false;
        }
      }else{
        feeText = formatINR(FEE.regular);
        total += FEE.regular;
      }

      const li = document.createElement('li');
      const left = document.createElement('span');
      left.className = 'label';
      left.textContent = label;
      const right = document.createElement('span');
      right.className = counted ? 'fee' : 'pending';
      right.textContent = feeText;
      li.appendChild(left);
      li.appendChild(right);
      feeList.appendChild(li);
    });
    animateTotal(total);
  }

  function animateTotal(target){
    const start = lastTotal;
    const duration = 300;
    const startTime = performance.now();
    function step(now){
      const p = Math.min(1, (now - startTime) / duration);
      const val = Math.round(start + (target - start) * p);
      totalAmountInput.value = formatINR(val);
      if(p < 1){
        requestAnimationFrame(step);
      }else{
        lastTotal = target;
        totalAmountInput.classList.add('flash');
        setTimeout(()=> totalAmountInput.classList.remove('flash'), 300);
      }
    }
    requestAnimationFrame(step);
  }

  function validateSports(){
    const chosen = selectedSports();
    if(chosen.length === 0){
      sportsError.textContent = 'Please select at least one sport';
      return false;
    }
    // Ensure role selected for captain sports
    for(const cb of chosen){
      const name = cb.dataset.name;
      if(CAPTAIN_SPORTS.has(name)){
        const key = cb.id.replace('sport-','');
        if(!roleSelectedFor(key)){
          sportsError.textContent = 'Select role (Regular/Captain) for selected captain-eligible sports';
          return false;
        }
      }
    }
    sportsError.textContent = '';
    return true;
  }

  function updateSubmitState(){
    const valid = validateName() & validateRoom() & validateMobile();
    const sportsOk = validateSports();
    submitBtn.disabled = !(valid && sportsOk);
  }

  // Listeners
  nameInput.addEventListener('input', () => { validateName(); updateSubmitState(); });
  roomInput.addEventListener('input', () => { validateRoom(); updateSubmitState(); });
  mobileInput.addEventListener('input', () => { validateMobile(); updateSubmitState(); });

  sportChecks.forEach(cb => {
    cb.addEventListener('change', () => {
      toggleRolesVisibility();
      renderFees();
      updateSubmitState();
    });
    // initialize active state
    const item = cb.closest('.sport-item');
    if(item) item.classList.toggle('active', cb.checked);
  });
  // Role radio listeners
  ['indoor-cricket','box-cricket','volleyball'].forEach(key => {
    document.querySelectorAll(`input[name="role-${key}"]`).forEach(r => {
      r.addEventListener('change', () => { renderFees(); updateSubmitState(); });
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    // final gate
    const allOk = validateName() && validateRoom() && validateMobile() && validateSports();
    if(!allOk){
      statusBar.className = 'status error';
      statusBar.textContent = 'Please fix the highlighted fields.';
      return;
    }
    statusBar.className = 'status';
    statusBar.textContent = 'Submitting…';
    submitBtn.disabled = true;
    // Optionally, prepare payload
    const payload = {
      timestamp: new Date().toISOString(),
      fullName: sanitizeName(nameInput.value),
      roomNumber: Number(roomInput.value),
      mobileNumber: mobileInput.value,
      sports: selectedSports().map(cb => {
        const name = cb.dataset.name;
        const key = cb.id.replace('sport-','');
        const isCaptainSport = CAPTAIN_SPORTS.has(name);
        const role = isCaptainSport ? roleSelectedFor(key) : 'regular';
        const fee = (isCaptainSport && role === 'captain') ? FEE.captain : FEE.regular;
        return { name, role, fee };
      }),
      total: totalAmountInput.value
    };
    try{
      await submitToSheets(payload);
      // Build success summary
      successSports.innerHTML = '';
      payload.sports.forEach(s => {
        const li = document.createElement('li');
        const left = document.createElement('span');
        left.className = 'label';
        left.textContent = s.name + (s.role === 'captain' ? ' • Captain' : s.role === 'regular' && CAPTAIN_SPORTS.has(s.name) ? ' • Regular' : '');
        const right = document.createElement('span');
        right.className = 'fee';
        right.textContent = formatINR(s.fee);
        li.appendChild(left);
        li.appendChild(right);
        successSports.appendChild(li);
      });
      successTotal.value = payload.total;

      // Show overlay with confetti
      overlay.classList.remove('hidden');
      overlay.classList.add('open');
      overlay.setAttribute('aria-hidden','false');
      // Auto-scroll and focus overlay controls
      requestAnimationFrame(() => {
        const card = overlay.querySelector('.success-card');
        (card || overlay).scrollIntoView({ behavior: 'smooth', block: 'center' });
        if(successClose) successClose.focus();
      });
      runConfetti(confettiCanvas, 1800);

      // Clear the form after successful submission
      form.reset();
      toggleRolesVisibility();
      renderFees();
      statusBar.textContent = '';
      updateSubmitState();
    }catch(err){
      console.error('Submission error', err);
      statusBar.className = 'status error';
      statusBar.textContent = 'Could not submit. Please check your internet or try again.';
    }finally{
      submitBtn.disabled = false;
    }
  });

  async function submitToSheets(payload){
    if(!SUBMIT_ENDPOINT){
      // No endpoint configured; proceed as local success
      return { ok: true, local: true };
    }
    const res = await fetch(SUBMIT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    let data = null;
    try{ data = await res.json(); }catch(_){ /* ignore parse errors */ }
    if(!res.ok){
      throw new Error((data && data.error) || 'Submission failed');
    }
    return data || { ok: true };
  }

  // Overlay actions
  successClose.addEventListener('click', () => {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden','true');
    setTimeout(() => overlay.classList.add('hidden'), 200);
    // Auto-scroll to top of the page after closing overlay
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  if(successReset){
    successReset.addEventListener('click', () => {
      overlay.classList.remove('open');
      overlay.setAttribute('aria-hidden','true');
      setTimeout(() => overlay.classList.add('hidden'), 200);
      form.reset();
      // clear state
      toggleRolesVisibility();
      renderFees();
      statusBar.textContent = '';
      updateSubmitState();
    });
  }

  function runConfetti(canvas, durationMs){
    const ctx = canvas.getContext('2d');
    const card = canvas.parentElement;
    const rect = card.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
    const colors = ['#fcd34d','#93c5fd','#22c55e','#f472b6','#f59e0b'];
    const pieces = Array.from({length: 80}, () => ({
      x: Math.random()*canvas.width,
      y: -20 - Math.random()*80,
      w: 6 + Math.random()*6,
      h: 8 + Math.random()*8,
      vy: 60 + Math.random()*80,
      vx: -20 + Math.random()*40,
      rot: Math.random()*Math.PI*2,
      vr: -0.1 + Math.random()*0.2,
      color: colors[Math.floor(Math.random()*colors.length)]
    }));
    let start = performance.now();
    function tick(now){
      const elapsed = now - start;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      pieces.forEach(p => {
        p.x += p.vx * (1/60);
        p.y += p.vy * (1/60);
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w/2, -p.h/2, p.w, p.h);
        ctx.restore();
      });
      if(elapsed < durationMs){
        requestAnimationFrame(tick);
      }else{
        ctx.clearRect(0,0,canvas.width,canvas.height);
      }
    }
    requestAnimationFrame(tick);
  }

  // Initial render
  toggleRolesVisibility();
  renderFees();
  updateSubmitState();
})();

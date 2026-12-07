/* ==========================================================================
   Start & Stop Charging Session Module (charging.html)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const user = EVApp.initShell('charging', 'Live Charging Session');
  if (!user) return;

  const params = new URLSearchParams(window.location.search);
  const resIdParam = params.get('reservation');
  const stParam = params.get('station');
  const ptParam = params.get('point');

  const activeSection = document.getElementById('active-charging-section');
  const startCard = document.getElementById('start-charging-card');
  const vehSel = document.getElementById('chg-vehicle');
  const stSel = document.getElementById('chg-station');
  const ptSel = document.getElementById('chg-point');
  const batRange = document.getElementById('chg-start-battery');
  const batValEl = document.getElementById('chg-start-bat-val');
  const compatInfoEl = document.getElementById('chg-compat-info');
  const startBtn = document.getElementById('btn-start-charging');

  let simInterval = null;
  let linkedReservationId = null;

  const vehicles = EVApp.getUserVehicles();
  const activeVeh = EVApp.getSelectedVehicle();

  // Check if launched from a reservation
  if (resIdParam) {
    const reservations = EVApp.getStorage(EVApp.KEYS.RESERVATIONS, []);
    const res = reservations.find((r) => r.id === resIdParam && r.userId === user.id);
    if (res) linkedReservationId = res.id;
  }

  function populateVehicles() {
    if (!vehicles.length) {
      vehSel.innerHTML = `<option value="">No EV registered</option>`;
      return;
    }
    let preVehId = activeVeh ? activeVeh.id : vehicles[0].id;
    if (linkedReservationId) {
      const res = EVApp.getStorage(EVApp.KEYS.RESERVATIONS, []).find((r) => r.id === linkedReservationId);
      if (res) preVehId = res.vehicleId;
    }
    vehSel.innerHTML = vehicles
      .map(
        (v) =>
          `<option value="${v.id}" ${v.id === preVehId ? 'selected' : ''}>${EVApp.escapeHtml(v.brand)} ${EVApp.escapeHtml(v.model)} (${EVApp.escapeHtml(v.connectorType)} • ${v.batteryCapacity} kWh)</option>`
      )
      .join('');
  }

  function populateStationsAndPoints() {
    const stations = EVApp.getStorage(EVApp.KEYS.STATIONS, []);
    const veh = vehicles.find((v) => v.id === vehSel.value);

    if (!veh) {
      stSel.innerHTML = `<option value="">Add a vehicle first</option>`;
      ptSel.innerHTML = `<option value="">Unavailable</option>`;
      startBtn.disabled = true;
      compatInfoEl.innerHTML = `<div class="alert alert-warning">${EVApp.icon('alertTriangle', 18)}<div>Please <a href="vehicles.html" class="link-primary">add an EV</a> first.</div></div>`;
      return;
    }

    EVApp.setSelectedVehicle(veh.id);
    const compatStations = stations.filter((s) => EVApp.isStationCompatible(s, veh));

    if (!compatStations.length) {
      stSel.innerHTML = `<option value="">No stations support ${EVApp.escapeHtml(veh.connectorType)}</option>`;
      ptSel.innerHTML = `<option value="">No compatible bays</option>`;
      startBtn.disabled = true;
      compatInfoEl.innerHTML = `<div class="alert alert-danger">${EVApp.icon('xCircle', 18)}<div>No hubs currently support <strong>${EVApp.escapeHtml(veh.connectorType)}</strong>.</div></div>`;
      return;
    }

    stSel.innerHTML = compatStations
      .map((s) => `<option value="${s.id}">${EVApp.escapeHtml(s.name)} (${EVApp.escapeHtml(s.city)})</option>`)
      .join('');

    if (linkedReservationId) {
      const res = EVApp.getStorage(EVApp.KEYS.RESERVATIONS, []).find((r) => r.id === linkedReservationId);
      if (res && compatStations.some((s) => s.id === res.stationId)) stSel.value = res.stationId;
    } else if (stParam && compatStations.some((s) => s.id === stParam)) {
      stSel.value = stParam;
    }

    refreshPoints();
  }

  function refreshPoints() {
    const stations = EVApp.getStorage(EVApp.KEYS.STATIONS, []);
    const veh = vehicles.find((v) => v.id === vehSel.value);
    const st = stations.find((s) => s.id === stSel.value);
    if (!st || !veh) return;

    const compatAvailPoints = st.points.filter(
      (p) => EVApp.isPointCompatible(p, veh) && p.status === 'Available'
    );

    if (!compatAvailPoints.length) {
      ptSel.innerHTML = `<option value="">No Available ${EVApp.escapeHtml(veh.connectorType)} Bays Right Now</option>`;
      startBtn.disabled = true;
      compatInfoEl.innerHTML = `<div class="alert alert-warning">${EVApp.icon('alertTriangle', 18)}<div>All compatible <strong>${EVApp.escapeHtml(veh.connectorType)}</strong> points at this station are currently occupied or under maintenance. Try another station or check <a href="availability.html" class="link-primary">Station Availability</a>.</div></div>`;
      return;
    }

    ptSel.innerHTML = compatAvailPoints
      .map(
        (p) =>
          `<option value="${p.pointId}">${EVApp.escapeHtml(p.label)} • ${EVApp.escapeHtml(p.connectorType)} • ${p.powerKw} kW (${EVApp.formatINR(p.pricePerKwh)}/kWh)</option>`
      )
      .join('');

    if (linkedReservationId) {
      const res = EVApp.getStorage(EVApp.KEYS.RESERVATIONS, []).find((r) => r.id === linkedReservationId);
      if (res && compatAvailPoints.some((p) => p.pointId === res.pointId)) ptSel.value = res.pointId;
    } else if (ptParam && compatAvailPoints.some((p) => p.pointId === ptParam)) {
      ptSel.value = ptParam;
    }

    startBtn.disabled = false;
    compatInfoEl.innerHTML = `<div class="alert alert-success">${EVApp.icon('checkCircle', 18)}<div>Ready to charge <strong>${EVApp.escapeHtml(veh.brand)} ${EVApp.escapeHtml(veh.model)}</strong> via <strong>${EVApp.escapeHtml(veh.connectorType)}</strong>.</div></div>`;
  }

  function renderActiveCharging() {
    const active = EVApp.getStorage(EVApp.KEYS.ACTIVE_SESSION, null);
    if (!active || active.userId !== user.id) {
      if (simInterval) {
        clearInterval(simInterval);
        simInterval = null;
      }
      activeSection.innerHTML = '';
      startCard.classList.remove('hidden');
      return;
    }

    startCard.classList.add('hidden');

    const updateUI = () => {
      const curr = EVApp.getStorage(EVApp.KEYS.ACTIVE_SESSION, null);
      if (!curr) return;

      const now = Date.now();
      const elapsedSec = Math.max(1, Math.floor((now - curr.startTimeMs) / 1000));
      // Simulated accelerated charging rate so user sees smooth progress per second (1s = 0.04 to 0.15 kWh depending on charger kW)
      const simRateKwhPerSec = Math.max(0.03, (curr.powerKw / 60) * 0.09);
      const maxDeliverable = Math.max(0.5, curr.batteryCapacity * (1 - curr.startBatteryPct / 100));
      const delivered = Math.min(maxDeliverable, elapsedSec * simRateKwhPerSec);
      const pctGain = (delivered / curr.batteryCapacity) * 100;
      const batteryPct = Math.min(100, curr.startBatteryPct + pctGain);
      const estCost = delivered * curr.pricePerKwh;

      curr.elapsedSeconds = elapsedSec;
      curr.energyDeliveredKwh = Number(delivered.toFixed(3));
      curr.currentBatteryPct = Number(batteryPct.toFixed(1));
      curr.estimatedCost = Number(estCost.toFixed(2));
      EVApp.setStorage(EVApp.KEYS.ACTIVE_SESSION, curr);

      const pctEl = document.getElementById('live-bat-pct');
      const ringEl = document.getElementById('live-bat-ring');
      const durEl = document.getElementById('live-duration');
      const kwhEl = document.getElementById('live-kwh');
      const costEl = document.getElementById('live-cost');
      const barEl = document.getElementById('live-bar-fill');

      if (pctEl) pctEl.textContent = `${Math.round(batteryPct)}%`;
      if (ringEl) ringEl.style.setProperty('--pct', batteryPct.toFixed(1));
      if (durEl) durEl.textContent = EVApp.formatSecondsClock(elapsedSec);
      if (kwhEl) kwhEl.textContent = `${delivered.toFixed(2)} kWh`;
      if (costEl) costEl.textContent = EVApp.formatINR(estCost);
      if (barEl) barEl.style.width = `${batteryPct.toFixed(1)}%`;
    };

    activeSection.innerHTML = `
      <div class="charging-hero-card">
        <div class="battery-ring-wrap">
          <div class="battery-ring pulse-green" id="live-bat-ring" style="--pct:${active.currentBatteryPct};">
            <div class="battery-ring-inner">
              <span class="battery-ring-pct" id="live-bat-pct">${Math.round(active.currentBatteryPct)}%</span>
              <span style="font-size:0.75rem;color:#4ADE80;font-weight:600;">⚡ CHARGING</span>
            </div>
          </div>
        </div>

        <div>
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
            <div>
              <span class="badge badge-available badge-dot" style="margin-bottom:8px;">Active Session • ${EVApp.escapeHtml(active.id)}</span>
              <h3 style="color:#FFFFFF;font-size:1.35rem;">${EVApp.escapeHtml(active.vehicleName)} (${EVApp.escapeHtml(active.vehicleReg)})</h3>
              <p style="color:#94A3B8;font-size:0.88rem;">${EVApp.escapeHtml(active.stationName)} • ${EVApp.escapeHtml(active.pointLabel)} (${EVApp.escapeHtml(active.connectorType)} • ${active.powerKw} kW)</p>
            </div>
          </div>

          <div class="charging-metrics-grid">
            <div class="charging-metric-box">
              <span>Charging Duration</span>
              <strong class="tabular-nums" id="live-duration">${EVApp.formatSecondsClock(active.elapsedSeconds)}</strong>
            </div>
            <div class="charging-metric-box">
              <span>Energy Delivered</span>
              <strong class="tabular-nums" id="live-kwh">${active.energyDeliveredKwh.toFixed(2)} kWh</strong>
            </div>
            <div class="charging-metric-box">
              <span>Estimated Cost</span>
              <strong class="tabular-nums" id="live-cost" style="color:#4ADE80;">${EVApp.formatINR(active.estimatedCost)}</strong>
            </div>
          </div>

          <div style="margin-bottom:18px;">
            <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:#CBD5E1;margin-bottom:6px;">
              <span>Start: ${active.startBatteryPct}%</span>
              <span>Simulated Live Progress</span>
              <span>Target: 100%</span>
            </div>
            <div class="progress-track" style="background:rgba(255,255,255,0.12);">
              <div class="progress-fill" id="live-bar-fill" style="width:${active.currentBatteryPct}%;"></div>
            </div>
          </div>

          <button type="button" class="btn btn-danger btn-lg" id="btn-stop-charging">
            ■ Stop Charging Session
          </button>
        </div>
      </div>
    `;

    document.getElementById('btn-stop-charging').addEventListener('click', stopChargingSession);
    updateUI();
    if (simInterval) clearInterval(simInterval);
    simInterval = setInterval(updateUI, 1000);
  }

  function stopChargingSession() {
    const active = EVApp.getStorage(EVApp.KEYS.ACTIVE_SESSION, null);
    if (!active) return;

    if (simInterval) {
      clearInterval(simInterval);
      simInterval = null;
    }

    const durationMins = Math.max(1, Math.round(active.elapsedSeconds / 60));
    const energyKwh = Number(Math.max(0.25, active.energyDeliveredKwh).toFixed(2));
    const totalCost = Number((energyKwh * active.pricePerKwh).toFixed(2));

    const completedSession = {
      id: active.id,
      userId: user.id,
      vehicleId: active.vehicleId,
      vehicleName: active.vehicleName,
      vehicleReg: active.vehicleReg,
      stationId: active.stationId,
      stationName: active.stationName,
      pointId: active.pointId,
      connectorType: active.connectorType,
      date: EVApp.todayISO(),
      startTime: new Date(active.startTimeMs).toTimeString().slice(0, 5),
      durationMinutes: durationMins,
      energyKwh,
      pricePerKwh: active.pricePerKwh,
      totalCost,
      startBatteryPct: active.startBatteryPct,
      endBatteryPct: Math.round(active.currentBatteryPct),
      status: 'Completed',
      paymentStatus: 'Pending'
    };

    const sessions = EVApp.getStorage(EVApp.KEYS.SESSIONS, []);
    sessions.unshift(completedSession);
    EVApp.setStorage(EVApp.KEYS.SESSIONS, sessions);

    // Release charging point back to Available
    const stations = EVApp.getStorage(EVApp.KEYS.STATIONS, []);
    const st = stations.find((s) => s.id === active.stationId);
    if (st) {
      const pt = st.points.find((p) => p.pointId === active.pointId);
      if (pt) pt.status = 'Available';
      EVApp.setStorage(EVApp.KEYS.STATIONS, stations);
    }

    // Complete linked reservation if any
    if (active.reservationId) {
      EVApp.updateArrayItem(EVApp.KEYS.RESERVATIONS, active.reservationId, { status: 'Completed' });
    }

    EVApp.setStorage(EVApp.KEYS.ACTIVE_SESSION, null);

    EVApp.addNotification(
      'Charging Completion',
      `Charging Stopped & Summary Ready (${completedSession.id})`,
      `${completedSession.vehicleName} received ${completedSession.energyKwh} kWh (${EVApp.formatINR(completedSession.totalCost)}) at ${completedSession.stationName}.`
    );

    EVApp.toast('Charging Stopped', 'Session saved. Proceed to payment to settle the bill.', 'success');

    EVApp.openModal({
      title: 'Charging Session Summary',
      bodyHtml: `
        <div class="alert alert-success" style="margin-bottom:16px;">
          ${EVApp.icon('checkCircle', 20)}
          <div>Charging stopped safely. Your energy consumption record has been saved.</div>
        </div>
        <div class="receipt-box">
          <div class="receipt-row"><span>Session ID</span><strong>${completedSession.id}</strong></div>
          <div class="receipt-row"><span>Vehicle</span><strong>${EVApp.escapeHtml(completedSession.vehicleName)}</strong></div>
          <div class="receipt-row"><span>Station</span><strong>${EVApp.escapeHtml(completedSession.stationName)}</strong></div>
          <div class="receipt-row"><span>Battery Progress</span><strong>${completedSession.startBatteryPct}% → ${completedSession.endBatteryPct}%</strong></div>
          <div class="receipt-row"><span>Energy Delivered</span><strong>${completedSession.energyKwh} kWh</strong></div>
          <div class="receipt-row"><span>Tariff</span><strong>${EVApp.formatINR(completedSession.pricePerKwh)}/kWh</strong></div>
          <div class="receipt-row"><span>Total Amount Due</span><strong style="color:var(--primary);">${EVApp.formatINR(completedSession.totalCost)}</strong></div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-outline" onclick="EVApp.closeModal()">Pay Later</button>
        <a href="payments.html?session=${completedSession.id}" class="btn btn-primary">Pay Now (${EVApp.formatINR(completedSession.totalCost)})</a>
      `
    });

    renderActiveCharging();
    populateStationsAndPoints();
  }

  document.getElementById('start-charging-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const stations = EVApp.getStorage(EVApp.KEYS.STATIONS, []);
    const veh = vehicles.find((v) => v.id === vehSel.value);
    const st = stations.find((s) => s.id === stSel.value);
    const pt = st ? st.points.find((p) => p.pointId === ptSel.value) : null;
    const startBat = Number(batRange.value);

    if (!veh || !st || !pt) {
      EVApp.toast('Selection Required', 'Select a valid vehicle, station, and available charging point.', 'error');
      return;
    }
    if (!EVApp.isPointCompatible(pt, veh)) {
      EVApp.toast('Incompatible Charger', `${veh.connectorType} connector required.`, 'error');
      return;
    }
    if (pt.status !== 'Available') {
      EVApp.toast('Point Unavailable', 'This charging bay is no longer available.', 'warning');
      return;
    }

    // Mark point occupied
    pt.status = 'Occupied';
    EVApp.setStorage(EVApp.KEYS.STATIONS, stations);

    if (linkedReservationId) {
      EVApp.updateArrayItem(EVApp.KEYS.RESERVATIONS, linkedReservationId, { status: 'Active' });
    }

    const sessionObj = {
      id: EVApp.generateId('CHG'),
      userId: user.id,
      vehicleId: veh.id,
      vehicleName: `${veh.brand} ${veh.model}`,
      vehicleReg: veh.regNumber,
      batteryCapacity: veh.batteryCapacity,
      connectorType: veh.connectorType,
      stationId: st.id,
      stationName: st.name,
      pointId: pt.pointId,
      pointLabel: pt.label,
      powerKw: pt.powerKw,
      pricePerKwh: pt.pricePerKwh,
      startTimeMs: Date.now(),
      startBatteryPct: startBat,
      currentBatteryPct: startBat,
      energyDeliveredKwh: 0,
      estimatedCost: 0,
      elapsedSeconds: 0,
      reservationId: linkedReservationId
    };

    EVApp.setStorage(EVApp.KEYS.ACTIVE_SESSION, sessionObj);
    EVApp.addNotification(
      'Charging Session Started',
      `Charging Started (${sessionObj.id})`,
      `${sessionObj.vehicleName} connected to ${sessionObj.pointLabel} at ${sessionObj.stationName}.`
    );
    EVApp.toast('Charging Started', 'Live energy telemetry simulation is active.', 'success');
    renderActiveCharging();
  });

  batRange.addEventListener('input', () => {
    batValEl.textContent = `${batRange.value}%`;
  });
  vehSel.addEventListener('change', populateStationsAndPoints);
  stSel.addEventListener('change', refreshPoints);

  populateVehicles();
  populateStationsAndPoints();
  renderActiveCharging();
});

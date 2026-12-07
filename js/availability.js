/* ==========================================================================
   Real-Time Station Availability Module (availability.html)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const user = EVApp.initShell('availability', 'Real-Time Station Availability');
  if (!user) return;

  const params = new URLSearchParams(window.location.search);
  const preStation = params.get('station') || 'All';

  const stSelect = document.getElementById('av-station');
  const connSelect = document.getElementById('av-connector');
  const statusSelect = document.getElementById('av-status');
  const compatCheck = document.getElementById('av-compat-only');
  const kpiEl = document.getElementById('avail-kpis');
  const sectionsEl = document.getElementById('availability-sections');
  const syncEl = document.getElementById('avail-last-sync');
  const toggleSimBtn = document.getElementById('avail-toggle-sim');
  const simNowBtn = document.getElementById('avail-simulate-now');

  const stationsSeed = EVApp.getStorage(EVApp.KEYS.STATIONS, []);
  stationsSeed.forEach((s) => {
    stSelect.insertAdjacentHTML('beforeend', `<option value="${s.id}">${EVApp.escapeHtml(s.name)}</option>`);
  });
  EVApp.CONNECTOR_TYPES.forEach((c) => {
    connSelect.insertAdjacentHTML('beforeend', `<option value="${c}">${c}</option>`);
  });
  if (preStation !== 'All') stSelect.value = preStation;

  EVApp.renderVehicleContextBar('avail-vehicle-bar', () => renderAvailability());

  let autoSimEnabled = true;
  let simTimer = null;

  function renderAvailability() {
    const stations = EVApp.getStorage(EVApp.KEYS.STATIONS, []);
    const activeVeh = EVApp.getSelectedVehicle();
    const fStation = stSelect.value;
    const fConn = connSelect.value;
    const fStatus = statusSelect.value;
    const onlyCompat = compatCheck.checked;

    let total = 0, available = 0, occupied = 0, maintenance = 0;
    stations.forEach((st) => {
      st.points.forEach((p) => {
        total++;
        if (p.status === 'Available') available++;
        else if (p.status === 'Occupied') occupied++;
        else maintenance++;
      });
    });

    kpiEl.innerHTML = `
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Total Charging Points</span><span class="kpi-icon navy">${EVApp.icon('plug', 19)}</span></div>
        <div class="kpi-value">${total}</div>
        <div class="kpi-sub">Across ${stations.length} stations</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Available Points</span><span class="kpi-icon green">${EVApp.icon('checkCircle', 19)}</span></div>
        <div class="kpi-value" style="color:var(--status-available);">${available}</div>
        <div class="kpi-sub">Ready for immediate plug-in</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Occupied Points</span><span class="kpi-icon red">${EVApp.icon('zap', 19)}</span></div>
        <div class="kpi-value" style="color:var(--status-occupied);">${occupied}</div>
        <div class="kpi-sub">Currently charging EVs</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Under Maintenance</span><span class="kpi-icon amber">${EVApp.icon('alertTriangle', 19)}</span></div>
        <div class="kpi-value" style="color:var(--status-maintenance);">${maintenance}</div>
        <div class="kpi-sub">Scheduled service bays</div>
      </div>
    `;

    const filteredStations = stations.filter((st) => fStation === 'All' || st.id === fStation);
    let html = '';

    filteredStations.forEach((st) => {
      const pts = st.points.filter((p) => {
        const mConn = fConn === 'All' || p.connectorType === fConn;
        const mStat = fStatus === 'All' || p.status === fStatus;
        const mComp = !onlyCompat || !activeVeh || EVApp.isPointCompatible(p, activeVeh);
        return mConn && mStat && mComp;
      });

      if (!pts.length) return;

      const stAvail = pts.filter((p) => p.status === 'Available').length;
      html += `
        <section class="card">
          <div class="card-header" style="flex-wrap:wrap;">
            <div>
              <h3 class="card-title">${EVApp.escapeHtml(st.name)}</h3>
              <div class="text-xs text-muted">${EVApp.escapeHtml(st.address)} • ${st.distanceKm} km</div>
            </div>
            <span class="badge ${stAvail > 0 ? 'badge-available' : 'badge-occupied'}">${stAvail} / ${pts.length} Shown Available</span>
          </div>
          <div class="card-body">
            <div class="points-grid">
              ${pts
                .map((p) => {
                  const statusCls =
                    p.status === 'Available' ? 'available' : p.status === 'Occupied' ? 'occupied' : 'maintenance';
                  const compat = EVApp.isPointCompatible(p, activeVeh);
                  return `
                  <div class="point-tile status-${statusCls}">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <strong style="font-size:0.98rem;color:var(--secondary);">${EVApp.escapeHtml(p.label)}</strong>
                      <span class="badge badge-${statusCls} badge-dot">${p.status}</span>
                    </div>
                    <div class="text-xs text-muted">${EVApp.escapeHtml(p.pointId)}</div>
                    <div style="display:flex;flex-direction:column;gap:4px;font-size:0.82rem;">
                      <div>Connector: <strong>${EVApp.escapeHtml(p.connectorType)}</strong> (${p.chargerType})</div>
                      <div>Speed: <strong>${EVApp.escapeHtml(p.speedCategory)}</strong> (${p.powerKw} kW)</div>
                      <div>Tariff: <strong>${EVApp.formatINR(p.pricePerKwh)}/kWh</strong></div>
                    </div>
                    ${
                      activeVeh
                        ? `<div style="font-size:0.75rem;font-weight:600;color:${compat ? '#16A34A' : '#DC2626'};">
                            ${compat ? `✓ Matches ${EVApp.escapeHtml(activeVeh.connectorType)}` : `✕ Needs ${EVApp.escapeHtml(activeVeh.connectorType)}`}
                          </div>`
                        : ''
                    }
                    <div style="display:flex;gap:6px;margin-top:auto;padding-top:4px;">
                      ${
                        p.status === 'Available' && compat
                          ? `<a href="reservations.html?station=${st.id}&point=${p.pointId}" class="btn btn-soft btn-sm" style="flex:1;">Reserve</a>
                             <a href="charging.html?station=${st.id}&point=${p.pointId}" class="btn btn-primary btn-sm" style="flex:1;">Charge</a>`
                          : !compat
                          ? `<button type="button" class="btn btn-outline btn-sm btn-block" disabled>Incompatible EV</button>`
                          : `<a href="reservations.html?station=${st.id}&point=${p.pointId}" class="btn btn-outline btn-sm btn-block">Book Future Slot</a>`
                      }
                    </div>
                  </div>`;
                })
                .join('')}
            </div>
          </div>
        </section>
      `;
    });

    if (!html) {
      html = `
        <div class="card empty-state">
          <div class="empty-state-icon">${EVApp.icon('activity', 28)}</div>
          <h3>No charging points match your filters</h3>
          <p>Adjust your station, connector, or status filters to view charging bays.</p>
        </div>
      `;
    }

    sectionsEl.innerHTML = html;
    syncEl.textContent = `Last simulated update: ${new Date().toLocaleTimeString('en-IN')}`;
  }

  function simulateLiveChanges(showToast = false) {
    const stations = EVApp.getStorage(EVApp.KEYS.STATIONS, []);
    const activeSession = EVApp.getStorage(EVApp.KEYS.ACTIVE_SESSION, null);
    const statuses = ['Available', 'Available', 'Occupied', 'Under Maintenance'];

    // Pick 1 random station & 1 point not locked by user's active session
    const stIdx = Math.floor(Math.random() * stations.length);
    const st = stations[stIdx];
    if (st && st.points.length) {
      const ptIdx = Math.floor(Math.random() * st.points.length);
      const pt = st.points[ptIdx];
      if (!activeSession || activeSession.pointId !== pt.pointId) {
        const nextStatus = statuses[Math.floor(Math.random() * statuses.length)];
        if (pt.status !== nextStatus) {
          pt.status = nextStatus;
          pt.lastUpdated = new Date().toISOString();
          EVApp.setStorage(EVApp.KEYS.STATIONS, stations);
          if (showToast) {
            EVApp.toast(
              'Simulated Status Change',
              `${st.name} — ${pt.label} is now ${nextStatus}.`,
              nextStatus === 'Available' ? 'success' : nextStatus === 'Occupied' ? 'info' : 'warning'
            );
          }
        }
      }
    }
    renderAvailability();
  }

  function startAutoSim() {
    if (simTimer) clearInterval(simTimer);
    simTimer = setInterval(() => {
      if (autoSimEnabled) simulateLiveChanges(false);
    }, 10000);
  }

  toggleSimBtn.addEventListener('click', () => {
    autoSimEnabled = !autoSimEnabled;
    toggleSimBtn.textContent = autoSimEnabled ? 'Pause Auto-Sim' : 'Resume Auto-Sim';
    EVApp.toast('Auto-Simulation', autoSimEnabled ? 'Periodic updates resumed.' : 'Periodic updates paused.', 'info');
  });

  simNowBtn.addEventListener('click', () => simulateLiveChanges(true));

  [stSelect, connSelect, statusSelect, compatCheck].forEach((el) => {
    el.addEventListener('change', renderAvailability);
  });

  renderAvailability();
  startAutoSim();
});

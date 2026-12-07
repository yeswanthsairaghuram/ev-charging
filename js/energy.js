/* ==========================================================================
   Monitor Energy Consumption Module (energy.html)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const user = EVApp.initShell('energy', 'Energy Consumption & Analytics');
  if (!user) return;

  const activeVehCheck = document.getElementById('en-filter-active-veh');
  const fromWrap = document.getElementById('en-custom-from-wrap');
  const toWrap = document.getElementById('en-custom-to-wrap');
  const fromEl = document.getElementById('en-from');
  const toEl = document.getElementById('en-to');
  const kpiEl = document.getElementById('energy-kpis');
  const tableEl = document.getElementById('energy-history-table');
  const pagEl = document.getElementById('energy-pagination');
  const countEl = document.getElementById('en-table-count');

  let currentPeriod = 'all';
  let currentPage = 1;
  const PAGE_SIZE = 5;
  const chartInstances = {};

  fromEl.value = EVApp.offsetDateISO(-30);
  toEl.value = EVApp.todayISO();

  EVApp.renderVehicleContextBar('energy-vehicle-bar', () => {
    currentPage = 1;
    renderEnergyPage();
  });

  function getFilteredSessions() {
    const all = EVApp.getStorage(EVApp.KEYS.SESSIONS, []).filter((s) => s.userId === user.id);
    const activeVeh = EVApp.getSelectedVehicle();
    const today = EVApp.todayISO();
    const weekAgo = EVApp.offsetDateISO(-7);
    const monthAgo = EVApp.offsetDateISO(-30);

    return all.filter((s) => {
      if (activeVehCheck.checked && activeVeh && s.vehicleId !== activeVeh.id) return false;
      if (currentPeriod === 'daily') return s.date === today;
      if (currentPeriod === 'weekly') return s.date >= weekAgo;
      if (currentPeriod === 'monthly') return s.date >= monthAgo;
      if (currentPeriod === 'custom') {
        if (fromEl.value && s.date < fromEl.value) return false;
        if (toEl.value && s.date > toEl.value) return false;
      }
      return true;
    });
  }

  function renderChartOrFallback(id, config) {
    const canvas = document.getElementById(id);
    if (!canvas) return;
    if (chartInstances[id]) {
      chartInstances[id].destroy();
    }
    if (window.Chart) {
      chartInstances[id] = new Chart(canvas, config);
    } else {
      const ctx = canvas.getContext('2d');
      const w = (canvas.width = canvas.parentElement.clientWidth || 420);
      const h = (canvas.height = 240);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#64748B';
      ctx.font = '13px sans-serif';
      ctx.fillText('Chart.js CDN unavailable offline — data summarized in table below.', 18, h / 2);
    }
  }

  function renderCharts(sessions) {
    // 1. Daily Energy
    const dailyMap = {};
    [...sessions].reverse().forEach((s) => {
      const key = EVApp.formatDateDisplay(s.date);
      dailyMap[key] = (dailyMap[key] || 0) + Number(s.energyKwh);
    });
    const dLabels = Object.keys(dailyMap);
    const dVals = Object.values(dailyMap).map((v) => Number(v.toFixed(2)));

    renderChartOrFallback('chart-daily-energy', {
      type: 'bar',
      data: {
        labels: dLabels.length ? dLabels : ['No Data'],
        datasets: [{ label: 'kWh', data: dVals.length ? dVals : [0], backgroundColor: '#16A34A', borderRadius: 6 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
    });

    // 2. Monthly Energy
    const monthMap = {};
    sessions.forEach((s) => {
      const d = new Date(s.date);
      const label = isNaN(d.getTime()) ? s.date : d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
      monthMap[label] = (monthMap[label] || 0) + Number(s.energyKwh);
    });
    renderChartOrFallback('chart-monthly-energy', {
      type: 'bar',
      data: {
        labels: Object.keys(monthMap).length ? Object.keys(monthMap) : ['No Data'],
        datasets: [{ label: 'Monthly kWh', data: Object.values(monthMap).length ? Object.values(monthMap) : [0], backgroundColor: '#0F172A', borderRadius: 6 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
    });

    // 3. Cost Analysis by Vehicle
    const vehCostMap = {};
    sessions.forEach((s) => {
      vehCostMap[s.vehicleName] = (vehCostMap[s.vehicleName] || 0) + Number(s.totalCost);
    });
    renderChartOrFallback('chart-cost-analysis', {
      type: 'doughnut',
      data: {
        labels: Object.keys(vehCostMap).length ? Object.keys(vehCostMap) : ['No Data'],
        datasets: [
          {
            data: Object.values(vehCostMap).length ? Object.values(vehCostMap) : [1],
            backgroundColor: ['#16A34A', '#0F172A', '#0284C7', '#EA580C', '#7C3AED', '#22C55E']
          }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false }
    });

    // 4. Session History Cost Trend
    const ordered = [...sessions].reverse();
    renderChartOrFallback('chart-session-history', {
      type: 'line',
      data: {
        labels: ordered.length ? ordered.map((s) => s.id) : ['None'],
        datasets: [
          {
            label: 'Session Cost (₹)',
            data: ordered.length ? ordered.map((s) => Number(s.totalCost)) : [0],
            borderColor: '#16A34A',
            backgroundColor: 'rgba(22, 163, 74, 0.12)',
            fill: true,
            tension: 0.35
          }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false }
    });
  }

  function renderEnergyPage() {
    const sessions = getFilteredSessions();
    const totalKwh = sessions.reduce((a, b) => a + Number(b.energyKwh), 0);
    const totalMins = sessions.reduce((a, b) => a + Number(b.durationMinutes), 0);
    const totalSpent = sessions.reduce((a, b) => a + Number(b.totalCost), 0);

    kpiEl.innerHTML = `
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Total Energy Consumed</span><span class="kpi-icon green">${EVApp.icon('batteryCharging', 19)}</span></div>
        <div class="kpi-value">${totalKwh.toFixed(2)} kWh</div>
        <div class="kpi-sub">Filtered period total</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Charging Sessions</span><span class="kpi-icon blue">${EVApp.icon('zap', 19)}</span></div>
        <div class="kpi-value">${sessions.length}</div>
        <div class="kpi-sub">Completed cycles</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Total Duration</span><span class="kpi-icon amber">${EVApp.icon('clock', 19)}</span></div>
        <div class="kpi-value">${EVApp.formatDurationMins(totalMins)}</div>
        <div class="kpi-sub">Cumulative plug-in time</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Total Amount Spent</span><span class="kpi-icon navy">${EVApp.icon('creditCard', 19)}</span></div>
        <div class="kpi-value">${EVApp.formatINR(totalSpent)}</div>
        <div class="kpi-sub">Avg ${sessions.length ? EVApp.formatINR(totalSpent / sessions.length) : '₹0.00'}/session</div>
      </div>
    `;

    renderCharts(sessions);

    countEl.textContent = `${sessions.length} session(s)`;
    if (!sessions.length) {
      tableEl.innerHTML = `<div class="empty-state"><p>No charging sessions found for the selected filter.</p></div>`;
      pagEl.innerHTML = '';
      return;
    }

    const totalPages = Math.ceil(sessions.length / PAGE_SIZE);
    if (currentPage > totalPages) currentPage = totalPages;
    const start = (currentPage - 1) * PAGE_SIZE;
    const pageRows = sessions.slice(start, start + PAGE_SIZE);

    tableEl.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Session ID</th>
              <th>Vehicle Name</th>
              <th>Station Name</th>
              <th>Date</th>
              <th>Duration</th>
              <th>Energy Consumed</th>
              <th>Total Cost</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${pageRows
              .map(
                (s) => `
              <tr>
                <td><strong>${EVApp.escapeHtml(s.id)}</strong></td>
                <td>${EVApp.escapeHtml(s.vehicleName)}<div class="text-xs text-muted">${EVApp.escapeHtml(s.connectorType)}</div></td>
                <td>${EVApp.escapeHtml(s.stationName)}</td>
                <td>${EVApp.formatDateDisplay(s.date)}</td>
                <td>${EVApp.formatDurationMins(s.durationMinutes)}</td>
                <td class="tabular-nums"><strong>${Number(s.energyKwh).toFixed(2)} kWh</strong></td>
                <td class="tabular-nums"><strong>${EVApp.formatINR(s.totalCost)}</strong></td>
                <td><span class="badge badge-available">${EVApp.escapeHtml(s.status)}</span></td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;

    pagEl.innerHTML = `
      <div class="pagination">
        <span class="text-xs text-muted">Showing ${start + 1}–${Math.min(start + PAGE_SIZE, sessions.length)} of ${sessions.length}</span>
        <div class="pagination-controls">
          <button type="button" class="page-btn" ${currentPage === 1 ? 'disabled' : ''} id="pg-prev">Prev</button>
          ${Array.from({ length: totalPages }, (_, i) => i + 1)
            .map((p) => `<button type="button" class="page-btn ${p === currentPage ? 'active' : ''}" data-page="${p}">${p}</button>`)
            .join('')}
          <button type="button" class="page-btn" ${currentPage === totalPages ? 'disabled' : ''} id="pg-next">Next</button>
        </div>
      </div>
    `;

    pagEl.querySelectorAll('[data-page]').forEach((b) =>
      b.addEventListener('click', () => {
        currentPage = Number(b.dataset.page);
        renderEnergyPage();
      })
    );
    const prevBtn = document.getElementById('pg-prev');
    const nextBtn = document.getElementById('pg-next');
    if (prevBtn) prevBtn.addEventListener('click', () => { currentPage--; renderEnergyPage(); });
    if (nextBtn) nextBtn.addEventListener('click', () => { currentPage++; renderEnergyPage(); });
  }

  document.querySelectorAll('#en-period-tabs .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#en-period-tabs .tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentPeriod = btn.dataset.period;
      const isCustom = currentPeriod === 'custom';
      fromWrap.classList.toggle('hidden', !isCustom);
      toWrap.classList.toggle('hidden', !isCustom);
      currentPage = 1;
      renderEnergyPage();
    });
  });

  [activeVehCheck, fromEl, toEl].forEach((el) =>
    el.addEventListener('change', () => {
      currentPage = 1;
      renderEnergyPage();
    })
  );

  renderEnergyPage();
});

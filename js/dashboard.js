/* ==========================================================================
   Main Dashboard Module (dashboard.html)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const user = EVApp.initShell('dashboard', 'Dashboard Overview');
  if (!user) return;

  const vehicles = EVApp.getUserVehicles();
  const defaultVehicle = EVApp.getDefaultVehicle();
  const selectedVehicle = EVApp.getSelectedVehicle();
  const stations = EVApp.getStorage(EVApp.KEYS.STATIONS, []);
  const sessions = EVApp.getStorage(EVApp.KEYS.SESSIONS, []).filter((s) => s.userId === user.id);
  const reservations = EVApp.getStorage(EVApp.KEYS.RESERVATIONS, []).filter((r) => r.userId === user.id);
  const upcomingReservations = reservations.filter((r) => r.status === 'Upcoming');
  const activeSession = EVApp.getStorage(EVApp.KEYS.ACTIVE_SESSION, null);

  const totalEnergy = sessions.reduce((sum, s) => sum + (Number(s.energyKwh) || 0), 0);
  const totalSpent = sessions.reduce((sum, s) => sum + (Number(s.totalCost) || 0), 0);

  // 1. Render 5 KPI Summary Cards
  const kpiEl = document.getElementById('dashboard-kpis');
  kpiEl.innerHTML = `
    <div class="kpi-card">
      <div class="kpi-top">
        <span class="kpi-label">Charging Sessions</span>
        <span class="kpi-icon green">${EVApp.icon('zap', 19)}</span>
      </div>
      <div class="kpi-value">${sessions.length}</div>
      <div class="kpi-sub">Completed sessions</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-top">
        <span class="kpi-label">Energy Consumed</span>
        <span class="kpi-icon blue">${EVApp.icon('batteryCharging', 19)}</span>
      </div>
      <div class="kpi-value">${totalEnergy.toFixed(1)} kWh</div>
      <div class="kpi-sub">Across all vehicles</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-top">
        <span class="kpi-label">Total Amount Spent</span>
        <span class="kpi-icon navy">${EVApp.icon('creditCard', 19)}</span>
      </div>
      <div class="kpi-value">${EVApp.formatINR(totalSpent)}</div>
      <div class="kpi-sub">Simulated INR billing</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-top">
        <span class="kpi-label">Upcoming Bookings</span>
        <span class="kpi-icon amber">${EVApp.icon('calendar', 19)}</span>
      </div>
      <div class="kpi-value">${upcomingReservations.length}</div>
      <div class="kpi-sub">Reserved charging slots</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-top">
        <span class="kpi-label">Registered Vehicles</span>
        <span class="kpi-icon green">${EVApp.icon('car', 19)}</span>
      </div>
      <div class="kpi-value">${vehicles.length}</div>
      <div class="kpi-sub">Active EV fleet</div>
    </div>
  `;

  // 2. Active Charging Session Card
  const activeEl = document.getElementById('dashboard-active-session');
  if (activeSession && activeSession.userId === user.id) {
    const elapsedSec = Math.floor((Date.now() - activeSession.startTimeMs) / 1000);
    const liveKwh = Math.min(
      activeSession.batteryCapacity,
      activeSession.energyDeliveredKwh + (elapsedSec / 3600) * activeSession.powerKw * 0.85
    );
    const liveCost = liveKwh * activeSession.pricePerKwh;
    activeEl.innerHTML = `
      <div class="card-header">
        <h3 class="card-title"><span class="badge badge-available badge-dot">Live Session</span></h3>
        <a href="charging.html" class="btn btn-primary btn-sm">Open Monitor</a>
      </div>
      <div class="card-body">
        <div style="font-weight:700;color:var(--secondary);">${EVApp.escapeHtml(activeSession.vehicleName)}</div>
        <div class="text-sm text-muted" style="margin-bottom:12px;">${EVApp.escapeHtml(activeSession.stationName)} • ${EVApp.escapeHtml(activeSession.pointLabel)}</div>
        <div style="display:flex;justify-content:space-between;font-size:0.85rem;margin-bottom:6px;">
          <span>Delivered: <strong>${liveKwh.toFixed(2)} kWh</strong></span>
          <span>Est. Cost: <strong>${EVApp.formatINR(liveCost)}</strong></span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${Math.min(100, activeSession.currentBatteryPct)}%;"></div>
        </div>
      </div>
    `;
  } else {
    activeEl.innerHTML = `
      <div class="card-header">
        <h3 class="card-title">Active Charging Session</h3>
        <span class="badge badge-neutral">Idle</span>
      </div>
      <div class="card-body">
        <p class="text-sm text-muted" style="margin-bottom:14px;">No active charging session running right now. Plug in at a compatible hub to monitor live energy delivery.</p>
        <a href="charging.html" class="btn btn-primary btn-sm">${EVApp.icon('zap', 15)} Start Charging Session</a>
      </div>
    `;
  }

  // 3. Default Vehicle Card
  const defVehEl = document.getElementById('dashboard-default-vehicle');
  if (defaultVehicle) {
    defVehEl.innerHTML = `
      <div class="card-header">
        <h3 class="card-title">My Default Vehicle</h3>
        <a href="vehicles.html" class="link-primary text-sm">Switch / Manage</a>
      </div>
      <div class="card-body" style="display:flex;align-items:center;gap:14px;">
        <div class="vehicle-type-badge">${EVApp.vehicleIcon(defaultVehicle.type, 24)}</div>
        <div style="flex:1;min-width:0;">
          <div style="font-weight:700;color:var(--secondary);">${EVApp.escapeHtml(defaultVehicle.brand)} ${EVApp.escapeHtml(defaultVehicle.model)}</div>
          <div class="text-xs text-muted">${EVApp.escapeHtml(defaultVehicle.type)} • ${EVApp.escapeHtml(defaultVehicle.regNumber)}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
            <span class="badge badge-available">${EVApp.escapeHtml(defaultVehicle.connectorType)}</span>
            <span class="badge badge-neutral">${defaultVehicle.batteryCapacity} kWh</span>
          </div>
        </div>
      </div>
    `;
  } else {
    defVehEl.innerHTML = `
      <div class="card-body">
        <p class="text-sm text-muted" style="margin-bottom:10px;">No vehicle added yet.</p>
        <a href="vehicles.html" class="btn btn-outline btn-sm">+ Add Electric Vehicle</a>
      </div>
    `;
  }

  // 4. Nearby Charging Stations (compatible with selected/default vehicle)
  const nearbyEl = document.getElementById('dashboard-nearby-stations');
  const sortedStations = [...stations].sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 4);
  nearbyEl.innerHTML = sortedStations
    .map((st) => {
      const compatPts = st.points.filter((p) => EVApp.isPointCompatible(p, selectedVehicle));
      const availCompat = compatPts.filter((p) => p.status === 'Available').length;
      const availTotal = st.points.filter((p) => p.status === 'Available').length;
      return `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid var(--border);">
        <div style="min-width:0;">
          <div style="font-weight:700;font-size:0.92rem;color:var(--secondary);">${EVApp.escapeHtml(st.name)}</div>
          <div class="text-xs text-muted">${EVApp.escapeHtml(st.city)} • ${st.distanceKm} km away • ${availTotal}/${st.points.length} bays free</div>
          ${
            selectedVehicle
              ? `<div class="text-xs" style="margin-top:4px;color:${compatPts.length ? '#16A34A' : '#DC2626'};font-weight:600;">
                  ${compatPts.length ? `${availCompat} available compatible (${selectedVehicle.connectorType})` : `No ${selectedVehicle.connectorType} bays`}
                </div>`
              : ''
          }
        </div>
        <a href="reservations.html?station=${st.id}" class="btn btn-soft btn-sm">Reserve</a>
      </div>`;
    })
    .join('');

  // 5. Available Charging Points Overview
  const availPointsEl = document.getElementById('dashboard-available-points');
  let totalPts = 0, availPts = 0, occPts = 0, maintPts = 0;
  const quickAvailable = [];
  stations.forEach((st) => {
    st.points.forEach((p) => {
      totalPts++;
      if (p.status === 'Available') {
        availPts++;
        if (EVApp.isPointCompatible(p, selectedVehicle) && quickAvailable.length < 4) {
          quickAvailable.push({ station: st, point: p });
        }
      } else if (p.status === 'Occupied') occPts++;
      else maintPts++;
    });
  });

  availPointsEl.innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px;">
      <div style="padding:10px;border-radius:10px;background:#F0FDF4;text-align:center;">
        <strong style="font-size:1.25rem;color:#16A34A;">${availPts}</strong>
        <div class="text-xs text-muted">Available</div>
      </div>
      <div style="padding:10px;border-radius:10px;background:#FEF2F2;text-align:center;">
        <strong style="font-size:1.25rem;color:#DC2626;">${occPts}</strong>
        <div class="text-xs text-muted">Occupied</div>
      </div>
      <div style="padding:10px;border-radius:10px;background:#FFF7ED;text-align:center;">
        <strong style="font-size:1.25rem;color:#EA580C;">${maintPts}</strong>
        <div class="text-xs text-muted">Maintenance</div>
      </div>
    </div>
    ${
      quickAvailable.length
        ? quickAvailable
            .map(
              ({ station, point }) => `
          <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border);font-size:0.84rem;">
            <div>
              <strong>${EVApp.escapeHtml(point.label)}</strong> • ${EVApp.escapeHtml(station.city)}
              <div class="text-xs text-muted">${EVApp.escapeHtml(point.connectorType)} • ${point.powerKw} kW • ${EVApp.formatINR(point.pricePerKwh)}/kWh</div>
            </div>
            <span class="badge badge-available badge-dot">Available</span>
          </div>`
            )
            .join('')
        : `<p class="text-sm text-muted">No currently available bays match your selected connector (${EVApp.escapeHtml(selectedVehicle ? selectedVehicle.connectorType : '')}).</p>`
    }
  `;

  // 6. Upcoming Reservations
  const upEl = document.getElementById('dashboard-upcoming-reservations');
  if (!upcomingReservations.length) {
    upEl.innerHTML = `
      <div class="empty-state" style="padding:24px 12px;">
        <p>No upcoming reservations scheduled.</p>
        <a href="reservations.html" class="btn btn-primary btn-sm">Book a Charging Slot</a>
      </div>`;
  } else {
    upEl.innerHTML = upcomingReservations
      .slice(0, 4)
      .map(
        (r) => `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid var(--border);">
        <div>
          <div style="font-weight:700;font-size:0.9rem;color:var(--secondary);">${EVApp.escapeHtml(r.stationName)}</div>
          <div class="text-xs text-muted">${EVApp.escapeHtml(r.vehicleName)} • ${EVApp.escapeHtml(r.pointLabel)} • ${EVApp.formatDateDisplay(r.date)} at ${EVApp.escapeHtml(r.startTime)} (${r.durationMins}m)</div>
        </div>
        <span class="badge badge-info">${EVApp.escapeHtml(r.status)}</span>
      </div>`
      )
      .join('');
  }

  // 7. Recent Notifications
  const notifEl = document.getElementById('dashboard-recent-notifications');
  const notifs = EVApp.getUserNotifications().slice(0, 4);
  if (!notifs.length) {
    notifEl.innerHTML = `<div class="empty-state" style="padding:28px;"><p>All caught up! No notifications.</p></div>`;
  } else {
    notifEl.innerHTML = notifs
      .map((n) => {
        const st = EVApp.getNotificationStyle(n.type);
        return `
        <div class="notif-item-card ${n.read ? '' : 'unread'}" style="padding:14px 18px;">
          <div class="notif-type-icon" style="background:${st.bg};color:${st.color};">${EVApp.icon(st.icon, 18)}</div>
          <div style="flex:1;min-width:0;">
            <div style="font-weight:700;font-size:0.86rem;color:var(--secondary);">${EVApp.escapeHtml(n.title)}</div>
            <div class="text-xs text-muted" style="margin-top:2px;">${EVApp.escapeHtml(n.description)}</div>
          </div>
        </div>`;
      })
      .join('');
  }

  // 8. Recent Charging Activity Table
  const actEl = document.getElementById('dashboard-recent-activity');
  if (!sessions.length) {
    actEl.innerHTML = `<div class="empty-state"><p>No charging sessions recorded yet.</p></div>`;
  } else {
    actEl.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Session ID</th>
              <th>Vehicle</th>
              <th>Station</th>
              <th>Date</th>
              <th>Energy</th>
              <th>Cost</th>
              <th>Payment</th>
            </tr>
          </thead>
          <tbody>
            ${sessions
              .slice(0, 5)
              .map(
                (s) => `
              <tr>
                <td><strong>${EVApp.escapeHtml(s.id)}</strong></td>
                <td>${EVApp.escapeHtml(s.vehicleName)}</td>
                <td>${EVApp.escapeHtml(s.stationName)}</td>
                <td>${EVApp.formatDateDisplay(s.date)}</td>
                <td class="tabular-nums">${Number(s.energyKwh).toFixed(2)} kWh</td>
                <td class="tabular-nums"><strong>${EVApp.formatINR(s.totalCost)}</strong></td>
                <td>
                  ${
                    s.paymentStatus === 'Paid'
                      ? `<span class="badge badge-available">Paid</span>`
                      : `<a href="payments.html?session=${s.id}" class="btn btn-primary btn-sm">Pay Now</a>`
                  }
                </td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  // 9. Energy Consumption Chart (Chart.js with clean Canvas fallback)
  const chartCanvas = document.getElementById('dashboard-energy-chart');
  const recentSix = [...sessions].slice(0, 6).reverse();
  const labels = recentSix.map((s) => EVApp.formatDateDisplay(s.date));
  const values = recentSix.map((s) => Number(s.energyKwh));

  if (window.Chart && chartCanvas) {
    new Chart(chartCanvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Energy Delivered (kWh)',
            data: values,
            backgroundColor: 'rgba(22, 163, 74, 0.85)',
            borderColor: '#16A34A',
            borderRadius: 8,
            borderWidth: 1
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: { color: '#F1F5F9' },
            ticks: { callback: (v) => `${v} kWh` }
          },
          x: {
            grid: { display: false }
          }
        }
      }
    });
  } else if (chartCanvas) {
    // Fallback Canvas bar chart if CDN is offline
    const ctx = chartCanvas.getContext('2d');
    const w = (chartCanvas.width = chartCanvas.parentElement.clientWidth || 500);
    const h = (chartCanvas.height = 260);
    const maxVal = Math.max(...values, 10);
    const barW = Math.max(24, (w - 80) / Math.max(values.length, 1) - 18);
    ctx.font = '12px sans-serif';
    values.forEach((v, i) => {
      const x = 50 + i * (barW + 18);
      const bh = (v / maxVal) * (h - 70);
      ctx.fillStyle = '#16A34A';
      ctx.fillRect(x, h - 40 - bh, barW, bh);
      ctx.fillStyle = '#475569';
      ctx.fillText(`${v} kWh`, x, h - 46 - bh);
      ctx.fillText(labels[i] || '', x, h - 18);
    });
  }
});

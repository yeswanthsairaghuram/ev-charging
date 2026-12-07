/* ==========================================================================
   Reserve Charging Slot Module (reservations.html)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const user = EVApp.initShell('reservations', 'Reserve Charging Slot');
  if (!user) return;

  const params = new URLSearchParams(window.location.search);
  const preStation = params.get('station');
  const prePoint = params.get('point');

  const stationSel = document.getElementById('res-station');
  const vehicleSel = document.getElementById('res-vehicle');
  const pointSel = document.getElementById('res-point');
  const dateEl = document.getElementById('res-date');
  const timeEl = document.getElementById('res-time');
  const durEl = document.getElementById('res-duration');
  const compatBanner = document.getElementById('res-compat-banner');
  const estimateBox = document.getElementById('res-estimate-box');
  const errEl = document.getElementById('res-error');
  const submitBtn = document.getElementById('res-submit-btn');
  const listEl = document.getElementById('reservations-list');

  let activeTab = 'upcoming';

  const stations = EVApp.getStorage(EVApp.KEYS.STATIONS, []);
  const vehicles = EVApp.getUserVehicles();
  const activeVeh = EVApp.getSelectedVehicle();

  dateEl.min = EVApp.todayISO();
  dateEl.value = EVApp.todayISO();

  stations.forEach((s) => {
    stationSel.insertAdjacentHTML('beforeend', `<option value="${s.id}">${EVApp.escapeHtml(s.name)} (${EVApp.escapeHtml(s.city)})</option>`);
  });
  if (preStation && stations.some((s) => s.id === preStation)) {
    stationSel.value = preStation;
  }

  if (!vehicles.length) {
    vehicleSel.innerHTML = `<option value="">No vehicle registered</option>`;
  } else {
    vehicles.forEach((v) => {
      vehicleSel.insertAdjacentHTML(
        'beforeend',
        `<option value="${v.id}" ${activeVeh && v.id === activeVeh.id ? 'selected' : ''}>${EVApp.escapeHtml(v.brand)} ${EVApp.escapeHtml(v.model)} — ${EVApp.escapeHtml(v.connectorType)} (${EVApp.escapeHtml(v.regNumber)})</option>`
      );
    });
  }

  function timeToMins(hhmm) {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  }

  function hasTimeOverlap(pointId, date, startTime, durationMins) {
    const reservations = EVApp.getStorage(EVApp.KEYS.RESERVATIONS, []);
    const newStart = timeToMins(startTime);
    const newEnd = newStart + Number(durationMins);

    return reservations.find((r) => {
      if (r.pointId !== pointId || r.date !== date) return false;
      if (r.status === 'Cancelled' || r.status === 'Completed') return false;
      const exStart = timeToMins(r.startTime);
      const exEnd = exStart + Number(r.durationMins);
      return newStart < exEnd && exStart < newEnd;
    });
  }

  function refreshCompatibilityAndPoints() {
    const st = stations.find((s) => s.id === stationSel.value);
    const veh = vehicles.find((v) => v.id === vehicleSel.value);
    errEl.textContent = '';

    if (!veh) {
      compatBanner.innerHTML = `
        <div class="alert alert-warning">
          ${EVApp.icon('alertTriangle', 18)}
          <div>Please <a href="vehicles.html" class="link-primary">register an Electric Vehicle</a> first before reserving a charging slot.</div>
        </div>`;
      pointSel.innerHTML = `<option value="">No vehicle selected</option>`;
      submitBtn.disabled = true;
      estimateBox.innerHTML = '';
      return;
    }

    EVApp.setSelectedVehicle(veh.id);
    const compatPoints = st ? st.points.filter((p) => EVApp.isPointCompatible(p, veh)) : [];

    if (!compatPoints.length) {
      compatBanner.innerHTML = `
        <div class="alert alert-danger">
          ${EVApp.icon('xCircle', 18)}
          <div><strong>Incompatible Station:</strong> ${EVApp.escapeHtml(veh.brand)} ${EVApp.escapeHtml(veh.model)} requires a <strong>${EVApp.escapeHtml(veh.connectorType)}</strong> connector, which is not available at ${EVApp.escapeHtml(st ? st.name : 'this hub')}. Please choose another station.</div>
        </div>`;
      pointSel.innerHTML = `<option value="">No compatible ${EVApp.escapeHtml(veh.connectorType)} points</option>`;
      submitBtn.disabled = true;
      estimateBox.innerHTML = '';
      return;
    }

    const usablePoints = compatPoints.filter((p) => p.status !== 'Under Maintenance');
    compatBanner.innerHTML = `
      <div class="alert alert-success">
        ${EVApp.icon('checkCircle', 18)}
        <div><strong>Compatibility Verified:</strong> Found ${compatPoints.length} compatible <strong>${EVApp.escapeHtml(veh.connectorType)}</strong> charging point(s) for ${EVApp.escapeHtml(veh.brand)} ${EVApp.escapeHtml(veh.model)}.</div>
      </div>`;

    pointSel.innerHTML = compatPoints
      .map((p) => {
        const disabled = p.status === 'Under Maintenance' ? 'disabled' : '';
        return `<option value="${p.pointId}" ${disabled}>${EVApp.escapeHtml(p.label)} • ${EVApp.escapeHtml(p.connectorType)} (${p.powerKw} kW) — ${EVApp.formatINR(p.pricePerKwh)}/kWh [${p.status}]</option>`;
      })
      .join('');

    if (prePoint && compatPoints.some((p) => p.pointId === prePoint && p.status !== 'Under Maintenance')) {
      pointSel.value = prePoint;
    } else if (usablePoints.length) {
      pointSel.value = usablePoints[0].pointId;
    }

    submitBtn.disabled = usablePoints.length === 0;
    updateEstimate();
  }

  function updateEstimate() {
    const st = stations.find((s) => s.id === stationSel.value);
    const veh = vehicles.find((v) => v.id === vehicleSel.value);
    const pt = st ? st.points.find((p) => p.pointId === pointSel.value) : null;
    if (!st || !veh || !pt) {
      estimateBox.innerHTML = '';
      return;
    }
    const mins = Number(durEl.value);
    const estKwh = Math.min(veh.batteryCapacity * 0.85, (mins / 60) * pt.powerKw * 0.78);
    const estCost = estKwh * pt.pricePerKwh;
    estimateBox.innerHTML = `
      <div><span class="text-xs text-muted">Connector &amp; Power</span><div><strong>${EVApp.escapeHtml(pt.connectorType)} • ${pt.powerKw} kW</strong></div></div>
      <div><span class="text-xs text-muted">Tariff</span><div><strong>${EVApp.formatINR(pt.pricePerKwh)} / kWh</strong></div></div>
      <div><span class="text-xs text-muted">Est. Energy</span><div><strong>${estKwh.toFixed(1)} kWh</strong></div></div>
      <div><span class="text-xs text-muted">Est. Cost</span><div><strong style="color:var(--primary);font-size:1.05rem;">${EVApp.formatINR(estCost)}</strong></div></div>
    `;
  }

  document.getElementById('reservation-form').addEventListener('submit', (e) => {
    e.preventDefault();
    errEl.textContent = '';

    const st = stations.find((s) => s.id === stationSel.value);
    const veh = vehicles.find((v) => v.id === vehicleSel.value);
    const pt = st ? st.points.find((p) => p.pointId === pointSel.value) : null;
    const date = dateEl.value;
    const startTime = timeEl.value;
    const durationMins = Number(durEl.value);

    if (!st || !veh || !pt) {
      errEl.textContent = 'Select a valid station, vehicle, and compatible charging point.';
      return;
    }
    if (!EVApp.isPointCompatible(pt, veh)) {
      errEl.textContent = `Connector mismatch: ${veh.brand} ${veh.model} requires ${veh.connectorType}.`;
      return;
    }
    if (pt.status === 'Under Maintenance') {
      errEl.textContent = 'Selected charging point is currently under maintenance.';
      return;
    }
    if (!date || !startTime) {
      errEl.textContent = 'Please select both reservation date and start time.';
      return;
    }
    if (date < EVApp.todayISO()) {
      errEl.textContent = 'Reservation date cannot be in the past.';
      return;
    }

    const conflict = hasTimeOverlap(pt.pointId, date, startTime, durationMins);
    if (conflict) {
      errEl.textContent = `Double-booking prevented: ${pt.label} is already reserved on ${EVApp.formatDateDisplay(date)} from ${conflict.startTime} for ${conflict.durationMins} mins (${conflict.id}).`;
      EVApp.toast('Slot Unavailable', 'Selected time overlaps an existing reservation.', 'error');
      return;
    }

    const estimatedKwh = Number(Math.min(veh.batteryCapacity * 0.85, (durationMins / 60) * pt.powerKw * 0.78).toFixed(2));
    const estimatedCost = Number((estimatedKwh * pt.pricePerKwh).toFixed(2));

    const newRes = {
      id: EVApp.generateId('RES'),
      userId: user.id,
      userName: user.fullName,
      vehicleId: veh.id,
      vehicleName: `${veh.brand} ${veh.model}`,
      vehicleReg: veh.regNumber,
      connectorType: veh.connectorType,
      stationId: st.id,
      stationName: st.name,
      pointId: pt.pointId,
      pointLabel: `${pt.label} (${pt.connectorType})`,
      date,
      startTime,
      durationMins,
      estimatedKwh,
      estimatedCost,
      status: 'Upcoming',
      createdAt: new Date().toISOString()
    };

    const allRes = EVApp.getStorage(EVApp.KEYS.RESERVATIONS, []);
    allRes.unshift(newRes);
    EVApp.setStorage(EVApp.KEYS.RESERVATIONS, allRes);

    EVApp.addNotification(
      'Reservation Reminder',
      `Slot Confirmed (${newRes.id})`,
      `${newRes.pointLabel} at ${newRes.stationName} booked for ${EVApp.formatDateDisplay(date)} at ${startTime}.`
    );

    EVApp.openModal({
      title: 'Booking Confirmed!',
      bodyHtml: `
        <div class="alert alert-success" style="margin-bottom:16px;">
          ${EVApp.icon('checkCircle', 20)}
          <div>Your charging slot has been reserved successfully.</div>
        </div>
        <div class="receipt-box">
          <div class="receipt-row"><span>Booking ID</span><strong>${newRes.id}</strong></div>
          <div class="receipt-row"><span>EV Owner</span><strong>${EVApp.escapeHtml(newRes.userName)}</strong></div>
          <div class="receipt-row"><span>Vehicle</span><strong>${EVApp.escapeHtml(newRes.vehicleName)} (${EVApp.escapeHtml(newRes.vehicleReg)})</strong></div>
          <div class="receipt-row"><span>Station</span><strong>${EVApp.escapeHtml(newRes.stationName)}</strong></div>
          <div class="receipt-row"><span>Charging Point</span><strong>${EVApp.escapeHtml(newRes.pointLabel)}</strong></div>
          <div class="receipt-row"><span>Date &amp; Time</span><strong>${EVApp.formatDateDisplay(newRes.date)} • ${newRes.startTime} (${newRes.durationMins}m)</strong></div>
          <div class="receipt-row"><span>Estimated Cost</span><strong style="color:var(--primary);">${EVApp.formatINR(newRes.estimatedCost)}</strong></div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-outline" onclick="EVApp.closeModal()">Done</button>
        <a href="charging.html?reservation=${newRes.id}" class="btn btn-primary">Start Charging Now</a>
      `
    });

    renderReservationsList();
  });

  function renderReservationsList() {
    const all = EVApp.getStorage(EVApp.KEYS.RESERVATIONS, []).filter((r) => r.userId === user.id);
    const items =
      activeTab === 'upcoming'
        ? all.filter((r) => r.status === 'Upcoming' || r.status === 'Active')
        : all.filter((r) => r.status === 'Completed' || r.status === 'Cancelled');

    if (!items.length) {
      listEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">${EVApp.icon('calendar', 28)}</div>
          <h3>No ${activeTab} reservations</h3>
          <p>${activeTab === 'upcoming' ? 'Use the booking form above to reserve a compatible charging bay.' : 'Completed or cancelled bookings will appear here.'}</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Booking ID</th>
              <th>Vehicle</th>
              <th>Station &amp; Point</th>
              <th>Schedule</th>
              <th>Est. Cost</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${items
              .map((r) => {
                const badgeCls =
                  r.status === 'Upcoming'
                    ? 'info'
                    : r.status === 'Active' || r.status === 'Completed'
                    ? 'available'
                    : 'occupied';
                return `
                <tr>
                  <td><strong>${EVApp.escapeHtml(r.id)}</strong></td>
                  <td>${EVApp.escapeHtml(r.vehicleName)}<div class="text-xs text-muted">${EVApp.escapeHtml(r.connectorType)}</div></td>
                  <td>${EVApp.escapeHtml(r.stationName)}<div class="text-xs text-muted">${EVApp.escapeHtml(r.pointLabel)}</div></td>
                  <td>${EVApp.formatDateDisplay(r.date)}<div class="text-xs text-muted">${r.startTime} • ${r.durationMins} mins</div></td>
                  <td class="tabular-nums"><strong>${EVApp.formatINR(r.estimatedCost)}</strong></td>
                  <td><span class="badge badge-${badgeCls}">${EVApp.escapeHtml(r.status)}</span></td>
                  <td>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      <button type="button" class="btn btn-outline btn-sm" data-res-view="${r.id}">Details</button>
                      ${
                        r.status === 'Upcoming'
                          ? `<a href="charging.html?reservation=${r.id}" class="btn btn-primary btn-sm">Start</a>
                             <button type="button" class="btn btn-danger-soft btn-sm" data-res-cancel="${r.id}">Cancel</button>`
                          : ''
                      }
                    </div>
                  </td>
                </tr>`;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `;

    listEl.querySelectorAll('[data-res-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const r = all.find((x) => x.id === btn.dataset.resView);
        if (!r) return;
        EVApp.openModal({
          title: `Reservation ${r.id}`,
          bodyHtml: `
            <div class="receipt-box">
              <div class="receipt-row"><span>Booking ID</span><strong>${r.id}</strong></div>
              <div class="receipt-row"><span>User Name</span><strong>${EVApp.escapeHtml(r.userName)}</strong></div>
              <div class="receipt-row"><span>Vehicle</span><strong>${EVApp.escapeHtml(r.vehicleName)} (${EVApp.escapeHtml(r.vehicleReg)})</strong></div>
              <div class="receipt-row"><span>Station</span><strong>${EVApp.escapeHtml(r.stationName)}</strong></div>
              <div class="receipt-row"><span>Charging Point</span><strong>${EVApp.escapeHtml(r.pointLabel)}</strong></div>
              <div class="receipt-row"><span>Date &amp; Time</span><strong>${EVApp.formatDateDisplay(r.date)} • ${r.startTime}</strong></div>
              <div class="receipt-row"><span>Duration</span><strong>${r.durationMins} Minutes</strong></div>
              <div class="receipt-row"><span>Booking Status</span><strong>${r.status}</strong></div>
              <div class="receipt-row"><span>Estimated Cost</span><strong>${EVApp.formatINR(r.estimatedCost)}</strong></div>
            </div>
          `,
          footerHtml: `<button type="button" class="btn btn-outline" onclick="EVApp.closeModal()">Close</button>`
        });
      });
    });

    listEl.querySelectorAll('[data-res-cancel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.resCancel;
        EVApp.confirmDialog({
          title: 'Cancel Reservation',
          message: `Cancel reservation ${id}? This charging slot will be released for other EV owners.`,
          confirmText: 'Cancel Booking',
          danger: true,
          onConfirm: () => {
            const updated = EVApp.updateArrayItem(EVApp.KEYS.RESERVATIONS, id, { status: 'Cancelled' });
            if (updated) {
              EVApp.addNotification(
                'Reservation Cancellation',
                `Reservation Cancelled (${updated.id})`,
                `Your slot at ${updated.stationName} (${updated.date} at ${updated.startTime}) was cancelled.`
              );
              EVApp.toast('Reservation Cancelled', `Booking ${id} has been cancelled.`, 'info');
              renderReservationsList();
            }
          }
        });
      });
    });
  }

  document.querySelectorAll('[data-res-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-res-tab]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeTab = btn.dataset.resTab;
      renderReservationsList();
    });
  });

  stationSel.addEventListener('change', refreshCompatibilityAndPoints);
  vehicleSel.addEventListener('change', refreshCompatibilityAndPoints);
  pointSel.addEventListener('change', updateEstimate);
  durEl.addEventListener('change', updateEstimate);

  refreshCompatibilityAndPoints();
  renderReservationsList();
});

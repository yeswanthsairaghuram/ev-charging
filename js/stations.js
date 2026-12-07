/* ==========================================================================
   Find Charging Stations Module (stations.html)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const user = EVApp.initShell('stations', 'Find Charging Stations');
  if (!user) return;

  const params = new URLSearchParams(window.location.search);
  const initialQ = params.get('q') || '';

  const searchEl = document.getElementById('st-search');
  const vehTypeEl = document.getElementById('st-veh-type');
  const connEl = document.getElementById('st-connector');
  const speedEl = document.getElementById('st-speed');
  const availEl = document.getElementById('st-avail');
  const distEl = document.getElementById('st-distance');
  const onlyCompatEl = document.getElementById('st-only-compatible');
  const listEl = document.getElementById('stations-list');
  const mapEl = document.getElementById('sim-station-map');
  const mapInfoEl = document.getElementById('map-selected-info');

  if (initialQ) searchEl.value = initialQ;

  EVApp.VEHICLE_TYPES.forEach((t) => vehTypeEl.insertAdjacentHTML('beforeend', `<option value="${t}">${t}</option>`));
  EVApp.CONNECTOR_TYPES.forEach((c) => connEl.insertAdjacentHTML('beforeend', `<option value="${c}">${c}</option>`));

  let selectedStationId = null;

  EVApp.renderVehicleContextBar('stations-vehicle-bar', () => {
    renderStations();
  });

  function getStationStatus(st) {
    const avail = st.points.filter((p) => p.status === 'Available').length;
    const occ = st.points.filter((p) => p.status === 'Occupied').length;
    if (avail > 0) return { label: 'Available', cls: 'available' };
    if (occ > 0) return { label: 'Full / Occupied', cls: 'occupied' };
    return { label: 'Under Maintenance', cls: 'maintenance' };
  }

  function renderStations() {
    const stations = EVApp.getStorage(EVApp.KEYS.STATIONS, []);
    const activeVeh = EVApp.getSelectedVehicle();
    const q = searchEl.value.trim().toLowerCase();
    const vType = vehTypeEl.value;
    const conn = connEl.value;
    const speed = speedEl.value;
    const availFilter = availEl.value || 'All';
    const maxDist = Number(distEl.value) || 999;
    const onlyCompat = onlyCompatEl.checked;

    const filtered = stations
      .filter((st) => {
        const matchQ =
          !q ||
          `${st.name} ${st.city} ${st.address} ${st.points.map((p) => p.connectorType).join(' ')}`
            .toLowerCase()
            .includes(q);
        const matchVType = vType === 'All' || st.supportedVehicleTypes.includes(vType);
        const matchConn = conn === 'All' || st.points.some((p) => p.connectorType === conn);
        const matchSpeed = speed === 'All' || st.points.some((p) => p.speedCategory === speed);
        const matchAvail = availFilter === 'All' || st.points.some((p) => p.status === 'Available');
        const matchDist = st.distanceKm <= maxDist;
        const matchVehicleCompat = !onlyCompat || !activeVeh || EVApp.isStationCompatible(st, activeVeh);
        return matchQ && matchVType && matchConn && matchSpeed && matchAvail && matchDist && matchVehicleCompat;
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);

    renderMapPins(filtered, activeVeh);

    if (!filtered.length) {
      listEl.innerHTML = `
        <div class="card empty-state">
          <div class="empty-state-icon">${EVApp.icon('mapPin', 28)}</div>
          <h3>No matching charging stations</h3>
          <p>Try widening your distance filter or unchecking "Only Compatible Chargers" to inspect all hubs.</p>
          <button type="button" class="btn btn-outline btn-sm" id="reset-st-filters">Reset Filters</button>
        </div>
      `;
      document.getElementById('reset-st-filters').addEventListener('click', () => {
        searchEl.value = '';
        vehTypeEl.value = 'All';
        connEl.value = 'All';
        speedEl.value = 'All';
        availEl.value = 'All';
        distEl.value = '999';
        onlyCompatEl.checked = false;
        renderStations();
      });
      return;
    }

    listEl.innerHTML = filtered
      .map((st) => {
        const status = getStationStatus(st);
        const availCount = st.points.filter((p) => p.status === 'Available').length;
        const minPrice = Math.min(...st.points.map((p) => p.pricePerKwh));
        const maxPrice = Math.max(...st.points.map((p) => p.pricePerKwh));
        const speeds = [...new Set(st.points.map((p) => p.speedCategory))];
        const chargerTypes = [...new Set(st.points.map((p) => p.chargerType))];
        const connectors = [...new Set(st.points.map((p) => p.connectorType))];
        const compatibleWithVeh = !activeVeh || EVApp.isStationCompatible(st, activeVeh);

        return `
        <article class="station-card card-hover ${selectedStationId === st.id ? 'selected' : ''}" id="station-card-${st.id}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <h3 style="font-size:1.08rem;">${EVApp.escapeHtml(st.name)}</h3>
                <span class="badge badge-${status.cls} badge-dot">${status.label}</span>
              </div>
              <div class="text-sm text-muted" style="margin-top:4px;">${EVApp.escapeHtml(st.address)}</div>
            </div>
            <div style="text-align:right;">
              <div style="font-weight:700;color:var(--secondary);font-size:0.95rem;">${st.distanceKm} km</div>
              <div class="text-xs text-muted">★ ${st.rating} • ${EVApp.escapeHtml(st.operatingHours)}</div>
            </div>
          </div>

          <div class="station-meta-grid">
            <div>
              <span>Charger &amp; Speed</span>
              <strong>${chargerTypes.join('/')} • ${speeds[0]}</strong>
            </div>
            <div>
              <span>Tariff Rate</span>
              <strong>${EVApp.formatINR(minPrice)}${minPrice !== maxPrice ? '–' + maxPrice : ''}/kWh</strong>
            </div>
            <div>
              <span>Charging Points</span>
              <strong style="color:${availCount > 0 ? '#16A34A' : '#DC2626'};">${availCount} / ${st.points.length} Available</strong>
            </div>
          </div>

          <div>
            <div class="text-xs text-muted" style="margin-bottom:6px;font-weight:600;">Connectors Available</div>
            <div class="connector-tags">
              ${connectors
                .map((c) => {
                  const isMatch = activeVeh && activeVeh.connectorType === c;
                  return `<span class="connector-tag ${isMatch ? 'compatible' : ''}">${EVApp.escapeHtml(c)}${isMatch ? ' ✓ Compatible' : ''}</span>`;
                })
                .join('')}
            </div>
          </div>

          ${
            !compatibleWithVeh
              ? `<div class="alert alert-warning" style="padding:9px 12px;font-size:0.8rem;">
                  ${EVApp.icon('alertTriangle', 16)}
                  <div>Incompatible with active EV (<strong>${EVApp.escapeHtml(activeVeh.connectorType)}</strong> required). Reservation disabled for this vehicle.</div>
                </div>`
              : ''
          }

          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <button type="button" class="btn btn-outline btn-sm" data-view-details="${st.id}">View Details</button>
            <a href="availability.html?station=${st.id}" class="btn btn-soft btn-sm">Check Availability</a>
            ${
              compatibleWithVeh
                ? `<a href="reservations.html?station=${st.id}" class="btn btn-primary btn-sm">Reserve Slot</a>`
                : `<button type="button" class="btn btn-outline btn-sm" disabled title="Incompatible connector">Incompatible</button>`
            }
          </div>
        </article>`;
      })
      .join('');

    listEl.querySelectorAll('[data-view-details]').forEach((btn) => {
      btn.addEventListener('click', () => openStationDetails(btn.dataset.viewDetails));
    });
  }

  function renderMapPins(stationsToShow, activeVeh) {
    // Remove old pins
    mapEl.querySelectorAll('.map-pin').forEach((p) => p.remove());

    stationsToShow.forEach((st) => {
      const status = getStationStatus(st);
      const avail = st.points.filter((p) => p.status === 'Available').length;
      const pin = document.createElement('div');
      pin.className = `map-pin ${status.cls} ${selectedStationId === st.id ? 'active' : ''}`;
      pin.style.left = `${st.mapX}%`;
      pin.style.top = `${st.mapY}%`;
      pin.innerHTML = `
        <div class="map-pin-bubble">⚡ ${EVApp.escapeHtml(st.city)} (${avail}/${st.points.length})</div>
        <div class="map-pin-stem"></div>
      `;
      pin.addEventListener('click', () => {
        selectedStationId = st.id;
        renderStations();
        const card = document.getElementById(`station-card-${st.id}`);
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const compat = !activeVeh || EVApp.isStationCompatible(st, activeVeh);
        mapInfoEl.innerHTML = `
          <div style="padding:10px 12px;background:#F8FAFC;border-radius:10px;border:1px solid var(--border);">
            <strong style="color:var(--secondary);">${EVApp.escapeHtml(st.name)}</strong>
            <div class="text-xs text-muted" style="margin:3px 0 8px;">${EVApp.escapeHtml(st.address)} • ${st.distanceKm} km</div>
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="badge badge-${status.cls}">${avail} / ${st.points.length} Available</span>
              ${
                compat
                  ? `<a href="reservations.html?station=${st.id}" class="btn btn-primary btn-sm">Reserve Here</a>`
                  : `<span class="text-xs" style="color:#DC2626;font-weight:600;">Incompatible EV</span>`
              }
            </div>
          </div>
        `;
      });
      mapEl.appendChild(pin);
    });
  }

  function openStationDetails(stationId) {
    const stations = EVApp.getStorage(EVApp.KEYS.STATIONS, []);
    const st = stations.find((s) => s.id === stationId);
    if (!st) return;
    const activeVeh = EVApp.getSelectedVehicle();

    EVApp.openModal({
      title: st.name,
      size: 'modal-lg',
      bodyHtml: `
        <p class="text-sm text-muted" style="margin-bottom:14px;">${EVApp.escapeHtml(st.address)} • ${st.distanceKm} km • ${EVApp.escapeHtml(st.operatingHours)}</p>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:16px;">
          ${st.amenities.map((a) => `<span class="badge badge-neutral">${EVApp.escapeHtml(a)}</span>`).join('')}
        </div>
        <h4 style="margin-bottom:10px;">Charging Points (${st.points.length})</h4>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Point</th>
                <th>Connector</th>
                <th>Speed / Power</th>
                <th>Rate</th>
                <th>Status</th>
                <th>Match</th>
              </tr>
            </thead>
            <tbody>
              ${st.points
                .map((p) => {
                  const compat = EVApp.isPointCompatible(p, activeVeh);
                  const stCls =
                    p.status === 'Available' ? 'available' : p.status === 'Occupied' ? 'occupied' : 'maintenance';
                  return `
                  <tr>
                    <td><strong>${EVApp.escapeHtml(p.label)}</strong><div class="text-xs text-muted">${p.pointId}</div></td>
                    <td>${EVApp.escapeHtml(p.connectorType)} (${p.chargerType})</td>
                    <td>${EVApp.escapeHtml(p.speedCategory)}<div class="text-xs text-muted">${p.powerKw} kW</div></td>
                    <td>${EVApp.formatINR(p.pricePerKwh)}/kWh</td>
                    <td><span class="badge badge-${stCls} badge-dot">${p.status}</span></td>
                    <td>${
                      activeVeh
                        ? compat
                          ? '<span class="badge badge-available">Compatible</span>'
                          : '<span class="badge badge-neutral">Incompatible</span>'
                        : '—'
                    }</td>
                  </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-outline" onclick="EVApp.closeModal()">Close</button>
        <a href="availability.html?station=${st.id}" class="btn btn-soft">View Availability</a>
        ${
          !activeVeh || EVApp.isStationCompatible(st, activeVeh)
            ? `<a href="reservations.html?station=${st.id}" class="btn btn-primary">Reserve Slot</a>`
            : ''
        }
      `
    });
  }

  [searchEl, vehTypeEl, connEl, speedEl, availEl, distEl, onlyCompatEl].forEach((el) => {
    el.addEventListener('input', renderStations);
    el.addEventListener('change', renderStations);
  });

  renderStations();
});

/* ==========================================================================
   My Vehicles Module (vehicles.html)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const user = EVApp.initShell('vehicles', 'My Electric Vehicles');
  if (!user) return;

  const RECOMMENDED_CONNECTOR = {
    'Electric Car': 'CCS2',
    'Electric Bike': 'Type 2',
    'Electric Scooter': 'Type 2',
    'Electric Three-Wheeler': 'Bharat AC-001',
    'Electric Bus': 'GB/T',
    'Electric Commercial Vehicle': 'CCS2'
  };

  const searchInput = document.getElementById('veh-search');
  const typeSelect = document.getElementById('veh-filter-type');
  const connSelect = document.getElementById('veh-filter-connector');
  const gridEl = document.getElementById('vehicles-grid');

  EVApp.VEHICLE_TYPES.forEach((t) => {
    typeSelect.insertAdjacentHTML('beforeend', `<option value="${t}">${t}</option>`);
  });
  EVApp.CONNECTOR_TYPES.forEach((c) => {
    connSelect.insertAdjacentHTML('beforeend', `<option value="${c}">${c}</option>`);
  });

  function renderVehicles() {
    const allVehicles = EVApp.getUserVehicles();
    const selectedVeh = EVApp.getSelectedVehicle();
    const q = searchInput.value.trim().toLowerCase();
    const fType = typeSelect.value;
    const fConn = connSelect.value;

    const filtered = allVehicles.filter((v) => {
      const matchQ =
        !q ||
        `${v.brand} ${v.model} ${v.regNumber} ${v.nickname || ''} ${v.type}`.toLowerCase().includes(q);
      const matchType = fType === 'All' || v.type === fType;
      const matchConn = fConn === 'All' || v.connectorType === fConn;
      return matchQ && matchType && matchConn;
    });

    if (!filtered.length) {
      gridEl.innerHTML = `
        <div class="card empty-state" style="grid-column:1/-1;">
          <div class="empty-state-icon">${EVApp.icon('car', 28)}</div>
          <h3>${allVehicles.length ? 'No matching vehicles' : 'No electric vehicles registered'}</h3>
          <p>${
            allVehicles.length
              ? 'Try clearing your search or connector filters.'
              : 'Add your first electric vehicle to automatically match compatible charging points.'
          }</p>
          <button type="button" class="btn btn-primary" onclick="document.getElementById('add-vehicle-btn').click()">+ Add Vehicle</button>
        </div>
      `;
      return;
    }

    gridEl.innerHTML = filtered
      .map((v) => {
        const isActive = selectedVeh && selectedVeh.id === v.id;
        return `
        <article class="vehicle-card card-hover ${v.isDefault ? 'is-default' : ''}">
          <div class="vehicle-card-head">
            <div style="display:flex;align-items:center;gap:12px;">
              <div class="vehicle-type-badge">${EVApp.vehicleIcon(v.type, 24)}</div>
              <div>
                <h3 style="font-size:1.05rem;">${EVApp.escapeHtml(v.nickname || v.model)}</h3>
                <div class="text-sm text-muted">${EVApp.escapeHtml(v.brand)} ${EVApp.escapeHtml(v.model)}</div>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;">
              ${v.isDefault ? '<span class="badge badge-available">★ Default EV</span>' : ''}
              ${isActive ? '<span class="badge badge-info">Active Filter</span>' : ''}
            </div>
          </div>

          <div class="vehicle-specs">
            <div class="vehicle-spec-item">
              <span>Category</span>
              <strong>${EVApp.escapeHtml(v.type)}</strong>
            </div>
            <div class="vehicle-spec-item">
              <span>Registration No.</span>
              <strong>${EVApp.escapeHtml(v.regNumber)}</strong>
            </div>
            <div class="vehicle-spec-item">
              <span>Battery Capacity</span>
              <strong>${v.batteryCapacity} kWh</strong>
            </div>
            <div class="vehicle-spec-item">
              <span>Connector Type</span>
              <strong style="color:var(--primary);">${EVApp.escapeHtml(v.connectorType)}</strong>
            </div>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:auto;">
            ${
              !isActive
                ? `<button type="button" class="btn btn-primary btn-sm" data-action="activate" data-id="${v.id}">Select Active</button>`
                : `<a href="stations.html" class="btn btn-soft btn-sm">Find Chargers →</a>`
            }
            ${
              !v.isDefault
                ? `<button type="button" class="btn btn-outline btn-sm" data-action="default" data-id="${v.id}">Set Default</button>`
                : ''
            }
            <button type="button" class="btn btn-outline btn-sm" data-action="details" data-id="${v.id}">Details</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="edit" data-id="${v.id}" aria-label="Edit">${EVApp.icon('edit', 15)}</button>
            <button type="button" class="btn btn-ghost btn-sm" style="color:#DC2626;" data-action="delete" data-id="${v.id}" aria-label="Delete">${EVApp.icon('trash', 15)}</button>
          </div>
        </article>`;
      })
      .join('');

    gridEl.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        const action = btn.dataset.action;
        if (action === 'activate') handleActivate(id);
        else if (action === 'default') handleSetDefault(id);
        else if (action === 'details') openDetailsModal(id);
        else if (action === 'edit') openVehicleFormModal(id);
        else if (action === 'delete') handleDelete(id);
      });
    });
  }

  function handleActivate(id) {
    EVApp.setSelectedVehicle(id);
    const v = EVApp.getUserVehicles().find((x) => x.id === id);
    const chipLabel = document.querySelector('.active-vehicle-chip .chip-label');
    if (chipLabel && v) {
      chipLabel.textContent = `${v.brand} ${v.model} (${v.connectorType})`;
    }
    EVApp.toast('Active EV Updated', `${v.brand} ${v.model} (${v.connectorType}) is now used for charger matching.`, 'success');
    renderVehicles();
  }

  function handleSetDefault(id) {
    const all = EVApp.getStorage(EVApp.KEYS.VEHICLES, []).map((v) => {
      if (v.userId !== user.id) return v;
      return { ...v, isDefault: v.id === id };
    });
    EVApp.setStorage(EVApp.KEYS.VEHICLES, all);
    EVApp.setSelectedVehicle(id);
    EVApp.toast('Default Vehicle Saved', 'This EV is now your primary default vehicle.', 'success');
    renderVehicles();
  }

  function handleDelete(id) {
    const v = EVApp.getUserVehicles().find((x) => x.id === id);
    if (!v) return;
    EVApp.confirmDialog({
      title: 'Delete Vehicle',
      message: `Remove ${v.brand} ${v.model} (${v.regNumber}) from your garage?`,
      confirmText: 'Delete Vehicle',
      danger: true,
      onConfirm: () => {
        EVApp.deleteArrayItem(EVApp.KEYS.VEHICLES, id);
        const remaining = EVApp.getUserVehicles();
        if (remaining.length && !remaining.some((x) => x.isDefault)) {
          handleSetDefault(remaining[0].id);
        } else if (remaining.length) {
          EVApp.setSelectedVehicle(remaining[0].id);
        }
        EVApp.toast('Vehicle Removed', `${v.brand} ${v.model} has been deleted.`, 'info');
        renderVehicles();
      }
    });
  }

  function openDetailsModal(id) {
    const v = EVApp.getUserVehicles().find((x) => x.id === id);
    if (!v) return;
    const stations = EVApp.getStorage(EVApp.KEYS.STATIONS, []);
    const compatStations = stations.filter((s) => EVApp.isStationCompatible(s, v));
    const sessions = EVApp.getStorage(EVApp.KEYS.SESSIONS, []).filter((s) => s.vehicleId === v.id);
    const totalKwh = sessions.reduce((a, b) => a + Number(b.energyKwh), 0);

    EVApp.openModal({
      title: `${v.brand} ${v.model} — Vehicle Details`,
      bodyHtml: `
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:18px;">
          <div class="vehicle-type-badge" style="width:56px;height:56px;">${EVApp.vehicleIcon(v.type, 28)}</div>
          <div>
            <h4 style="font-size:1.15rem;">${EVApp.escapeHtml(v.nickname || v.model)}</h4>
            <div class="text-sm text-muted">${EVApp.escapeHtml(v.type)} • ${EVApp.escapeHtml(v.regNumber)}</div>
          </div>
        </div>
        <div class="vehicle-specs" style="margin-bottom:16px;">
          <div class="vehicle-spec-item"><span>Brand &amp; Model</span><strong>${EVApp.escapeHtml(v.brand)} ${EVApp.escapeHtml(v.model)}</strong></div>
          <div class="vehicle-spec-item"><span>Manufacturing Year</span><strong>${EVApp.escapeHtml(v.year || 'N/A')}</strong></div>
          <div class="vehicle-spec-item"><span>Battery Capacity</span><strong>${v.batteryCapacity} kWh</strong></div>
          <div class="vehicle-spec-item"><span>Connector Standard</span><strong style="color:var(--primary);">${EVApp.escapeHtml(v.connectorType)}</strong></div>
          <div class="vehicle-spec-item"><span>Compatible Hubs</span><strong>${compatStations.length} / ${stations.length} Stations</strong></div>
          <div class="vehicle-spec-item"><span>Lifetime Energy</span><strong>${totalKwh.toFixed(1)} kWh (${sessions.length} sessions)</strong></div>
        </div>
        <div class="alert alert-info">
          ${EVApp.icon('info', 18)}
          <div>Only charging bays equipped with <strong>${EVApp.escapeHtml(v.connectorType)}</strong> connectors will be eligible for reservation and charging with this vehicle.</div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-outline" onclick="EVApp.closeModal()">Close</button>
        <a href="stations.html" class="btn btn-primary" id="modal-find-chargers-btn">Find Compatible Stations</a>
      `
    });

    const findBtn = document.getElementById('modal-find-chargers-btn');
    if (findBtn) {
      findBtn.addEventListener('click', () => {
        EVApp.setSelectedVehicle(v.id);
      });
    }
  }

  function openVehicleFormModal(editId = null) {
    const existing = editId ? EVApp.getUserVehicles().find((v) => v.id === editId) : null;
    const modal = EVApp.openModal({
      title: existing ? 'Edit Electric Vehicle' : 'Register New Electric Vehicle',
      bodyHtml: `
        <form id="vehicle-modal-form" novalidate>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="vf-type">Vehicle Type <span class="req">*</span></label>
              <select id="vf-type" class="form-control" required>
                ${EVApp.VEHICLE_TYPES.map((t) => `<option value="${t}" ${existing && existing.type === t ? 'selected' : ''}>${t}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="vf-connector">Connector Type <span class="req">*</span></label>
              <select id="vf-connector" class="form-control" required>
                ${EVApp.CONNECTOR_TYPES.map((c) => `<option value="${c}" ${existing && existing.connectorType === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="vf-brand">Vehicle Brand <span class="req">*</span></label>
              <input type="text" id="vf-brand" class="form-control" placeholder="e.g. Tata, Ather, Ola, MG" value="${existing ? EVApp.escapeHtml(existing.brand) : ''}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="vf-model">Vehicle Model <span class="req">*</span></label>
              <input type="text" id="vf-model" class="form-control" placeholder="e.g. Punch EV, 450X" value="${existing ? EVApp.escapeHtml(existing.model) : ''}" required />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="vf-reg">Registration Number <span class="req">*</span></label>
              <input type="text" id="vf-reg" class="form-control" placeholder="e.g. KA 01 EV 2026" value="${existing ? EVApp.escapeHtml(existing.regNumber) : ''}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="vf-battery">Battery Capacity (kWh) <span class="req">*</span></label>
              <input type="number" step="0.1" min="1" max="600" id="vf-battery" class="form-control" placeholder="e.g. 35.0" value="${existing ? existing.batteryCapacity : ''}" required />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="vf-nickname">Vehicle Nickname <span class="req">*</span></label>
              <input type="text" id="vf-nickname" class="form-control" placeholder="e.g. Office Commuter" value="${existing ? EVApp.escapeHtml(existing.nickname || '') : ''}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="vf-year">Manufacturing Year (Optional)</label>
              <input type="number" min="2012" max="2027" id="vf-year" class="form-control" placeholder="e.g. 2025" value="${existing ? EVApp.escapeHtml(existing.year || '') : ''}" />
            </div>
          </div>
          <label class="checkbox-label" style="margin-top:4px;">
            <input type="checkbox" id="vf-default" ${existing && existing.isDefault ? 'checked' : ''} />
            <span>Set as Default Vehicle</span>
          </label>
          <div id="vf-error" class="form-error" style="margin-top:8px;"></div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-outline" onclick="EVApp.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="vf-save-btn">${existing ? 'Save Changes' : 'Register Vehicle'}</button>
      `
    });

    const typeEl = modal.querySelector('#vf-type');
    const connEl = modal.querySelector('#vf-connector');
    if (!existing) {
      connEl.value = RECOMMENDED_CONNECTOR[typeEl.value] || 'CCS2';
      typeEl.addEventListener('change', () => {
        connEl.value = RECOMMENDED_CONNECTOR[typeEl.value] || 'CCS2';
      });
    }

    modal.querySelector('#vf-save-btn').addEventListener('click', () => {
      const type = typeEl.value;
      const connectorType = connEl.value;
      const brand = modal.querySelector('#vf-brand').value.trim();
      const model = modal.querySelector('#vf-model').value.trim();
      const regNumber = modal.querySelector('#vf-reg').value.trim().toUpperCase();
      const batteryCapacity = parseFloat(modal.querySelector('#vf-battery').value);
      const nickname = modal.querySelector('#vf-nickname').value.trim();
      const year = modal.querySelector('#vf-year').value.trim();
      const isDefault = modal.querySelector('#vf-default').checked;
      const errEl = modal.querySelector('#vf-error');

      if (!brand || !model || !regNumber || !nickname || isNaN(batteryCapacity) || batteryCapacity <= 0) {
        errEl.textContent = 'Please fill all required fields with valid values (battery capacity > 0 kWh).';
        return;
      }

      let all = EVApp.getStorage(EVApp.KEYS.VEHICLES, []);
      const userVehicles = all.filter((v) => v.userId === user.id);
      const shouldDefault = isDefault || userVehicles.length === 0;

      if (shouldDefault) {
        all = all.map((v) => (v.userId === user.id ? { ...v, isDefault: false } : v));
      }

      if (existing) {
        all = all.map((v) =>
          v.id === existing.id
            ? { ...v, type, brand, model, regNumber, batteryCapacity, connectorType, nickname, year, isDefault: shouldDefault }
            : v
        );
        EVApp.setStorage(EVApp.KEYS.VEHICLES, all);
        EVApp.toast('Vehicle Updated', `${brand} ${model} details saved.`, 'success');
      } else {
        const newVehicle = {
          id: EVApp.generateId('VEH'),
          userId: user.id,
          type,
          brand,
          model,
          regNumber,
          batteryCapacity,
          connectorType,
          nickname,
          year,
          isDefault: shouldDefault,
          createdAt: new Date().toISOString()
        };
        all.push(newVehicle);
        EVApp.setStorage(EVApp.KEYS.VEHICLES, all);
        EVApp.setSelectedVehicle(newVehicle.id);
        EVApp.toast('Vehicle Registered', `${brand} ${model} (${connectorType}) added to your garage.`, 'success');
      }

      EVApp.closeModal();
      renderVehicles();
    });
  }

  document.getElementById('add-vehicle-btn').addEventListener('click', () => openVehicleFormModal(null));
  searchInput.addEventListener('input', renderVehicles);
  typeSelect.addEventListener('change', renderVehicles);
  connSelect.addEventListener('change', renderVehicles);

  renderVehicles();
});

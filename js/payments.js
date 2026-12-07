/* ==========================================================================
   Online Payment Processing Demo Module (payments.html)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const user = EVApp.initShell('payments', 'Online Payments (Demo)');
  if (!user) return;

  const params = new URLSearchParams(window.location.search);
  const preSessionId = params.get('session');

  const checkoutBody = document.getElementById('payment-checkout-body');
  const summaryBody = document.getElementById('payment-bill-summary');
  const historyEl = document.getElementById('payment-history-list');

  let selectedMethod = 'UPI';
  let selectedSessionId = preSessionId || null;

  function getPendingSessions() {
    return EVApp.getStorage(EVApp.KEYS.SESSIONS, []).filter(
      (s) => s.userId === user.id && s.paymentStatus !== 'Paid'
    );
  }

  function renderCheckout() {
    const pending = getPendingSessions();
    if (!pending.length) {
      checkoutBody.innerHTML = `
        <div class="empty-state" style="padding:32px 16px;">
          <div class="empty-state-icon" style="background:#DCFCE7;color:#16A34A;">${EVApp.icon('checkCircle', 28)}</div>
          <h3>All Charging Bills Paid!</h3>
          <p>You have no pending charging sessions. Complete a new charging session to test demo checkout.</p>
          <a href="charging.html" class="btn btn-primary btn-sm">Go to Charging Sessions</a>
        </div>
      `;
      summaryBody.innerHTML = `<p class="text-sm text-muted">Select a pending charging session to view itemized kWh billing details.</p>`;
      return;
    }

    if (!selectedSessionId || !pending.some((s) => s.id === selectedSessionId)) {
      selectedSessionId = pending[0].id;
    }
    const currSession = pending.find((s) => s.id === selectedSessionId);

    checkoutBody.innerHTML = `
      <form id="demo-payment-form" novalidate>
        <div class="form-group">
          <label class="form-label" for="pay-session-select">Select Pending Charging Session</label>
          <select id="pay-session-select" class="form-control">
            ${pending
              .map(
                (s) =>
                  `<option value="${s.id}" ${s.id === selectedSessionId ? 'selected' : ''}>${s.id} — ${EVApp.escapeHtml(s.vehicleName)} (${EVApp.formatINR(s.totalCost)})</option>`
              )
              .join('')}
          </select>
        </div>

        <label class="form-label" style="display:block;margin-bottom:8px;">Select Demo Payment Method</label>
        <div class="payment-methods-grid">
          ${[
            { id: 'UPI', label: 'UPI', ic: 'smartphone' },
            { id: 'Credit Card', label: 'Credit Card', ic: 'creditCard' },
            { id: 'Debit Card', label: 'Debit Card', ic: 'creditCard' },
            { id: 'Digital Wallet', label: 'Digital Wallet', ic: 'wallet' }
          ]
            .map(
              (m) => `
            <button type="button" class="payment-method-tile ${selectedMethod === m.id ? 'selected' : ''}" data-method="${m.id}">
              ${EVApp.icon(m.ic, 22)}
              <span>${m.label}</span>
            </button>`
            )
            .join('')}
        </div>

        <div id="pay-method-fields"></div>

        <label class="checkbox-label" style="margin:12px 0 18px;">
          <input type="checkbox" id="pay-simulate-fail" />
          <span class="text-sm text-muted">Simulate Payment Failure (for testing error handling)</span>
        </label>

        <div id="pay-status-banner" class="hidden" style="margin-bottom:14px;"></div>

        <button type="submit" class="btn btn-primary btn-lg btn-block" id="pay-confirm-btn">
          Confirm Demo Payment (${EVApp.formatINR(currSession.totalCost)})
        </button>
      </form>
    `;

    renderMethodFields();
    renderBillSummary(currSession);

    document.getElementById('pay-session-select').addEventListener('change', (e) => {
      selectedSessionId = e.target.value;
      renderCheckout();
    });

    checkoutBody.querySelectorAll('[data-method]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedMethod = btn.dataset.method;
        checkoutBody.querySelectorAll('[data-method]').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        renderMethodFields();
      });
    });

    document.getElementById('demo-payment-form').addEventListener('submit', (e) => {
      e.preventDefault();
      processDemoPayment(currSession);
    });
  }

  function renderMethodFields() {
    const container = document.getElementById('pay-method-fields');
    if (!container) return;

    if (selectedMethod === 'UPI') {
      container.innerHTML = `
        <div class="form-group">
          <label class="form-label" for="pay-upi-id">Demo UPI ID</label>
          <input type="text" id="pay-upi-id" class="form-control" value="demo.user@okicici" placeholder="username@upi" required />
        </div>`;
    } else if (selectedMethod === 'Credit Card' || selectedMethod === 'Debit Card') {
      container.innerHTML = `
        <div class="form-group">
          <label class="form-label" for="pay-card-num">Demo Card Number (Test Only)</label>
          <input type="text" id="pay-card-num" class="form-control" value="4111 Demo 0000 4242" required />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="pay-card-exp">Expiry (MM/YY)</label>
            <input type="text" id="pay-card-exp" class="form-control" value="12/29" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="pay-card-name">Cardholder Name</label>
            <input type="text" id="pay-card-name" class="form-control" value="${EVApp.escapeHtml(user.fullName)}" required />
          </div>
        </div>`;
    } else {
      container.innerHTML = `
        <div class="form-group">
          <label class="form-label" for="pay-wallet-name">Select Demo Digital Wallet</label>
          <select id="pay-wallet-name" class="form-control">
            <option value="VoltWallet Demo (Balance: ₹5,000)">VoltWallet Demo (Balance: ₹5,000)</option>
            <option value="PayTM Demo Wallet">PayTM Demo Wallet</option>
            <option value="Amazon Pay Demo">Amazon Pay Demo</option>
          </select>
        </div>`;
    }
  }

  function renderBillSummary(session) {
    summaryBody.innerHTML = `
      <div class="receipt-box">
        <div class="receipt-row"><span>Charging Session ID</span><strong>${EVApp.escapeHtml(session.id)}</strong></div>
        <div class="receipt-row"><span>Vehicle Details</span><strong>${EVApp.escapeHtml(session.vehicleName)} (${EVApp.escapeHtml(session.vehicleReg)})</strong></div>
        <div class="receipt-row"><span>Charging Station</span><strong>${EVApp.escapeHtml(session.stationName)}</strong></div>
        <div class="receipt-row"><span>Date</span><strong>${EVApp.formatDateDisplay(session.date)}</strong></div>
        <div class="receipt-row"><span>Energy Consumed</span><strong>${Number(session.energyKwh).toFixed(2)} kWh</strong></div>
        <div class="receipt-row"><span>Price Per kWh</span><strong>${EVApp.formatINR(session.pricePerKwh)}</strong></div>
        <div class="receipt-row"><span>Total Amount</span><strong style="color:var(--primary);font-size:1.15rem;">${EVApp.formatINR(session.totalCost)}</strong></div>
      </div>
    `;
  }

  function processDemoPayment(session) {
    const btn = document.getElementById('pay-confirm-btn');
    const banner = document.getElementById('pay-status-banner');
    const shouldFail = document.getElementById('pay-simulate-fail').checked;

    let methodDetail = 'Demo Payment';
    if (selectedMethod === 'UPI') {
      methodDetail = (document.getElementById('pay-upi-id').value || '').trim() || 'demo@upi';
    } else if (selectedMethod === 'Credit Card' || selectedMethod === 'Debit Card') {
      const card = (document.getElementById('pay-card-num').value || '').trim();
      methodDetail = `${selectedMethod} •••• ${card.slice(-4) || '4242'}`;
    } else {
      methodDetail = document.getElementById('pay-wallet-name').value;
    }

    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span> Processing Demo Payment...`;
    banner.classList.add('hidden');

    setTimeout(() => {
      const paymentRecord = {
        id: EVApp.generateId('PAY'),
        userId: user.id,
        sessionId: session.id,
        vehicleName: session.vehicleName,
        stationName: session.stationName,
        energyKwh: session.energyKwh,
        pricePerKwh: session.pricePerKwh,
        amount: session.totalCost,
        method: selectedMethod,
        methodDetail,
        status: shouldFail ? 'Failed' : 'Success',
        timestamp: new Date().toISOString(),
        receiptNo: shouldFail ? '—' : `RCPT-${new Date().getFullYear()}-${session.id.slice(-4)}`
      };

      const payments = EVApp.getStorage(EVApp.KEYS.PAYMENTS, []);
      payments.unshift(paymentRecord);
      EVApp.setStorage(EVApp.KEYS.PAYMENTS, payments);

      if (shouldFail) {
        btn.disabled = false;
        btn.textContent = `Retry Demo Payment (${EVApp.formatINR(session.totalCost)})`;
        banner.className = 'alert alert-danger';
        banner.innerHTML = `${EVApp.icon('xCircle', 18)}<div><strong>Payment Failed (Simulated):</strong> Transaction declined in demo mode. Uncheck "Simulate Payment Failure" and retry.</div>`;
        EVApp.toast('Demo Payment Failed', 'Simulated transaction was declined.', 'error');
        renderHistory();
        return;
      }

      // Mark session paid
      EVApp.updateArrayItem(EVApp.KEYS.SESSIONS, session.id, { paymentStatus: 'Paid' });

      EVApp.addNotification(
        'Payment Confirmation',
        `Payment Successful — ${EVApp.formatINR(session.totalCost)}`,
        `Receipt ${paymentRecord.receiptNo} generated via ${selectedMethod} for session ${session.id}.`
      );

      EVApp.toast('Payment Successful!', `Receipt ${paymentRecord.receiptNo} generated.`, 'success');
      showReceiptModal(paymentRecord);
      renderCheckout();
      renderHistory();
    }, 1100);
  }

  function showReceiptModal(p) {
    EVApp.openModal({
      title: `Demo Payment Receipt — ${p.receiptNo}`,
      bodyHtml: `
        <div class="alert alert-success" style="margin-bottom:16px;">
          ${EVApp.icon('checkCircle', 20)}
          <div><strong>Demo Payment Confirmed!</strong> Thank you for charging with VoltGrid EV.</div>
        </div>
        <div class="receipt-box">
          <div class="receipt-row"><span>Receipt Number</span><strong>${EVApp.escapeHtml(p.receiptNo)}</strong></div>
          <div class="receipt-row"><span>Payment ID</span><strong>${EVApp.escapeHtml(p.id)}</strong></div>
          <div class="receipt-row"><span>Charging Session</span><strong>${EVApp.escapeHtml(p.sessionId)}</strong></div>
          <div class="receipt-row"><span>Vehicle</span><strong>${EVApp.escapeHtml(p.vehicleName)}</strong></div>
          <div class="receipt-row"><span>Station</span><strong>${EVApp.escapeHtml(p.stationName)}</strong></div>
          <div class="receipt-row"><span>Energy &amp; Rate</span><strong>${p.energyKwh} kWh @ ${EVApp.formatINR(p.pricePerKwh)}/kWh</strong></div>
          <div class="receipt-row"><span>Method</span><strong>${EVApp.escapeHtml(p.method)} (${EVApp.escapeHtml(p.methodDetail)})</strong></div>
          <div class="receipt-row"><span>Paid On</span><strong>${EVApp.formatDateTimeDisplay(p.timestamp)}</strong></div>
          <div class="receipt-row"><span>Total Paid</span><strong style="color:var(--primary);">${EVApp.formatINR(p.amount)}</strong></div>
        </div>
      `,
      footerHtml: `<button type="button" class="btn btn-primary" onclick="EVApp.closeModal()">Done</button>`
    });
  }

  function renderHistory() {
    const payments = EVApp.getStorage(EVApp.KEYS.PAYMENTS, []).filter((p) => p.userId === user.id);
    if (!payments.length) {
      historyEl.innerHTML = `<div class="empty-state"><p>No payment transactions yet.</p></div>`;
      return;
    }

    historyEl.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Payment ID</th>
              <th>Session</th>
              <th>Station &amp; Vehicle</th>
              <th>Method</th>
              <th>Date</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Receipt</th>
            </tr>
          </thead>
          <tbody>
            ${payments
              .map(
                (p) => `
              <tr>
                <td><strong>${EVApp.escapeHtml(p.id)}</strong></td>
                <td>${EVApp.escapeHtml(p.sessionId)}</td>
                <td>${EVApp.escapeHtml(p.stationName)}<div class="text-xs text-muted">${EVApp.escapeHtml(p.vehicleName)}</div></td>
                <td>${EVApp.escapeHtml(p.method)}<div class="text-xs text-muted">${EVApp.escapeHtml(p.methodDetail)}</div></td>
                <td>${EVApp.formatDateTimeDisplay(p.timestamp)}</td>
                <td class="tabular-nums"><strong>${EVApp.formatINR(p.amount)}</strong></td>
                <td><span class="badge badge-${p.status === 'Success' ? 'available' : 'occupied'}">${EVApp.escapeHtml(p.status)}</span></td>
                <td>
                  ${
                    p.status === 'Success'
                      ? `<button type="button" class="btn btn-outline btn-sm" data-view-rcpt="${p.id}">View Receipt</button>`
                      : '—'
                  }
                </td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;

    historyEl.querySelectorAll('[data-view-rcpt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rec = payments.find((x) => x.id === btn.dataset.viewRcpt);
        if (rec) showReceiptModal(rec);
      });
    });
  }

  renderCheckout();
  renderHistory();
});

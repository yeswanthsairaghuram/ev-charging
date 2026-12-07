/* ==========================================================================
   Notifications Module (notifications.html)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const user = EVApp.initShell('notifications', 'Notifications');
  if (!user) return;

  const statusSel = document.getElementById('notif-filter-status');
  const typeSel = document.getElementById('notif-filter-type');
  const container = document.getElementById('notifications-container');
  const markAllBtn = document.getElementById('notif-mark-all-btn');

  function renderNotifications() {
    const all = EVApp.getUserNotifications();
    const fStatus = statusSel.value;
    const fType = typeSel.value;

    const filtered = all.filter((n) => {
      if (fStatus === 'unread' && n.read) return false;
      if (fType !== 'all' && n.type !== fType) return false;
      return true;
    });

    if (!filtered.length) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">${EVApp.icon('bell', 28)}</div>
          <h3>No notifications to show</h3>
          <p>Updates from reservations, charging sessions, and payments will appear here.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered
      .map((n) => {
        const st = EVApp.getNotificationStyle(n.type);
        return `
        <div class="notif-item-card ${n.read ? '' : 'unread'}">
          <div class="notif-type-icon" style="background:${st.bg};color:${st.color};">${EVApp.icon(st.icon, 20)}</div>
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong style="color:var(--secondary);font-size:0.95rem;">${EVApp.escapeHtml(n.title)}</strong>
              <span class="badge badge-neutral">${EVApp.escapeHtml(n.type)}</span>
              ${!n.read ? '<span class="badge badge-available">Unread</span>' : ''}
            </div>
            <p class="text-sm text-muted" style="margin-top:4px;">${EVApp.escapeHtml(n.description)}</p>
            <div class="text-xs text-muted" style="margin-top:6px;">${EVApp.formatDateTimeDisplay(n.timestamp)}</div>
          </div>
          <div style="display:flex;gap:6px;flex-shrink:0;">
            ${
              !n.read
                ? `<button type="button" class="btn btn-soft btn-sm" data-read="${n.id}">Mark Read</button>`
                : ''
            }
            <button type="button" class="btn btn-ghost btn-sm" style="color:#DC2626;" data-del="${n.id}" aria-label="Delete notification">${EVApp.icon('trash', 16)}</button>
          </div>
        </div>`;
      })
      .join('');

    container.querySelectorAll('[data-read]').forEach((btn) => {
      btn.addEventListener('click', () => {
        EVApp.markNotificationRead(btn.dataset.read);
        renderNotifications();
      });
    });

    container.querySelectorAll('[data-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        EVApp.deleteNotification(btn.dataset.del);
        EVApp.toast('Deleted', 'Notification removed.', 'info');
        renderNotifications();
      });
    });
  }

  markAllBtn.addEventListener('click', () => {
    EVApp.markAllNotificationsRead();
    EVApp.toast('All Caught Up', 'All notifications marked as read.', 'success');
    renderNotifications();
  });

  statusSel.addEventListener('change', renderNotifications);
  typeSel.addEventListener('change', renderNotifications);

  renderNotifications();
});

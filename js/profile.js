/* ==========================================================================
   Profile Management Module (profile.html)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  let user = EVApp.initShell('profile', 'My Profile');
  if (!user) return;

  const avatarEl = document.getElementById('prof-avatar');
  const dispNameEl = document.getElementById('prof-display-name');
  const dispEmailEl = document.getElementById('prof-display-email');
  const memberEl = document.getElementById('prof-member-since');

  const nameInput = document.getElementById('prof-name');
  const emailInput = document.getElementById('prof-email');
  const phoneInput = document.getElementById('prof-phone');
  const cityInput = document.getElementById('prof-city');
  const infoErr = document.getElementById('prof-info-err');
  const passErr = document.getElementById('prof-pass-err');

  function populateProfile() {
    user = EVApp.getCurrentUser();
    const initials = user.fullName
      .split(' ')
      .map((p) => p[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

    avatarEl.textContent = initials;
    dispNameEl.textContent = user.fullName;
    dispEmailEl.textContent = user.email;
    memberEl.textContent = `Member since ${EVApp.formatDateDisplay(user.createdAt)}`;

    nameInput.value = user.fullName;
    emailInput.value = user.email;
    phoneInput.value = user.phone || '';
    cityInput.value = user.city || '';
  }

  document.getElementById('profile-info-form').addEventListener('submit', (e) => {
    e.preventDefault();
    infoErr.textContent = '';

    const fullName = nameInput.value.trim();
    const email = emailInput.value.trim().toLowerCase();
    const phone = phoneInput.value.trim();
    const city = cityInput.value.trim();

    if (fullName.length < 3) {
      infoErr.textContent = 'Full name must be at least 3 characters.';
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      infoErr.textContent = 'Please enter a valid email address.';
      return;
    }
    if (!/^[+\d][\d\s-]{8,15}$/.test(phone)) {
      infoErr.textContent = 'Please enter a valid phone number.';
      return;
    }

    const users = EVApp.getStorage(EVApp.KEYS.USERS, []);
    if (users.some((u) => u.email.toLowerCase() === email && u.id !== user.id)) {
      infoErr.textContent = 'Another account is already using this email address.';
      return;
    }

    const updatedUsers = users.map((u) =>
      u.id === user.id ? { ...u, fullName, email, phone, city } : u
    );
    EVApp.setStorage(EVApp.KEYS.USERS, updatedUsers);

    EVApp.toast('Profile Updated', 'Your personal details have been saved.', 'success');
    EVApp.initShell('profile', 'My Profile');
    populateProfile();
  });

  document.getElementById('profile-password-form').addEventListener('submit', (e) => {
    e.preventDefault();
    passErr.textContent = '';

    const currPass = document.getElementById('prof-curr-pass').value;
    const newPass = document.getElementById('prof-new-pass').value;
    const confPass = document.getElementById('prof-conf-pass').value;

    const latestUser = EVApp.getCurrentUser();
    if (currPass !== latestUser.password) {
      passErr.textContent = 'Current password is incorrect.';
      return;
    }
    if (newPass.length < 6) {
      passErr.textContent = 'New password must be at least 6 characters.';
      return;
    }
    if (newPass !== confPass) {
      passErr.textContent = 'New password and confirmation do not match.';
      return;
    }

    const users = EVApp.getStorage(EVApp.KEYS.USERS, []).map((u) =>
      u.id === latestUser.id ? { ...u, password: newPass } : u
    );
    EVApp.setStorage(EVApp.KEYS.USERS, users);
    document.getElementById('profile-password-form').reset();
    EVApp.toast('Password Changed', 'Your demo password has been updated.', 'success');
  });

  document.getElementById('reset-demo-data-btn').addEventListener('click', () => {
    EVApp.confirmDialog({
      title: 'Reset All Demo Data',
      message: 'This will restore all sample vehicles, charging stations, reservations, sessions, payments, and notifications to defaults and sign you out.',
      confirmText: 'Reset Demo Data',
      danger: true,
      onConfirm: () => {
        Object.values(EVApp.KEYS).forEach((k) => localStorage.removeItem(k));
        EVApp.seedDemoDataIfNeeded();
        window.location.href = 'login.html';
      }
    });
  });

  populateProfile();
});

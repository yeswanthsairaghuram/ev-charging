/* ==========================================================================
   Authentication Module (login.html & register.html)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  EVApp.seedDemoDataIfNeeded();

  // Password visibility toggles
  document.querySelectorAll('.password-toggle').forEach((btn) => {
    btn.innerHTML = EVApp.icon('eye', 17);
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      const input = document.getElementById(targetId);
      if (!input) return;
      const isPass = input.type === 'password';
      input.type = isPass ? 'text' : 'password';
      btn.innerHTML = EVApp.icon(isPass ? 'eyeOff' : 'eye', 17);
    });
  });

  // Login Form
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    EVApp.redirectIfAuthenticated();

    const emailEl = document.getElementById('login-email');
    const passEl = document.getElementById('login-password');
    const rememberEl = document.getElementById('login-remember');
    const alertEl = document.getElementById('login-alert');

    const fillDemoBtn = document.getElementById('fill-demo-btn');
    if (fillDemoBtn) {
      fillDemoBtn.addEventListener('click', () => {
        emailEl.value = 'demo@voltgrid.in';
        passEl.value = 'Demo@123';
        rememberEl.checked = true;
        EVApp.toast('Demo Credentials Filled', 'Click Sign In to access the dashboard.', 'info');
      });
    }

    const forgotLink = document.getElementById('forgot-password-link');
    if (forgotLink) {
      forgotLink.addEventListener('click', (e) => {
        e.preventDefault();
        const modal = EVApp.openModal({
          title: 'Reset Demo Password',
          size: 'modal-sm',
          bodyHtml: `
            <p class="text-sm text-muted" style="margin-bottom:14px;">Enter your registered email to set a new demo password.</p>
            <div class="form-group">
              <label class="form-label" for="reset-email">Registered Email</label>
              <input type="email" id="reset-email" class="form-control" placeholder="e.g. demo@voltgrid.in" value="${EVApp.escapeHtml(emailEl.value)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="reset-new-pass">New Password (min 6 chars)</label>
              <input type="password" id="reset-new-pass" class="form-control" placeholder="Enter new password" />
            </div>
            <div id="reset-error" class="form-error"></div>
          `,
          footerHtml: `
            <button type="button" class="btn btn-outline" onclick="EVApp.closeModal()">Cancel</button>
            <button type="button" class="btn btn-primary" id="confirm-reset-btn">Update Password</button>
          `
        });

        modal.querySelector('#confirm-reset-btn').addEventListener('click', () => {
          const rEmail = modal.querySelector('#reset-email').value.trim().toLowerCase();
          const rPass = modal.querySelector('#reset-new-pass').value;
          const errEl = modal.querySelector('#reset-error');
          if (!rEmail || rPass.length < 6) {
            errEl.textContent = 'Please provide a valid email and at least 6 characters.';
            return;
          }
          const users = EVApp.getStorage(EVApp.KEYS.USERS, []);
          const idx = users.findIndex((u) => u.email.toLowerCase() === rEmail);
          if (idx === -1) {
            errEl.textContent = 'No account found with this email address.';
            return;
          }
          users[idx].password = rPass;
          EVApp.setStorage(EVApp.KEYS.USERS, users);
          EVApp.closeModal();
          EVApp.toast('Password Updated', 'You can now log in with your new password.', 'success');
        });
      });
    }

    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      alertEl.classList.add('hidden');

      const email = emailEl.value.trim().toLowerCase();
      const password = passEl.value;
      const emailErr = document.getElementById('login-email-err');
      const passErr = document.getElementById('login-password-err');
      emailErr.textContent = '';
      passErr.textContent = '';

      let valid = true;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        emailErr.textContent = 'Please enter a valid email address.';
        valid = false;
      }
      if (!password) {
        passErr.textContent = 'Password is required.';
        valid = false;
      }
      if (!valid) return;

      const users = EVApp.getStorage(EVApp.KEYS.USERS, []);
      const user = users.find((u) => u.email.toLowerCase() === email && u.password === password);

      if (!user) {
        alertEl.textContent = 'Invalid email or password. Try the demo credentials below.';
        alertEl.classList.remove('hidden');
        return;
      }

      EVApp.setStorage(EVApp.KEYS.SESSION, {
        userId: user.id,
        rememberMe: rememberEl.checked,
        loggedInAt: new Date().toISOString()
      });

      EVApp.toast('Welcome back!', `Signed in as ${user.fullName}`, 'success');
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 450);
    });
  }

  // Registration Form
  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    EVApp.redirectIfAuthenticated();

    registerForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const name = document.getElementById('reg-name').value.trim();
      const email = document.getElementById('reg-email').value.trim().toLowerCase();
      const phone = document.getElementById('reg-phone').value.trim();
      const password = document.getElementById('reg-password').value;
      const confirmPass = document.getElementById('reg-confirm').value;

      const errs = {
        name: document.getElementById('reg-name-err'),
        email: document.getElementById('reg-email-err'),
        phone: document.getElementById('reg-phone-err'),
        password: document.getElementById('reg-password-err'),
        confirm: document.getElementById('reg-confirm-err')
      };
      Object.values(errs).forEach((el) => (el.textContent = ''));

      let valid = true;
      if (name.length < 3) {
        errs.name.textContent = 'Full name must be at least 3 characters.';
        valid = false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errs.email.textContent = 'Please enter a valid email address.';
        valid = false;
      }
      if (!/^[+\d][\d\s-]{8,15}$/.test(phone)) {
        errs.phone.textContent = 'Enter a valid phone number (e.g. +91 98765 43210).';
        valid = false;
      }
      if (password.length < 6) {
        errs.password.textContent = 'Password must be at least 6 characters.';
        valid = false;
      }
      if (password !== confirmPass) {
        errs.confirm.textContent = 'Passwords do not match.';
        valid = false;
      }

      if (!valid) return;

      const users = EVApp.getStorage(EVApp.KEYS.USERS, []);
      if (users.some((u) => u.email.toLowerCase() === email)) {
        errs.email.textContent = 'An account with this email already exists.';
        return;
      }

      const newUser = {
        id: EVApp.generateId('USR'),
        fullName: name,
        email,
        phone,
        password,
        city: 'Bengaluru',
        createdAt: new Date().toISOString()
      };

      users.push(newUser);
      EVApp.setStorage(EVApp.KEYS.USERS, users);

      // Welcome notification for new user
      const notifs = EVApp.getStorage(EVApp.KEYS.NOTIFICATIONS, []);
      notifs.unshift({
        id: EVApp.generateId('NTF'),
        userId: newUser.id,
        type: 'Station Availability Update',
        title: 'Welcome to VoltGrid EV!',
        description: 'Register your electric vehicle first to discover compatible charging hubs.',
        timestamp: new Date().toISOString(),
        read: false
      });
      EVApp.setStorage(EVApp.KEYS.NOTIFICATIONS, notifs);

      const successBanner = document.getElementById('register-success');
      if (successBanner) {
        successBanner.classList.remove('hidden');
      }
      EVApp.toast('Account Created!', 'Redirecting to login page...', 'success');

      setTimeout(() => {
        window.location.href = 'login.html';
      }, 1200);
    });
  }
});

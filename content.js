// Jitsi Auto Login - Content Script

let isEnabled = true;
let cooldown = false;
let lastUrl = location.href;

// Load initial config
chrome.storage.local.get(['enabled'], (result) => {
  if (result.enabled !== undefined) {
    isEnabled = result.enabled;
  }
  console.log(`[Jitsi Auto Login] Initialized. Enabled: ${isEnabled}`);
});

// Listen for updates from popup
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'local' && changes.enabled) {
    isEnabled = changes.enabled.newValue;
  }
});

// Periodically check for URL changes to reset clicked markers
setInterval(() => {
  if (location.href !== lastUrl) {
    lastUrl = location.href;
    document.querySelectorAll('[data-jitsi-clicked]').forEach(el => {
      el.removeAttribute('data-jitsi-clicked');
    });
  }
}, 1000);

// Helper to log action to Chrome storage
function logAction(message) {
  const timestamp = new Date().toLocaleTimeString();
  console.log(`[Jitsi Auto Login] [${timestamp}] ${message}`);
  chrome.runtime.sendMessage({ action: 'log', message: message }, () => {
    if (chrome.runtime.lastError) {
      // Ignore errors when background is disconnected
    }
  });
}

// Find "Join Meeting" button
function findJoinMeetingButton() {
  const btn = document.querySelector('[data-testid="prejoin.joinMeeting"]');
  if (btn) return btn;

  const buttons = document.querySelectorAll('button, [role="button"], a');
  for (const b of buttons) {
    if (b.offsetWidth === 0 || b.offsetHeight === 0) continue;
    const text = b.textContent.trim().toLowerCase();
    if (text === 'join meeting' || text === 'join' || text === 'join room') {
      return b;
    }
  }
  return null;
}

// Find the host "Log-in" button (opens the credentials modal)
function findFirstLoginButton() {
  if (document.getElementById('login-dialog-password') || document.querySelector('input[type="password"]')) {
    return null;
  }

  const buttons = document.querySelectorAll('button, [role="button"], a');
  for (const b of buttons) {
    if (b.offsetWidth === 0 || b.offsetHeight === 0) continue;
    const text = b.textContent.trim().toLowerCase();
    if (text === 'log-in' || text === 'login' || text === 'i am the host') {
      return b;
    }
  }
  return null;
}

// Locate login inputs and container
function getAuthForm() {
  const pwdInput = document.getElementById('login-dialog-password') || document.querySelector('input[type="password"]');
  const userInput = document.getElementById('login-dialog-username') || document.querySelector('input[name="username"]');
  
  if (!pwdInput || !userInput) return null;

  const container = pwdInput.closest('[role="dialog"], .modal, form') || pwdInput.parentElement;
  return { userInput, pwdInput, container };
}

// Find the credentials submit button
function findSecondLoginButton() {
  return document.getElementById('modal-dialog-ok-button');
}

// Synchronize value with React state natively
function syncValueWithReact(element, value) {
  if (!element) return;

  const valueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
  if (valueSetter) {
    valueSetter.call(element, value);
  } else {
    element.value = value;
  }

  const tracker = element._valueTracker;
  if (tracker) {
    tracker.setValue(value + '_trigger');
  }

  element.dispatchEvent(new Event('input', { bubbles: true }));
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

// Cooldown helper
function triggerCooldown(ms) {
  cooldown = true;
  setTimeout(() => {
    cooldown = false;
  }, ms);
}

// Main automation loop
function runIteration() {
  if (!isEnabled || cooldown) return;

  chrome.storage.local.get(['savedUsername', 'savedPassword', 'savedName'], (store) => {
    if (!isEnabled || cooldown) return;

    // 1. Join meeting screen
    const joinBtn = findJoinMeetingButton();
    if (joinBtn && !joinBtn.hasAttribute('data-jitsi-clicked')) {
      const nameInput = document.getElementById('premeeting-name-input') ||
                        document.querySelector('input[placeholder="Enter your name"]') ||
                        document.querySelector('input[aria-label="Enter your name"]');
      const savedName = store.savedName || '';

      if (nameInput && savedName && nameInput.value !== savedName) {
        logAction(`Filling display name: "${savedName}"`);
        syncValueWithReact(nameInput, savedName);
        triggerCooldown(300);
        return;
      }

      const isDisabled = joinBtn.disabled || joinBtn.getAttribute('aria-disabled') === 'true';
      if (!isDisabled) {
        joinBtn.setAttribute('data-jitsi-clicked', 'true');
        logAction('Clicking "Join Meeting" button...');
        joinBtn.click();
        triggerCooldown(2000);
        return;
      }
    }

    // 2. Open credentials form modal
    const firstLoginBtn = findFirstLoginButton();
    if (firstLoginBtn && !firstLoginBtn.hasAttribute('data-jitsi-clicked')) {
      firstLoginBtn.setAttribute('data-jitsi-clicked', 'true');
      logAction('Clicking "Log-in" to open credentials form...');
      firstLoginBtn.click();
      triggerCooldown(2000);
      return;
    }

    // 3. Populate form and submit
    const form = getAuthForm();
    if (form) {
      const { userInput, pwdInput } = form;
      const savedUser = store.savedUsername || '';
      const savedPass = store.savedPassword || '';

      const userVal = userInput.value.trim() || savedUser;
      const pwdVal = pwdInput.value.trim() || savedPass;

      if (userVal.length > 0 && pwdVal.length > 0) {
        const submitBtn = findSecondLoginButton();
        if (submitBtn && !submitBtn.hasAttribute('data-jitsi-clicked')) {
          submitBtn.setAttribute('data-jitsi-clicked', 'true');
          logAction('Syncing credentials and logging in...');

          // Sync values with React
          syncValueWithReact(userInput, userVal);
          syncValueWithReact(pwdInput, pwdVal);

          // Submit the form
          setTimeout(() => {
            submitBtn.click();
            logAction('Submitted login form.');
          }, 100);

          triggerCooldown(3000);
        }
      } else {
        // Focus the field once on load to show cursor and request autofill if no saved credentials
        if (document.activeElement !== userInput && document.activeElement !== pwdInput && !userInput.hasAttribute('data-jitsi-focused')) {
          userInput.setAttribute('data-jitsi-focused', 'true');
          userInput.focus();
        }
      }
    }
  });
}

// Start polling
setInterval(runIteration, 500);
logAction('Jitsi Auto Login extension active.');

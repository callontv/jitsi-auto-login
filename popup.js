// Jitsi Auto Login - Popup Script

const whitelistedDomains = ['meet.callontv.com', 'meet.jit.si'];

document.addEventListener('DOMContentLoaded', () => {
  const enableToggle = document.getElementById('enableToggle');
  const statusBadge = document.getElementById('statusBadge');
  const statusText = statusBadge.querySelector('.status-text');
  const currentSite = document.getElementById('currentSite');
  const logContainer = document.getElementById('logContainer');
  const emptyState = document.getElementById('emptyState');
  const btnClearLogs = document.getElementById('btnClearLogs');

  // Credentials elements
  const btnToggleCreds = document.getElementById('btnToggleCreds');
  const credsChevron = document.getElementById('credsChevron');
  const credsBody = document.getElementById('credsBody');
  const credsName = document.getElementById('credsName');
  const credsUser = document.getElementById('credsUser');
  const credsPass = document.getElementById('credsPass');
  const btnSaveCreds = document.getElementById('btnSaveCreds');
  const saveStatus = document.getElementById('saveStatus');

  // 1. Retrieve initial status and saved credentials
  chrome.storage.local.get(['enabled', 'logs', 'savedUsername', 'savedPassword', 'savedName'], (result) => {
    const isEnabled = result.enabled !== false; // default true
    enableToggle.checked = isEnabled;
    updateStatusUI(isEnabled);
    renderLogs(result.logs || []);

    // Populate credentials
    if (result.savedName) credsName.value = result.savedName;
    if (result.savedUsername) credsUser.value = result.savedUsername;
    if (result.savedPassword) credsPass.value = result.savedPassword;
  });

  // 2. Query and display current tab URL info
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs && tabs[0] && tabs[0].url) {
      try {
        const url = new URL(tabs[0].url);
        const domain = url.hostname;
        currentSite.textContent = domain;

        // Visual match verification
        const isMatched = whitelistedDomains.some(d => domain === d || domain.endsWith('.' + d));
        const siteCard = document.querySelector('.site-card');
        const siteIcon = document.querySelector('.site-icon');
        
        if (isMatched) {
          siteCard.style.borderColor = 'rgba(16, 185, 129, 0.25)';
          siteCard.style.boxShadow = '0 0 12px rgba(16, 185, 129, 0.05)';
          siteIcon.style.color = '#10B981'; // Active Emerald green
        } else {
          siteCard.style.borderColor = 'var(--border-card)';
          siteCard.style.boxShadow = 'none';
          siteIcon.style.color = 'var(--text-dark)'; // Greyed out
        }
      } catch (err) {
        currentSite.textContent = 'Extension Page';
      }
    } else {
      currentSite.textContent = 'None';
    }
  });

  // 3. Handle state toggle changes
  enableToggle.addEventListener('change', (e) => {
    const isChecked = e.target.checked;
    chrome.storage.local.set({ enabled: isChecked }, () => {
      updateStatusUI(isChecked);
    });
  });

  // 4. Handle clearing of activity logs
  btnClearLogs.addEventListener('click', () => {
    chrome.storage.local.set({ logs: [] }, () => {
      renderLogs([]);
    });
  });

  // 5. Toggle Credentials Accordion
  btnToggleCreds.addEventListener('click', () => {
    credsBody.classList.toggle('collapsed');
    credsChevron.classList.toggle('rotate');
  });

  // 6. Save Credentials
  btnSaveCreds.addEventListener('click', () => {
    const name = credsName.value.trim();
    const user = credsUser.value.trim();
    const pass = credsPass.value.trim();

    chrome.storage.local.set({
      savedName: name,
      savedUsername: user,
      savedPassword: pass
    }, () => {
      saveStatus.textContent = 'Saved successfully!';
      saveStatus.className = 'save-status success';
      setTimeout(() => {
        saveStatus.textContent = '';
      }, 2000);
    });
  });

  // 7. Watch for real-time storage changes (e.g. content script adding logs)
  chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local') {
      if (changes.logs) {
        renderLogs(changes.logs.newValue || []);
      }
      if (changes.enabled) {
        const isEnabled = changes.enabled.newValue;
        enableToggle.checked = isEnabled;
        updateStatusUI(isEnabled);
      }
    }
  });

  // Function to update header status badge
  function updateStatusUI(enabled) {
    if (enabled) {
      statusBadge.classList.remove('disabled');
      statusText.textContent = 'Active';
    } else {
      statusBadge.classList.add('disabled');
      statusText.textContent = 'Disabled';
    }
  }

  // Function to render logs list
  function renderLogs(logs) {
    // Clear existing logs (except empty state)
    const logItems = logContainer.querySelectorAll('.log-item');
    logItems.forEach(item => item.remove());

    if (logs.length === 0) {
      emptyState.style.display = 'flex';
      return;
    }

    emptyState.style.display = 'none';

    logs.forEach(log => {
      const logItem = document.createElement('div');
      logItem.className = 'log-item';

      const meta = document.createElement('div');
      meta.className = 'log-meta';

      const time = document.createElement('span');
      time.className = 'log-time';
      time.textContent = log.timestamp;

      const url = document.createElement('span');
      url.className = 'log-url';
      url.textContent = log.url;
      url.title = log.url;

      meta.appendChild(time);
      meta.appendChild(url);

      const msg = document.createElement('p');
      msg.className = 'log-message';
      msg.textContent = log.message;

      logItem.appendChild(meta);
      logItem.appendChild(msg);

      logContainer.appendChild(logItem);
    });
  }
});

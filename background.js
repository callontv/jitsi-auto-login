// Jitsi Auto Login - Background Service Worker

// Initialize configuration on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(['enabled', 'logs'], (result) => {
    if (result.enabled === undefined) {
      chrome.storage.local.set({ enabled: true });
      updateBadge(true);
    } else {
      updateBadge(result.enabled);
    }
    if (result.logs === undefined) {
      chrome.storage.local.set({ logs: [] });
    }
  });
  console.log('[Jitsi Auto Login] Background service worker initialized.');
});

// Helper to update badge indicator
function updateBadge(enabled) {
  const text = enabled ? 'ON' : 'OFF';
  const color = enabled ? '#10B981' : '#EF4444'; // Emerald Green vs Crimson Red
  
  chrome.action.setBadgeText({ text: text });
  chrome.action.setBadgeBackgroundColor({ color: color });
}

// Watch state changes to update the badge in real-time
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'local' && changes.enabled) {
    updateBadge(changes.enabled.newValue);
  }
});

// Listen for log requests from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'log') {
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const logEntry = {
      timestamp: timestamp,
      message: request.message,
      url: sender.tab && sender.tab.url ? new URL(sender.tab.url).hostname : 'background'
    };

    chrome.storage.local.get(['logs'], (result) => {
      let logs = result.logs || [];
      logs.unshift(logEntry);
      if (logs.length > 50) {
        logs = logs.slice(0, 50); // Cap at 50 logs to save space
      }
      chrome.storage.local.set({ logs: logs }, () => {
        sendResponse({ success: true });
      });
    });
    return true; // Keep message channel open for async response
  }
});

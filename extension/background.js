let keyboardEnabled = false;
let injectedTabs = new Set();

// Listen for popup messages
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "toggleKeyboard") {
    keyboardEnabled = !keyboardEnabled; // toggle global state
    console.log("Keyboard enabled:", keyboardEnabled);

    if (keyboardEnabled) {
      // Inject into all existing tabs
      chrome.tabs.query({}, (tabs) => {
        for (const tab of tabs) {
          // Only inject into scriptable HTTP/HTTPS pages
          if (tab.url.startsWith("http://") || tab.url.startsWith("https://")) {
            injectKeyboard(tab.id);
          }
        }
      });
    }

    sendResponse({ success: true, enabled: keyboardEnabled });
    return true;
  }
});

// Inject keyboard into a specific tab
async function injectKeyboard(tabId) {
  if (injectedTabs.has(tabId)) return;

  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["script.js"]
    });
    injectedTabs.add(tabId);
    console.log("✅ Keyboard injected into tab", tabId);
  } catch (err) {
    // Only log errors that are meaningful; suppress frame removal errors
    if (!err.message.includes("Frame with ID 0 was removed")) {
      console.error("❌ Failed to inject keyboard into tab", tabId, err);
    }
  }
}

// Inject into new tabs/pages automatically if enabled
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (keyboardEnabled && changeInfo.status === "complete") {
    if (tab.url.startsWith("http://") || tab.url.startsWith("https://")) {
      injectKeyboard(tabId);
    }
  }
});

// Clean up injectedTabs when tab is closed
chrome.tabs.onRemoved.addListener((tabId) => {
  injectedTabs.delete(tabId);
});

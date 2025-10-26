const toggleButton = document.getElementById("toggleKeyboard");
const statusDiv = document.getElementById("status");

toggleButton.addEventListener("click", async () => {
  // Get active tab
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab || tab.url.startsWith("chrome://") || tab.url.startsWith("edge://")) {
    statusDiv.textContent = "Cannot inject keyboard on system pages.";
    return;
  }

  chrome.runtime.sendMessage({ action: "toggleKeyboard" }, (response) => {
    if (chrome.runtime.lastError) {
      statusDiv.textContent = "Error: " + chrome.runtime.lastError.message;
      return;
    }

    if (response?.success) {
      if (response.enabled) {
        statusDiv.textContent = "✅ ENABLED!";
        toggleButton.textContent = "Disable Keyboard";
      } else {
        statusDiv.textContent = "❌ DISABLED!";
        toggleButton.textContent = "Enable Keyboard";
      }
    } else {
      statusDiv.textContent = "❌ Failed to toggle keyboard";
    }
  });
});

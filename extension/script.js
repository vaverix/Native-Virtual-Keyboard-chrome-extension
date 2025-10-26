(() => {
  let keyboard;
  let input;
  let inputList = [];
  let currentKey;
  let currentTooltip;
  let currentKeyboard;
  let shiftOption = 1;
  let timerId;

  async function setup() {
    let baseUrl = "";
    if (chrome?.runtime?.getURL) {
      baseUrl = chrome.runtime.getURL("");
    }

    // Load CSS dynamically
    const cssText = await fetch(baseUrl + "style.css").then(r => r.text());
    const styleEl = document.createElement("style");
    styleEl.textContent = cssText;
    document.head.appendChild(styleEl);

    // Load keyboard HTML
    const htmlText = await fetch(baseUrl + "keyboard.html").then(r => r.text());
    const parser = new DOMParser();
    const htmlDoc = parser.parseFromString(htmlText, "text/html");
    keyboard = htmlDoc.body.firstElementChild;

    // Fix image paths
    keyboard.querySelectorAll("img").forEach(img => {
      img.src = baseUrl + img.getAttribute("src");
    });

    // Bind events
    keyboard.addEventListener("mousedown", onMouseDown);
    keyboard.addEventListener("mouseup", onMouseUp);
    keyboard.addEventListener("mousemove", onMouseMove);

    hideKeyboard();
    setKeyboard(1);

    // Add to body
    document.body.appendChild(keyboard);

    // Watch for focus/blur on inputs
    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", onBlur);

    inputList = Array.from(
      document.querySelectorAll(
        "input[type=text], textarea, input[type=password], input:not([type])"
      )
    );
  }

  function onFocus(e) {
    if (!e.target.matches("input[type=text], textarea, input[type=password], input:not([type])"))
      return;

    input = e.target;
    input.addEventListener("input", onInputChange);
    updateEnterOption();
    showKeyboard();
  }

  function onBlur(e) {
    if (input) input.removeEventListener("input", onInputChange);
    input = null;
    hideKeyboard();
  }

  function onInputChange() {
    const tkInput = document.getElementById("tk-inputtext");
    if (tkInput) tkInput.textContent = input.value;
  }

  function showKeyboard() {
    setKeyboard(1);
    keyboard.style.display = "block";
    const kbHeight = keyboard.offsetHeight;
    const booklet = document.getElementById("booklet");
    const dialogButtons = document.querySelector("#booklet #dialog_buttons");
    if (booklet) booklet.style.paddingBottom = kbHeight + "px";
    if (dialogButtons) dialogButtons.style.bottom = kbHeight + "px";
  }

  function hideKeyboard() {
    if (keyboard) keyboard.style.display = "none";
    const booklet = document.getElementById("booklet");
    const dialogButtons = document.querySelector("#booklet #dialog_buttons");
    if (booklet) booklet.style.paddingBottom = "0px";
    if (dialogButtons) dialogButtons.style.bottom = "0px";
  }

  function onMouseDown(e) {
    e.preventDefault();
    setCurrentKey(e.target.closest("[data-key]"));
    clearTimeout(timerId);
    timerId = setTimeout(showTooltip, 500);
  }

  function onMouseUp() {
    processKey();
    setCurrentKey(null);
    hideTooltip();
  }

  function onMouseMove(e) {
    if (currentTooltip) updateTooltip(e.pageX);
  }

  function showTooltip() {
    hideTooltip();
    if (!currentKey) return;

    currentTooltip = document.getElementById("tooltip_" + getKeyValue());
    if (currentTooltip) {
      currentTooltip.style.display = "block";
      updateTooltip(currentKey.getBoundingClientRect().left);
    }
  }

  function hideTooltip() {
    if (currentTooltip) currentTooltip.style.display = "none";
    currentTooltip = null;
  }

  function updateTooltip(mouseX) {
    if (!currentTooltip) return;
    const buttons = Array.from(currentTooltip.children);
    let index = 0;
    for (let i = 0; i < buttons.length; i++) {
      const rect = buttons[i].getBoundingClientRect();
      if (rect.left < mouseX) index = i;
      else break;
    }
    setCurrentKey(buttons[index]);
  }

  function setCurrentKey(newKey) {
    if (currentKey) currentKey.classList.remove("active");
    currentKey = newKey;
    if (currentKey) currentKey.classList.add("active");
  }

  function getKeyValue() {
    return currentKey ? currentKey.getAttribute("data-key") : null;
  }

  function setNativeValue(inputEl, keyCode) {
    inputEl.dispatchEvent(new Event("change", { bubbles: true }));
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));
    inputEl.dispatchEvent(new KeyboardEvent("keydown", { keyCode, which: keyCode, bubbles: true }));
  }

  function processKey() {
    const key = getKeyValue();
    if (!key || !input) return;

    switch (key) {
      case "changeKeyboard":
        setKeyboard(currentKey.getAttribute("data-keyboardId"));
        break;

      case "shift":
        setShiftOption(shiftOption + 1);
        break;

      case "enter":
        const index = inputList.indexOf(input);
        if (index === inputList.length - 1) {
          const form = input.closest("form");
          if (form) form.submit();
        } else {
          inputList[index + 1].focus();
        }
        setShiftOption(1);
        setNativeValue(input, 13);
        break;

      case "backspace":
        let pos = input.selectionStart;
        let posEnd = input.selectionEnd;
        if (posEnd === pos) pos -= 1;
        input.value = input.value.slice(0, pos) + input.value.slice(posEnd);
        input.selectionStart = pos;
        input.selectionEnd = pos;
        if (shiftOption === 2) setShiftOption(1);
        setNativeValue(input, 8);
        break;

      default:
        let ch = key;
        if (shiftOption > 1) ch = ch.toUpperCase();
        const start = input.selectionStart;
        const end = input.selectionEnd;
        input.value = input.value.slice(0, start) + ch + input.value.slice(end);
        input.selectionStart = input.selectionEnd = start + 1;
        if (shiftOption === 2) setShiftOption(1);
        setNativeValue(input, ch.charCodeAt(0));
        break;
    }
  }

  function setKeyboard(keyboardId) {
    if (currentKeyboard) currentKeyboard.style.display = "none";
    currentKeyboard = document.getElementById("keyboard-" + keyboardId);
    if (currentKeyboard) currentKeyboard.style.display = "block";
    setShiftOption(1);
  }

  function setShiftOption(newOption) {
    if (shiftOption === newOption) return;
    document.querySelectorAll(".shift").forEach(el => {
      el.classList.remove("option-" + shiftOption);
    });
    shiftOption = newOption > 3 ? 1 : newOption;
    document.querySelectorAll(".shift").forEach(el => {
      el.classList.add("option-" + shiftOption);
    });

    const fn = shiftOption > 1 ? toUpperCase : toLowerCase;
    document.querySelectorAll(".hasCaps").forEach(fn);
  }

  function toUpperCase(el) {
    el.textContent = el.textContent.toUpperCase();
  }

  function toLowerCase(el) {
    el.textContent = el.textContent.toLowerCase();
  }

  function updateEnterOption() {
    if (!input) return;
    const index = inputList.indexOf(input);
    document.querySelectorAll(".enter").forEach(el => {
      el.classList.toggle("option-1", index !== inputList.length - 1);
      el.classList.toggle("option-2", index === inputList.length - 1);
    });
  }

  setup();
})();

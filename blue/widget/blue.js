(function () {
  "use strict";

  var cfg = window.BlueConfig || {};
  var pageId = cfg.pageId || "home";
  var apiUrl = (cfg.apiUrl || "").replace(/\/$/, "");

  if (!apiUrl) {
    console.error("Blue: apiUrl is required in window.BlueConfig");
    return;
  }

  // ── State ──
  var consentGiven = false;
  var messages = []; // conversation history for Claude
  var isOpen = false;
  var loading = false;
  var config = null;

  // ── Colors — Denim City palette ──
  var C = {
    primary: "#1200CC",    // DC Blue
    bubble: "#FFE0DB",     // DC Pink
    bubbleText: "#1200CC", // DC Blue
    white: "#ffffff",
    border: "#1200CC20",   // DC Blue at low opacity
    consent: "#FFE0DB",    // DC Pink
    consentText: "#1200CC99", // DC Blue at 60%
    error: "#FF2B2B",      // DC Red
    errorBg: "#FFE0DB"     // DC Pink
  };

  // ── Styles ──
  var STYLES = "\n\
.blue-launcher{position:fixed;bottom:20px;right:20px;width:56px;height:56px;border-radius:50%;background:" + C.primary + ";color:" + C.white + ";border:none;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.2);z-index:99998;display:flex;align-items:center;justify-content:center;font-size:22px;transition:transform .2s;font-family:-apple-system,system-ui,sans-serif}\n\
.blue-launcher:hover{transform:scale(1.08)}\n\
.blue-window{position:fixed;bottom:88px;right:20px;width:380px;max-width:calc(100vw - 40px);height:520px;max-height:calc(100vh - 108px);border-radius:16px;background:" + C.white + ";box-shadow:0 8px 32px rgba(0,0,0,.15);z-index:99999;display:flex;flex-direction:column;overflow:hidden;font-family:-apple-system,system-ui,sans-serif;font-size:15px;line-height:1.5}\n\
.blue-header{padding:16px 20px;background:" + C.primary + ";color:" + C.white + ";font-weight:600;display:flex;justify-content:space-between;align-items:center}\n\
.blue-header button{background:none;border:none;color:" + C.white + ";font-size:20px;cursor:pointer;padding:0 4px}\n\
.blue-messages{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px}\n\
.blue-msg{max-width:85%;padding:10px 14px;border-radius:14px;word-wrap:break-word}\n\
.blue-msg-user{align-self:flex-end;background:" + C.primary + ";color:" + C.white + ";border-bottom-right-radius:4px}\n\
.blue-msg-bot{align-self:flex-start;background:" + C.bubble + ";color:" + C.bubbleText + ";border-bottom-left-radius:4px}\n\
.blue-msg-error{align-self:center;background:" + C.errorBg + ";color:" + C.error + ";font-size:13px;text-align:center}\n\
.blue-typing{align-self:flex-start;padding:10px 18px;background:" + C.bubble + ";border-radius:14px;border-bottom-left-radius:4px}\n\
.blue-typing span{display:inline-block;width:6px;height:6px;border-radius:50%;background:#999;margin:0 2px;animation:blue-bounce .6s infinite alternate}\n\
.blue-typing span:nth-child(2){animation-delay:.2s}\n\
.blue-typing span:nth-child(3){animation-delay:.4s}\n\
@keyframes blue-bounce{to{opacity:.3;transform:translateY(-4px)}}\n\
.blue-input-area{padding:12px 16px;border-top:1px solid " + C.border + ";display:flex;gap:8px}\n\
.blue-input-area input{flex:1;padding:10px 14px;border-radius:20px;border:1px solid #ddd;font-size:15px;outline:none;font-family:inherit}\n\
.blue-input-area input:focus{border-color:" + C.primary + "}\n\
.blue-input-area button{padding:10px 18px;border-radius:20px;background:" + C.primary + ";color:" + C.white + ";border:none;cursor:pointer;font-size:15px;font-family:inherit;white-space:nowrap}\n\
.blue-input-area button:disabled{opacity:.5;cursor:default}\n\
.blue-consent{padding:10px 16px;background:" + C.consent + ";font-size:12px;color:" + C.consentText + ";border-top:1px solid " + C.border + ";text-align:center}\n\
.blue-consent a{color:" + C.primary + "}\n\
.blue-retry{background:none;border:1px solid #ddd;border-radius:12px;padding:4px 12px;font-size:12px;cursor:pointer;margin-top:6px;color:#666}\n\
.blue-retry:hover{background:" + C.bubble + "}\n\
@media(max-width:480px){.blue-window{bottom:0;right:0;width:100vw;max-width:100vw;height:100vh;max-height:100vh;border-radius:0}.blue-launcher{bottom:12px;right:12px}}\n\
";

  // ── DOM helpers ──
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html) e.innerHTML = html;
    return e;
  }

  function escapeHtml(str) {
    var d = document.createElement("div");
    d.textContent = str;
    return d.innerHTML;
  }

  // ── Build widget ──
  var style = document.createElement("style");
  style.textContent = STYLES;
  document.head.appendChild(style);

  var launcher = el("button", "blue-launcher", "B");
  launcher.setAttribute("aria-label", "Chat with Blue");
  document.body.appendChild(launcher);

  var win = el("div", "blue-window");
  win.style.display = "none";

  var header = el("div", "blue-header");
  header.innerHTML = '<span>Blue</span><button aria-label="Close">\u00D7</button>';
  win.appendChild(header);

  var msgContainer = el("div", "blue-messages");
  win.appendChild(msgContainer);

  var inputArea = el("div", "blue-input-area");
  inputArea.innerHTML = '<input type="text" placeholder="Type a message..." /><button>Send</button>';
  win.appendChild(inputArea);

  var consentBar = el("div", "blue-consent");
  win.appendChild(consentBar);

  document.body.appendChild(win);

  var inputEl = inputArea.querySelector("input");
  var sendBtn = inputArea.querySelector("button");

  // ── Events ──
  launcher.onclick = function () {
    isOpen = !isOpen;
    win.style.display = isOpen ? "flex" : "none";
    launcher.innerHTML = isOpen ? "\u2715" : "B";
    if (isOpen && !config) loadConfig();
    if (isOpen) inputEl.focus();
  };

  header.querySelector("button").onclick = function () {
    isOpen = false;
    win.style.display = "none";
    launcher.innerHTML = "B";
  };

  function handleSend() {
    var text = inputEl.value.trim();
    if (!text || loading) return;

    if (!consentGiven) {
      consentGiven = true;
    }

    sendMessage(text);
  }

  sendBtn.onclick = handleSend;
  inputEl.onkeydown = function (e) {
    if (e.key === "Enter") { e.preventDefault(); handleSend(); }
  };

  // ── Load config ──
  function loadConfig() {
    fetch(apiUrl + "/api/config?page_id=" + pageId)
      .then(function (r) { return r.json(); })
      .then(function (c) {
        config = c;
        consentBar.innerHTML = escapeHtml(c.consent_text || "By chatting you agree to our privacy policy.") +
          ' <a href="' + (c.privacy_policy_url || "#") + '" target="_blank" rel="noopener">Privacy Policy</a>';
        addBotMessage(c.opening_line || "Hey! How can I help?");
      })
      .catch(function () {
        addBotMessage("Something went wrong loading the chat. Please try again.");
      });
  }

  // ── Render ──
  function addBotMessage(text) {
    var msg = el("div", "blue-msg blue-msg-bot", escapeHtml(text));
    msgContainer.appendChild(msg);
    scrollBottom();
  }

  function addUserMessage(text) {
    var msg = el("div", "blue-msg blue-msg-user", escapeHtml(text));
    msgContainer.appendChild(msg);
    scrollBottom();
  }

  function addErrorMessage(text, retryFn) {
    var msg = el("div", "blue-msg blue-msg-error");
    msg.textContent = text;
    if (retryFn) {
      var btn = el("button", "blue-retry", "Retry");
      btn.onclick = function () {
        msg.remove();
        retryFn();
      };
      msg.appendChild(document.createElement("br"));
      msg.appendChild(btn);
    }
    msgContainer.appendChild(msg);
    scrollBottom();
  }

  function showTyping() {
    var t = el("div", "blue-typing", "<span></span><span></span><span></span>");
    t.id = "blue-typing";
    msgContainer.appendChild(t);
    scrollBottom();
  }

  function hideTyping() {
    var t = document.getElementById("blue-typing");
    if (t) t.remove();
  }

  function setLoading(on) {
    loading = on;
    sendBtn.disabled = on;
    inputEl.disabled = on;
  }

  function scrollBottom() {
    msgContainer.scrollTop = msgContainer.scrollHeight;
  }

  // ── Send message ──
  function sendMessage(text) {
    addUserMessage(text);
    inputEl.value = "";
    setLoading(true);
    showTyping();

    // Add to conversation history
    messages.push({ role: "user", content: text });

    // Keep history to last 20 turns (40 messages)
    if (messages.length > 40) {
      messages = messages.slice(messages.length - 40);
    }

    var lastText = text;

    var timeoutId = setTimeout(function () {
      hideTyping();
      setLoading(false);
      addErrorMessage("Taking a bit long — try again?", function () {
        sendMessage(lastText);
      });
    }, 15000);

    fetch(apiUrl + "/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        page_id: pageId,
        messages: messages
      })
    }).then(function (res) {
      clearTimeout(timeoutId);
      hideTyping();
      setLoading(false);

      if (res.status === 429) {
        addErrorMessage("You're sending messages too quickly. Wait a moment.", null);
        return;
      }

      if (!res.ok) {
        addErrorMessage("Something went wrong. Try again?", function () {
          sendMessage(lastText);
        });
        return;
      }

      res.json().then(function (data) {
        addBotMessage(data.text);
        // Add assistant response to history
        messages.push({ role: "assistant", content: data.text });

        if (data.email_captured) {
          console.log("Blue: email captured successfully");
        }
      });
    }).catch(function () {
      clearTimeout(timeoutId);
      hideTyping();
      setLoading(false);
      addErrorMessage("Connection lost. Try again?", function () {
        sendMessage(lastText);
      });
    });
  }
})();

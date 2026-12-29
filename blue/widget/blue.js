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
  var messages = []; // conversation history for Claude
  var isOpen = false;
  var loading = false;
  var config = null;

  // ── Colors: Denim City palette ──
  var C = {
    primary: "#0000A5",    // DC Blue
    bubble: "#FFE0DB",     // DC Pink
    bubbleText: "#0000A5", // DC Blue
    white: "#ffffff",
    border: "#0000A520",   // DC Blue at low opacity
    consent: "#FFE0DB",    // DC Pink
    consentText: "#0000A599", // DC Blue at 60%
    error: "#FF2B2B",      // DC Red
    errorBg: "#FFE0DB"     // DC Pink
  };

  // ── Styles ──
  var STYLES = "\n\
.blue-launcher{position:fixed;bottom:20px;right:20px;width:64px;height:64px;padding:0;overflow:hidden;border-radius:50%;background:" + C.primary + ";color:" + C.white + ";border:none;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.2);z-index:99998;display:flex;align-items:center;justify-content:center;font-size:22px;transition:transform .2s;font-family:var(--font-body,-apple-system,system-ui,sans-serif)}\n\
.blue-launcher svg{width:100%;height:100%;background:" + C.bubble + ";display:block}\n\
.blue-name{display:flex;align-items:center;gap:10px}\n\
.blue-name i{width:36px;height:36px;border-radius:50%;overflow:hidden;background:" + C.bubble + ";flex:none}\n\
.blue-name svg{width:100%;height:100%;display:block}\n\
.blue-hello{align-self:center;width:150px;flex:none}\n\
.blue-hello svg{width:100%;height:auto;display:block}\n\
.blue-launcher:hover{transform:scale(1.08)}\n\
.blue-window{position:fixed;bottom:96px;right:20px;width:380px;max-width:calc(100vw - 40px);height:520px;max-height:calc(100vh - 116px);border-radius:16px;background:" + C.white + ";box-shadow:0 8px 32px rgba(0,0,0,.15);z-index:99999;display:flex;flex-direction:column;overflow:hidden;font-family:var(--font-body,-apple-system,system-ui,sans-serif);font-size:15px;line-height:1.5}\n\
.blue-header{padding:12px 20px;background:" + C.primary + ";color:" + C.white + ";font-weight:600;display:flex;justify-content:space-between;align-items:center}\n\
.blue-header button{background:none;border:none;color:" + C.white + ";font-size:20px;cursor:pointer;padding:0 4px}\n\
.blue-messages{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px}\n\
.blue-msg{max-width:85%;padding:10px 14px;border-radius:14px;overflow-wrap:anywhere;white-space:pre-line}\n\
.blue-msg a{color:inherit;text-decoration:underline}\n\
.blue-msg-user{align-self:flex-end;background:" + C.primary + ";color:" + C.white + ";border-bottom-right-radius:4px}\n\
.blue-msg-bot{align-self:flex-start;background:" + C.bubble + ";color:" + C.bubbleText + ";border-bottom-left-radius:4px}\n\
.blue-msg-error{align-self:center;background:" + C.errorBg + ";color:" + C.error + ";font-size:13px;text-align:center}\n\
.blue-typing{align-self:flex-start;padding:10px 18px;background:" + C.bubble + ";border-radius:14px;border-bottom-left-radius:4px}\n\
.blue-typing span{display:inline-block;width:6px;height:6px;border-radius:50%;background:#999;margin:0 2px;animation:blue-bounce .6s infinite alternate}\n\
.blue-typing span:nth-child(2){animation-delay:.2s}\n\
.blue-typing span:nth-child(3){animation-delay:.4s}\n\
@keyframes blue-bounce{to{opacity:.3;transform:translateY(-4px)}}\n\
.blue-input-area{padding:12px 16px;border-top:1px solid " + C.border + ";display:flex;gap:8px}\n\
.blue-input-area input{flex:1;padding:10px 14px;border-radius:20px;border:1px solid " + C.primary + ";font-size:16px;font-family:inherit;min-width:0;color:" + C.primary + "}\n\
.blue-input-area input:focus{border-color:" + C.primary + "}\n\
.blue-input-area button{padding:10px 18px;border-radius:20px;background:" + C.primary + ";color:" + C.white + ";border:none;cursor:pointer;font-size:15px;font-family:inherit;white-space:nowrap}\n\
.blue-input-area button:disabled{opacity:.5;cursor:default}\n\
.blue-consent{padding:10px 16px;background:" + C.consent + ";font-size:12px;color:" + C.consentText + ";border-top:1px solid " + C.border + ";text-align:center}\n\
.blue-consent a{color:" + C.primary + "}\n\
.blue-retry{background:none;border:1px solid #ddd;border-radius:12px;padding:4px 12px;font-size:12px;cursor:pointer;margin-top:6px;color:#666}\n\
.blue-retry:hover{background:" + C.bubble + "}\n\
@media(max-width:480px){.blue-window{bottom:0;right:0;width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;border-radius:0}.blue-launcher{bottom:calc(12px + var(--blue-lift,0px));right:12px}}\n\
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

  // Blue: a pair of jeans in a bellhop cap. The drawing is blue/art/blue.svg;
  // the face is the same drawing, cropped.
  var ART = '<g stroke-linecap="round" stroke-linejoin="round"><ellipse cx="205" cy="532" rx="150" ry="12" fill="#FFC9C2"/><path d="M92 500h58v26H70c-6-14 8-22 22-26z" fill="#fff" stroke="#0A0A50" stroke-width="6"/><path d="M272 492l58-12 6 26-78 17c-10-12 2-24 14-31z" transform="rotate(12 300 500)" fill="#fff" stroke="#0A0A50" stroke-width="6"/><path d="M100 196 L310 196 C318 260 322 330 336 462 L262 476 C250 420 228 362 208 322 C196 372 176 430 162 484 L82 484 C84 380 90 280 100 196z" fill="#0000A5" stroke="#0A0A50" stroke-width="7"/><path d="M78 458h90l-4 40H78z" fill="#C9D3FF" stroke="#0A0A50" stroke-width="6"/><path d="M84 470h76" stroke="#FF2B2B" stroke-width="5"/><path d="M254 454l84-14 6 38-82 15z" fill="#C9D3FF" stroke="#0A0A50" stroke-width="6"/><path d="M262 465l74-13" stroke="#FF2B2B" stroke-width="5"/><g fill="none" stroke="#FFB38A" stroke-width="4" stroke-dasharray="9 8"><path d="M112 250C104 320 98 390 96 446"/><path d="M302 250c4 70 10 130 20 180"/><path d="M208 336c-10 40-24 84-36 116"/><path d="M112 236c14 34 34 40 50 40"/><path d="M299 236c-14 34-34 40-50 40"/></g><path d="M96 176h218v34H96z" fill="#1A1AC4" stroke="#0A0A50" stroke-width="7"/><g fill="#0000A5" stroke="#0A0A50" stroke-width="5"><path d="M118 170h14v46h-14zM278 170h14v46h-14z"/></g><g transform="rotate(-8 126 396)"><path d="M106 374h42v42h-42z" fill="#FF2B2B" stroke="#0A0A50" stroke-width="5"/><path d="M116 384l22 22M138 384l-22 22" stroke="#fff" stroke-width="6"/></g><g><ellipse cx="172" cy="236" rx="23" ry="27" fill="#fff" stroke="#0A0A50" stroke-width="6"/><ellipse cx="238" cy="236" rx="23" ry="27" fill="#fff" stroke="#0A0A50" stroke-width="6"/><circle cx="180" cy="240" r="10" fill="#0A0A50"/><circle cx="246" cy="240" r="10" fill="#0A0A50"/><circle cx="184" cy="235" r="3.5" fill="#fff"/><circle cx="250" cy="235" r="3.5" fill="#fff"/><circle cx="205" cy="193" r="11" fill="#FFB38A" stroke="#0A0A50" stroke-width="5"/><path d="M168 280c18 30 58 30 76 0" fill="#fff" stroke="#0A0A50" stroke-width="6"/><path d="M168 280h76" stroke="#0A0A50" stroke-width="6"/><circle cx="146" cy="268" r="9" fill="#FF8F88"/><circle cx="265" cy="268" r="9" fill="#FF8F88"/></g><g transform="rotate(-9 200 140)"><path d="M136 106h124l-8 58H144z" fill="#FF2B2B" stroke="#0A0A50" stroke-width="7"/><ellipse cx="198" cy="106" rx="62" ry="15" fill="#FF6A62" stroke="#0A0A50" stroke-width="7"/><path d="M142 146h112" stroke="#FFD9A8" stroke-width="8"/><circle cx="198" cy="98" r="8" fill="#FFD9A8" stroke="#0A0A50" stroke-width="5"/></g><path d="M100 262C40 262 34 326 92 336" fill="none" stroke="#0A0A50" stroke-width="25"/><path d="M100 262C40 262 34 326 92 336" fill="none" stroke="#1A1AC4" stroke-width="13"/><circle cx="96" cy="337" r="16" fill="#fff" stroke="#0A0A50" stroke-width="6"/><path d="M312 262C362 262 372 226 368 184" fill="none" stroke="#0A0A50" stroke-width="25"/><path d="M312 262C362 262 372 226 368 184" fill="none" stroke="#1A1AC4" stroke-width="13"/><path d="M326 138h84" stroke="#0A0A50" stroke-width="11"/><path d="M336 132c0-46 64-46 64 0z" fill="#FFD9A8" stroke="#0A0A50" stroke-width="6"/><path d="M368 97v-9" stroke="#0A0A50" stroke-width="7"/><circle cx="368" cy="84" r="6" fill="#FF2B2B" stroke="#0A0A50" stroke-width="5"/><circle cx="368" cy="164" r="17" fill="#fff" stroke="#0A0A50" stroke-width="6"/><g stroke="#FF2B2B" stroke-width="6"><path d="M318 92l-13-11M338 70l-7-16M398 70l7-16"/></g></g>';
  function figure(box) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + box + '" aria-hidden="true">' + ART + "</svg>";
  }
  var FACE = figure("86 76 240 240");

  // ── Build widget ──
  var style = document.createElement("style");
  style.textContent = STYLES;
  document.head.appendChild(style);

  var launcher = el("button", "blue-launcher", FACE);
  launcher.setAttribute("aria-label", "Chat with Blue");
  document.body.appendChild(launcher);

  var win = el("div", "blue-window");
  win.style.display = "none";
  win.setAttribute("role", "dialog");
  win.setAttribute("aria-label", "Chat with Blue");

  var header = el("div", "blue-header");
  header.innerHTML = '<span class="blue-name"><i>' + FACE + '</i>Blue, jean concierge</span><button type="button" aria-label="Close chat">\u00D7</button>';
  win.appendChild(header);

  var msgContainer = el("div", "blue-messages");
  msgContainer.setAttribute("aria-live", "polite");
  msgContainer.appendChild(el("div", "blue-hello", figure("20 50 400 498")));
  win.appendChild(msgContainer);

  var inputArea = el("div", "blue-input-area");
  inputArea.innerHTML = '<input type="text" maxlength="2000" aria-label="Your message" placeholder="Type a message..." /><button type="button">Send</button>';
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
    launcher.innerHTML = isOpen ? "\u2715" : FACE;
    if (isOpen && !config) loadConfig();
    if (isOpen) inputEl.focus();
  };

  function close() {
    isOpen = false;
    win.style.display = "none";
    launcher.innerHTML = FACE;
    launcher.focus();
  }

  header.querySelector("button").onclick = close;
  win.addEventListener("keydown", function (e) {
    if (e.key === "Escape") close();
  });

  // The course pages have a booking bar at the foot of the phone screen; the
  // round button moves up while that bar shows, so it never covers "Book".
  var bar = document.querySelector(".course-bar");
  if (bar) {
    var lift = function () {
      var up = getComputedStyle(bar).visibility === "visible" && bar.offsetHeight;
      launcher.style.setProperty("--blue-lift", (up || 0) + "px");
    };
    new MutationObserver(lift).observe(bar, { attributes: true });
    window.addEventListener("resize", lift);
    bar.addEventListener("transitionend", lift);
    lift();
  }

  function handleSend() {
    var text = inputEl.value.trim();
    if (!text || loading) return;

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

  // Escapes first, then turns the addresses Blue gives into links.
  function linkify(text) {
    return escapeHtml(text)
      .replace(/([\w.+-]+@[\w-]+\.[a-z]{2,})/gi, '<a href="mailto:$1">$1</a>')
      .replace(/(^|[\s(])(?:https?:\/\/)?(?:www\.)?(denimcity\.org(?:\/[\w\-\/]*)?)/g, '$1<a href="https://$2">$2</a>')
      .replace(/(\+31 ?20|\b020) ?820 ?8614/g, '<a href="tel:+31208208614">$&</a>');
  }

  // ── Render ──
  function addBotMessage(text) {
    var msg = el("div", "blue-msg blue-msg-bot", linkify(text));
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
    messages.push({ role: "user", content: text });
    if (messages.length > 30) messages = messages.slice(-30);
    ask();
  }

  // Sends the conversation as it stands, so a retry never repeats the question.
  function ask() {
    setLoading(true);
    showTyping();
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 30000);

    function finish() {
      clearTimeout(timer);
      hideTyping();
      setLoading(false);
      if (isOpen) inputEl.focus();
    }

    fetch(apiUrl + "/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ page_id: pageId, messages: messages }),
      signal: ctrl.signal
    }).then(function (res) {
      if (res.status === 429) {
        finish();
        addErrorMessage("That's a lot of messages at once. Wait a minute and try again.", ask);
        return;
      }
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json().then(function (data) {
        finish();
        addBotMessage(data.text);
        messages.push({ role: "assistant", content: data.text });
      });
    }).catch(function () {
      finish();
      addErrorMessage("That didn't work. Try again?", ask);
    });
  }
})();

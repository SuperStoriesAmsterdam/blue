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
.blue-launcher svg{width:100%;height:100%;box-sizing:border-box;border:3px solid " + C.primary + ";border-radius:50%;background:" + C.primary + ";display:block}\n\
.blue-name{display:flex;align-items:center;gap:10px}\n\
.blue-name i{width:36px;height:36px;border-radius:50%;overflow:hidden;background:#fff;border:2px solid #fff;box-sizing:border-box;flex:none}\n\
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

  // Blue, the Jean Concierge, peeking out of a back pocket on a blue ground.
  // Peter 29 Dec: own stitching, no Levi's arc; the pocket carries three
  // stitched crosses (the XXX of the Denim City / Amsterdam mark). The
  // drawing is blue/art/concierge-broekzak.svg; the face is it, cropped.
  var ART = '<defs><filter id="ink-broekzak" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5"/></filter></defs><circle cx="200" cy="200" r="200" fill="#0000A5"/><g filter="url(#ink-broekzak)" fill="none" stroke="#FFE4E6" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M121 196C120 158 134 118 166 112C188 108 214 108 236 113C268 120 281 158 280 196Z" fill="#0000A5"/> <ellipse cx="172" cy="164" rx="19" ry="23" fill="#fff"/><ellipse cx="228" cy="164" rx="19" ry="23" fill="#fff"/><circle cx="179" cy="168" r="8" fill="#0000A5" stroke="none"/><circle cx="235" cy="168" r="8" fill="#0000A5" stroke="none"/> <path d="M150 132C158 125 168 123 177 126M223 126C233 122 243 124 251 131"/> <path d="M104 190C168 197 234 197 297 189C299 226 299 262 295 296C264 312 232 328 200 345C168 329 136 313 106 297C102 262 102 226 104 190Z" fill="#0000A5"/> <path d="M103 214C168 221 234 221 298 213"/><path d="M110 202C170 209 232 209 292 201M110 224C170 231 232 231 292 223" stroke-width="3.5" stroke-dasharray="7 6"/><path d="M116 236C115 256 115 273 118 289C146 303 173 317 200 331C227 317 255 303 283 288C286 273 286 256 285 235M124 238C123 256 123 270 126 284C151 297 175 309 200 321C225 309 250 297 274 283C277 270 277 256 276 237" stroke-width="3.5" stroke-dasharray="7 6"/> <g stroke-width="5"><path d="M160 256l18 18M178 256l-18 18M191 256l18 18M209 256l-18 18M222 256l18 18M240 256l-18 18"/></g> <g fill="#FFE4E6" stroke="none"><circle cx="113" cy="202" r="4"/><circle cx="288" cy="201" r="4"/></g> <path d="M133 206C126 196 127 182 136 181C142 181 144 186 145 192C146 183 152 179 158 183C162 187 161 194 160 199M241 199C239 190 242 182 249 182C254 182 256 187 256 192C258 184 264 180 270 184C276 189 273 199 268 206" fill="#0000A5"/> <path d="M298 226l24 -4v36l-25 3M304 234l12 15M317 232l-14 19" fill="none" stroke-width="5"/><g transform="translate(204 91) rotate(-8) scale(1.12)"><path d="M-44 -34L-36 14C-14 23 14 23 36 14L44 -34" fill="#0000A5"/><ellipse cx="0" cy="-34" rx="44" ry="11" fill="#0000A5"/><path d="M-39 -4C-14 6 14 6 39 -4"/><circle cx="0" cy="-37" r="4" fill="#FFE4E6" stroke="none"/><path d="M-22 -14v9M-8 -11v9M8 -11v9M22 -14v9" stroke-width="4"/></g></g>';
  function figure(box) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + box + '" aria-hidden="true">' + ART + "</svg>";
  }
  var FACE = figure("72 40 256 256");

  // ── Build widget ──
  var style = document.createElement("style");
  style.textContent = STYLES;
  document.head.appendChild(style);

  var launcher = el("button", "blue-launcher", FACE);
  launcher.setAttribute("aria-label", "Chat with Blue, the Jean Concierge");
  document.body.appendChild(launcher);

  var win = el("div", "blue-window");
  win.style.display = "none";
  win.setAttribute("role", "dialog");
  win.setAttribute("aria-label", "Chat with Blue, the Jean Concierge");

  var header = el("div", "blue-header");
  header.innerHTML = '<span class="blue-name"><i>' + FACE + '</i>Blue, the Jean Concierge</span><button type="button" aria-label="Close chat">\u00D7</button>';
  win.appendChild(header);

  var msgContainer = el("div", "blue-messages");
  msgContainer.setAttribute("aria-live", "polite");
  msgContainer.appendChild(el("div", "blue-hello", figure("0 0 400 400")));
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

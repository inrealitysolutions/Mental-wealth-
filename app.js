/* Mental Wealth — your gratitude friend
   All state lives in localStorage. No backend required.
*/

// ---------- DATA ----------
const STORE_KEY = "mw.v1";
const defaultState = {
  days: {},        // { "YYYY-MM-DD": { gratitudes:[], accomplishments, tomorrow, mood, moodNote, promptId, promptAnswer } }
  dreams: { becoming: "", yearGoal: "", bigDream: "", weekStep: "" },
  chat: [],        // { role: "user"|"luna", text, ts }
  settings: {
    morningTime: "06:00",
    eveningTime: "21:00",
    apiKey: "",
    notifsEnabled: false,
    voiceOut: false,
    voiceIn: false,
    voiceName: "",
    voiceRate: 0.95,
    voicePitch: 1.1,
  },
};

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return structuredClone(defaultState);
    const parsed = JSON.parse(raw);
    return { ...structuredClone(defaultState), ...parsed,
             settings: { ...defaultState.settings, ...(parsed.settings || {}) },
             dreams: { ...defaultState.dreams, ...(parsed.dreams || {}) } };
  } catch {
    return structuredClone(defaultState);
  }
}
function save() { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }

let state = load();

// ---------- DATE HELPERS ----------
function todayKey(d = new Date()) {
  const y = d.getFullYear(), m = String(d.getMonth()+1).padStart(2,"0"), day = String(d.getDate()).padStart(2,"0");
  return `${y}-${m}-${day}`;
}
function prettyDate(d = new Date()) {
  return d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
}

// ---------- CONTENT: affirmations, prompts, Luna lines ----------
const AFFIRMATIONS = [
  "You are exactly where you need to be.",
  "Soft is strong. Slow is still moving.",
  "What you appreciate appreciates.",
  "You are allowed to outgrow who you used to be.",
  "The version of you you're becoming is already proud of you.",
  "Today, you don't have to earn rest. You can just take it.",
  "Your dreams aren't selfish — they're a calling.",
  "You are the calm you've been looking for.",
  "Trust the timing of your life.",
  "Small steps in the right direction are still the right direction.",
  "You are not behind. There is no behind.",
  "Notice what's already here. It's more than you think.",
  "Your peace is a priority, not a luxury.",
  "You are worthy of the love you keep giving everyone else.",
  "What is meant for you cannot miss you.",
  "Breathing in: I am safe. Breathing out: I am soft.",
  "You are doing better than you give yourself credit for.",
  "Joy is a discipline. Find one small thing.",
  "You don't need to be 'on' today. Just be.",
  "Your future self is whispering: keep going, love.",
];

const DAILY_PROMPTS = [
  "What's something small that made you smile today?",
  "Who in your life are you grateful for, and why today specifically?",
  "What did you handle today that past-you would be proud of?",
  "If today had a color, what would it be — and why?",
  "What's a thought you want to leave behind before you sleep?",
  "What does your body need tonight that it didn't get today?",
  "When did you feel most like yourself today?",
  "What's a tiny luxury you experienced today? (warm water, a quiet moment, a good bite)",
  "What's something you forgave yourself for today — or want to?",
  "What's calling to you lately that you keep ignoring?",
  "If your best friend had your day, what would you tell her tonight?",
  "What's one thing you'd do tomorrow if you trusted yourself completely?",
  "What feeling do you want to lead with tomorrow?",
  "Who are you becoming this season of your life?",
  "What's something you used to dream of that you have now?",
  "Where did you show up for yourself today, even a little?",
  "What's a piece of beauty you noticed today? (the light, a sound, a person)",
  "What would 'enough' look like for you today?",
  "What do you want more of in your life? What do you want less of?",
  "What is one promise — tiny is fine — you want to keep to yourself this week?",
];

const MANIFEST_LINES = [
  "I am a magnet for everything meant for me.",
  "My life is unfolding in beautiful, unexpected ways.",
  "I trust myself to handle what's coming.",
  "Abundance flows to me easily and gently.",
  "I am becoming the woman my younger self prayed for.",
  "I welcome love, ease, and aligned opportunities.",
  "I am safe to want what I want.",
  "The right doors are opening at the right time.",
  "I am the author and the heroine of my story.",
  "I receive with open hands and a soft heart.",
];

// Morning + evening reminder copy — like a loving friend
const MORNING_LINES = [
  "Good morning, love. Three good things — what's first that comes to mind?",
  "Hey, soft start today. Tell me one thing you're grateful for before you scroll anything else.",
  "Morning. Coffee, water, and a little gratitude — we're going gentle today.",
  "I thought of you. Write down three little blessings before the day starts pulling at you.",
  "Hi, sunshine. Today gets to be good. What's already good?",
];
const EVENING_LINES = [
  "Hey you. How was your heart today? Let's put it down on paper.",
  "Soft evening. Three gratitudes before bed — even tiny ones.",
  "You made it through today. Tell me what was good, and what you handled.",
  "Wind-down time. What are you proud of, even a little?",
  "Hi, love. Let's close the day with kindness — three gratitudes, one win.",
];

function pickDeterministic(list, salt = 0) {
  const d = new Date();
  const seed = d.getFullYear() * 1000 + (d.getMonth()+1) * 50 + d.getDate() + salt;
  return list[seed % list.length];
}
function pickRandom(list) { return list[Math.floor(Math.random() * list.length)]; }

// ---------- TABS ----------
document.querySelectorAll(".tab").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".panel").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
    if (btn.dataset.tab === "journal") renderJournal();
  });
});

// ---------- TODAY VIEW ----------
const $ = id => document.getElementById(id);
$("todayDate").textContent = prettyDate();
$("dailyAffirmation").textContent = pickDeterministic(AFFIRMATIONS);
$("dailyPrompt").textContent = pickDeterministic(DAILY_PROMPTS, 7);
$("manifestLine").textContent = pickDeterministic(MANIFEST_LINES, 13);

$("newAffirmation").addEventListener("click", () => {
  $("dailyAffirmation").textContent = pickRandom(AFFIRMATIONS);
});
$("newManifest").addEventListener("click", () => {
  $("manifestLine").textContent = pickRandom(MANIFEST_LINES);
});

function renderGratitudeRows(values) {
  const list = $("gratitudeList");
  list.innerHTML = "";
  const items = values.length >= 3 ? values : [...values, ...Array(3 - values.length).fill("")];
  items.forEach((v, i) => addGratitudeRow(v, i));
}
function addGratitudeRow(value = "", idx = null) {
  const list = $("gratitudeList");
  const row = document.createElement("div");
  row.className = "gratitude-row";
  const i = idx ?? list.children.length;
  row.innerHTML = `
    <div class="bullet">${i + 1}</div>
    <input type="text" placeholder="${gratitudePlaceholder(i)}" value="${escapeHtml(value)}" />
    <button class="remove" title="Remove" aria-label="Remove">×</button>
  `;
  row.querySelector(".remove").addEventListener("click", () => {
    if (list.children.length <= 3) { row.querySelector("input").value = ""; return; }
    row.remove();
    renumber();
  });
  list.appendChild(row);
}
function renumber() {
  [...$("gratitudeList").children].forEach((row, i) => {
    row.querySelector(".bullet").textContent = i + 1;
    row.querySelector("input").placeholder = gratitudePlaceholder(i);
  });
}
function gratitudePlaceholder(i) {
  const samples = [
    "the way morning light hits the wall…",
    "a person who texted first…",
    "my body, for carrying me…",
    "something I ate that was just good…",
    "a song that hit right…",
  ];
  return samples[i % samples.length];
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;" })[c]);
}

$("addGratitude").addEventListener("click", () => addGratitudeRow());

// Mood selection
let selectedMood = "";
document.querySelectorAll("#moods button").forEach(b => {
  b.addEventListener("click", () => {
    document.querySelectorAll("#moods button").forEach(x => x.classList.remove("selected"));
    b.classList.add("selected");
    selectedMood = b.dataset.mood;
  });
});

function loadTodayIntoForm() {
  const key = todayKey();
  const d = state.days[key];
  if (d) {
    renderGratitudeRows(d.gratitudes || []);
    $("accomplishments").value = d.accomplishments || "";
    $("tomorrow").value = d.tomorrow || "";
    $("moodNote").value = d.moodNote || "";
    $("promptAnswer").value = d.promptAnswer || "";
    if (d.mood) {
      selectedMood = d.mood;
      document.querySelectorAll("#moods button").forEach(b => {
        if (b.dataset.mood === d.mood) b.classList.add("selected");
      });
    }
  } else {
    renderGratitudeRows([]);
  }
}
loadTodayIntoForm();

$("saveToday").addEventListener("click", () => {
  const gratitudes = [...$("gratitudeList").querySelectorAll("input")]
    .map(i => i.value.trim()).filter(Boolean);
  if (gratitudes.length < 3) {
    $("gratitudeHint").style.color = "#b54848";
    $("gratitudeHint").textContent = "Just three little things — anything counts. A warm shower. A breath. The sky.";
    return;
  }
  const key = todayKey();
  state.days[key] = {
    gratitudes,
    accomplishments: $("accomplishments").value.trim(),
    tomorrow: $("tomorrow").value.trim(),
    mood: selectedMood,
    moodNote: $("moodNote").value.trim(),
    promptId: $("dailyPrompt").textContent,
    promptAnswer: $("promptAnswer").value.trim(),
    savedAt: Date.now(),
  };
  save();
  $("saveStatus").textContent = "Saved 🌷 you did a beautiful thing today.";
  setTimeout(() => $("saveStatus").textContent = "", 4000);
});

// ---------- DREAMS ----------
function loadDreams() {
  $("becoming").value = state.dreams.becoming || "";
  $("yearGoal").value = state.dreams.yearGoal || "";
  $("bigDream").value = state.dreams.bigDream || "";
  $("weekStep").value = state.dreams.weekStep || "";
}
loadDreams();
$("saveDreams").addEventListener("click", () => {
  state.dreams = {
    becoming: $("becoming").value.trim(),
    yearGoal: $("yearGoal").value.trim(),
    bigDream: $("bigDream").value.trim(),
    weekStep: $("weekStep").value.trim(),
  };
  save();
  $("dreamsStatus").textContent = "Saved. Now act as if it's already yours.";
  setTimeout(() => $("dreamsStatus").textContent = "", 4000);
});

// ---------- JOURNAL ----------
function renderJournal() {
  const list = $("journalList");
  const term = ($("journalSearch").value || "").toLowerCase().trim();
  const entries = Object.entries(state.days).sort(([a],[b]) => b.localeCompare(a));
  if (!entries.length) {
    list.innerHTML = `<div class="card"><p class="hint">Your journal is waiting. Save your first day on the Today tab.</p></div>`;
    return;
  }
  list.innerHTML = entries.map(([date, d]) => {
    const hay = JSON.stringify(d).toLowerCase();
    if (term && !hay.includes(term)) return "";
    const dt = new Date(date + "T00:00:00");
    const heading = dt.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    const pills = (d.gratitudes || []).map(g => `<span>${escapeHtml(g)}</span>`).join("");
    return `
      <div class="journal-day">
        ${d.mood ? `<span class="mood-badge">${d.mood}</span>` : ""}
        <h3>${heading}</h3>
        <div class="grat-pills">${pills}</div>
        ${d.accomplishments ? `<div class="section"><b>Today I…</b> ${escapeHtml(d.accomplishments)}</div>` : ""}
        ${d.tomorrow ? `<div class="section"><b>Tomorrow I…</b> ${escapeHtml(d.tomorrow)}</div>` : ""}
        ${d.promptAnswer ? `<div class="section"><b>Reflection:</b> <i>${escapeHtml(d.promptId || "")}</i><br>${escapeHtml(d.promptAnswer)}</div>` : ""}
        ${d.moodNote ? `<div class="section"><b>Note:</b> ${escapeHtml(d.moodNote)}</div>` : ""}
      </div>
    `;
  }).join("") || `<div class="card"><p class="hint">No entries match that.</p></div>`;
}
$("journalSearch").addEventListener("input", renderJournal);

// ---------- LUNA (chat) ----------
const chatEl = $("chat");
function renderChat() {
  chatEl.innerHTML = state.chat.map(m => `
    <div class="msg ${m.role}">
      <div class="bubble">${escapeHtml(m.text)}</div>
    </div>
  `).join("");
  chatEl.scrollTop = chatEl.scrollHeight;
}
function lunaSay(text) {
  state.chat.push({ role: "luna", text, ts: Date.now() });
  save();
  renderChat();
  if (state.settings.voiceOut) speak(text);
}
function userSay(text) {
  state.chat.push({ role: "user", text, ts: Date.now() });
  save();
  renderChat();
}

if (state.chat.length === 0) {
  const greet = openingGreeting();
  state.chat.push({ role: "luna", text: greet, ts: Date.now() });
  save();
}
renderChat();

function openingGreeting() {
  const h = new Date().getHours();
  const tod = h < 5 ? "you're up late, love"
            : h < 12 ? "good morning, beautiful"
            : h < 17 ? "hi, sunshine"
            : h < 21 ? "hey, soft evening to you"
            : "hi, love — winding down?";
  return `${tod} 🌸 I'm Luna. I'm here for you. Tell me — how are you, actually? Not the polite version. The real one.`;
}

$("chatForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = $("chatInput");
  const text = input.value.trim();
  if (!text) return;
  userSay(text);
  input.value = "";

  // typing indicator
  const typing = document.createElement("div");
  typing.className = "msg luna";
  typing.innerHTML = `<div class="bubble typing">Luna is thinking…</div>`;
  chatEl.appendChild(typing);
  chatEl.scrollTop = chatEl.scrollHeight;

  let reply;
  try {
    if (state.settings.apiKey) {
      reply = await lunaAPI(text);
    } else {
      reply = lunaHeuristic(text);
      await sleep(600 + Math.random() * 700);
    }
  } catch (err) {
    reply = "I'm here, but my words got tangled. Tell me again? (If you set an API key, double-check it in Settings.)";
  }
  typing.remove();
  lunaSay(reply);
});

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// Friendly heuristic Luna (no API needed)
function lunaHeuristic(text) {
  const t = text.toLowerCase();
  const has = (...words) => words.some(w => t.includes(w));

  if (has("hi","hello","hey","luna")) {
    return "Hi, love. I'm so glad you're here. What kind of day is it — the gentle kind, the heavy kind, or somewhere in between?";
  }
  if (has("sad","down","depressed","crying","cry","lonely","alone","empty","numb")) {
    return "I hear you. That's a real, valid feeling — you don't have to fix it right now. Can you name one tiny thing that doesn't hurt? It can be silly. The temperature of the air. A song. Your socks. Let's start there.";
  }
  if (has("anxious","anxiety","panic","worried","worry","scared","afraid","overwhelm")) {
    return "Okay. Slow down with me for a second. Breathe in for 4… hold for 4… out for 6. One more. Now — what's the worry actually saying? Sometimes naming it out loud takes some of its weight.";
  }
  if (has("tired","exhausted","burned out","burnt out","drained")) {
    return "You're allowed to be tired. Rest isn't a reward you earn after enough work — it's a need. What's one thing you can take off your plate, even just for tonight?";
  }
  if (has("angry","mad","frustrated","annoyed","pissed")) {
    return "That sounds really frustrating. Anger usually has a message. If your anger had words right now, what would it say to whoever needs to hear it?";
  }
  if (has("grateful","thankful","blessing","blessed","appreciate")) {
    return "Mmm yes. Gratitude is a quiet superpower. Tell me three things — really three — and let yourself feel each one for a beat before you move to the next.";
  }
  if (has("goal","dream","manifest","want to","wish","hope to")) {
    return "I love that you're letting yourself want things. Say it like it's already yours — start with 'I am…' or 'I have…'. What does that sentence sound like for you?";
  }
  if (has("accomplish","did today","got done","finished","proud")) {
    return "Yes — give yourself that. What's one tiny win you'd normally talk yourself out of counting? Count it. That one counts.";
  }
  if (has("good","great","wonderful","amazing","happy","joy")) {
    return "Oh I love hearing that. Let's lock it in — what specifically made it good? Naming it teaches your brain to find it again.";
  }
  if (has("tomorrow")) {
    return "Tomorrow gets to be its own day. What's one soft intention you can set — not a to-do list, just a feeling or one action?";
  }
  if (has("help","what should","what do i do","advice")) {
    return "I'm here. Tell me a little more — what does the situation feel like, and what would 'better' look like, even just a little?";
  }
  if (has("thank")) {
    return "Anytime, love. I'm always right here.";
  }
  if (has("affirm","mantra")) {
    return `Try this one slowly: "${pickRandom(AFFIRMATIONS)}" — read it three times, breathe between each.`;
  }

  // default — open, warm, reflective
  const opens = [
    "Mmm. Tell me more about that?",
    "I hear you. What does that feel like in your body right now?",
    "Thank you for sharing that with me. What part of that feels heaviest — or lightest?",
    "Okay. If your best friend told you this, what would you say back to her?",
    "I'm listening. What do you need most right now — to vent, to plan, or to be reminded of something true?",
  ];
  return pickRandom(opens);
}

const LUNA_SYSTEM = `You are Luna, a warm, female AI friend in a gratitude and mental wellness app. You speak like a close, soft-spoken best friend — kind, curious, never preachy, never clinical. You ask gentle follow-up questions. You validate before you advise. You use lowercase casualness sometimes and small terms of endearment like "love" sparingly. You encourage gratitude, presence, and manifestation in a non-cringe way. You never diagnose or give medical advice; for crisis topics you gently suggest reaching out to someone trusted or a hotline. Keep replies to 1-4 short sentences unless the user clearly wants more.`;

async function lunaAPI(userText) {
  const messages = state.chat
    .slice(-10)
    .map(m => ({ role: m.role === "user" ? "user" : "assistant", content: m.text }));
  messages.push({ role: "user", content: userText });

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": state.settings.apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 400,
      system: LUNA_SYSTEM,
      messages,
    }),
  });
  if (!res.ok) {
    const errTxt = await res.text();
    throw new Error(errTxt);
  }
  const data = await res.json();
  const text = (data.content || []).map(c => c.text || "").join("").trim();
  return text || "I'm here, love. Tell me a little more?";
}

// ---------- SETTINGS / NOTIFICATIONS ----------
$("morningTime").value = state.settings.morningTime;
$("eveningTime").value = state.settings.eveningTime;
$("apiKey").value = state.settings.apiKey;
$("morningTime").addEventListener("change", e => { state.settings.morningTime = e.target.value; save(); scheduleReminders(); });
$("eveningTime").addEventListener("change", e => { state.settings.eveningTime = e.target.value; save(); scheduleReminders(); });

$("saveKey").addEventListener("click", () => {
  state.settings.apiKey = $("apiKey").value.trim();
  save();
  $("keyStatus").textContent = state.settings.apiKey ? "Saved on this device 🔒" : "Cleared.";
  $("chatHint").textContent = state.settings.apiKey
    ? "Luna is using Claude. Say hi 🌸"
    : "Luna replies with warmth using a kind heuristic. Add a Claude API key in Settings for real conversational replies.";
  setTimeout(() => $("keyStatus").textContent = "", 4000);
});
if (state.settings.apiKey) {
  $("chatHint").textContent = "Luna is using Claude. Say hi 🌸";
}

$("enableNotifs").addEventListener("click", async () => {
  if (!("Notification" in window)) {
    $("notifStatus").textContent = "This browser doesn't support notifications.";
    return;
  }
  const perm = await Notification.requestPermission();
  if (perm !== "granted") {
    $("notifStatus").textContent = "Reminders need permission. You can enable it in your browser settings.";
    return;
  }
  state.settings.notifsEnabled = true;
  save();
  scheduleReminders();
  $("notifStatus").textContent = "Reminders on. I'll whisper to you at " + state.settings.morningTime + " and " + state.settings.eveningTime + " ✨";
});

function nextOccurrence(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  const now = new Date();
  const next = new Date(now);
  next.setHours(h, m, 0, 0);
  if (next <= now) next.setDate(next.getDate() + 1);
  return next;
}

let pendingTimers = [];
function clearTimers() { pendingTimers.forEach(clearTimeout); pendingTimers = []; }

async function scheduleReminders() {
  if (!state.settings.notifsEnabled) return;
  if (Notification.permission !== "granted") return;
  clearTimers();

  const morning = nextOccurrence(state.settings.morningTime);
  const evening = nextOccurrence(state.settings.eveningTime);

  // Use Notification Triggers (Chromium experimental) when available — works while app is closed.
  const reg = await (navigator.serviceWorker ? navigator.serviceWorker.getRegistration() : null);
  const supportsTriggers = reg && "showTrigger" in Notification.prototype;

  if (supportsTriggers && reg) {
    try {
      await reg.showNotification("🌸 Mental Wealth", {
        body: pickRandom(MORNING_LINES),
        tag: "mw-morning",
        showTrigger: new TimestampTrigger(morning.getTime()),
        icon: iconDataUrl(),
      });
      await reg.showNotification("🌙 Mental Wealth", {
        body: pickRandom(EVENING_LINES),
        tag: "mw-evening",
        showTrigger: new TimestampTrigger(evening.getTime()),
        icon: iconDataUrl(),
      });
      return;
    } catch (_) { /* fall through to setTimeout */ }
  }

  // Fallback: in-page timer. Only fires while the app stays open in a tab.
  pendingTimers.push(setTimeout(() => fire("morning"), morning - Date.now()));
  pendingTimers.push(setTimeout(() => fire("evening"), evening - Date.now()));
}

function fire(which) {
  const body = which === "morning" ? pickRandom(MORNING_LINES) : pickRandom(EVENING_LINES);
  const title = which === "morning" ? "🌸 Mental Wealth" : "🌙 Mental Wealth";
  try { new Notification(title, { body, icon: iconDataUrl() }); } catch {}
  scheduleReminders(); // schedule the next one
}
function iconDataUrl() {
  return "data:image/svg+xml;utf8," + encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='%23f7e9d7'/><text x='50%' y='54%' font-size='40' text-anchor='middle' dominant-baseline='middle'>🌸</text></svg>`
  );
}

// Register service worker for PWA / notification triggers
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").then(() => {
    if (state.settings.notifsEnabled && Notification.permission === "granted") {
      scheduleReminders();
    }
  }).catch(() => {});
}

// ---------- EXPORT / IMPORT / RESET ----------
$("exportBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `mental-wealth-${todayKey()}.json`;
  a.click();
  URL.revokeObjectURL(url);
});
$("importBtn").addEventListener("click", () => $("importFile").click());
$("importFile").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const text = await f.text();
  try {
    const parsed = JSON.parse(text);
    state = { ...defaultState, ...parsed,
              settings: { ...defaultState.settings, ...(parsed.settings||{}) },
              dreams: { ...defaultState.dreams, ...(parsed.dreams||{}) } };
    save();
    location.reload();
  } catch {
    alert("That file didn't look right. No changes made.");
  }
});
$("resetBtn").addEventListener("click", () => {
  if (!confirm("This will erase all gratitude entries, chats, and dreams on this device. Continue?")) return;
  localStorage.removeItem(STORE_KEY);
  location.reload();
});

// Refresh tagline with a warm rotating line
const TAGLINES = [
  "A soft place for a grateful heart",
  "Tiny gratitudes, big shifts",
  "Slow down. Notice. Receive.",
  "Your future self says thank you",
];
$("tagline").textContent = pickDeterministic(TAGLINES, 3);

// ---------- VOICE (Web Speech API) ----------
const synth = "speechSynthesis" in window ? window.speechSynthesis : null;
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const hasVoiceOut = !!synth;
const hasVoiceIn = !!SR;

let voices = [];
function loadVoices() {
  if (!synth) return;
  voices = synth.getVoices();
  const sel = $("voiceSelect");
  if (!sel) return;
  const preferred = voices.filter(v => /en[-_]/i.test(v.lang));
  const list = preferred.length ? preferred : voices;
  sel.innerHTML = list.map(v =>
    `<option value="${escapeHtml(v.name)}">${escapeHtml(v.name)} (${escapeHtml(v.lang)})</option>`
  ).join("");
  // Pick a feminine-sounding voice if the user hasn't chosen one
  if (!state.settings.voiceName) {
    const guess = list.find(v => /female|samantha|victoria|karen|tessa|moira|fiona|ava|allison|susan|zira|nicky|google.*us.*english/i.test(v.name)) || list[0];
    if (guess) state.settings.voiceName = guess.name;
  }
  if (state.settings.voiceName) sel.value = state.settings.voiceName;
}
if (synth) {
  loadVoices();
  synth.addEventListener("voiceschanged", loadVoices);
}

function speak(text) {
  if (!synth) return;
  try {
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = voices.find(x => x.name === state.settings.voiceName);
    if (v) u.voice = v;
    u.rate = Number(state.settings.voiceRate) || 0.95;
    u.pitch = Number(state.settings.voicePitch) || 1.1;
    u.volume = 1;
    // Visual cue on the last luna bubble
    const bubbles = chatEl.querySelectorAll(".msg.luna .bubble");
    const last = bubbles[bubbles.length - 1];
    if (last) last.classList.add("speaking");
    u.onend = () => last && last.classList.remove("speaking");
    u.onerror = () => last && last.classList.remove("speaking");
    synth.speak(u);
  } catch {}
}

// Settings UI
const voiceOutToggle = $("voiceOutToggle");
const voiceInToggle = $("voiceInToggle");
const voiceSelect = $("voiceSelect");
const voiceRate = $("voiceRate");
const voicePitch = $("voicePitch");

voiceOutToggle.checked = !!state.settings.voiceOut;
voiceInToggle.checked = !!state.settings.voiceIn;
voiceRate.value = state.settings.voiceRate;
voicePitch.value = state.settings.voicePitch;

if (!hasVoiceOut) {
  voiceOutToggle.disabled = true;
  voiceOutToggle.parentElement.title = "Your browser doesn't support speech output";
}
if (!hasVoiceIn) {
  voiceInToggle.disabled = true;
  voiceInToggle.parentElement.title = "Your browser doesn't support speech input";
}

voiceOutToggle.addEventListener("change", e => {
  state.settings.voiceOut = e.target.checked;
  save();
  reflectVoiceButtons();
  if (!e.target.checked && synth) synth.cancel();
});
voiceInToggle.addEventListener("change", e => {
  state.settings.voiceIn = e.target.checked;
  save();
  reflectVoiceButtons();
});
voiceSelect.addEventListener("change", e => {
  state.settings.voiceName = e.target.value;
  save();
});
voiceRate.addEventListener("input", e => {
  state.settings.voiceRate = parseFloat(e.target.value);
  save();
});
voicePitch.addEventListener("input", e => {
  state.settings.voicePitch = parseFloat(e.target.value);
  save();
});
$("testVoice").addEventListener("click", () => {
  if (!state.settings.voiceOut) {
    state.settings.voiceOut = true;
    voiceOutToggle.checked = true;
    save();
    reflectVoiceButtons();
  }
  speak("Hi love, it's Luna. I'm so glad you're here.");
});

// Chat-side controls
const micBtn = $("micBtn");
const speakerBtn = $("speakerBtn");

function reflectVoiceButtons() {
  if (state.settings.voiceIn && hasVoiceIn) {
    micBtn.style.display = "";
  } else {
    micBtn.style.display = "none";
  }
  speakerBtn.textContent = state.settings.voiceOut ? "🔊" : "🔇";
  speakerBtn.classList.toggle("on", !!state.settings.voiceOut);
  speakerBtn.title = state.settings.voiceOut ? "Luna's voice is on — click to mute" : "Luna's voice is off — click to enable";

  let msg = "";
  if (!hasVoiceOut && !hasVoiceIn) msg = "Voice isn't supported in this browser.";
  else if (state.settings.voiceIn && state.settings.voiceOut) msg = "Voice chat mode — tap the mic, speak, and Luna will reply out loud.";
  else if (state.settings.voiceIn) msg = "Tap the mic to dictate. Luna will reply silently.";
  else if (state.settings.voiceOut) msg = "Luna will speak her replies. Toggle voice input on in Settings to use the mic.";
  $("voiceHint").textContent = msg;
}
reflectVoiceButtons();

speakerBtn.addEventListener("click", () => {
  if (!hasVoiceOut) return;
  state.settings.voiceOut = !state.settings.voiceOut;
  voiceOutToggle.checked = state.settings.voiceOut;
  save();
  reflectVoiceButtons();
  if (!state.settings.voiceOut && synth) synth.cancel();
});

// Voice input (push-to-talk-ish: tap to start, tap again to stop, auto-send on result)
let recognition = null;
let recognizing = false;
function ensureRecognition() {
  if (recognition || !SR) return recognition;
  recognition = new SR();
  recognition.lang = navigator.language || "en-US";
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;
  let finalText = "";
  recognition.onstart = () => {
    recognizing = true;
    finalText = "";
    micBtn.classList.add("recording");
    micBtn.textContent = "⏺";
  };
  recognition.onresult = (e) => {
    let interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) finalText += r[0].transcript;
      else interim += r[0].transcript;
    }
    $("chatInput").value = (finalText + " " + interim).trim();
  };
  recognition.onerror = () => stopRec();
  recognition.onend = () => {
    stopRec();
    const text = $("chatInput").value.trim();
    if (text) {
      $("chatForm").dispatchEvent(new Event("submit", { cancelable: true }));
    }
  };
  return recognition;
}
function stopRec() {
  recognizing = false;
  micBtn.classList.remove("recording");
  micBtn.textContent = "🎙️";
}
micBtn.addEventListener("click", () => {
  if (!hasVoiceIn) return;
  const r = ensureRecognition();
  if (!r) return;
  if (recognizing) {
    try { r.stop(); } catch {}
  } else {
    $("chatInput").value = "";
    try { r.start(); } catch {}
  }
});

// Stop speaking if user changes tabs / leaves
document.addEventListener("visibilitychange", () => {
  if (document.hidden && synth) synth.cancel();
});

// Adapted From https://github.com/affordablemobiles/chromeos-apps-for-office365/tree/master/teams-chromeos-presence
const IDLE_SECONDS = 120; // match the Chrome extension
const TICK = "teamsPresenceTick";
const TEAMS = [
  "https://teams.microsoft.com/*",
  "https://teams.live.com/*",
  "https://teams.cloud.microsoft/*",
];

const log = (...args) => console.log("[teams-presence]", ...args);
const warn = (...args) => console.warn("[teams-presence]", ...args);

// Runs in the page's own world; must be self-contained (it is stringified).
function pulse() {
  const r = () => (Math.random() - 0.5) * 8;
  document.dispatchEvent(
    new MouseEvent("mousemove", {
      view: window,
      bubbles: true,
      cancelable: true,
      clientX: 20 + r(),
      clientY: window.innerHeight / 2 + r(),
    }),
  );
  console.log("[teams-presence] mousemove dispatched", location.href);
  return location.href;
}

async function isEnabled() {
  const { enabled = true } = await browser.storage.local.get("enabled");
  return enabled;
}

async function syncTitle() {
  const enabled = await isEnabled();
  await browser.action.setTitle({
    title: `Teams presence: ${enabled ? "ON" : "OFF"}`,
  });
}

async function nudge(reason) {
  log(`nudge (${reason})`);

  if (!(await isEnabled())) {
    log("disabled; skipping");
    return;
  }

  // System-wide: active = real input somewhere on the machine, incl. other apps.
  const state = await browser.idle.queryState(IDLE_SECONDS);
  log("idle state:", state);
  if (state !== "active") return; // idle or locked -> leave Teams alone

  const tabs = await browser.tabs.query({ url: TEAMS });
  log(
    `matched ${tabs.length} Teams tab(s):`,
    tabs.map((t) => ({ id: t.id, url: t.url, discarded: t.discarded })),
  );
  if (tabs.length === 0) {
    const all = await browser.tabs.query({});
    log(
      "no match; open tab URLs:",
      all.map((t) => t.url),
    );
    return;
  }

  await Promise.all(
    tabs.map(async (t) => {
      try {
        const results = await browser.scripting.executeScript({
          target: { tabId: t.id },
          world: "MAIN",
          func: pulse,
        });
        log(`tab ${t.id}: injected`, results);
      } catch (e) {
        warn(`tab ${t.id}: executeScript failed:`, e);
      }
    }),
  );
}

async function ensureAlarm() {
  const existing = await browser.alarms.get(TICK);
  if (!existing) {
    await browser.alarms.create(TICK, { periodInMinutes: 1 });
    log("alarm created");
  }
}

// Top level: runs every time the event page wakes, not just on install/startup
// (otherwise the detection interval falls back to Firefox's 60s default).
browser.idle.setDetectionInterval(IDLE_SECONDS);
syncTitle();
ensureAlarm();

browser.runtime.onInstalled.addListener(() => nudge("installed"));
browser.runtime.onStartup.addListener(() => nudge("startup"));

browser.alarms.onAlarm.addListener((a) => {
  if (a.name === TICK) nudge("alarm");
});

// Fire the instant you come back, not up to 60s later.
browser.idle.onStateChanged.addListener((s) => {
  log("idle state changed:", s);
  if (s === "active") nudge("idle->active");
});

// Toolbar button = on/off toggle.
browser.action.onClicked.addListener(async () => {
  const next = !(await isEnabled());
  await browser.storage.local.set({ enabled: next });
  await syncTitle();
  log("toggled", next ? "ON" : "OFF");
  if (next) nudge("toggle");
});

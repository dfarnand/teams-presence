// Adapted From https://github.com/affordablemobiles/chromeos-apps-for-office365/tree/master/teams-chromeos-presence
const IDLE_SECONDS = 120; // match the Chrome extension
const TICK = "teamsPresenceTick";
const TEAMS = [
  "https://teams.microsoft.com/*",
  "https://teams.live.com/*",
  "https://teams.cloud.microsoft/*",
];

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
}

async function nudge() {
  const { enabled = true } = await browser.storage.local.get("enabled");
  if (!enabled) return;

  // System-wide: active = real input somewhere on the machine, incl. other apps.
  const state = await browser.idle.queryState(IDLE_SECONDS);
  if (state !== "active") return; // idle or locked -> leave Teams alone

  const tabs = await browser.tabs.query({ url: TEAMS });
  await Promise.all(
    tabs.map(
      (t) =>
        browser.scripting
          .executeScript({
            target: { tabId: t.id },
            world: "MAIN",
            func: pulse,
          })
          .catch(() => {}), // discarded/closed/blocked tab: ignore
    ),
  );
}

async function init() {
  browser.idle.setDetectionInterval(IDLE_SECONDS);
  await browser.alarms.create(TICK, { periodInMinutes: 1 });
  nudge(); // immediate, don't wait a minute
}

browser.runtime.onInstalled.addListener(init);
browser.runtime.onStartup.addListener(init);
browser.alarms.onAlarm.addListener((a) => {
  if (a.name === TICK) nudge();
});

// Fire the instant you come back, not up to 60s later.
browser.idle.onStateChanged.addListener((s) => {
  if (s === "active") nudge();
});

// Toolbar button = on/off toggle.
browser.action.onClicked.addListener(async () => {
  const { enabled = true } = await browser.storage.local.get("enabled");
  const next = !enabled;
  await browser.storage.local.set({ enabled: next });
  browser.action.setTitle({ title: `Teams presence: ${next ? "ON" : "OFF"}` });
  if (next) nudge();
});

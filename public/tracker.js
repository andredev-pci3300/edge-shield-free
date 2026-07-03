const startedAt = performance.now();
const params = new URLSearchParams(window.location.search);
const visitId = params.get("vid");

function sendEvent(eventType) {
  const dwellMs = Math.round(performance.now() - startedAt);
  const body = {
    visitId,
    eventType,
    dwellMs,
    page: document.body.dataset.page || "unknown",
    visibility: document.visibilityState,
    viewport: `${window.innerWidth}x${window.innerHeight}`
  };

  const payload = JSON.stringify(body);
  if (navigator.sendBeacon) {
    navigator.sendBeacon("/api/event", new Blob([payload], { type: "application/json" }));
  } else {
    fetch("/api/event", { method: "POST", headers: { "content-type": "application/json" }, body: payload, keepalive: true });
  }

  const state = document.getElementById("eventState");
  if (state) state.textContent = "Sent";
}

window.addEventListener("pagehide", () => sendEvent("pagehide"));
window.setTimeout(() => sendEvent("dwell_threshold"), 1800);

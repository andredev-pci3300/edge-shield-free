const challengeParams = new URLSearchParams(window.location.search);
const token = challengeParams.get("token");
const waitMs = Number(challengeParams.get("wait") || 1800);
const state = document.getElementById("challengeState");
const waitState = document.getElementById("waitState");
const progress = document.getElementById("progressBar");
const started = performance.now();

if (waitState) waitState.textContent = `${waitMs}ms`;

function tick() {
  const elapsed = performance.now() - started;
  const pct = Math.min(100, Math.round((elapsed / waitMs) * 100));
  if (progress) progress.style.width = `${pct}%`;
  if (elapsed < waitMs) {
    requestAnimationFrame(tick);
    return;
  }

  if (state) state.textContent = "Passed";
  window.location.assign(`/api/challenge/complete?token=${encodeURIComponent(token || "")}`);
}

requestAnimationFrame(tick);

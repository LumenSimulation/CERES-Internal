const clock = document.getElementById("clock");
function updateClock() {
  const now = new Date();
  clock.textContent = "LOCAL SYSTEM TIME " + now.toLocaleTimeString("en-US", {hour12:false});
}
updateClock();
setInterval(updateClock, 1000);
document.getElementById("year").textContent = new Date().getFullYear();

const pass = document.getElementById("passcode");
document.getElementById("reveal").addEventListener("click", (event) => {
  const showing = pass.type === "text";
  pass.type = showing ? "password" : "text";
  event.currentTarget.textContent = showing ? "SHOW" : "HIDE";
  event.currentTarget.setAttribute("aria-label", showing ? "Show passphrase" : "Hide passphrase");
});

const response = document.getElementById("response");
document.getElementById("login-form").addEventListener("submit", (event) => {
  event.preventDefault();
  response.className = "response error";
  response.textContent = "AUTHENTICATION UNAVAILABLE — PERSONNEL CREDENTIALS HAVE NOT BEEN CONFIGURED.";
});

const modal = document.getElementById("modal");
function closeModal() { modal.hidden = true; }
document.getElementById("help-link").addEventListener("click", (event) => {
  event.preventDefault();
  modal.hidden = false;
});
document.getElementById("modal-close").addEventListener("click", closeModal);
document.getElementById("modal-ok").addEventListener("click", closeModal);
modal.addEventListener("click", (event) => { if (event.target === modal) closeModal(); });

(() => {
  const clock = document.getElementById('clock');
  const updated = document.getElementById('updated');
  const todayDate = document.getElementById('today-date');
  const updateTime = () => {
    const now = new Date();
    if (clock) clock.textContent = now.toLocaleTimeString('en-US', { hour12: false });
    if (todayDate) todayDate.textContent = now.toLocaleDateString('en-US', { weekday: 'long', day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();
    if (updated) updated.textContent = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  };
  updateTime();
  window.setInterval(updateTime, 1000);
})();

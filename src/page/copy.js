// Copies a colour code when its button is pressed.
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-copy]');
  if (!b) return;
  const toast = document.querySelector('.toast');
  try {
    await navigator.clipboard.writeText(b.dataset.copy);
    toast.textContent = `Copied ${b.dataset.copy}`;
  } catch {
    toast.textContent = `Select and copy: ${b.dataset.copy}`;
  }
  toast.classList.add('on');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => toast.classList.remove('on'), 1800);
});

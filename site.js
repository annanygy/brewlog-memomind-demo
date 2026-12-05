const trigger = document.getElementById('watch-film');
const dialog = document.getElementById('film-dialog');
const video = document.getElementById('phone-film');

if (typeof dialog.showModal === 'function') {
  trigger.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    dialog.showModal();
    document.querySelector('#memomind video').pause();
    video.play().catch(() => { /* Native playback controls remain available. */ });
  });
  document.getElementById('close-film').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    video.pause();
    trigger.focus();
  });
}

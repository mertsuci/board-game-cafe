export function pushToast(message, type = 'error') {
  if (!message || typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('app-toast', {
      detail: { message, type },
    }),
  );
}

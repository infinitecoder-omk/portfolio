// Lets any component (hero button, blog page, footer) open the chat widget,
// even before its lazy chunk has loaded.
export function openChat(question) {
  window.__pendingChat = { question: question || null };
  window.dispatchEvent(new CustomEvent('open-chat'));
}

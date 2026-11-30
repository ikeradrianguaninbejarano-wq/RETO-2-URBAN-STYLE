export const $ = (s) => document.querySelector(s);
export const feedback = (message, error = false) => {
  const box = [...document.querySelectorAll("dialog[open]")].reverse().find((el) => el.querySelector(".overlay-feedback"))?.querySelector(".overlay-feedback") || $("#feedback");
  box.textContent = message;
  box.classList.toggle("error", error);
  window.dispatchEvent(new CustomEvent("urban-feedback", { detail: { message, error } }));
  if (error) box.focus();
};
export const fail = error => {
  const page = document.body.dataset.page;
  if (error.status === 401 && ['checkout.html', 'cuenta.html', 'pedido.html', 'panel.html'].includes(page)) {
    const returnTo = encodeURIComponent(page);
    location.replace(`login.html?return=${returnTo}${page === 'panel.html' ? '&personal=1' : ''}`);
    return;
  }
  feedback(error.message, true);
};

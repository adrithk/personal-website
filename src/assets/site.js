// All three renderers share the same preference and resource budget.
const motion = (() => {
  const system = matchMedia("(prefers-reduced-motion: reduce)");
  const listeners = new Set();
  function sync() {
    document.documentElement.classList.toggle("still", system.matches);
    for (const fn of listeners) fn(system.matches);
  }
  system.addEventListener("change", sync);
  sync();
  const budget = navigator.connection?.saveData || navigator.hardwareConcurrency <= 4;
  return {
    get reduced() {
      return system.matches;
    },
    budget,
    get scale() {
      return Math.min(devicePixelRatio || 1, budget ? 1 : innerWidth < 700 ? 1.5 : 2);
    },
    subscribe(fn) {
      listeners.add(fn);
    },
    interactive(e) {
      return (
        e.defaultPrevented ||
        e.target.closest("a,button,input,summary,label,select,textarea,video,dialog,aside")
      );
    },
  };
})();

if (!motion.reduced && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.add("arrived");
      observer.unobserve(target);
    }
  });
  document
    .querySelectorAll(".project-row,.section-heading,.coffee-gallery,.project-study")
    .forEach((el) => observer.observe(el));
  motion.subscribe((still) => {
    if (still) observer.disconnect();
  });
}
document.querySelectorAll(".expand").forEach((button) => {
  const dialog = document.querySelector("#full");
  button.hidden = false;
  button.onclick = () => {
    const svg = button.parentElement.querySelector("svg").cloneNode(true);
    svg.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
    svg.removeAttribute("aria-labelledby");
    svg.setAttribute("aria-label", svg.querySelector("desc").textContent);
    dialog.querySelector(".scroll").replaceChildren(svg);
    dialog.showModal();
    dialog.querySelector(".scroll").scrollLeft = 0;
  };
});

// Keep the native anchor as the fallback. Explicit timing avoids browser-dependent jumps.
const cue = document.querySelector(".scroll-cue");
cue?.addEventListener("click", (event) => {
  if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || motion.reduced)
    return;
  const target = document.getElementById("work");
  const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const start = scrollY;
  const distance = target.getBoundingClientRect().top - offset;
  event.preventDefault();
  const controller = new AbortController();
  const { signal } = controller;
  for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) {
    window.addEventListener(type, () => controller.abort(), { signal, passive: true });
  }
  let began;
  function frame(time) {
    if (signal.aborted) return;
    began ??= time;
    const t = motion.reduced ? 1 : Math.min(1, (time - began) / 460);
    const eased = t * t * (3 - 2 * t);
    window.scrollTo({ top: start + distance * eased, behavior: "instant" });
    if (t < 1) return requestAnimationFrame(frame);
    controller.abort();
    if (location.hash !== cue.hash) history.pushState(null, "", cue.hash);
    target.focus({ preventScroll: true });
  }
  requestAnimationFrame(frame);
});

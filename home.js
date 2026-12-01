(() => {
  const header = document.querySelector(".home-header");
  const toggle = document.querySelector("#home-menu-toggle");
  const nav = document.querySelector("#home-nav");

  if (!header || !toggle || !nav) {
    console.error("메인 페이지 메뉴 요소를 찾을 수 없습니다.");
    return;
  }

  function setMenuOpen(isOpen) {
    header.classList.toggle("is-menu-open", isOpen);
    toggle.setAttribute("aria-expanded", String(isOpen));
    toggle.setAttribute("aria-label", isOpen ? "메뉴 닫기" : "메뉴 열기");
  }

  toggle.addEventListener("click", () => {
    setMenuOpen(toggle.getAttribute("aria-expanded") !== "true");
  });

  nav.addEventListener("click", (event) => {
    const link = event.target.closest("[data-menu-link]");
    if (!link) return;

    nav.querySelectorAll("[data-menu-link]").forEach((item) => {
      const active = item === link;
      item.classList.toggle("is-active", active);
      if (active) {
        item.setAttribute("aria-current", "page");
      } else {
        item.removeAttribute("aria-current");
      }
    });

    setMenuOpen(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setMenuOpen(false);
      toggle.focus();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 700) setMenuOpen(false);
  });
})();

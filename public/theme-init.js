// Anti-flash do tema (dark por defeito). Ficheiro externo para permitir
// uma Content-Security-Policy sem 'unsafe-inline' nos scripts.
(function () {
  try {
    var stored = localStorage.getItem("bsc-theme");
    var theme = stored === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.classList.toggle("dark", theme === "dark");
  } catch (e) {
    document.documentElement.setAttribute("data-theme", "dark");
    document.documentElement.classList.add("dark");
  }
})();

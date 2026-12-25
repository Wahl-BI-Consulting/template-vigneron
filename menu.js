// Menu des petits écrans, commun à toutes les pages
document.documentElement.classList.add("js");
const boutonMenu = document.querySelector(".menu"), nav = document.querySelector("#navigation");
const basculer = (o) => { nav.classList.toggle("ouvert", o); boutonMenu.setAttribute("aria-expanded", o); };
boutonMenu.addEventListener("click", () => basculer(!nav.classList.contains("ouvert")));
nav.addEventListener("click", (e) => e.target.closest("a") && basculer(false));
addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("ouvert")) { basculer(false); boutonMenu.focus(); } });

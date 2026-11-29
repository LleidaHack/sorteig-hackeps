const byId = (id) => document.getElementById(id);
const raffleId = new URLSearchParams(location.search).get("sorteig");
const form = byId("entry");
const status = byId("status");

function card(raffle) {
  const link = document.createElement("a");
  link.className = "ticket";
  link.href = "?sorteig=" + encodeURIComponent(raffle.id);
  const art = document.createElement("div");
  art.className = "art " + raffle.theme;
  art.setAttribute("aria-hidden", "true");
  if (raffle.theme === "cinema") {
    const logo = new Image();
    logo.src = "/assets/jca.jpeg";
    logo.alt = "";
    art.append(logo);
  } else {
    art.textContent = raffle.theme === "coffee" ? "Cafès Batalla" : "HackEPS";
  }
  const info = document.createElement("div");
  info.className = "info";
  const title = document.createElement("h2");
  title.textContent = raffle.name;
  const action = document.createElement("span");
  action.className = "action";
  action.textContent = raffle.drawn_at ? "Sorteig tancat" : "Participa-hi →";
  info.append(title, action);
  link.append(art, info);
  return link;
}

async function load() {
  byId("retry").hidden = true;
  byId("catalogue").hidden = raffleId !== null;
  byId("detail").hidden = raffleId === null;
  try {
    const response = await fetch("/api/raffles", { cache: "no-store" });
    if (!response.ok) throw Error();
    const raffles = await response.json();
    status.textContent = "";
    if (raffleId === null) {
      byId("cards").replaceChildren(...raffles.map(card));
      if (!raffles.length) status.textContent = "Encara no hi ha sortejos.";
      return;
    }
    const raffle = raffles.find((item) => String(item.id) === raffleId);
    byId("title").textContent = raffle?.name ?? "Sorteig inexistent";
    const city = form.elements.namedItem("city");
    const needsCity = raffle?.theme !== "coffee";
    city.disabled = !needsCity;
    city.required = needsCity;
    city.closest("label").hidden = !needsCity;
    const terms = form.elements.namedItem("accepted_terms");
    const hasTerms = raffle?.theme === "cinema";
    byId("raffle-terms").hidden = !hasTerms;
    terms.disabled = !hasTerms;
    terms.required = hasTerms;
    if (hasTerms && raffle.terms_version === "jca-hackeps-2026-v2") {
      byId("raffle-terms").querySelector("a").href = "/bases/jca-hackeps-2026-v2.pdf";
      terms.dataset.version = raffle.terms_version;
    }
    form.hidden = !raffle || Boolean(raffle.drawn_at);
    if (raffle?.drawn_at) status.textContent = "Aquest sorteig ja s’ha tancat.";
  } catch {
    status.textContent = "No s’han pogut carregar els sortejos.";
    byId("retry").hidden = false;
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = form.querySelector("button");
  button.disabled = true;
  status.textContent = "Enviant la participació…";
  try {
    const data = Object.fromEntries(new FormData(form));
    if ("accepted_terms" in data) {
      const checkbox = form.elements.namedItem("accepted_terms");
      data.accepted_terms = checkbox.checked;
      if (checkbox.dataset.version) data.terms_version = checkbox.dataset.version;
    }
    const response = await fetch(
      "/api/raffles/" + encodeURIComponent(raffleId) + "/entries",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      },
    );
    if (response.status === 409) {
      form.hidden = true;
      status.textContent = "Aquest sorteig ja s’ha tancat.";
      return;
    }
    if (!response.ok)
      throw Error(
        response.status === 422
          ? "Revisa les dades. El telèfon ha de tenir entre 9 i 15 dígits."
          : "No s’ha pogut confirmar la participació. Torna-ho a provar.",
      );
    form.hidden = true;
    form.reset();
    status.textContent =
      "Ja hi participes! Si guanyes, ens posarem en contacte amb tu.";
  } catch (error) {
    status.textContent =
      error instanceof TypeError
        ? "Comprova la connexió i torna-ho a provar."
        : error.message;
  } finally {
    button.disabled = false;
  }
});
byId("retry").addEventListener("click", load);
load();

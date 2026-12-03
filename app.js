const $ = id => document.getElementById(id);
const places = window.CAMPING_PLACES || [];
const areas = window.CAMPING_AREAS || [];
const trips = [
  { name: "Gajog Hill Camp", lookup: "Gajog Hill Camp", note: "Salah satu basecamp yang sudah pernah kita datangi.", mark: "01", mood: "Hillside" },
  { name: "El Mande Camp Ground", lookup: "EL Mande Camp Ground", note: "Masuk arsip perjalanan Pasukan Kemping Warga F.", mark: "02", mood: "Campground" },
  { name: "Salaccamp", lookup: "Salaccamp", note: "Sudah pernah jadi tempat kita bikin cerita.", mark: "03", mood: "Salak side" },
  { name: "Taman Pinus", area: "Spot favorit Pasukan Kemping Warga F", maps: "https://share.google/QfUoC7pv8tztRjv3f", note: "Review memang belum banyak, tapi menurut pasukan tempatnya oke banget.", mark: "04", mood: "Pine forest" },
  { name: "Kasumi", note: "Catatan lokasi bisa dilengkapi bareng-bareng nanti.", mark: "05", mood: "Field notes" }
];
let view = "grid";
const fmt = n => new Intl.NumberFormat("id-ID").format(n);

function findPlace(name) {
  return places.find(place => place.name.toLowerCase() === name.toLowerCase());
}

function init() {
  $("totalPlaces").textContent = places.length;
  $("areaCount").textContent = Math.max(areas.length - 1, 0);
  $("tripCount").textContent = trips.length;
  $("areaFilter").innerHTML = areas.map((area, index) => `<option value="${index === 0 ? "all" : area}">${area}</option>`).join("");
  $("areaChips").innerHTML = areas.slice(1).map(area => `<button class="area-chip" data-area="${area}" type="button"><span>${area}</span><small>${places.filter(place => place.area === area).length} spot <b>→</b></small></button>`).join("");
  $("tripGrid").innerHTML = trips.map(tripCard).join("");
  ["searchInput", "areaFilter", "familyFilter", "vehicleFilter", "sortFilter"].forEach(id => $(id).addEventListener(id === "searchInput" ? "input" : "change", render));
  $("resetBtn").addEventListener("click", resetFilters);
  $("gridView").addEventListener("click", () => setView("grid"));
  $("listView").addEventListener("click", () => setView("list"));
  $("areaChips").addEventListener("click", event => {
    const chip = event.target.closest("[data-area]");
    if (!chip) return;
    $("areaFilter").value = chip.dataset.area;
    render();
    $("explore").scrollIntoView({ behavior: "smooth" });
  });
  $("shareBtn").addEventListener("click", share);
  render();
}

function tripCard(trip) {
  const place = trip.lookup && findPlace(trip.lookup);
  const area = place ? `${place.subarea} · ${place.area}` : (trip.area || "Lokasi detail menyusul");
  const mapUrl = place?.maps || trip.maps;
  const map = mapUrl ? `<a href="${mapUrl}" target="_blank" rel="noopener">Buka peta <span>↗</span></a>` : `<span class="trip-pending">Detail menyusul</span>`;
  return `<article class="trip-card"><div class="trip-art trip-art-${trip.mark}"><span>${trip.mark}</span><em>${trip.mood}</em><i>⌂</i></div><div class="trip-content"><p class="trip-status">✓ PERNAH KITA DATANGI</p><h3>${trip.name}</h3><p class="trip-area">${area}</p><p class="trip-note">${trip.note}</p>${map}</div></article>`;
}

function setView(nextView) {
  view = nextView;
  $("placesGrid").classList.toggle("list", view === "list");
  $("gridView").classList.toggle("active", view === "grid");
  $("listView").classList.toggle("active", view === "list");
}

function resetFilters() {
  $("searchInput").value = "";
  $("areaFilter").value = "all";
  $("familyFilter").value = "all";
  $("vehicleFilter").value = "all";
  $("sortFilter").value = "rating";
  render();
}

function render() {
  const query = $("searchInput").value.toLowerCase().trim();
  const area = $("areaFilter").value;
  const family = $("familyFilter").value;
  const vehicle = $("vehicleFilter").value;
  const sort = $("sortFilter").value;
  const result = places.filter(place => {
    const haystack = [place.name, place.area, place.subarea, place.kind, ...place.tags].join(" ").toLowerCase();
    return (!query || haystack.includes(query)) && (area === "all" || place.area === area) && (family === "all" || (family === "yes" && place.family) || (family === "unknown" && !place.family)) && (vehicle === "all" || (vehicle === "yes" && place.carCamping) || (vehicle === "researched" && Boolean(place.access)));
  });
  result.sort((a, b) => sort === "name" ? a.name.localeCompare(b.name) : sort === "reviews" ? (b.reviews || -1) - (a.reviews || -1) : (b.rating ?? -1) - (a.rating ?? -1) || (b.reviews || 0) - (a.reviews || 0));
  $("resultCount").textContent = `${result.length} dari ${places.length} spot ditampilkan`;
  $("emptyState").classList.toggle("hidden", result.length > 0);
  $("placesGrid").innerHTML = result.map(placeCard).join("");
  document.querySelectorAll(".area-chip").forEach(chip => chip.classList.toggle("active", chip.dataset.area === area));
  setView(view);
}

function placeCard(place) {
  const rating = place.rating === null ? `<span class="unrated">Perlu dicek</span>` : `<span class="rating-pill">★ ${place.rating.toFixed(1)}</span>`;
  const review = place.reviews === null ? "Ulasan belum tersedia" : `${fmt(place.reviews)} ulasan`;
  const access = place.access ? `<details class="specs"><summary>Info akses & fasilitas</summary><dl><dt>Jalan</dt><dd>${place.access}</dd><dt>Mobil</dt><dd>${place.carSide || "Belum terkonfirmasi"}</dd><dt>Listrik</dt><dd>${place.electricity || "Belum terkonfirmasi"}</dd><dt>Harga</dt><dd>${place.price || "Belum terverifikasi"}</dd></dl></details>` : "";
  return `<article class="place-card"><div class="card-top"><span>${place.area}</span>${rating}<b aria-hidden="true">⌂</b></div><div class="card-body"><p class="card-kicker">${place.family ? "FAMILY PICK" : "PERLU VERIFIKASI"}</p><h3>${place.name}</h3><p class="subarea">${place.subarea} · ${place.kind}</p><p class="review-line">${place.rating === null ? "" : `★ ${place.rating.toFixed(1)} · `}${review}</p><div class="tags">${place.tags.slice(0, 3).map(tag => `<span>${tag}</span>`).join("")}</div><p class="card-note">${place.notes}</p>${access}<div class="card-actions"><a class="map-link" href="${place.maps}" target="_blank" rel="noopener">Buka Google Maps <span>↗</span></a><button class="detail-link" type="button" data-copy="${encodeURIComponent(place.name)}">Salin nama</button></div></div></article>`;
}

document.addEventListener("click", event => {
  const button = event.target.closest("[data-copy]");
  if (button) copyPlace(button.dataset.copy);
});

function copyPlace(encoded) {
  const name = decodeURIComponent(encoded);
  navigator.clipboard?.writeText(name).then(() => toast("Nama spot disalin")).catch(() => toast(name));
}

async function share() {
  const data = { title: "Pasukan Kemping Warga F", text: "Markas kecil untuk rencana camping Warga F.", url: location.href };
  if (navigator.share) {
    try { await navigator.share(data); } catch (_) { /* User closed the share dialog. */ }
  } else {
    try { await navigator.clipboard.writeText(location.href); toast("Link markas disalin"); } catch (_) { toast("Salin URL dari address bar"); }
  }
}

let toastTimer;
function toast(message) {
  const node = $("toast");
  node.textContent = message;
  node.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove("show"), 2200);
}

init();

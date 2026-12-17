const $ = (id) => document.getElementById(id);
const tabs = [...document.querySelectorAll("[data-tab]")];
const labels = {
  name: "Nome", cpf: "CPF", rg: "RG", email: "E-mail", birth_date: "Data de nascimento",
  sex: "Sexo", zodiac_sign: "Signo", phone: "Telefone", mobile: "Celular",
  mother_name: "Nome da mãe", father_name: "Nome do pai",
  company_name: "Razão social", cnpj: "CNPJ", state_registration: "Inscrição estadual",
  opening_date: "Data de abertura", website: "Site", postal_code: "CEP", street: "Endereço",
  number: "Número", complement: "Complemento", neighborhood: "Bairro", city: "Cidade", uf: "Estado",
  plate: "Placa", renavam: "RENAVAM", type: "Tipo", year: "Ano", brand: "Marca", model: "Modelo",
  color: "Cor", fuel: "Combustível", expiration: "Expiração", cvv: "CVV", holder: "Nome do titular",
  ipv4: "IPv4", ipv6: "IPv6", mac: "MAC", browser: "Browser", os: "OS", device: "Device",
  timezone: "Timezone", uuid_v1: "UUID v1", uuid_v4: "UUID v4",
};
const fields = {
  empresa: ["company_name", "cnpj", "state_registration", "opening_date", "phone", "website", "email"],
  pessoa: ["name", "cpf", "rg", "email", "birth_date", "sex", "zodiac_sign", "phone", "mobile", "mother_name", "father_name"],
  endereco: ["postal_code", "street", "number", "complement", "neighborhood", "city", "uf"],
  veiculo: ["plate", "renavam", "type", "year", "brand", "model", "color", "fuel", "city", "uf"],
  cartao: ["number", "brand", "expiration", "cvv", "holder"],
  uteis: ["ipv4", "ipv6", "mac", "browser", "os", "device", "timezone", "uuid_v1", "uuid_v4"],
};
const states = "AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO".split(" ");
for (const uf of states) $("uf").add(new Option(uf, uf));
$("uf").value = "AL";
let tab = "empresa";
let result;
let request = 0;
let timer;

function notify(message) {
  clearTimeout(timer);
  $("notice").textContent = message;
  timer = setTimeout(() => { $("notice").textContent = ""; }, 3000);
}

async function copy(text, label) {
  try {
    await navigator.clipboard.writeText(text);
    notify(label + " · copiado");
  } catch {
    notify("Permita acesso à área de transferência para copiar.");
  }
}

function section(title) {
  const panel = document.createElement("section");
  panel.className = "sheet";
  const heading = document.createElement("h2");
  heading.textContent = title;
  panel.append(heading);
  $("panels").append(panel);
  return panel;
}

function showFields(title, keys) {
  const panel = section(title);
  for (const key of keys) {
    const button = document.createElement("button");
    button.className = "value";
    const caption = document.createElement("span");
    const label = tab === "veiculo" && key === "city" ? "Município"
      : tab === "cartao" && key === "brand" ? "Bandeira" : labels[key];
    caption.textContent = label;
    const value = result.profile[key];
    button.title = "Copiar " + label;
    button.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1"/></svg>';
    button.prepend(caption, value);
    button.onclick = () => copy(value, label);
    panel.append(button);
  }
}

function converter() {
  const panel = section("Conversor Base64");
  panel.classList.add("converter");
  panel.insertAdjacentHTML("beforeend", `
    <label>Base64<textarea id="encoded" spellcheck="false"></textarea></label>
    <div class="convert"><button id="decode">Decodificar ↓</button><button id="encode">Codificar ↑</button></div>
    <label>Texto simples (Plain Text)<textarea id="plain" spellcheck="false"></textarea></label>
    <p class="hint">A conversão acontece neste navegador.</p>`);
  const sample = result.profile;
  $("encoded").value = sample.base64;
  $("plain").value = sample.plain_text;
  $("decode").onclick = () => {
    try {
      const bytes = Uint8Array.from(atob($("encoded").value), (c) => c.charCodeAt(0));
      $("plain").value = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch { notify("Use Base64 válido com texto UTF-8."); }
  };
  $("encode").onclick = () => {
    const bytes = new TextEncoder().encode($("plain").value);
    $("encoded").value = btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""));
  };
}

function show() {
  $("panels").replaceChildren();
  showFields(tabs.find((t) => t.dataset.tab === tab).textContent, fields[tab]);
  if (tab === "empresa" || tab === "pessoa") showFields("Endereço", fields.endereco);
  if (tab === "uteis") converter();
  const caution = {
    cartao: "Cartões de teste da Stripe. Use apenas em sandbox.",
    veiculo: "Veículo fictício, sem consulta ao registro de trânsito.",
    uteis: "Endereços IP reservados para documentação. Os UUIDs são exemplos reproduzíveis.",
  };
  $("hint").textContent = "Clique em um valor para copiar. " +
    (caution[tab] || "Endereço e documentos sintéticos. Não use para entregas ou cadastros reais.");
}

async function generate(random = false) {
  const current = ++request;
  const local = !["cartao", "uteis"].includes(tab);
  const dated = ["empresa", "pessoa"].includes(tab);
  $("api").hidden = tab !== "api";
  $("generator").hidden = tab === "api";
  if (tab === "api") return;
  $("region").hidden = !local;
  $("variant").hidden = tab !== "empresa";
  $("format").hidden = tab === "uteis";
  $("dates").hidden = !dated;
  $("copy").disabled = true;
  const params = new URLSearchParams();
  if (!random) {
    if (!$("seed").reportValidity()) {
      $("panels").replaceChildren();
      $("hint").textContent = "Escolha uma semente entre 0 e 4294967295 ou gere uma nova.";
      return;
    }
    params.set("seed", $("seed").valueAsNumber);
  }
  if (local && $("uf").value) params.set("uf", $("uf").value);
  if (tab === "empresa") params.set("cnpj_type", $("cnpj").value);
  if (tab !== "uteis") params.set("mask", $("mask").checked);
  if (dated) params.set("date_format", $("date").value);
  try {
    const response = await fetch("/api/" + tab + "?" + params);
    const data = await response.json();
    if (current !== request) return;
    if (!response.ok) throw new Error(data.message);
    result = data;
    $("seed").value = result.seed;
    show();
    $("copy").disabled = false;
  } catch (error) {
    if (current === request) {
      $("panels").replaceChildren();
      $("hint").textContent = "Falha na geração. " + error.message;
    }
  }
}

function activate(button) {
  tab = button.dataset.tab;
  for (const item of tabs) item.setAttribute("aria-pressed", item === button);
  generate();
}

for (const button of tabs) {
  button.onclick = () => activate(button);
  if (button.dataset.tab === "api") continue;
  const link = document.createElement("a");
  link.href = "/api/" + button.dataset.tab + "?seed=42";
  link.textContent = "GET " + link.getAttribute("href") + " ↗";
  link.target = "_blank";
  link.rel = "noopener";
  $("routes").append(link);
}
for (const id of ["date", "mask", "uf", "cnpj", "seed"]) $(id).onchange = () => generate();
$("generate").onclick = () => generate(true);
$("copy").onclick = () => copy(JSON.stringify(result, null, 2), "JSON");
document.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.target.matches("input,select,textarea")) return;
  if (event.key === "Enter" && event.target.matches("button,a") && !event.shiftKey) return;
  if (event.key === "Enter") event.preventDefault();
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    const index = tabs.findIndex((b) => b.dataset.tab === tab);
    activate(tabs[(index + (event.key === "ArrowLeft" ? -1 : 1) + tabs.length) % tabs.length]);
  }
  if (tab === "api") return;
  if (event.key === "Enter") (event.shiftKey ? $("copy") : $("generate")).click();
  if (event.key.toLowerCase() === "m" && !$("format").hidden) $("mask").click();
  if (event.key.toLowerCase() === "d" && !$("dates").hidden) {
    $("date").selectedIndex = 1 - $("date").selectedIndex;
    generate();
  }
});
generate();

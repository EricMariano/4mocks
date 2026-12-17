const $ = (id) => document.getElementById(id);
const form = $("form");
const tabs = document.querySelectorAll("[data-field]");
const labels = { accept: "Aceito", reject: "Rejeitado", inconclusive: "Inconclusivo" };
let samples;
let field = "cpf";
let revision = 0;

function loadCase(item) {
  revision++;
  $("result").textContent = "";
  const profile = { ...samples[field].base_profile, [field]: item.value };
  for (const [key, value] of Object.entries(profile)) form.elements.namedItem(key).value = value;
  for (const button of $("cases").children) button.setAttribute("aria-pressed", button.dataset.id === item.id);
}

function reset() {
  const person = field === "cpf";
  for (const tab of tabs) tab.setAttribute("aria-pressed", tab.dataset.field === field);
  $("name-label").textContent = person ? "Nome completo" : "Razão social";
  $("name").name = person ? "name" : "company_name";
  $("doc-label").textContent = field.toUpperCase();
  $("document").name = field;
  $("phone-label").textContent = person ? "Celular" : "Telefone";
  $("phone").name = person ? "mobile" : "phone";
  const extra = $("extra");
  extra.replaceChildren();
  const captions = {
    rg: "RG", sex: "Sexo", birth_date: "Data de nascimento", zodiac_sign: "Signo",
    mother_name: "Nome da mãe", father_name: "Nome do pai", phone: "Telefone",
    state_registration: "Inscrição estadual", opening_date: "Data de abertura", website: "Site",
    postal_code: "CEP", street: "Endereço", number: "Número", complement: "Complemento", neighborhood: "Bairro",
  };
  for (const key of Object.keys(samples[field].base_profile)) {
    if (form.elements.namedItem(key)) continue;
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.name = key;
    label.append(captions[key], input);
    extra.append(label);
  }
  $("cases").replaceChildren();
  $("summary").textContent = "";
  const cases = samples[field].cases;
  for (const item of cases) {
    const button = document.createElement("button");
    button.dataset.id = item.id;
    const status = document.createElement("span");
    status.textContent = item.expected === "accept" ? "Deve aceitar" : "Deve rejeitar";
    button.append(item.id, status);
    button.onclick = () => loadCase(item);
    $("cases").append(button);
  }
  $("run").disabled = false;
  $("run").textContent = "Executar " + cases.length + " casos";
  loadCase(cases[0]);
}

async function validate(profile) {
  try {
    const response = await fetch("/" + $("mode").value, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile),
    });
    if (response.ok) return await response.json();
  } catch { /* O serviço local pode ter sido encerrado. */ }
  return { observed: "inconclusive", submitted: null };
}

form.onsubmit = async (event) => {
  event.preventDefault();
  const current = ++revision;
  const { observed, submitted } = await validate(Object.fromEntries(new FormData(form)));
  if (current !== revision) return;
  $("result").className = observed === "accept" ? "" : "warn";
  $("result").textContent = observed === "inconclusive"
    ? "Inconclusivo. Confira os outros campos e o servidor local."
    : labels[observed] + " · " + (submitted || "Campo vazio");
};

form.oninput = () => {
  revision++;
  $("result").textContent = "";
  for (const button of $("cases").children) button.setAttribute("aria-pressed", false);
};

$("run").onclick = async () => {
  const { cases, base_profile } = samples[field];
  const panel = $("cases").firstChild;
  $("run").disabled = true;
  let differences = 0, missing = 0;
  for (const [i, item] of cases.entries()) {
    const { observed } = await validate({ ...base_profile, [field]: item.value });
    if (!panel.isConnected) return;
    const status = $("cases").children[i].lastChild;
    const matches = observed === item.expected;
    if (observed === "inconclusive") missing++;
    else if (!matches) differences++;
    status.className = matches ? "ok" : "bad";
    status.textContent = (matches ? "✓ " : "! ") + labels[observed];
  }
  $("summary").className = differences || missing ? "warn" : "";
  $("summary").textContent = [
    (cases.length - differences - missing) + " de " + cases.length + " conforme o esperado",
    differences ? differences + (differences === 1 ? " divergência" : " divergências") : "",
    missing ? missing + " inconclusivos" : "",
  ].filter(Boolean).join(" · ");
  $("run").disabled = false;
};

fetch("/samples").then((r) => r.json()).then((data) => {
  samples = data;
  for (const tab of tabs) tab.onclick = () => { field = tab.dataset.field; reset(); };
  $("mode").onchange = reset;
  $("reset").onclick = reset;
  reset();
}).catch(() => { $("result").textContent = "Não foi possível carregar as amostras. Reinicie o servidor."; });

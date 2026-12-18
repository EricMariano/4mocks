const $ = (id) => document.getElementById(id);
const launch = {
  node: {
    command: "npx",
    args: ["--yes", "https://github.com/EricMariano/4mocks/releases/download/v0.1.0/4mocks-0.1.0.tgz"],
    requirement: "Node.js 22+ com npx.",
  },
  python: {
    command: "uvx",
    args: ["--from", "https://github.com/EricMariano/4mocks/releases/download/v0.1.0/4mocks-0.1.0-py3-none-any.whl", "4mocks-mcp"],
    requirement: "Python 3.11+ com uvx.",
  },
};
let runtime = "node";
let kind = "cpf";
let seed = 42;
let samples;
let timer;

async function copy(value) {
  try {
    await navigator.clipboard.writeText(value);
    $("status").textContent = "Copiado para a área de transferência.";
  } catch {
    $("status").textContent = "Selecione o texto e copie manualmente.";
  }
  clearTimeout(timer);
  timer = setTimeout(() => { $("status").textContent = ""; }, 2500);
}

function wireSwitch(key, onChange) {
  const buttons = document.querySelectorAll("[data-" + key + "]");
  for (const button of buttons) {
    button.onclick = () => {
      for (const other of buttons) other.setAttribute("aria-pressed", other === button);
      onChange(button.dataset[key]);
    };
  }
}

function showCommand() {
  const { command, args, requirement } = launch[runtime];
  const client = $("client").value;
  const snippets = {
    terminal: [command, ...args].join(" "),
    json: JSON.stringify({ mcpServers: { fourmocks: { command, args } } }, null, 2),
    codex: `codex -c 'mcp_servers.fourmocks.command="${command}"' -c 'mcp_servers.fourmocks.args=${JSON.stringify(args)}'`,
  };
  const hints = {
    terminal: "O servidor aguarda um cliente MCP via stdio. É normal o terminal ficar em silêncio.",
    json: "Inclua a entrada fourmocks no mcpServers do seu cliente. Preserve os outros servidores.",
    codex: "Use em bash ou zsh com o Codex CLI. A configuração vale só para esta sessão.",
  };
  $("command").textContent = snippets[client];
  $("requirements").textContent = requirement + " " + hints[client];
  $("copy-command").textContent = client === "json" ? "Copiar JSON" : "Copiar comando";
}

function showSample() {
  if (!samples) return;
  const entries = Object.entries(samples[kind][seed]);
  const output = $("output");
  output.replaceChildren("{\n");
  entries.forEach(([key, value], index) => {
    const token = document.createElement("span");
    token.className = typeof value;
    token.textContent = JSON.stringify(value);
    output.append('  "' + key + '": ', token, index < entries.length - 1 ? ",\n" : "\n");
  });
  output.append("}");
}

wireSwitch("kind", (value) => { kind = value; showSample(); });
wireSwitch("runtime", (value) => { runtime = value; showCommand(); });
$("client").onchange = showCommand;
$("copy-command").onclick = () => copy($("command").textContent);
for (const button of document.querySelectorAll("article button")) {
  button.onclick = () => copy(button.closest("article").querySelector("p").textContent);
}
$("next").onclick = () => { seed = (seed + 1) % 100; showSample(); };
$("json").onclick = () => copy($("output").textContent);
showCommand();

fetch("./samples.json").then((r) => {
  if (!r.ok) throw new Error();
  return r.json();
}).then((data) => {
  samples = data;
  showSample();
  $("next").disabled = false;
  $("json").disabled = false;
}).catch(() => {
  $("output").textContent = "Não foi possível carregar as amostras. Atualize a página.";
});

"use strict";
const $ = (id) => document.getElementById(id);
const profiles = {
  ana: ["Ana Lima", "ana@example.test", "(61) 9••••-0142"],
  bruno: ["Bruno Costa", "bruno@example.test", "(61) 9••••-0364"],
};
const params = new URLSearchParams(location.hash.slice(1));
const initial = params.get("demo");
const linked = Boolean(location.hash);
history.replaceState(null, "", location.pathname);
let busy = false;
function screen(n, title, body, label, action) {
  $("actor").textContent = n < 3 ? "Morador" : "Visitante";
  $("count").textContent = n + " de 7";
  $("progress").value = n;
  $("again").hidden = n === 1;
  $("error").hidden = true;
  $("view").innerHTML =
    "<h1>" + title + "</h1>" + body + '<button id="next" type="button">' + label + "</button>";
  $("next").onclick = async () => {
    if (busy) return;
    busy = true;
    const btn = $("next");
    btn.disabled = true;
    $("error").hidden = true;
    try {
      await action();
    } catch (e) {
      $("error").textContent =
        e instanceof FlowError ? e.message : "Falha de conexão. Tente novamente.";
      $("error").hidden = false;
    } finally {
      busy = false;
      btn.disabled = false;
    }
  };
}
class FlowError extends Error {}
async function post(path, data) {
  const r = await fetch("/api/guest/" + path, {
    method: "POST",
    body: JSON.stringify(data),
    credentials: "omit",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (r.status === 403)
    throw new FlowError("Convite inválido, expirado ou já utilizado. Gere outro convite.");
  if (r.status === 429) throw new FlowError("Aguarde um minuto e tente novamente.");
  if (!r.ok) throw new FlowError("Serviço de convites indisponível. Tente novamente.");
  const body = await r.json();
  if (body.simulated !== true || body.access_authorized !== false)
    throw new FlowError("Resposta inesperada.");
  return body;
}
function home() {
  screen(
    1,
    "Novo convite",
    '<p>Taguá Life Center · Unidade 204</p><label>Visitante de teste<select id="who"><option value="ana">Ana Lima</option><option value="bruno">Bruno Costa</option></select></label><label>Duração da visita<select id="hours"><option value="1">1 hora</option><option value="4" selected>4 horas</option><option value="12">12 horas</option><option value="24">24 horas</option></select></label><p>O link vale por 15 minutos e só pode ser usado uma vez.</p>',
    "Gerar convite",
    async () => {
      const visitor = $("who").value,
        hours = Number($("hours").value);
      const { demo } = await post("demo", { visitor, hours });
      if (!/^[\w-]{43}$/.test(demo)) throw new FlowError("Link indisponível.");
      const link = location.origin + location.pathname + "#demo=" + demo;
      screen(
        2,
        "Convite criado",
        '<div class="ticket"><b>' +
          profiles[visitor][0] +
          "</b><p>Visita de " +
          hours +
          (hours === 1 ? " hora" : " horas") +
          " · Unidade 204</p><span>Uso único · 15 min para abrir</span></div><p>Abra aqui ou copie o link para outro celular.</p>",
        "Abrir como visitante",
        () => welcome(demo),
      );
      const copy = document.createElement("button");
      copy.className = "secondary";
      copy.textContent = "Copiar link de teste";
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(link);
          copy.textContent = "Link copiado";
        } catch {
          const field = document.createElement("input");
          field.readOnly = true;
          field.value = link;
          field.setAttribute("aria-label", "Link de teste");
          copy.replaceWith(field);
          field.select();
        }
      };
      $("view").append(copy);
    },
  );
}
function welcome(token) {
  screen(
    3,
    "Você recebeu um convite",
    '<div class="ticket"><b>Taguá Life Center</b><p>Unidade 204 · Visitante</p></div><p>Ao aceitar, você usa o link de teste. Nenhum dado pessoal será solicitado.</p>',
    "Aceitar convite",
    async () => {
      const r = await post("redeem", { demo: token });
      if (!Object.hasOwn(profiles, r.visitor)) throw new FlowError("Convite inválido.");
      const [name, email, phone] = profiles[r.visitor];
      screen(
        4,
        "Cadastro de visitante",
        '<div class="ticket"><span>Convite validado · Dados de exemplo</span><b>' +
          name +
          "</b><p>" +
          phone +
          "<br>" +
          email +
          "<br>CPF •••.•••.•••-••</p></div>",
        "Confirmar dados",
        () => otp(5, phone, () => otp(6, email, face)),
      );
    },
  );
}
function otp(n, destination, done) {
  const code = n === 5 ? "164820" : "582431";
  screen(
    n,
    n === 5 ? "Confirme seu celular" : "Confirme seu e-mail",
    "<p>" +
      destination +
      '</p><div class="ticket"><span>Código de teste · Sem envio real</span><b class="digits">' +
      code +
      '</b></div><label>Digite o código ou use o preenchimento<input id="pin" maxlength="6" inputmode="numeric" autocomplete="off" placeholder="000000"></label><button id="fill" class="secondary">Usar código de teste</button>',
    n === 5 ? "Confirmar celular" : "Confirmar e simular validação do CPF",
    () => {
      if ($("pin").value !== code)
        throw new FlowError("Confira os seis dígitos do código de teste.");
      done();
    },
  );
  $("fill").onclick = () => {
    $("pin").value = code;
    $("error").hidden = true;
  };
}
function face() {
  screen(
    7,
    "Prova de vida",
    '<p>Face Liveness · Prévia sem câmera</p><div class="frame"><div class="oval"><div class="head"></div><div class="shoulders"></div></div></div><p>Na verificação real, centralize o rosto na área oval e siga as instruções da câmera.</p><small>Fim da simulação. Nenhuma biometria capturada ou aprovada.</small>',
    "Simular outro convite",
    home,
  );
  $("again").hidden = true;
}
$("again").onclick = () => {
  if (!busy) home();
};
if (linked && /^[\w-]{43}$/.test(initial || "")) welcome(initial);
else if (linked) {
  $("view").textContent = "O link de teste está incompleto ou é inválido.";
  $("again").hidden = false;
} else home();

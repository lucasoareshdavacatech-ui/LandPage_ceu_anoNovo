/* ===== MAIN.JS: menu, neve, vídeos, lightbox e privacidade/cookies ===== */
document.documentElement.classList.add("js");
const $ = (s, r = document) => (r ? r.querySelector(s) : null);
const $$ = (s, r = document) => (r ? [...r.querySelectorAll(s)] : []);
const esc = (s = "") => String(s).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));

/* ---------- Neve suave no Hero (respeita movimento reduzido) ---------- */
(function initSnow() {
  const layer = $(".snow-layer");
  if (!layer || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const count = window.innerWidth < 640 ? 18 : 34;
  for (let i = 0; i < count; i++) {
    const f = document.createElement("span");
    f.className = "flake";
    const size = 3 + Math.random() * 5;
    f.style.width = size + "px";
    f.style.height = size + "px";
    f.style.left = (Math.random() * 100) + "%";
    f.style.opacity = (0.3 + Math.random() * 0.55).toFixed(2);
    f.style.setProperty("--drift", ((Math.random() - 0.5) * 70).toFixed(0) + "px");
    f.style.animationDuration = (7 + Math.random() * 9).toFixed(1) + "s";
    f.style.animationDelay = (-Math.random() * 14).toFixed(1) + "s";
    layer.appendChild(f);
  }
})();

/* ---------- Menu lateral ---------- */
const menu = $("#menu"), toggle = $("#menu-toggle"), overlay = $("#overlay");
function setMenu(open) {
  if (!menu || !toggle || !overlay) return;
  menu.classList.toggle("open", open);
  overlay.hidden = !open;
  toggle.setAttribute("aria-expanded", String(open));
  document.body.classList.toggle("lock", open); /* impede rolar a página por trás do menu */
  if (open) { const firstLink = $("a", menu); if (firstLink) firstLink.focus(); }
  else if (menu.contains(document.activeElement)) toggle.focus();
}
if (toggle) toggle.addEventListener("click", () => setMenu(true));
if ($("#menu-close")) $("#menu-close").addEventListener("click", () => setMenu(false));
if (overlay) overlay.addEventListener("click", () => setMenu(false));
$$("#menu a").forEach(a => a.addEventListener("click", () => setMenu(false)));

/* Mantém o foco do teclado dentro do menu enquanto ele está aberto */
document.addEventListener("keydown", e => {
  if (e.key !== "Tab" || !menu || !menu.classList.contains("open")) return;
  const items = $$("a, button", menu);
  if (!items.length) return;
  const first = items[0], last = items[items.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});

/* Destaque da seção visível no menu */
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) $$("#menu a").forEach(l => {
      const atual = l.hash === "#" + e.target.id;
      l.classList.toggle("active", atual);
      if (atual) l.setAttribute("aria-current", "true"); else l.removeAttribute("aria-current");
    });
  }), { rootMargin: "-45% 0px -50% 0px" });
  $$("main > section").forEach(s => io.observe(s));
}

/* =====================================================================
   VÍDEOS DAS ATIVIDADES
   - Os links ficam em js/videos.js (ou em data-video no HTML de cada card).
   - Aceita YouTube e arquivos próprios (.mp4, .webm).
   - Controles próprios: play/pause, barra de posição, mudo e ampliar (com X).
   ===================================================================== */
const ICON = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>',
  vol: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1c2.9.9 5 3.5 5 6.7s-2.1 5.8-5 6.7v2.1c4-.9 7-4.5 7-8.8s-3-7.9-7-8.8z"/></svg>',
  mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.5 12A4.5 4.5 0 0 0 14 8v2.2l2.4 2.4c.1-.2.1-.4.1-.6zM19 12c0 .9-.2 1.8-.5 2.6l1.5 1.5A9 9 0 0 0 21 12c0-4.3-3-7.9-7-8.8v2.1c2.9.9 5 3.5 5 6.7zM4.3 3 3 4.3 7.7 9H3v6h4l5 5v-6.7l4.3 4.3c-.7.5-1.4.9-2.3 1.2v2.1c1.4-.3 2.7-1 3.8-1.9l2 2 1.3-1.3L4.3 3zM12 4 9.9 6.1 12 8.2V4z"/></svg>',
  expand: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>',
  shrink: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z"/></svg>'
};
const YT_RE = /(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/;
const fmtTempo = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
let expandedPlayer = null; /* vídeo ampliado no momento (só um por vez) */

/* Carrega a API do YouTube apenas quando algum vídeo do YouTube é aberto */
let ytApiPromise = null;
function loadYouTubeApi() {
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve, reject) => {
    if (window.YT && window.YT.Player) return resolve();
    const anterior = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (anterior) anterior(); resolve(); };
    const sc = document.createElement("script");
    sc.src = "https://www.youtube.com/iframe_api";
    sc.onerror = () => { ytApiPromise = null; reject(new Error("YouTube indisponível")); };
    document.head.appendChild(sc);
  });
  return ytApiPromise;
}

/* Monta o player dentro da caixa .video */
function buildPlayer(box, url, poster, titulo) {
  const yt = url.match(YT_RE);
  box.classList.add("has-video");
  box.innerHTML = `
    <div class="vplayer" tabindex="-1">
      <div class="vscreen"></div>
      <button type="button" class="vclick" aria-label="Reproduzir ou pausar o vídeo"></button>
      <button type="button" class="vclose" aria-label="Fechar vídeo ampliado" hidden>✕</button>
      <div class="vbar">
        <button type="button" class="vbtn vplay" aria-label="Reproduzir">${ICON.play}</button>
        <span class="vtime" aria-hidden="true">0:00</span>
        <input class="vseek" type="range" min="0" max="1000" step="1" value="0" aria-label="Posição do vídeo">
        <span class="vdur" aria-hidden="true">0:00</span>
        <button type="button" class="vbtn vmute" aria-label="Silenciar">${ICON.vol}</button>
        <button type="button" class="vbtn vexpand" aria-label="Ampliar vídeo">${ICON.expand}</button>
      </div>
    </div>`;

  const player = $(".vplayer", box), screen = $(".vscreen", box);
  const playBtn = $(".vplay", box), muteBtn = $(".vmute", box), expBtn = $(".vexpand", box);
  const closeBtn = $(".vclose", box), seek = $(".vseek", box);
  const tEl = $(".vtime", box), dEl = $(".vdur", box);

  /* "Adaptador": o mesmo painel de controles funciona para arquivo e para YouTube */
  const A = { playing: false, muted: false, time: () => 0, dur: () => 0, play() {}, pause() {}, seek() {}, setMuted() {} };
  let arrastando = false;

  function refresh() {
    const d = A.dur(), t = A.time();
    playBtn.innerHTML = A.playing ? ICON.pause : ICON.play;
    playBtn.setAttribute("aria-label", A.playing ? "Pausar" : "Reproduzir");
    player.classList.toggle("playing", A.playing);
    tEl.textContent = fmtTempo(t);
    dEl.textContent = fmtTempo(d);
    if (!arrastando) {
      const p = d ? Math.min(1000, Math.round((t / d) * 1000)) : 0;
      seek.value = p;
      seek.style.setProperty("--p", (p / 10) + "%");
    }
    seek.setAttribute("aria-valuetext", fmtTempo(t) + " de " + fmtTempo(d));
  }
  function erro(msg) {
    player.classList.add("erro");
    screen.innerHTML = `<p class="verro">${esc(msg)}</p>`;
  }

  if (!yt) {
    /* ----- arquivo próprio (.mp4 / .webm) ----- */
    const v = document.createElement("video");
    v.playsInline = true;
    v.preload = "metadata";
    if (poster) v.poster = poster;
    v.src = url.includes("#") ? url : url + "#t=0.1"; /* #t=0.1 faz o navegador exibir o primeiro quadro como capa */
    v.setAttribute("aria-label", titulo);
    screen.appendChild(v);
    Object.assign(A, {
      time: () => v.currentTime, dur: () => v.duration || 0,
      play: () => { const r = v.play(); if (r && r.catch) r.catch(() => {}); },
      pause: () => v.pause(), seek: t => { v.currentTime = t; }, setMuted: m => { v.muted = m; }
    });
    ["play", "pause", "ended", "timeupdate", "loadedmetadata", "durationchange"].forEach(ev =>
      v.addEventListener(ev, () => { A.playing = !v.paused && !v.ended; refresh(); }));
    v.addEventListener("error", () => erro("Não foi possível carregar o vídeo."));
  } else {
    /* ----- YouTube (API oficial, com controles próprios) ----- */
    const holder = document.createElement("div");
    screen.appendChild(holder);
    let yp = null, timer = null;
    Object.assign(A, {
      time: () => (yp && yp.getCurrentTime ? yp.getCurrentTime() : 0),
      dur: () => (yp && yp.getDuration ? yp.getDuration() : 0),
      play: () => yp && yp.playVideo && yp.playVideo(),
      pause: () => yp && yp.pauseVideo && yp.pauseVideo(),
      seek: t => yp && yp.seekTo && yp.seekTo(t, true),
      setMuted: m => { if (yp && yp.mute) { if (m) yp.mute(); else yp.unMute(); } }
    });
    loadYouTubeApi().then(() => {
      yp = new window.YT.Player(holder, {
        host: "https://www.youtube-nocookie.com",
        videoId: yt[1],
        playerVars: { controls: 0, rel: 0, modestbranding: 1, playsinline: 1, iv_load_policy: 3, disablekb: 1 },
        events: {
          onReady: refresh,
          onError: () => erro("Não foi possível carregar o vídeo."),
          onStateChange: e => {
            A.playing = e.data === 1;
            clearInterval(timer);
            if (A.playing) timer = setInterval(refresh, 250);
            refresh();
          }
        }
      });
    }).catch(() => erro("Não foi possível carregar o vídeo do YouTube. Verifique sua conexão."));
  }

  const alternar = () => { if (A.playing) A.pause(); else A.play(); };
  playBtn.addEventListener("click", alternar);
  $(".vclick", box).addEventListener("click", alternar);

  /* Linha do tempo: arraste ou use as setas do teclado para ir a qualquer parte */
  seek.addEventListener("pointerdown", () => { arrastando = true; });
  seek.addEventListener("input", () => {
    const d = A.dur();
    if (!d) return;
    const alvo = (seek.value / 1000) * d;
    seek.style.setProperty("--p", (seek.value / 10) + "%");
    tEl.textContent = fmtTempo(alvo);
    A.seek(alvo);
  });
  seek.addEventListener("change", () => { arrastando = false; refresh(); });
  seek.addEventListener("pointerup", () => { arrastando = false; });

  muteBtn.addEventListener("click", () => {
    A.muted = !A.muted;
    A.setMuted(A.muted);
    muteBtn.innerHTML = A.muted ? ICON.mute : ICON.vol;
    muteBtn.setAttribute("aria-label", A.muted ? "Ativar som" : "Silenciar");
  });

  /* Ampliar / fechar (X): o vídeo continua tocando, sem recarregar */
  function setExpanded(on, devolverFoco = true) {
    player.classList.toggle("expanded", on);
    closeBtn.hidden = !on;
    expBtn.innerHTML = on ? ICON.shrink : ICON.expand;
    expBtn.setAttribute("aria-label", on ? "Reduzir vídeo" : "Ampliar vídeo");
    document.body.classList.toggle("lock", on);
    if (on) {
      expandedPlayer = api;
      player.setAttribute("role", "dialog");
      player.setAttribute("aria-modal", "true");
      player.setAttribute("aria-label", "Vídeo ampliado: " + titulo);
      closeBtn.focus();
    } else {
      if (expandedPlayer === api) expandedPlayer = null;
      player.removeAttribute("role");
      player.removeAttribute("aria-modal");
      player.removeAttribute("aria-label");
      if (devolverFoco) expBtn.focus();
    }
  }
  expBtn.addEventListener("click", () => setExpanded(!player.classList.contains("expanded")));
  closeBtn.addEventListener("click", () => setExpanded(false));

  /* Atalhos com o vídeo ampliado: espaço = play/pause, setas = voltar/avançar 5 s */
  player.addEventListener("keydown", e => {
    if (e.target.closest("button, input")) return;
    if (e.key === " " || e.key === "k") { e.preventDefault(); alternar(); }
    else if (e.key === "ArrowRight") { e.preventDefault(); A.seek(A.time() + 5); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); A.seek(Math.max(0, A.time() - 5)); }
  });

  const api = {
    collapse: (devolverFoco = true) => { if (player.classList.contains("expanded")) setExpanded(false, devolverFoco); },
    stop: () => { api.collapse(false); A.pause(); }
  };
  box._player = api;
  refresh();
}

/* Prepara cada card: lê o link de js/videos.js e monta o player quando o card abre */
function iniciarVideo(card) {
  const box = $(".video", card);
  if (!box || box._player) return;
  const url = (box.dataset.video || "").trim();
  if (!url) return;
  const titulo = ($(":scope > summary strong", card) || {}).textContent || "Vídeo da atividade";
  const isYT = YT_RE.test(url);
  const prefs = getCookiePrefs();
  if (isYT && prefs && !prefs.external) {
    box.innerHTML = `<div class="vblock"><p>Vídeo do YouTube bloqueado nas preferências de Cookies.</p><button type="button" class="btn-mini primary">Permitir e assistir</button></div>`;
    $("button", box).addEventListener("click", () => {
      saveCookiePrefs(true);
      showToast("Serviços externos ativados.");
      buildPlayer(box, url, box.dataset.poster || "", titulo);
    });
    return;
  }
  buildPlayer(box, url, box.dataset.poster || "", titulo);
}

/* Aceita também o formato colado direto no HTML:
   - <div class="video"><video src="..."></video></div>  vira o player com controles
   - <figcaption><img src="..."></figcaption> dentro da foto vira a foto ampliável */
$$(".video").forEach(box => {
  const tag = $("video[src], video source[src]", box);
  if (!tag) return;
  if (!(box.dataset.video || "").trim()) box.dataset.video = tag.getAttribute("src");
  const v = tag.closest("video") || tag;
  v.remove();
  $$("span", box).forEach(sp => { if (!sp.textContent.trim()) sp.remove(); });
});
$$(".ph").forEach(f => {
  const z = $(".zoom", f), im = $("figcaption img", f);
  if (!im) return;
  if (z) z.dataset.src = im.getAttribute("src");
  const c = $("figcaption", f);
  if (c) c.textContent = "Foto em breve"; /* some sozinho quando a foto carrega */
});

$$(".item").forEach(card => {
  const box = $(".video", card);
  if (!box) return;
  const cfg = (window.VIDEOS_DATA || {})[card.id];
  if (cfg) {
    const url = typeof cfg === "string" ? cfg : cfg.url;
    if (url) box.dataset.video = url;
    if (typeof cfg === "object" && cfg.poster) box.dataset.poster = cfg.poster;
  }
  card.addEventListener("toggle", () => {
    if (card.open) iniciarVideo(card);
    else if (box._player) box._player.stop(); /* ao fechar o card, o vídeo pausa */
  });
});

/* =====================================================================
   FOTOS AMPLIADAS (lightbox com setas entre as fotos da mesma atividade)
   ===================================================================== */
const lb = $("#lightbox");
let lbOpener = null; /* guarda quem abriu a foto, para devolver o foco ao fechar */
let lbGroup = [], lbIdx = 0;

function mostrarFoto(i) {
  const z = lbGroup[i];
  const img = lb && $("img", lb);
  if (!z || !img) return;
  lbIdx = i;
  img.onload = () => {
    if (lb.hidden) {
      lb.hidden = false;
      document.body.classList.add("lock");
      const b = $(".lb-close", lb);
      if (b) b.focus();
    }
  };
  img.onerror = () => { if (lb.hidden) return; closeLightbox(); };
  img.alt = z.dataset.alt || "";
  $(".lb-cap", lb).textContent = z.dataset.alt || "";
  img.src = z.dataset.src;
  const varias = lbGroup.length > 1;
  $(".lb-prev", lb).hidden = !varias;
  $(".lb-next", lb).hidden = !varias;
}
function moverFoto(d) {
  if (lbGroup.length < 2) return;
  mostrarFoto((lbIdx + d + lbGroup.length) % lbGroup.length);
}
function closeLightbox() {
  if (!lb || lb.hidden) return;
  lb.hidden = true;
  document.body.classList.remove("lock");
  if (lbOpener) { lbOpener.focus(); lbOpener = null; }
}
if (lb) {
  document.addEventListener("click", e => {
    const z = e.target.closest(".zoom");
    if (!z) return;
    lbOpener = z;
    const escopo = z.closest(".photos");
    lbGroup = escopo ? $$(".zoom", escopo).filter(b => b.closest(".ph").classList.contains("has-img")) : [z];
    if (!lbGroup.includes(z)) lbGroup = [z];
    mostrarFoto(lbGroup.indexOf(z));
  });
  lb.addEventListener("click", e => {
    const nav = e.target.closest(".lb-nav");
    if (nav) { moverFoto(nav.classList.contains("lb-next") ? 1 : -1); return; }
    closeLightbox();
  });
}

document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    if (legalModal && !legalModal.hidden) closeLegalModal();
    else if (expandedPlayer) expandedPlayer.collapse();
    else if (lb && !lb.hidden) closeLightbox();
    else setMenu(false);
  } else if (lb && !lb.hidden && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
    moverFoto(e.key === "ArrowRight" ? 1 : -1);
  }
});

/* ---------- Fotos: remove aviso e mostra o botão de ampliar quando a imagem existe ---------- */
$$(".ph").forEach(f => {
  const im = new Image(), z = $(".zoom", f);
  if (!z) return;
  im.onload = () => {
    f.style.setProperty("--img", 'url("' + im.src + '")'); /* usa o mesmo caminho do data-src */
    f.classList.add("has-img");
    const c = $("figcaption", f); if (c) c.remove();
  };
  im.src = z.dataset.src;
});

/* ---------- Revelar seções ao rolar ---------- */
if ("IntersectionObserver" in window) {
  const rv = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); rv.unobserve(e.target); }
  }), { threshold: .12 });
  $$(".reveal").forEach(el => rv.observe(el));
} else $$(".reveal").forEach(el => el.classList.add("in"));

/* ---------- Atalho: da estrutura para a atividade ---------- */
$$(".jump").forEach(a => a.addEventListener("click", e => {
  const card = document.getElementById(a.dataset.open), tab = document.getElementById("tab-" + a.dataset.tab);
  if (!card || !tab) return;
  e.preventDefault();
  tab.checked = true;
  card.open = true;
  setTimeout(() => card.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
}));

/* Mensagens breves de retorno usadas pelas preferências de privacidade/cookies. */
function showToast(msg) {
  let t = $("#toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "toast";
    t.setAttribute("role", "status");
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove("show"), 2600);
}

/* =====================================================================
   PRIVACIDADE, COOKIES (CONTROLE REAL) E POLÍTICAS DE USO
   ===================================================================== */
const COOKIE_KEY = "ceu_reipele_cookies_v1";

function getCookiePrefs() {
  try {
    return JSON.parse(localStorage.getItem(COOKIE_KEY) || "null");
  } catch {
    return null;
  }
}

function saveCookiePrefs(externalAllowed) {
  const prefs = { essential: true, external: Boolean(externalAllowed), updatedAt: new Date().toISOString() };
  try { localStorage.setItem(COOKIE_KEY, JSON.stringify(prefs)); } catch {}
  applyExternalConsent(prefs.external);
  const banner = $("#cookie-banner");
  if (banner) banner.hidden = true;
  return prefs;
}

/* Bloqueia ou libera o mapa do Google Maps conforme a escolha do visitante */
const mapIframe = $("#contato iframe");
const mapOriginalSrc = mapIframe ? mapIframe.getAttribute("src") : "";

function applyExternalConsent(allowed) {
  if (!mapIframe || !mapOriginalSrc) return;
  const parent = mapIframe.parentElement;
  let placeholder = $(".ext-blocked", parent);

  if (allowed) {
    if (placeholder) placeholder.remove();
    if (mapIframe.getAttribute("src") !== mapOriginalSrc) mapIframe.setAttribute("src", mapOriginalSrc);
    mapIframe.hidden = false;
  } else {
    mapIframe.setAttribute("src", "about:blank");
    mapIframe.hidden = true;
    if (!placeholder) {
      placeholder = document.createElement("div");
      placeholder.className = "ext-blocked";
      placeholder.innerHTML = `
        <strong>Mapa do Google bloqueado</strong>
        <p>Você optou por desativar cookies de serviços externos. Ative-os para visualizar o mapa interativo.</p>
        <div><button type="button" class="btn-mini primary" data-enable-ext>Ativar mapa</button></div>`;
      placeholder.querySelector("[data-enable-ext]").addEventListener("click", () => {
        saveCookiePrefs(true);
        showToast("Serviços externos ativados.");
      });
      parent.appendChild(placeholder);
    }
  }
}

const legalModal = $("#legal-modal");
const legalTitle = $("#legal-title");
const legalContent = $(".legal-content", legalModal);

function openLegalModal(type) {
  if (!legalModal || !legalTitle || !legalContent) return;

  if (type === "privacidade") {
    legalTitle.textContent = "Política de Privacidade";
    legalContent.innerHTML = `
      <h4>1. Coleta de dados</h4>
      <p>O portal do <strong>CEU Rei Pelé</strong> tem caráter exclusivamente informativo e <strong>não coleta dados pessoais</strong> por formulários de cadastro, login ou pagamento.</p>
      <h4>2. Contatos diretos</h4>
      <p>Ao clicar nos links de telefone, e-mail ou redes sociais, a comunicação ocorre diretamente entre você e os canais oficiais da unidade ou da gestão (Phorte Educacional).</p>
      <h4>3. Armazenamento no seu navegador</h4>
      <p>Suas preferências de cookies e eventuais edições locais de horários são gravadas apenas no seu próprio navegador (<code>localStorage</code>) e não são enviadas para servidores externos.</p>
      <h4>4. Serviços de terceiros</h4>
      <p>Para exibir mapas, vídeos, fontes e acessibilidade em Libras, o site pode se conectar a Google Maps, YouTube, Google Fonts e VLibras, sujeitos às políticas de privacidade de cada serviço.</p>
      <h4>5. Dúvidas (LGPD)</h4>
      <p>Para dúvidas relacionadas à privacidade ou informações da unidade, entre em contato pelo e-mail <a href="mailto:ceu.reipele@phorte.org.br">ceu.reipele@phorte.org.br</a>.</p>`;
  } else if (type === "cookies") {
    const prefs = getCookiePrefs();
    const extChecked = prefs ? prefs.external : true;
    legalTitle.textContent = "Preferências de Cookies";
    legalContent.innerHTML = `
      <p>Gerencie abaixo quais recursos podem usar cookies ou armazenamento no seu navegador:</p>
      <label class="cookie-opt">
        <span>
          <strong>Essenciais e preferências locais</strong>
          <small>Necessários para lembrar sua escolha de cookies e salvar alterações locais de horários. Sempre ativos.</small>
        </span>
        <input type="checkbox" checked disabled>
      </label>
      <label class="cookie-opt">
        <span>
          <strong>Serviços externos (Google Maps e YouTube)</strong>
          <small>Permite carregar o mapa interativo em "Localização e Contato" e vídeos incorporados do YouTube.</small>
        </span>
        <input type="checkbox" id="chk-ext-cookies" ${extChecked ? "checked" : ""}>
      </label>
      <div class="legal-actions">
        <button type="button" class="btn-mini primary" id="save-cookies-btn">Salvar preferências</button>
        <button type="button" class="btn-mini danger" id="clear-storage-btn">Limpar dados salvos</button>
      </div>`;

    $("#save-cookies-btn", legalContent).addEventListener("click", () => {
      const allowExt = $("#chk-ext-cookies", legalContent).checked;
      saveCookiePrefs(allowExt);
      closeLegalModal();
      showToast("Preferências de cookies salvas.");
    });

    $("#clear-storage-btn", legalContent).addEventListener("click", () => {
      try {
        localStorage.removeItem(COOKIE_KEY);
        localStorage.removeItem(STORAGE_KEY);
      } catch {}
      showToast("Dados locais removidos. Recarregando...");
      setTimeout(() => location.reload(), 900);
    });
  } else if (type === "uso") {
    legalTitle.textContent = "Políticas de Uso";
    legalContent.innerHTML = `
      <h4>1. Finalidade do portal</h4>
      <p>Este site divulga as atividades, estrutura, horários e canais oficiais de atendimento do <strong>CEU Rei Pelé</strong> (Cidade Líder, São Paulo — SP).</p>
      <h4>2. Atividades e vagas</h4>
      <p>Todas as atividades divulgadas são gratuitas, conforme a programação institucional. A visualização de uma atividade neste portal <strong>não garante reserva de vaga</strong> — as inscrições devem ser confirmadas diretamente na secretaria da unidade.</p>
      <h4>3. Horários e programação</h4>
      <p>Os horários exibidos podem ser provisórios e estão sujeitos a alterações pela gestão do CEU sem aviso prévio. Biblioteca e Bebê-teca funcionam em horário livre durante o expediente.</p>
      <h4>4. Uso do conteúdo</h4>
      <p>Os textos, fotos e marcas institucionais exibidos pertencem aos seus respectivos órgãos e parceiros, sendo vedado o uso comercial não autorizado.</p>`;
  }

  legalModal.hidden = false;
  document.body.classList.add("lock");
  const closeBtn = $(".legal-close", legalModal);
  if (closeBtn) closeBtn.focus();
}

function closeLegalModal() {
  if (!legalModal || legalModal.hidden) return;
  legalModal.hidden = true;
  document.body.classList.remove("lock");
}

document.addEventListener("click", e => {
  const trigger = e.target.closest("[data-legal]");
  if (trigger) {
    e.preventDefault();
    openLegalModal(trigger.dataset.legal);
    return;
  }
  const cookieBtn = e.target.closest("[data-cookie-action]");
  if (cookieBtn) {
    const acceptAll = cookieBtn.dataset.cookieAction === "accept-all";
    saveCookiePrefs(acceptAll);
    showToast(acceptAll ? "Cookies aceitos." : "Apenas cookies essenciais ativos.");
    return;
  }
  if (e.target === legalModal || e.target.closest(".legal-close")) {
    closeLegalModal();
  }
});

/* Inicializa o estado dos cookies ao carregar a página */
(function initCookies() {
  const prefs = getCookiePrefs();
  const banner = $("#cookie-banner");
  if (!prefs) {
    if (banner) banner.hidden = false;
  } else {
    applyExternalConsent(prefs.external);
  }
})();
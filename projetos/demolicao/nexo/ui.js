/*! Nexo · interface: carregamento, tela de início com menu, opções, pausa, HUD (vida, energia, objetivo, inventário,
 *  mira, minimapa, FPS), avisos, prompt de interação, leitor de bilhetes, diálogos com escolhas, vitória/derrota, fade. */

const CSS = `
.nx-root{position:absolute;inset:0;overflow:hidden;font-family:var(--nx-font);color:var(--nx-ink);user-select:none;-webkit-user-select:none}
.nx-root canvas.nx-view{position:absolute;inset:0;width:100%;height:100%;display:block;outline:none;touch-action:none}
.nx-layer{position:absolute;inset:0;pointer-events:none}
.nx-screen{position:absolute;inset:0;display:flex;align-items:center;justify-content:flex-start;padding:clamp(24px,7vw,96px);pointer-events:auto;opacity:0;visibility:hidden;transition:opacity .35s,visibility .35s}
.nx-screen.on{opacity:1;visibility:visible}
.nx-scrim{background:linear-gradient(90deg,rgba(6,8,12,.86) 0%,rgba(6,8,12,.55) 45%,rgba(6,8,12,.08) 100%)}
.nx-solid{background:var(--nx-bg)}
.nx-card{width:min(560px,100%)}
.nx-title{font-family:var(--nx-display);font-weight:400;font-size:clamp(38px,6.4vw,76px);line-height:.98;margin:0 0 12px;letter-spacing:-.015em}
.nx-sub{color:var(--nx-dim);font-size:17px;line-height:1.5;max-width:46ch;margin:0 0 34px}
.nx-menu{display:flex;flex-direction:column;align-items:flex-start;gap:2px}
.nx-btn{all:unset;cursor:pointer;font-family:var(--nx-display);font-size:clamp(20px,2.3vw,26px);padding:7px 0;color:var(--nx-dim);position:relative;transition:color .15s,transform .15s}
.nx-btn::before{content:'';position:absolute;left:-22px;top:50%;width:10px;height:1px;background:var(--nx-accent);transform:scaleX(0);transform-origin:left;transition:transform .2s}
.nx-btn:hover,.nx-btn:focus-visible,.nx-btn.sel{color:var(--nx-ink);transform:translateX(6px)}
.nx-btn:hover::before,.nx-btn:focus-visible::before,.nx-btn.sel::before{transform:scaleX(1)}
.nx-btn[disabled]{opacity:.35;pointer-events:none}
.nx-foot{position:absolute;left:clamp(24px,7vw,96px);bottom:22px;font-size:12px;color:var(--nx-dim);letter-spacing:.04em}
.nx-keys{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:6px 22px;margin-top:30px;padding-top:16px;border-top:1px solid var(--nx-line);font-size:13px;color:var(--nx-dim)}
.nx-keys{}@media (pointer:coarse){.nx-keys{display:none}}.nx-keys b{color:var(--nx-ink);font-weight:500;display:inline-block;min-width:64px}
kbd.nx-k{font-family:var(--nx-mono);font-size:.82em;padding:1px 6px;border:1px solid var(--nx-line);border-bottom-width:2px;border-radius:4px;color:var(--nx-ink);background:rgba(255,255,255,.04)}
.nx-load{justify-content:center;flex-direction:column;align-items:flex-start}
.nx-bar{height:2px;width:min(420px,70vw);background:var(--nx-line);margin:18px 0 10px}
.nx-bar i{display:block;height:100%;width:0;background:var(--nx-accent);transition:width .25s}
.nx-stage{font-size:12px;color:var(--nx-dim);letter-spacing:.08em;text-transform:uppercase;min-height:16px}
.nx-opts{display:grid;grid-template-columns:minmax(120px,180px) 1fr;gap:14px 22px;align-items:center;margin:8px 0 28px;font-size:15px}
.nx-opts label{color:var(--nx-dim)}
.nx-root:has(.nx-ver.on) :is(.nx-hud,.nx-touch){visibility:hidden}.nx-screen.nx-ver{background:linear-gradient(90deg,rgba(7,9,13,.9) 0,rgba(7,9,13,.84) 44%,rgba(7,9,13,0) 62%)!important;backdrop-filter:none!important}.nx-screen.nx-ver .nx-card{max-width:min(56vw,620px);margin-left:0}.nx-screen.nx-ver .nx-opts label,.nx-screen.nx-ver .nx-seg button:not(.on),.nx-screen.nx-ver output{color:var(--nx-ink)}.nx-quebra{flex-wrap:wrap;row-gap:4px}.nx-pct{display:flex;align-items:center;gap:10px}.nx-pct input{flex:1;min-width:0}.nx-pct output{min-width:42px;text-align:right;font-variant-numeric:tabular-nums}
.nx-seg{display:flex;gap:4px}.nx-seg button{all:unset;cursor:pointer;padding:5px 12px;border:1px solid var(--nx-line);border-radius:3px;font-size:13px;color:var(--nx-dim)}
.nx-seg button.on{color:var(--nx-bg);background:var(--nx-accent);border-color:var(--nx-accent)}
.nx-opts input[type=range]{width:min(260px,100%);accent-color:var(--nx-accent)}
.nx-opts input[type=checkbox]{accent-color:var(--nx-accent);width:18px;height:18px}
.nx-hud{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .4s}
.nx-hud.on{opacity:1}
.nx-cross{position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px 0 0 -2px;border-radius:50%;background:var(--nx-ink);box-shadow:0 0 0 1px rgba(0,0,0,.5);transition:transform .12s}
.nx-cross.hot{transform:scale(2.2);background:var(--nx-accent)}
.nx-stats{position:absolute;left:14px;top:12px;font:11px/1.5 var(--nx-mono);color:var(--nx-dim);text-shadow:0 1px 2px #000}
.nx-obj{position:absolute;right:18px;top:16px;text-align:right;max-width:40ch;font-size:14px;text-shadow:0 1px 3px rgba(0,0,0,.8)}
.nx-obj small{display:block;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--nx-accent);margin-bottom:3px}
.nx-bars{position:absolute;left:18px;bottom:18px;display:flex;flex-direction:column;gap:6px}
.nx-meter{width:200px;height:6px;background:rgba(0,0,0,.45);border:1px solid var(--nx-line)}
.nx-meter i{display:block;height:100%;width:100%;transition:width .2s}
.nx-meter.hp i{background:#d8574a}.nx-meter.st i{background:#e8c25a}
.nx-score{position:absolute;left:50%;top:14px;transform:translateX(-50%);font-family:var(--nx-display);font-size:26px;text-shadow:0 2px 6px rgba(0,0,0,.6)}
.nx-inv{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);display:flex;gap:6px}
.nx-slot{width:50px;height:50px;border:1px solid var(--nx-line);background:rgba(6,8,12,.55);display:grid;place-items:center;font-size:22px;position:relative}
.nx-slot.sel{border-color:var(--nx-accent)}.nx-slot span{position:absolute;right:3px;bottom:1px;font-size:11px;color:var(--nx-dim)}
.nx-toast{position:absolute;left:50%;bottom:92px;transform:translate(-50%,8px);padding:9px 16px;background:rgba(6,8,12,.78);border:1px solid var(--nx-line);font-size:15px;opacity:0;transition:opacity .25s,transform .25s;max-width:min(70ch,86vw);text-align:center}
.nx-toast.on{opacity:1;transform:translate(-50%,0)}
.nx-prompt{position:absolute;left:50%;top:calc(50% + 34px);transform:translateX(-50%);font-size:15px;opacity:0;transition:opacity .2s;text-shadow:0 1px 3px #000;white-space:nowrap}
.nx-prompt.on{opacity:1}
.nx-reader{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(480px,88vw);padding:34px 36px;background:#efe7d2;color:#2a241c;box-shadow:0 30px 80px rgba(0,0,0,.6);font-family:var(--nx-hand);pointer-events:auto;display:none;rotate:-1deg}
.nx-reader h3{margin:0 0 14px;font-size:22px;font-weight:600}.nx-reader p{margin:0;white-space:pre-wrap;font-size:18px;line-height:1.55}.nx-reader .nx-close{margin-top:22px;font:12px var(--nx-mono);color:#6a6050}
.nx-dlg{position:absolute;left:50%;bottom:28px;transform:translateX(-50%);width:min(760px,92vw);padding:18px 22px;background:rgba(6,8,12,.86);border:1px solid var(--nx-line);pointer-events:auto;display:none}
.nx-dlg .who{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--nx-accent);margin-bottom:6px}
.nx-dlg .txt{font-size:18px;line-height:1.5;min-height:1.5em}
.nx-dlg .ch{display:flex;flex-direction:column;gap:4px;margin-top:12px}
.nx-dlg .ch button{all:unset;cursor:pointer;color:var(--nx-dim);font-size:16px;padding:3px 0}.nx-dlg .ch button:hover,.nx-dlg .ch button.sel{color:var(--nx-ink)}
.nx-dlg .more{position:absolute;right:16px;bottom:10px;font:11px var(--nx-mono);color:var(--nx-dim)}
.nx-fade{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .6s}
.nx-mini{position:absolute;right:18px;bottom:18px;border:1px solid var(--nx-line);background:rgba(6,8,12,.5);border-radius:50%}
.nx-touch{position:absolute;inset:0;pointer-events:none;display:none}.nx-touch.on{display:block}
.nx-stick{position:absolute;left:calc(28px + env(safe-area-inset-left,0px));bottom:24px;width:140px;height:140px;background:rgba(6,8,12,.25);touch-action:none;border-radius:50%;border:1px solid var(--nx-line);pointer-events:auto}
.nx-stick i{position:absolute;left:46px;top:46px;width:48px;height:48px;border-radius:50%;background:rgba(255,255,255,.18)}
.nx-tbtn{position:absolute;width:52px;height:52px;border-radius:50%;border:1px solid rgba(255,255,255,.26);display:grid;place-items:center;color:#fff;pointer-events:auto;background:rgba(6,8,12,.38);touch-action:none;user-select:none;-webkit-user-select:none;opacity:var(--nx-opac,1)}.nx-tbtn svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}.nx-tbtn.down{background:rgba(255,255,255,.3)}.nx-tbtn.big{width:70px;height:70px;border-color:rgba(255,200,140,.55)}.nx-tbtn.big svg{width:32px;height:32px}.nx-tbtn.small{width:42px;height:42px}.nx-tbtn.small svg{width:20px;height:20px}.nx-tbtn .tx{position:absolute;bottom:-15px;font:600 9px var(--nx-font);white-space:nowrap;text-shadow:0 1px 2px #000;color:rgba(255,255,255,.75)}
.nx-s-attack{right:calc(22px + env(safe-area-inset-right,0px));bottom:26px}.nx-s-jump{right:calc(108px + env(safe-area-inset-right,0px));bottom:16px}.nx-s-use{right:calc(96px + env(safe-area-inset-right,0px));bottom:92px}.nx-s-reload{right:calc(26px + env(safe-area-inset-right,0px));bottom:112px}.nx-s-alt{right:calc(158px + env(safe-area-inset-right,0px));bottom:118px}.nx-s-bomb{left:calc(164px + env(safe-area-inset-left,0px));bottom:22px}.nx-s-menu1{right:calc(14px + env(safe-area-inset-right,0px));top:92px}.nx-s-menu2{right:calc(64px + env(safe-area-inset-right,0px));top:92px}.nx-s-menu3{right:calc(114px + env(safe-area-inset-right,0px));top:92px}.nx-s-pause{left:calc(10px + env(safe-area-inset-left,0px));top:10px}
.nx-toque .nx-stick{width:124px;height:124px;opacity:var(--nx-opac,1)}.nx-toque .nx-stick i{left:40px;top:40px;width:44px;height:44px}
.nx-toque .nx-mini{left:calc(10px + env(safe-area-inset-left,0px));top:56px;right:auto;bottom:auto}
@media (max-height:420px){.nx-toque .nx-mini{width:92px;height:92px}.nx-toque .nx-stick{width:112px;height:112px;bottom:14px}.nx-toque .nx-stick i{left:34px;top:34px}}
.nx-toque .nx-bars{left:calc(60px + env(safe-area-inset-left,0px));top:16px;bottom:auto}.nx-toque .nx-stats{left:calc(60px + env(safe-area-inset-left,0px));top:30px}
.nx-toque .nx-obj{font-size:12px;max-width:30ch}.nx-toque .nx-inv{bottom:auto;top:8px}
.nx-editando .nx-touch,.nx-editando .nx-hud{opacity:1!important;display:block!important}.nx-editando [data-lay]{outline:1px dashed rgba(255,176,87,.7);outline-offset:3px;pointer-events:auto!important}.nx-editando [data-lay].sel{outline:2px solid var(--nx-accent)}
.nx-lay{position:absolute;left:50%;top:8px;transform:translateX(-50%);z-index:30;display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:center;max-width:94vw;padding:8px 12px;background:rgba(6,8,12,.88);border:1px solid var(--nx-line);font:12px var(--nx-font);color:var(--nx-ink)}
.nx-lay button{all:unset;cursor:pointer;padding:6px 12px;border:1px solid var(--nx-line);font-weight:600}.nx-lay button.ok{background:var(--nx-accent);color:#111}.nx-lay input{width:110px}
.nx-opts{max-height:58vh;overflow:auto;padding-right:6px}.nx-opts h4{grid-column:1/-1;margin:10px 0 2px;font:600 11px var(--nx-font);letter-spacing:.12em;text-transform:uppercase;color:var(--nx-accent)}
.nx-pre{align-items:flex-start;overflow-y:auto;padding:clamp(12px,4vh,40px) clamp(16px,5vw,64px)}.nx-pre .nx-card{width:min(760px,100%)}.nx-pre .nx-title{font-size:clamp(26px,6vh,52px);margin-bottom:6px}.nx-pre .nx-sub{font-size:13px;margin-bottom:12px;max-width:70ch}.nx-pre .nx-opts{max-height:none;overflow:visible}.nx-pre .nx-btn{font-size:24px}
.nx-seg{flex-wrap:wrap}
@media (max-height:560px){.nx-opts{grid-template-columns:minmax(92px,140px) 1fr;gap:8px 14px;font-size:13px;margin:4px 0 14px}.nx-seg button{padding:5px 10px;font-size:12px}.nx-opts h4{margin:6px 0 0}.nx-title{font-size:clamp(26px,7vh,44px)}.nx-sub{margin-bottom:14px;font-size:13px}.nx-opts{max-height:62vh}.nx-screen{padding:14px clamp(16px,5vw,48px)}.nx-scrim .nx-card{width:min(640px,100%)}}
/* ---- ícones SVG, painéis de vidro e barra de comandos (use ui.icon / ui.panel / ui.actionBar) ---- */
.nx-icon{display:inline-block;vertical-align:middle;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none}
.nx-panel{position:absolute;min-width:170px;max-width:min(340px,46vw);background:linear-gradient(160deg,rgba(14,18,26,.86),rgba(8,11,16,.74));border:1px solid var(--nx-line);border-radius:10px;padding:10px 12px;backdrop-filter:blur(8px);box-shadow:0 10px 30px rgba(0,0,0,.35);pointer-events:none;font-size:13px}
.nx-panel-left{left:16px;top:112px}.nx-panel-right{right:16px;top:78px}.nx-panel-top{left:50%;top:14px;transform:translateX(-50%)}.nx-panel-bottom{left:50%;bottom:88px;transform:translateX(-50%)}
.nx-panel-h{display:flex;align-items:center;gap:6px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--nx-accent);margin-bottom:6px;font-weight:600}
.nx-panel-b{color:var(--nx-ink);line-height:1.45}
.nx-actionbar{position:absolute;left:50%;bottom:86px;transform:translateX(-50%);display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:center;pointer-events:auto;max-width:min(720px,92vw)}
.nx-actionbar-t{font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--nx-dim);margin-right:4px}
.nx-chip{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:5px;padding:6px 11px;border:1px solid var(--nx-line);border-radius:999px;background:rgba(10,14,20,.74);color:var(--nx-ink);font-size:13px;transition:background .15s,border-color .15s,transform .1s;box-shadow:0 4px 14px rgba(0,0,0,.3);white-space:nowrap}
.nx-chip:hover{border-color:var(--nx-accent);transform:translateY(-1px)}
.nx-chip.on{background:var(--nx-accent);color:#16120c;border-color:var(--nx-accent);font-weight:600}
.nx-chip svg{width:16px;height:16px}
.nx-toque .nx-actionbar{bottom:auto;top:64px}.nx-toque .nx-panel-left{top:130px;max-width:44vw}
@media (prefers-reduced-motion:reduce){.nx-screen,.nx-btn,.nx-toast,.nx-fade{transition:none}}
`;
// ícones dos botões de toque (traço 24×24, cor = currentColor): leves, nítidos em qualquer densidade de tela
const ICONES = {
  jump: '<path d="M12 19V6M6 11l6-6 6 6"/><path d="M7 20h10"/>',
  use: '<path d="M9 12V5.5a1.5 1.5 0 013 0V11m0-1.5V4.5a1.5 1.5 0 013 0V11m0-.5V7a1.5 1.5 0 013 0v7.5a6.5 6.5 0 01-6.5 6.5h-.8a6 6 0 01-4.7-2.3L4.3 15.6a1.6 1.6 0 012.5-2L9 15.5"/>',
  fire: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/><circle cx="12" cy="12" r="1.2"/>',
  reload: '<path d="M20 12a8 8 0 11-2.4-5.7"/><path d="M20 4v5h-5"/>',
  throw: '<circle cx="11" cy="14" r="6"/><path d="M15 9.5l2.5-2.5M18 3v2M21 6h-2M20 3.8l-1.2 1.2"/>',
  inventory: '<path d="M6 9h12v10a2 2 0 01-2 2H8a2 2 0 01-2-2z"/><path d="M9 9V7a3 3 0 016 0v2M9 14h6"/>',
  nextWeapon: '<path d="M4 8h15l-3.5-3.5M20 16H5l3.5 3.5"/>',
  pause: '<path d="M9 5v14M15 5v14"/>',
  map: '<path d="M9 4L3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
  sprint: '<circle cx="14" cy="4.5" r="1.6"/><path d="M7 21l3-6 3 2.5V22M10 15l1.2-5 4 3 3.3-1M11.2 10L8 11.2 6 14"/>',
  crouch: '<circle cx="12" cy="5" r="1.8"/><path d="M8 21l2.5-6h3L16 21M9 11.5h6"/>',
  alt: '<path d="M12 3l2.6 5.6 6 .6-4.5 4 1.3 6L12 16.3 6.6 19.2l1.3-6-4.5-4 6-.6z"/>'
};
// ícones extras do HUD (health shield squad lock unlock home coin ammo chat hand sword info star flag target)
Object.assign(ICONES, {
  health: '<path d="M12 20s-7-4.4-7-9.5A3.9 3.9 0 0112 8a3.9 3.9 0 017 2.5C19 15.6 12 20 12 20z"/>',
  shield: '<path d="M12 3l7 3v5.5c0 4.4-3 7.6-7 9.5-4-1.9-7-5.1-7-9.5V6z"/>',
  squad: '<circle cx="8" cy="8" r="2.4"/><circle cx="16" cy="8" r="2.4"/><path d="M3.5 19c.5-3 2.4-4.6 4.5-4.6s4 1.6 4.5 4.6M11.5 19c.5-3 2.4-4.6 4.5-4.6s4 1.6 4.5 4.6"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="1.6"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  unlock: '<rect x="5" y="11" width="14" height="9" rx="1.6"/><path d="M8 11V8a4 4 0 017.5-2"/>',
  home: '<path d="M4 11l8-6.5 8 6.5M6 10v9h12v-9M10 19v-5h4v5"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5v9M9.5 9.5h4a2 2 0 010 4h-4M9.5 13.5h5"/>',
  ammo: '<path d="M7 20V9l2-5 2 5v11zM13 20V9l2-5 2 5v11z"/><path d="M5 20h14"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  hand: '<path d="M8 12V4.5a1.5 1.5 0 013 0V11m0-6.5V3.5a1.5 1.5 0 013 0V11m0-5a1.5 1.5 0 013 0v7.5a6.5 6.5 0 01-6.5 6.5h-.8a6 6 0 01-4.7-2.3L4.3 15.6a1.6 1.6 0 012.5-2L8 14.8"/>',
  sword: '<path d="M20 4L9 15M20 4h-4M20 4v4M9 15l-3 3M6 12l6 6"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v6M12 7.5v.5"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.2 1 5.9L12 17l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>',
  flag: '<path d="M6 21V4M6 4h12l-2.5 4L18 12H6"/>',
  target: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  order: '<path d="M5 7h14M5 12h9M5 17h11"/><path d="M17 16l3 2-3 2"/>',
  follow: '<circle cx="12" cy="5" r="2"/><path d="M9 21l1.6-6L8 13l1-5h6l1 5-2.6 2L15 21"/>',
  hold: '<path d="M12 21V9M12 9l-5 4M12 9l5 4M5 4h14"/>',
  move: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
  heal: '<path d="M9 4h6v5h5v6h-5v5H9v-5H4V9h5z"/>',
  eye: '<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.6"/>',
});
const ICONE_DA_ACAO = { jump: 'jump', use: 'use', interact: 'use', fire: 'fire', attack: 'fire', shoot: 'fire', reload: 'reload', throw: 'throw', bomb: 'throw', inventory: 'inventory', nextWeapon: 'nextWeapon', pause: 'pause', map: 'map', sprint: 'sprint', run: 'sprint', crouch: 'crouch' };
export const NX_ICONS = ICONES;
const svgIcone = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[n] || ICONES.alt}</svg>`;
const LAYOUT_KEY = 'nexo:layout';
/** perfis prontos da tela "Antes de jogar" e das Opções (definem várias chaves de uma vez) */
export const PERFIS = {
  leve: { quality: 0, texturas: 0, particulas: 'eco', arvores: 'perto', resolucao: 0.5, fpsMax: 30, sombras: false, bloom: false, ao: false },
  equilibrio: { quality: 1, texturas: 1, particulas: 'fotos', arvores: 'medio', resolucao: 0.65, fpsMax: 60, sombras: true, bloom: true, ao: false },
  qualidade: { quality: 2, texturas: 2, particulas: 'todas', arvores: 'longe', resolucao: 0.85, fpsMax: 60, sombras: true, bloom: true, ao: true }
};
const THEME = { accent: '#ffb057', ink: '#ece7da', dim: '#9a958a', bg: '#07090d', line: 'rgba(236,231,218,.16)', font: '"Inter","Segoe UI",system-ui,sans-serif', display: '"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif', mono: 'ui-monospace,Consolas,Menlo,monospace', hand: '"Segoe Print","Bradley Hand","Comic Sans MS",cursive' };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const kbd = k => `<kbd class="nx-k">${esc(k)}</kbd>`;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };

export class UI {
  constructor(container, o = {}) {
    if (!document.getElementById('nx-css')) { const s = el('style'); s.id = 'nx-css'; s.textContent = CSS; document.head.appendChild(s); }
    const t = { ...THEME, ...(o.theme || {}) };
    this.root = el('div', 'nx-root'); for (const [k, v] of Object.entries(t)) this.root.style.setProperty('--nx-' + k, v);
    if (container === document.body) Object.assign(this.root.style, { position: 'fixed' });
    container.appendChild(this.root);
    this.canvas = el('canvas', 'nx-view'); this.canvas.tabIndex = 0; this.root.appendChild(this.canvas);
    this.hud = el('div', 'nx-hud'); this.root.appendChild(this.hud);
    this.cross = el('div', 'nx-cross'); this.stats = el('div', 'nx-stats'); this.obj = el('div', 'nx-obj'); this.score = el('div', 'nx-score'); this.bars = el('div', 'nx-bars'); this.inv = el('div', 'nx-inv'); this.minimapC = el('canvas', 'nx-mini');
    this.hud.append(this.cross, this.stats, this.obj, this.score, this.bars, this.inv);
    this.toastEl = el('div', 'nx-toast'); this.promptEl = el('div', 'nx-prompt'); this.reader = el('div', 'nx-reader'); this.dlg = el('div', 'nx-dlg'); this.fadeEl = el('div', 'nx-fade');
    this.layer = el('div', 'nx-layer'); this.layer.append(this.toastEl, this.promptEl); this.root.append(this.layer, this.reader, this.dlg);
    this.screens = {}; this.stack = []; this.state = {}; this.o = o; this.handlers = {};
    this.touch = el('div', 'nx-touch'); this.root.appendChild(this.touch); this.root.appendChild(this.fadeEl);
    this._keys = e => this._onKey(e); window.addEventListener('keydown', this._keys, true);
  }
  on(evt, fn) { (this.handlers[evt] = this.handlers[evt] || []).push(fn); return this; }
  emit(evt, d) { for (const fn of this.handlers[evt] || []) fn(d); }
  // ------------------------------------------------------------ telas
  screen(name, cls = 'nx-scrim') { let s = this.screens[name]; if (!s) { s = el('div', 'nx-screen ' + cls); s.dataset.name = name; this.root.insertBefore(s, this.fadeEl); this.screens[name] = s; } return s; }
  show(name) { for (const [k, s] of Object.entries(this.screens)) s.classList.toggle('on', k === name); this.current = name || null; if (name) { const b = this.screens[name].querySelector('.nx-btn:not([disabled]), button'); if (b) setTimeout(() => b.focus({ preventScroll: true }), 30); } this.emit('screen', name); return this; }
  hideScreens() { return this.show(null); }
  get blocking() { return !!this.current || this.reader.style.display === 'block' || this.dlg.style.display === 'block'; }
  loading(pct, text, title) {
    const s = this.screen('loading', 'nx-solid nx-load');
    if (!s.firstChild) s.innerHTML = `<div class="nx-card"><h1 class="nx-title"></h1><div class="nx-bar"><i></i></div><div class="nx-stage"></div></div>`;
    if (title !== undefined) s.querySelector('.nx-title').textContent = title;
    s.querySelector('i').style.width = Math.round(pct * 100) + '%'; s.querySelector('.nx-stage').textContent = text || ''; if (this.current !== 'loading') this.show('loading');
    globalThis.__nexoStage = `${text || 'Carregando'} ${Math.round(pct * 100)}%`;
    try { const N = globalThis.NexoNative; if (N && N.status && pct < 1) N.status(`${text || 'Carregando'}… ${Math.round(pct * 100)}%`, false); } catch (e) { } // APK: espelha na camada nativa
    return this;
  }
  /** menu genérico: { title, subtitle, items:[{ label, action, disabled }], keys:[[tecla, ação]], foot, solid } */
  menu(name, o) {
    const s = this.screen(name, o.solid ? 'nx-solid' : 'nx-scrim'); s.innerHTML = '';
    const card = el('div', 'nx-card'); if (o.title) { const h = el('h1', 'nx-title'); h.innerHTML = o.title; card.appendChild(h); } if (o.subtitle) card.appendChild(el('p', 'nx-sub', esc(o.subtitle)));
    const m = el('div', 'nx-menu'); for (const it of o.items || []) { const b = el('button', 'nx-btn', esc(it.label)); if (it.disabled) b.setAttribute('disabled', ''); b.onclick = () => { this.emit('click'); it.action && it.action(); }; b.onmouseenter = () => this.emit('hover'); m.appendChild(b); } card.appendChild(m);
    if (o.keys && o.keys.length) card.appendChild(el('div', 'nx-keys', o.keys.map(([k, d]) => `<div><b>${esc(k)}</b>${esc(d)}</div>`).join('')));
    if (o.html) card.appendChild(el('div', '', o.html));
    s.appendChild(card); if (o.foot) s.appendChild(el('div', 'nx-foot', esc(o.foot))); return s;
  }
  /** grade de opções (reusada pela tela de Opções e pela tela "Antes de jogar") */
  _grade(settings, onChange, o = {}) {
    const g = el('div', 'nx-opts'), toque = o.toque;
    const sec = t => g.appendChild(el('h4', '', esc(t)));
    const seg = (key, label, opts) => { g.appendChild(el('label', '', label)); const w = el('div', 'nx-seg'); w.dataset.k = key; opts.forEach(([v, l]) => { const b = el('button', settings[key] === v ? 'on' : '', esc(l)); b.dataset.v = JSON.stringify(v); b.onclick = () => { settings[key] = v; [...w.children].forEach(c => c.classList.remove('on')); b.classList.add('on'); onChange(key, v); }; w.appendChild(b); }); g.appendChild(w); };
    const range = (key, label, min, max, step) => { g.appendChild(el('label', '', label)); const i = el('input'); Object.assign(i, { type: 'range', min, max, step, value: settings[key] }); i.dataset.k = key; i.oninput = () => { settings[key] = +i.value; onChange(key, +i.value); }; g.appendChild(i); };
    const check = (key, label) => { g.appendChild(el('label', '', label)); const i = el('input'); i.type = 'checkbox'; i.checked = !!settings[key]; i.dataset.k = key; i.onchange = () => { settings[key] = i.checked; onChange(key, i.checked); }; g.appendChild(i); };
    // perfil: aplica várias chaves e atualiza os botões da grade
    g.appendChild(el('label', '', 'Perfil')); const pw = el('div', 'nx-seg');
    for (const [k, l] of [['leve', 'Leve'], ['equilibrio', 'Equilíbrio'], ['qualidade', 'Qualidade']]) { const b = el('button', '', l); b.onclick = () => { const P = PERFIS[k]; for (const [kk, vv] of Object.entries(P)) { settings[kk] = vv; onChange(kk, vv, true); }
      [...pw.children].forEach(c => c.classList.remove('on')); b.classList.add('on');
      g.querySelectorAll('.nx-seg[data-k]').forEach(w => [...w.children].forEach(c => c.classList.toggle('on', c.dataset.v === JSON.stringify(settings[w.dataset.k]))));
      g.querySelectorAll('input[data-k]').forEach(i => { if (i.type === 'checkbox') i.checked = !!settings[i.dataset.k]; else i.value = settings[i.dataset.k]; }); onChange('_perfil', k); }; if (Object.entries(PERFIS[k]).every(([kk, vv]) => settings[kk] === vv)) b.classList.add('on'); pw.appendChild(b); }
    g.appendChild(pw);
    sec('Imagem');
    seg('quality', 'Qualidade', [[0, 'Baixa'], [1, 'Média'], [2, 'Alta']]);
    seg('resolucao', 'Resolução', [[0, 'Auto'], [0.5, '50%'], [0.65, '65%'], [0.85, '85%'], [1, '100%']]);
    seg('fpsMax', 'Limite de FPS', [[30, '30'], [60, '60'], [0, 'Livre']]);
    seg('texturas', 'Texturas', [[0, 'Baixa'], [1, 'Média'], [2, 'Alta']]);
    seg('particulas', 'Partículas', [['todas', 'Completas'], ['fotos', 'Fotos à distância'], ['eco', 'Econômico'], ['so-fotos', 'Só fotos']]);
    seg('arvores', 'Árvores detalhadas', [['perto', 'Perto'], ['medio', 'Médio'], ['longe', 'Longe']]);
    check('sombras', 'Sombras'); check('bloom', 'Brilho (bloom)'); check('ao', 'Oclusão de ambiente'); check('showFps', 'Mostrar FPS');
    if (o.filtros) this._filtros(g, settings, onChange, o.filtros, o.tela);
    if (o.som !== false) { sec('Som'); range('master', 'Volume geral', 0, 1, 0.05); range('music', 'Música', 0, 1, 0.05); range('sfx', 'Efeitos', 0, 1, 0.05); range('ambience', 'Ambiência', 0, 1, 0.05); }
    if (o.controles !== false) { sec('Controles'); range('sensitivity', 'Sensibilidade', 0.2, 3, 0.05); range('fov', 'Campo de visão', 55, 100, 1); check('invertY', 'Inverter eixo Y');
      if (toque) { range('opacBotoes', 'Transparência dos botões', 0.25, 1, 0.05); g.appendChild(el('label', '', 'Botões na tela')); const b = el('button', 'nx-seg-b', 'Mover e redimensionar…'); b.style.cssText = 'all:unset;cursor:pointer;padding:6px 12px;border:1px solid var(--nx-line);font-weight:600;justify-self:start'; b.onclick = () => this.emit('editarLayout'); g.appendChild(b); } }
    return g;
  }
  /** seção "Filtros": prontos, LUTs e um controle de % por efeito registrado (nexo/filtros.js). Enquanto se mexe, o fundo clareia para ver o jogo */
  _filtros(g, st, onChange, F, tela) {
    const refaz = [], ver = () => { if (tela) tela.classList.add('nx-ver'); }, muda = (k, v) => { st[k] = v; onChange(k, v); ver(); }, linha = (r, w) => { g.append(el('label', '', r), w); return w; };
    g.appendChild(el('h4', '', 'Filtros de imagem')); const lg = linha('Usar filtros', el('input')); lg.type = 'checkbox'; lg.onchange = () => muda('filtros', lg.checked); refaz.push(() => { lg.checked = !!st.filtros; });
    const pr = linha('Prontos', el('div', 'nx-seg nx-quebra')); for (const [id, [nome]] of Object.entries(F.presets)) { const b = el('button', '', esc(nome)); b.onclick = () => { F.preset(id); ver(); tudo(); }; pr.appendChild(b); refaz.push(() => b.classList.toggle('on', F.atual === id && (!!st.filtros || id === 'original'))); }
    const pct = (k, nome, dica) => { const w = el('div', 'nx-pct'), i = el('input'), n = el('output'); Object.assign(i, { type: 'range', min: 0, max: 100, step: 1 }); i.title = dica || ''; i.oninput = () => { if (!st.filtros) { muda('filtros', true); lg.checked = true; } F.atual = null; muda(k, i.value / 100); n.textContent = i.value + '%'; }; w.append(i, n); linha(esc(nome), w); refaz.push(() => { i.value = Math.round((st[k] || 0) * 100); n.textContent = i.value + '%'; }); };
    for (const [id, e] of F.efeitos) pct('f_' + id, e.nome, e.dica);
    const lu = linha('Cor (LUT)', el('div', 'nx-seg nx-quebra')), pinta = () => { lu.innerHTML = ''; for (const [id, [nome]] of Object.entries(F.luts)) { const b = el('button', st.lut === id ? 'on' : '', esc(nome)); b.onclick = () => { if (!st.filtros) muda('filtros', true); F.atual = null; muda('lut', id); tudo(); }; lu.appendChild(b); } const mais = el('button', '', '+ arquivo .cube'); mais.onclick = () => { const f = el('input'); f.type = 'file'; f.accept = '.cube'; f.onchange = async () => { const a = f.files[0]; if (!a) return; const nome = a.name.replace(/\.cube$/i, '').slice(0, 24), id = 'meu-' + nome.toLowerCase().replace(/[^a-z0-9]+/g, '-'); try { await F.carregarLut(id, nome, a, { guardar: true }); muda('filtros', true); muda('lut', id); tudo(); } catch (e) { this.toast('Não consegui ler este arquivo: ' + e.message); } }; f.click(); }; lu.appendChild(mais); }; refaz.push(pinta); pct('lutForca', 'Força da cor');
    const tudo = () => { for (const f of refaz) f(); }; tudo();
  }
  /** tela de opções ligada a um objeto de configurações; onChange(chave, valor) */
  options(settings, onChange, back, extra = {}) {
    const s = this.screen('options', 'nx-scrim'); s.classList.remove('nx-ver'); s.innerHTML = ''; const card = el('div', 'nx-card'); card.appendChild(el('h1', 'nx-title', 'Opções'));
    card.appendChild(this._grade(settings, onChange, { ...extra, tela: s, toque: this.root.classList.contains('nx-toque') || matchMedia('(pointer: coarse)').matches }));
    const m = el('div', 'nx-menu'); const b = el('button', 'nx-btn', 'Voltar'); b.onclick = () => { this.emit('click'); back(); }; m.appendChild(b); card.appendChild(m); s.appendChild(card); this.show('options');
  }
  /** tela "Antes de jogar" (celular): escolhe as otimizações ANTES de montar o mundo, para nunca travar carregando pesado demais.
   *  info: { aparelho, sugerido } → Promise que resolve ao tocar em Jogar */
  preJogo(settings, onChange, info = {}) {
    return new Promise(ok => {
      const s = this.screen('prejogo', 'nx-solid nx-pre'); s.innerHTML = ''; const card = el('div', 'nx-card');
      card.appendChild(el('h1', 'nx-title', 'Antes de jogar'));
      card.appendChild(el('p', 'nx-sub', esc(`${info.aparelho ? info.aparelho + ' · ' : ''}sugerido: ${info.sugeridoNome || 'Equilíbrio'}. Dá para mudar depois em Opções.`)));
      card.appendChild(this._grade(settings, onChange, { toque: true, som: false, controles: false }));
      const lw = el('label', '', ''); lw.style.cssText = 'display:flex;gap:8px;align-items:center;margin-top:10px;font-size:13px;color:var(--nx-dim)'; const ck = el('input'); ck.type = 'checkbox'; ck.checked = !!settings.preJogoOk; ck.onchange = () => { settings.preJogoOk = ck.checked; onChange('preJogoOk', ck.checked); }; lw.append(ck, document.createTextNode('Não perguntar de novo')); card.appendChild(lw);
      const m = el('div', 'nx-menu'); const b = el('button', 'nx-btn', 'Jogar'); b.onclick = () => { this.emit('click'); s.classList.remove('on'); ok(settings); }; m.appendChild(b); card.appendChild(m); s.appendChild(card); this.show('prejogo');
    });
  }
  // ------------------------------------------------------------ HUD
  /** SVG inline 24×24 (traço = currentColor): use em botões, chips, painéis e prompt. Ex.: ui.icon('health', 18) */
  icon(name, size = 20) { return `<svg class="nx-icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${ICONES[name] || ICONES.alt}</svg>`; }
  /** painel de vidro no HUD: { id, side:'left'|'right'|'top'|'bottom', title, icon, html, remove } → elemento (o conteúdo fica em .nx-panel-b) */
  panel(o = {}) {
    this._panels = this._panels || {}; let p = o.id ? this._panels[o.id] : null;
    if (o.remove) { if (p) p.remove(); if (o.id) delete this._panels[o.id]; return null; }
    if (!p) { p = el('div', 'nx-panel nx-panel-' + (o.side || 'left')); p.innerHTML = '<div class="nx-panel-h"></div><div class="nx-panel-b"></div>'; this.hud.appendChild(p); if (o.id) this._panels[o.id] = p; }
    const h = p.querySelector('.nx-panel-h'), b = p.querySelector('.nx-panel-b');
    if (o.title !== undefined || o.html !== undefined || o.icon !== undefined) { h.innerHTML = (o.icon ? this.icon(o.icon, 15) : '') + (o.title ? `<span>${esc(o.title)}</span>` : ''); h.style.display = o.title || o.icon ? '' : 'none'; if (o.html !== undefined) b.innerHTML = o.html; }
    return p;
  }
  /** barra de botões (comandos de esquadrão, ações, atalhos): actionBar('ordens', [{ label, icon, active, onClick }], { title }) */
  actionBar(id, items, o = {}) {
    this._actionBars = this._actionBars || {}; let w = this._actionBars[id];
    if (o.remove) { if (w) w.remove(); delete this._actionBars[id]; return null; }
    if (!w) { w = el('div', 'nx-actionbar'); this.hud.appendChild(w); this._actionBars[id] = w; }
    w.innerHTML = ''; if (o.title) w.appendChild(el('div', 'nx-actionbar-t', esc(o.title)));
    for (const it of items || []) { const b = el('button', 'nx-chip' + (it.active ? ' on' : ''), `${it.icon ? this.icon(it.icon, 16) : ''}<span>${esc(it.label || '')}</span>`); b.title = it.title || it.label || ''; b.onclick = e => { b.blur(); it.onClick && it.onClick(e); }; w.appendChild(b); }
    return w;
  }
  showHUD(on = true) { this.hud.classList.toggle('on', on); return this; }
  crosshair(on = true, hot = false) { this.cross.style.display = on ? '' : 'none'; this.cross.classList.toggle('hot', hot); return this; }
  setStats(html) { this.stats.innerHTML = html; this.stats.style.display = html ? '' : 'none'; }
  objective(text, label = 'Objetivo') { this.obj.innerHTML = text ? `<small>${esc(label)}</small>${esc(text)}` : ''; return this; }
  setScore(v) { this.score.textContent = v === null || v === undefined ? '' : v; return this; }
  /** barras: { health: 0..1, stamina: 0..1 } (null esconde) */
  meters(o) { for (const [k, cls] of [['health', 'hp'], ['stamina', 'st']]) { if (!(k in o)) continue; let m = this.bars.querySelector('.' + cls); if (o[k] === null) { if (m) m.remove(); continue; } if (!m) { m = el('div', 'nx-meter ' + cls, '<i></i>'); this.bars.appendChild(m); } m.firstChild.style.width = Math.max(0, Math.min(1, o[k])) * 100 + '%'; } return this; }
  /** inventário: [{ icon:'🔑', name, count }], sel = índice */
  inventory(items, sel = -1) { this.inv.innerHTML = ''; (items || []).forEach((it, i) => { const s = el('div', 'nx-slot' + (i === sel ? ' sel' : ''), `${esc(it.icon || '•')}${it.count > 1 ? `<span>${it.count}</span>` : ''}`); s.title = it.name || ''; this.inv.appendChild(s); }); return this; }
  minimap(draw, size = 150) { if (!draw) { this.minimapC.remove(); return; } if (this.minimapC.width !== size) this.minimapC.width = this.minimapC.height = size; if (!this.minimapC.parentNode) this.hud.appendChild(this.minimapC); const g = this.minimapC.getContext('2d'); g.save(); g.clearRect(0, 0, size, size); g.beginPath(); g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2); g.clip(); draw(g, size); g.restore(); }
  toast(text, secs = 2.6) { this.toastEl.textContent = text; this.toastEl.classList.add('on'); clearTimeout(this._tt); this._tt = setTimeout(() => this.toastEl.classList.remove('on'), secs * 1000); return this; }
  prompt(html) { if (html === this._lastPrompt) return this; this._lastPrompt = html; this.promptEl.innerHTML = html || ''; this.promptEl.classList.toggle('on', !!html); return this; }
  // ------------------------------------------------------------ leitura e diálogo
  read(o, onClose) { this.reader.innerHTML = `<h3>${esc(o.title || '')}</h3><p>${esc(o.text || '')}</p><div class="nx-close">${kbd('E')} ou ${kbd('Esc')} fecha</div>`; this.reader.style.display = 'block'; this._readClose = () => { this.reader.style.display = 'none'; this._readClose = null; onClose && onClose(); }; this.emit('modal', true); return this; }
  /** diálogo: { speaker, text, choices:[{ text, value }] } → Promise(valor escolhido | true) ; texto aparece letra a letra */
  say(o) {
    return new Promise(res => {
      const d = this.dlg; d.innerHTML = `<div class="who">${esc(o.speaker || '')}</div><div class="txt"></div><div class="ch"></div><div class="more">${o.choices ? '1–' + o.choices.length : kbd('E') + ' continuar'}</div>`; d.style.display = 'block'; this.emit('modal', true);
      const txt = d.querySelector('.txt'), ch = d.querySelector('.ch'), full = String(o.text || ''); let i = 0, done = false;
      const finish = v => { d.style.display = 'none'; this._dlgKey = null; this.emit('modal', false); res(v); };
      const showChoices = () => { done = true; txt.textContent = full; if (o.choices) o.choices.forEach((c, k) => { const b = el('button', '', `${k + 1}. ${esc(c.text)}`); b.onclick = () => finish(c.value ?? k); ch.appendChild(b); }); };
      const tick = () => { if (done) return; i += 2; txt.textContent = full.slice(0, i); if (i >= full.length) showChoices(); else this._ty = setTimeout(tick, 18); }; tick();
      this._dlgKey = e => { if (!done) { clearTimeout(this._ty); showChoices(); return true; } if (o.choices) { const n = parseInt(e.key); if (n >= 1 && n <= o.choices.length) { finish(o.choices[n - 1].value ?? n - 1); return true; } return false; } if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') { finish(true); return true; } return false; };
      d.onclick = () => { if (!o.choices || !done) this._dlgKey({ code: 'KeyE', key: 'e' }); };
    });
  }
  /** sequência de falas: [{ speaker, text, choices? }] */
  async conversation(lines) { const out = []; for (const l of lines) out.push(await this.say(l)); return out; }
  dialogue(o) { return Array.isArray(o) ? this.conversation(o) : this.say(o); }
  // ------------------------------------------------------------ transições e fim
  fade(to = 1, secs = 0.6) { return new Promise(r => { this.fadeEl.style.transition = `opacity ${secs}s`; this.fadeEl.style.opacity = to; setTimeout(r, secs * 1000); }); }
  end(o) { const s = this.menu('end', { title: o.title || (o.win ? 'Vitória' : 'Fim de jogo'), subtitle: o.text || '', items: o.items || [], solid: false }); this.show('end'); return s; }
  // ------------------------------------------------------------ toque
  touchControls(on, input) {
    this._input = input; this.root.classList.toggle('nx-toque', !!on);
    this.touch.classList.toggle('on', on); if (!on || this.touch.querySelector('.nx-stick')) return;
    const st = el('div', 'nx-stick', '<i></i>'), knob = st.firstChild; st.dataset.lay = 'stick'; this.touch.append(st);
    this.touchButton('Pular', 'jump', 'jump'); this.touchButton('Usar', 'use', 'use');
    { const pb = el('div', 'nx-tbtn small nx-s-pause', svgIcone('pause')); pb.dataset.lay = 'pause'; pb.setAttribute('aria-label', 'Pausa'); pb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.emit('pausar'); }); this.touch.appendChild(pb); }
    this.minimapC.dataset.lay = 'mapa'; this.aplicarLayout();
    let id = null, cx = 0, cy = 0; st.addEventListener('pointerdown', e => { id = e.pointerId; const r = st.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; st.setPointerCapture(id); });
    st.addEventListener('pointermove', e => { if (e.pointerId !== id) return; let dx = (e.clientX - cx) / 55, dy = (e.clientY - cy) / 55; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } knob.style.transform = `translate(${dx * 40}px,${dy * 40}px)`; input.stick.set(dx, -dy); });
    const up = () => { id = null; knob.style.transform = ''; input.stick.set(0, 0); }; st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  }
  /** botão de toque num lugar fixo da tela: slot = attack(grande) jump use reload alt bomb (círculos) · menu1 menu2 menu3 (pílulas no topo)
   *  segurar = ação pressionada (atirar automático); devolve o elemento */
  touchButton(label, action, slot = 'alt', o = {}) { const I = this._input; if (!I) return null; const old = this.touch.querySelector('.nx-s-' + slot); if (old) old.remove();
    // ícone SVG pela ação (o rótulo vira aria-label; o.texto: true mostra o nome pequeno embaixo; o.icone força um ícone)
    const nome = String(label || '').replace(/^[^\p{L}\p{N}]+\s*/u, ''), ic = o.icone || ICONE_DA_ACAO[action] || 'alt';
    const b = el('div', 'nx-tbtn nx-s-' + slot + (slot === 'attack' ? ' big' : /^menu/.test(slot) ? ' small' : ''), svgIcone(ic) + (o.texto ? `<span class="tx">${esc(nome)}</span>` : ''));
    b.setAttribute('aria-label', nome); b.title = nome; b.dataset.lay = 'b-' + slot;
    const up = () => { b.classList.remove('down'); I.touchHeld && I.touchHeld.delete(action); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('down'); b.setPointerCapture && b.setPointerCapture(e.pointerId); I.touchHeld && I.touchHeld.add(action); I.virtual(action); });
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); this.touch.appendChild(b); this.aplicarLayout(); return b; }
  // ------------------------------------------------------------ layout dos controles (mover, redimensionar, salvar)
  _layoutSalvo() { try { return JSON.parse(localStorage.getItem(LAYOUT_KEY) || '{}'); } catch (e) { return {}; } }
  /** aplica posições/tamanhos salvos (frações da tela, centro do elemento) e a transparência dos botões */
  aplicarLayout(L = this._layoutSalvo()) {
    if (L._opac !== undefined) this.root.style.setProperty('--nx-opac', L._opac);
    for (const e of this.root.querySelectorAll('[data-lay]')) { const v = L[e.dataset.lay];
      if (!v) { if (e.dataset.layAplicado) { e.style.left = e.style.top = e.style.right = e.style.bottom = e.style.transform = ''; delete e.dataset.layAplicado; } continue; }
      Object.assign(e.style, { left: (v.x * 100) + '%', top: (v.y * 100) + '%', right: 'auto', bottom: 'auto', transform: `translate(-50%,-50%) scale(${v.s || 1})`, transformOrigin: '50% 50%' }); e.dataset.layAplicado = '1'; }
  }
  /** editor: arraste para mover, selecione e ajuste o tamanho; Salvar grava no aparelho. onFim() ao sair */
  editarLayout(onFim) {
    const R = this.root, L0 = this._layoutSalvo(), L = JSON.parse(JSON.stringify(L0)); let sel = null, arr = null;
    R.classList.add('nx-editando'); this.hideScreens(); this.showHUD(true); this.touch.classList.add('on'); if (this.minimapC.width < 8) { this.minimapC.width = this.minimapC.height = 110; this.hud.appendChild(this.minimapC); }
    const bar = el('div', 'nx-lay', `<b>Editar controles</b><span>arraste para mover · toque para escolher</span><label>Tamanho <input type="range" min="0.6" max="1.8" step="0.05" value="1" class="tam"></label><label>Transparência <input type="range" min="0.25" max="1" step="0.05" value="${L._opac ?? 1}" class="op"></label><button class="pad">Padrão</button><button class="cancel">Cancelar</button><button class="ok">Salvar</button>`);
    R.appendChild(bar); const tam = bar.querySelector('.tam'), op = bar.querySelector('.op');
    const marca = e => { if (sel) sel.classList.remove('sel'); sel = e; if (e) { e.classList.add('sel'); tam.value = (L[e.dataset.lay] || {}).s || 1; } };
    const pos = e => { const r = e.getBoundingClientRect(), W = R.clientWidth, H = R.clientHeight; return { x: (r.left + r.width / 2) / W, y: (r.top + r.height / 2) / H }; };
    const down = ev => { if (bar.contains(ev.target)) return; const e = ev.target.closest && ev.target.closest('[data-lay]'); ev.preventDefault(); ev.stopPropagation(); if (!e) { marca(null); return; } marca(e);
      const p = pos(e); arr = { e, id: ev.pointerId, dx: ev.clientX / R.clientWidth - p.x, dy: ev.clientY / R.clientHeight - p.y }; };
    const move = ev => { if (!arr || ev.pointerId !== arr.id) return; ev.preventDefault(); ev.stopPropagation(); const k = arr.e.dataset.lay, v = L[k] || (L[k] = { s: 1 });
      v.x = Math.min(0.98, Math.max(0.02, ev.clientX / R.clientWidth - arr.dx)); v.y = Math.min(0.98, Math.max(0.02, ev.clientY / R.clientHeight - arr.dy)); this.aplicarLayout(L); };
    const up = ev => { if (arr && ev.pointerId === arr.id) { ev.stopPropagation(); arr = null; } };
    R.addEventListener('pointerdown', down, true); R.addEventListener('pointermove', move, true); R.addEventListener('pointerup', up, true); R.addEventListener('pointercancel', up, true);
    tam.oninput = () => { if (!sel) return; const k = sel.dataset.lay, v = L[k] || (L[k] = { ...pos(sel), s: 1 }); v.s = +tam.value; this.aplicarLayout(L); };
    op.oninput = () => { L._opac = +op.value; this.aplicarLayout(L); };
    const fim = salvar => { R.removeEventListener('pointerdown', down, true); R.removeEventListener('pointermove', move, true); R.removeEventListener('pointerup', up, true); R.removeEventListener('pointercancel', up, true);
      bar.remove(); marca(null); R.classList.remove('nx-editando'); if (salvar) { try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(L)); } catch (e) { } } this.aplicarLayout(salvar ? L : L0); onFim && onFim(salvar); };
    bar.querySelector('.ok').onclick = () => fim(true); bar.querySelector('.cancel').onclick = () => fim(false);
    bar.querySelector('.pad').onclick = () => { for (const k of Object.keys(L)) delete L[k]; this.aplicarLayout({}); this.root.style.removeProperty('--nx-opac'); op.value = 1; marca(null); };
  }
  _onKey(e) {
    if (this._readClose && (e.code === 'KeyE' || e.code === 'Escape')) { e.preventDefault(); e.stopPropagation(); this._readClose(); this.emit('modal', false); return; }
    if (this._dlgKey && this._dlgKey(e)) { e.preventDefault(); e.stopPropagation(); return; }
    if (this.current && this.current !== 'loading') {
      const btns = [...this.screens[this.current].querySelectorAll('.nx-btn:not([disabled])')]; if (!btns.length) return; let i = btns.indexOf(document.activeElement);
      if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); btns[(i + 1) % btns.length].focus(); this.emit('hover'); }
      else if (e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); btns[(i - 1 + btns.length) % btns.length].focus(); this.emit('hover'); }
    }
  }
  dispose() { window.removeEventListener('keydown', this._keys, true); this.root.remove(); }
}

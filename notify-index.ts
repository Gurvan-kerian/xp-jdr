// La Belle Appli — envoi des notifications (Supabase Edge Function « notify »)
// v13 (03/12/2026) : type « jrEnt » (nouvelle entrée de journal ou de quête) ; v14 : type « refus » (date écartée par le MJ) ; v15 (17/12/2026) : type « scene » (nouvelle scène de la Chronique) ; v16 (20/12/2026) : type « evo » (évolution d'un PJ, aux comptes MJ ; mise à jour silencieuse à l'annulation)
// Secrets à définir dans Supabase : VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY
import webpush from "npm:web-push@3.6.7";

const SB_URL = "https://bhrzxvcgnywaeuyleewi.supabase.co";
const SB_KEY = "sb_publishable_I-GmnDzldQRnTscqJHKWOA_AJGFfn5I";
const APP_URL = "https://gurvan-kerian.github.io/xp-jdr/";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI", "XXII"];
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

function jour(iso: string, sl: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${JOURS[wd]} ${d} ${MOIS[m - 1]}, ${sl === "J" ? "journée" : "soirée"}`;
}
async function rpc(fn: string, args: Record<string, unknown>) {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!r.ok) throw new Error(`${fn} ${r.status}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}
function demainParis() {
  const f = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" });
  return f.format(new Date(Date.now() + 24 * 3600 * 1000));
}
// Lot « Notifications des Carnets » (03/12/2026) : destinataires d'une nouvelle entrée de journal ou de quête.
// Journal ou quête personnelle : joueur du PJ porteur + MJ (jamais les aidants) ; quête de groupe : joueurs des participants + MJ ; jamais l'auteur.
// [jrNotifTo:début] (repris, sans ses types, par tests/notif-carnets.test.js)
function jrNotifTo(rows: any[], jId: string, eId: string, from: any): any {
  const j = (rows.find((r) => r.coll === "journaux" && r.id === jId) || {}).data;
  if (!j || (j.genre !== "journal" && j.genre !== "quete")) return null;
  const parts = Array.isArray(j.parts) && j.parts.length ? j.parts : [j.perso];
  const pcs = (j.genre === "quete" && j.type === "groupe" ? parts : [j.perso || parts[0]]).filter(Boolean);
  const e = (Array.isArray(j.ent) ? j.ent : []).find((x) => x && x.id === eId);
  const by = (e && e.by) || from || null;
  const players = rows.filter((r) => r.coll === "players");
  const au = players.find((r) => r.id === by);
  const qui = !au ? "Quelqu'un" : au.data?.role === "MJ" ? "Le Docte" : (au.data?.nom || "Quelqu'un");
  const to = players.filter((r) => r.id !== by && !r.data?.parti &&
    (r.data?.role === "MJ" || (Array.isArray(r.data?.persos) && r.data.persos.some((c) => pcs.includes(c))))).map((r) => r.id);
  const q = j.genre === "quete";
  return { to, title: "Nouvelle entrée", body: `${qui} a ajouté une entrée ${q ? "à la quête" : "au journal"} ${j.nom || ""}`.trim(),
    tag: "jr-" + (eId || jId), hash: "#jr-" + encodeURIComponent(jId) + (eId ? "~" + encodeURIComponent(eId) : "") };
}
// [jrNotifTo:fin]
// Scènes de la Chronique (17/12/2026) : joueurs des PJ présents, jamais l'auteur.
// [scNotifTo:début] (repris, sans ses types, par tests/scenes.test.js)
function scNotifTo(rows: any[], sId: string, from: any): any {
  const s = (rows.find((r) => r.coll === "fiches" && r.id === sId) || {}).data;
  if (!s || s.genre !== "scene") return null;
  const f = (rows.find((r) => r.coll === "fiches" && r.id === s.ev) || {}).data;
  const pj = Array.isArray(s.pj) ? s.pj : [];
  const by = from || s.par || null;
  const players = rows.filter((r) => r.coll === "players");
  const au = players.find((r) => r.id === by);
  const qui = !au ? "Quelqu'un" : au.data?.role === "MJ" ? "Le Docte" : (au.data?.nom || "Quelqu'un");
  const to = players.filter((r) => r.id !== by && !r.data?.parti && Array.isArray(r.data?.persos) && r.data.persos.some((c) => pj.includes(c))).map((r) => r.id);
  return { to, title: "Nouvelle scène", body: `${qui} a ajouté « ${s.nom || ""} »${f && f.nom ? ` à ${f.nom}` : ""}`, tag: "sc-" + sId, hash: "#sc-" + encodeURIComponent(sId) };
}
// [scNotifTo:fin]
// Évolution d'un PJ (20/12/2026) : achats du jour en XP ou en PP (ni création, ni gain en jeu, ni dépense « autre »), aux comptes MJ, jamais l'auteur.
// [evoNotifTo:début] (repris, sans ses types, par tests/evolution.test.js)
function evoLab(a: any): string {
  const l = String(a.label || "").replace(/ · enseignement −\d+$/, "");
  const m = /^PP (.+?) - [\d,.]+ - (.+)$/.exec(l);
  return m ? `${m[2]} (PP ${m[1]})` : l;
}
function evoNotifTo(rows: any[], cId: string, day: string, from: any, silent: boolean): any {
  const c = (rows.find((r) => r.coll === "chars" && r.id === cId) || {}).data;
  if (!c || c.type !== "PJ") return null;
  const ok = (a: any) => a && a.key && !a.crea && !a.gain && !/^autre:/.test(a.key) && !/· offerte/.test(a.label || "") && a.date === day;
  const L: any[] = [], byKey: any = {};
  for (const a of (Array.isArray(c.achats) ? c.achats : []).filter(ok)) {
    const lv = typeof a.from === "number" && typeof a.to === "number" && !/^(atout|spec)$/.test(a.key) && !/^(pp|aosort):/.test(a.key);
    if (lv) {
      if (byKey[a.key]) { byKey[a.key].to = a.to; continue; }
      byKey[a.key] = { nm: evoLab(a).replace(/\s+\d+$/, ""), from: a.from, to: a.to }; L.push(byKey[a.key]);
    } else L.push({ t: evoLab(a) });
  }
  const items = L.map((x) => x.t || `${x.nm} ${x.from} → ${x.to}`);
  if (!items.length && !silent) return null;
  const players = rows.filter((r) => r.coll === "players");
  const au = players.find((r) => r.id === from);
  const qui = !au ? "Quelqu'un" : au.data?.role === "MJ" ? "Le Docte" : (au.data?.nom || "Quelqu'un");
  const court = c.court || c.nom || "PJ";
  const to = players.filter((r) => r.id !== from && !r.data?.parti && r.data?.role === "MJ").map((r) => r.id);
  return { to, title: `Évolution de ${court}`, body: items.length ? `${qui} a fait évoluer ${court} : ${items.join(" · ")}` : `${court} : évolution annulée`,
    tag: "evo-" + cId + "-" + day, hash: "#evo-" + encodeURIComponent(cId), silent: !!silent };
}
// [evoNotifTo:fin]
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  let p: any = {};
  try { p = await req.json(); } catch { return json({ error: "requête invalide" }, 400); }
  const code = String(p.code || "");
  let rows: any[];
  try { rows = await rpc("xp_list", { p_code: code }); } catch { return json({ error: "code de table refusé" }, 403); }

  const players = rows.filter((r) => r.coll === "players");
  const planning = (rows.find((r) => r.coll === "meta" && r.id === "planning") || { data: { dates: [] } }).data;
  const dates: any[] = Array.isArray(planning.dates) ? planning.dates : [];
  const nom = (id: string) => (players.find((r) => r.id === id)?.data?.nom) || "Quelqu'un";

  let msg: { title: string; body: string; tag: string; url: string } | null = null;
  let exclude: string | null = null;
  let only: ((r: any) => boolean) | null = null;
  if (p.kind === "prop") {
    const d = dates.find((x) => x.id === p.dateId);
    if (!d) return json({ error: "date introuvable" }, 404);
    exclude = d.by || p.from || null;
    msg = {
      title: "Nouvelle date proposée",
      body: `${nom(d.by)} propose ${jour(d.date, d.sl)}${d.type ? " (" + d.type + ")" : ""}. Tu viens ?`,
      tag: "prop-" + d.id, url: APP_URL + "#dates",
    };
  } else if (p.kind === "valid") {
    // UX1 (28/11/2026) : date validée, toute la table est prévenue
    const d = dates.find((x) => x.id === p.dateId);
    if (!d || d.status !== "valid") return json({ error: "date introuvable" }, 404);
    exclude = p.from || null;
    msg = {
      title: "Date validée",
      body: `Partie le ${jour(d.date, d.sl)}${d.type ? " (" + d.type + ")" : ""}.`,
      tag: "valid-" + d.id, url: APP_URL + "#dates",
    };
  } else if (p.kind === "refus") {
    // Correctif (03/12/2026) : un compte MJ répond « non » à une date proposée → la date est écartée, toute la table est prévenue
    const d = dates.find((x) => x.id === p.dateId);
    if (!d) return json({ error: "date introuvable" }, 404);
    exclude = p.from || null;
    const au = players.find((r) => r.id === p.from);
    const qui = au?.data?.role === "MJ" ? "Le Docte" : nom(p.from);
    msg = {
      title: "Date écartée",
      body: `${qui} n'est pas disponible le ${jour(d.date, d.sl)} : la date proposée est écartée.`,
      tag: "prop-" + d.id, url: APP_URL + "#dates",
    };
  } else if (p.kind === "reminder") {
    const dm = demainParis();
    const d = dates.filter((x) => x.status === "valid" && x.date === dm).sort((a, b) => a.sl.localeCompare(b.sl))[0];
    if (!d) return json({ sent: 0, info: "pas de partie demain" });
    msg = {
      title: "Partie demain !",
      body: `Rappel : ${jour(d.date, d.sl)}${d.type ? " (" + d.type + ")" : ""}.`,
      tag: "rappel-" + d.id, url: APP_URL + "#dates",
    };
  } else if (p.kind === "secRev" && Array.isArray(p.lot)) {
    // UX2 (28/11/2026) : lot de révélations validé par le MJ, une seule notification pour toute la table
    const L: any[] = p.lot.filter((x: any) => x && x.n);
    if (!L.length) return json({ error: "lot vide" }, 400);
    const ns = [...new Set(L.map((x: any) => x.n | 0))].sort((a, b) => a - b).map((n) => "Secret " + (ROMAN[n - 1] || String(n)));
    const xp = Number(p.xp) || 0;
    exclude = p.from || null;
    msg = {
      title: L.length > 1 ? "Révélations sur les secrets" : "Découverte révélée",
      body: `${L.length > 1 ? L.length + " découvertes révélées" : "Une découverte révélée"} : ${ns.join(", ")}.${xp ? ` La table gagne ${xp} XP de groupe.` : ""}`,
      tag: "lot-" + Date.now(), url: APP_URL + "#secrets",
    };
  } else if (p.kind === "secProp" || p.kind === "secRej" || p.kind === "secRev") {
    // Lot 2 : propositions de découverte des secrets
    const sec = (rows.find((r) => r.coll === "meta" && r.id === "secrets") || { data: {} }).data;
    const props: any[] = Array.isArray(sec.props) ? sec.props : [];
    const pr = props.find((x) => x.id === p.propId);
    if (!pr) return json({ error: "proposition introuvable" }, 404);
    const n = ROMAN[(pr.n | 0) - 1] || String(pr.n);
    const quoi = pr.k === "titre" ? "titre" : "indice";
    const url = APP_URL + "#secret-" + pr.n;
    exclude = p.from || null;
    if (p.kind === "secProp") {
      only = (r) => r.data?.role === "MJ";
      msg = { title: "Proposition de découverte", body: `${nom(pr.by)} propose un ${quoi} pour le Secret ${n}`, tag: "sp-" + pr.id, url };
    } else if (p.kind === "secRej") {
      only = (r) => r.id === pr.by;
      msg = { title: "Proposition rejetée", body: `Le MJ a rejeté ta proposition ${quoi === "titre" ? "de titre" : "d'indice"} pour le Secret ${n}`, tag: "sp-" + pr.id, url };
    } else {
      const xp = Number(p.xp) || 0;
      msg = {
        title: "Découverte révélée",
        body: `${quoi === "titre" ? "Le titre" : "Un indice"} du Secret ${n} a été révélé grâce à une proposition de ${nom(pr.by)}.${xp ? ` La table gagne ${xp} XP de groupe.` : ""}`,
        tag: "sp-" + pr.id, url,
      };
    }
  } else if (p.kind === "jrEnt") {
    const R = jrNotifTo(rows, String(p.jId || ""), String(p.eId || ""), p.from || null);
    if (!R) return json({ error: "carnet introuvable" }, 404);
    const set = new Set(R.to);
    only = (r) => set.has(r.id);
    msg = { title: R.title, body: R.body, tag: R.tag, url: APP_URL + R.hash };
  } else if (p.kind === "scene") {
    const R = scNotifTo(rows, String(p.sId || ""), p.from || null);
    if (!R) return json({ error: "scène introuvable" }, 404);
    const set = new Set(R.to);
    only = (r) => set.has(r.id);
    msg = { title: R.title, body: R.body, tag: R.tag, url: APP_URL + R.hash };
  } else if (p.kind === "evo") {
    const R = evoNotifTo(rows, String(p.cId || ""), String(p.day || ""), p.from || null, !!p.silent);
    if (!R) return json({ sent: 0, info: "rien à notifier" });
    const set = new Set(R.to);
    only = (r) => set.has(r.id);
    msg = { title: R.title, body: R.body, tag: R.tag, url: APP_URL + R.hash, silent: R.silent, renotify: !R.silent } as any;
  } else return json({ error: "type inconnu" }, 400);

  webpush.setVapidDetails(APP_URL, Deno.env.get("VAPID_PUBLIC_KEY")!, Deno.env.get("VAPID_PRIVATE_KEY")!);
  let sent = 0, failed = 0;
  for (const r of players) {
    if (r.id === exclude || r.data?.parti || (only && !only(r))) continue;
    const subs: any[] = Array.isArray(r.data?.push) ? r.data.push : [];
    if (!subs.length) continue;
    const dead: string[] = [];
    for (const s of subs) {
      try { await webpush.sendNotification(s, JSON.stringify(msg), { TTL: 86400 }); sent++; }
      catch (e: any) { failed++; if (e?.statusCode === 404 || e?.statusCode === 410) dead.push(s.endpoint); }
    }
    if (dead.length) {
      const data = { ...r.data, push: subs.filter((s) => !dead.includes(s.endpoint)) };
      try { await rpc("xp_set", { p_code: code, p_coll: "players", p_id: r.id, p_data: data }); } catch { /* sans gravité */ }
    }
  }
  return json({ sent, failed });
});

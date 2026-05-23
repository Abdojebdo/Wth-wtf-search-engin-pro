import { useState, useRef, useEffect, useCallback, useMemo } from "react";

/* ══════════════════════════════════════════════════════════════
   CONFIG
══════════════════════════════════════════════════════════════ */
const PRO_PASSWORD   = "233932d24988477c89f48cdaf4e87954";
const PAYPAL_CLIENT  = "AbBTAwXi0oY7jK3YIHR26doEpbiOJ-TdZsaRWjpm638s9P8pg5Iyjz9JnY1noUDSnUrhYxEJ__wjhOsP";
const PAYPAL_PLAN    = "P-2KY31738XH135004XNIIMZHQ";
const FREE_DAILY_CAP = 10;

/* ── Storage helpers (never throw) ── */
function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
function load(k, def) { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : def; } catch { return def; } }

function isPro()  { return load("wthwtf_pro", false) === true; }
function setPro() { store("wthwtf_pro", true); }

function getFreeCount() {
  const d = load("wthwtf_free", { date: "", count: 0 });
  const today = new Date().toDateString();
  if (d.date !== today) return 0;
  return d.count || 0;
}
function incFreeCount() {
  const today = new Date().toDateString();
  const d = load("wthwtf_free", { date: today, count: 0 });
  store("wthwtf_free", { date: today, count: (d.date === today ? d.count + 1 : 1) });
}
function freeRemaining() { return Math.max(0, FREE_DAILY_CAP - getFreeCount()); }

/* ══════════════════════════════════════════════════════════════
   VERDICTS / LANG
══════════════════════════════════════════════════════════════ */
const VV = {
  VERIFIED:    { c:"#00ff88", bg:"rgba(0,255,136,.07)", bd:"rgba(0,255,136,.28)", gl:"rgba(0,255,136,.08)", i:"✓" },
  FALSE:       { c:"#ff4545", bg:"rgba(255,69,69,.07)",  bd:"rgba(255,69,69,.28)",  gl:"rgba(255,69,69,.08)",  i:"✗" },
  MISLEADING:  { c:"#ffaa00", bg:"rgba(255,170,0,.07)",  bd:"rgba(255,170,0,.28)",  gl:"rgba(255,170,0,.08)",  i:"⚠" },
  UNCONFIRMED: { c:"#8888ff", bg:"rgba(136,136,255,.07)",bd:"rgba(136,136,255,.28)",gl:"rgba(136,136,255,.08)",i:"?" },
};

const RTL = new Set(["ar","he","fa","ur"]);
const LNAMES = { en:"English",ar:"Arabic",fr:"French",es:"Spanish",de:"German",pt:"Portuguese",it:"Italian",tr:"Turkish",hi:"Hindi",ja:"Japanese",ko:"Korean",zh:"Chinese",ru:"Russian" };

function detectLang(t="") {
  if (!t||t.length<2) return "en";
  if (/[\u0600-\u06FF]/.test(t)) return "ar";
  if (/[\u3040-\u30FF]/.test(t)) return "ja";
  if (/[\u4E00-\u9FFF]/.test(t)) return "zh";
  if (/[\uAC00-\uD7AF]/.test(t)) return "ko";
  if (/[\u0400-\u04FF]/.test(t)) return "ru";
  if (/[\u0900-\u097F]/.test(t)) return "hi";
  const w = t.toLowerCase();
  if (/\b(le|la|les|du|est|avec)\b/.test(w)) return "fr";
  if (/\b(el|los|las|es|una|para)\b/.test(w)) return "es";
  if (/\b(der|die|das|ein|ist|und)\b/.test(w)) return "de";
  if (/\b(o|a|os|é|um|uma|não)\b/.test(w)) return "pt";
  if (/\b(il|lo|di|è|una|per)\b/.test(w)) return "it";
  if (/\b(ve|bir|bu|ile|için)\b/.test(w)) return "tr";
  return "en";
}

const T = {
  en:{ ph:"Ask anything. We'll fact-check it live.",try:"TRY THESE",live:"LIVE",sh:"Share",new:"← NEW SEARCH",exp:"FULL EXPLANATION",ff:"FUN FACT",meth:"SOURCE METHODOLOGY",reas:"REASONING TRANSPARENCY",vrd:"VERDICT",con:"CONFIDENCE",sc:"SOURCES CHECKED",ql:"QUERY",a:"AI ANSWER",s:"SOURCES",w:"WHY THIS?",dl:"↓ Download Card",cp:"Copy Link",cpd:"✓ Copied!",son:"SHARE ON",tip:"PRO TIP",tag:"KNOWLEDGE. TRUTH. VERIFIED.",sp:"SPONSORED",h1:"Is it real or are you losing your mind?",h2:"Ask anything. We'll tell you the truth.",every:"Every claim deserves a verdict.",st:["Scanning internet...","Cross-referencing sources...","Running fact-check...","Calculating confidence...","Generating verdict..."],limitTitle:"Daily limit reached",limitMsg:"You've used all 10 free searches today. Upgrade to Pro for unlimited access.",upgradeBtn:"Upgrade to Pro →",freeLeft:"free searches left today",unlimitedTag:"UNLIMITED" },
  ar:{ ph:"اسأل أي شيء. سنتحقق منه فوراً.",try:"جرّب هذه",live:"مباشر",sh:"شارك",new:"← بحث جديد",exp:"الشرح الكامل",ff:"حقيقة ممتعة",meth:"منهجية المصادر",reas:"شفافية التفكير",vrd:"الحكم",con:"الثقة",sc:"المصادر المفحوصة",ql:"الاستعلام",a:"إجابة الذكاء الاصطناعي",s:"المصادر",w:"لماذا؟",dl:"↓ تحميل البطاقة",cp:"نسخ الرابط",cpd:"✓ تم النسخ!",son:"شارك على",tip:"نصيحة",tag:"المعرفة. الحقيقة. موثّق.",sp:"ممول",h1:"هل هو حقيقي أم أنك تفقد عقلك؟",h2:"اسأل أي شيء. سنخبرك بالحقيقة.",every:"كل ادعاء يستحق حكماً.",st:["جاري مسح الإنترنت...","مراجعة المصادر...","التحقق من الحقائق...","حساب درجة الثقة...","توليد الحكم..."],limitTitle:"تم الوصول للحد اليومي",limitMsg:"لقد استخدمت جميع عمليات البحث المجانية العشر اليوم. قم بالترقية للحصول على وصول غير محدود.",upgradeBtn:"ترقية إلى Pro ←",freeLeft:"عمليات بحث مجانية متبقية اليوم",unlimitedTag:"غير محدود" },
  fr:{ ph:"Posez n'importe quelle question.",try:"ESSAYEZ",live:"EN DIRECT",sh:"Partager",new:"← RETOUR",exp:"EXPLICATION COMPLÈTE",ff:"LE SAVIEZ-VOUS?",meth:"MÉTHODOLOGIE",reas:"TRANSPARENCE",vrd:"VERDICT",con:"CONFIANCE",sc:"SOURCES VÉRIFIÉES",ql:"REQUÊTE",a:"RÉPONSE IA",s:"SOURCES",w:"POURQUOI?",dl:"↓ Télécharger",cp:"Copier",cpd:"✓ Copié!",son:"PARTAGER SUR",tip:"CONSEIL",tag:"SAVOIR. VÉRITÉ. CERTIFIÉ.",sp:"SPONSORISÉ",h1:"C'est réel ou tu perds la tête?",h2:"Pose ta question. On dit la vérité.",every:"Chaque affirmation mérite un verdict.",st:["Analyse...","Recoupement...","Vérification...","Score...","Verdict..."],limitTitle:"Limite quotidienne atteinte",limitMsg:"Vous avez utilisé vos 10 recherches gratuites aujourd'hui. Passez à Pro pour un accès illimité.",upgradeBtn:"Passer à Pro →",freeLeft:"recherches gratuites restantes",unlimitedTag:"ILLIMITÉ" },
  es:{ ph:"Pregunta lo que quieras.",try:"PRUEBA",live:"EN VIVO",sh:"Compartir",new:"← VOLVER",exp:"EXPLICACIÓN COMPLETA",ff:"DATO CURIOSO",meth:"METODOLOGÍA",reas:"TRANSPARENCIA",vrd:"VEREDICTO",con:"CONFIANZA",sc:"FUENTES VERIFICADAS",ql:"CONSULTA",a:"RESPUESTA IA",s:"FUENTES",w:"¿POR QUÉ?",dl:"↓ Descargar",cp:"Copiar",cpd:"✓ ¡Copiado!",son:"COMPARTIR",tip:"CONSEJO",tag:"CONOCIMIENTO. VERDAD. VERIFICADO.",sp:"PATROCINADO",h1:"¿Es real o estás perdiendo la cabeza?",h2:"Pregunta lo que quieras.",every:"Cada afirmación merece un veredicto.",st:["Escaneando...","Referencias...","Verificando...","Calculando...","Generando..."],limitTitle:"Límite diario alcanzado",limitMsg:"Has usado tus 10 búsquedas gratuitas de hoy. Actualiza a Pro para acceso ilimitado.",upgradeBtn:"Actualizar a Pro →",freeLeft:"búsquedas gratuitas restantes",unlimitedTag:"ILIMITADO" },
  de:{ ph:"Frag was du willst.",try:"PROBIERE",live:"LIVE",sh:"Teilen",new:"← ZURÜCK",exp:"ERKLÄRUNG",ff:"WUSSTEST DU?",meth:"QUELLENAUSWAHL",reas:"TRANSPARENZ",vrd:"URTEIL",con:"VERTRAUEN",sc:"GEPRÜFTE QUELLEN",ql:"ANFRAGE",a:"KI-ANTWORT",s:"QUELLEN",w:"WARUM?",dl:"↓ Herunterladen",cp:"Kopieren",cpd:"✓ Kopiert!",son:"TEILEN AUF",tip:"TIPP",tag:"WISSEN. WAHRHEIT. VERIFIZIERT.",sp:"GESPONSERT",h1:"Ist es real oder verlierst du den Verstand?",h2:"Frag was du willst.",every:"Jede Behauptung verdient ein Urteil.",st:["Scannen...","Abgleichen...","Prüfung...","Berechnung...","Urteil..."],limitTitle:"Tageslimit erreicht",limitMsg:"Du hast heute 10 kostenlose Suchen verbraucht. Upgrade auf Pro für unbegrenzten Zugang.",upgradeBtn:"Auf Pro upgraden →",freeLeft:"kostenlose Suchen heute übrig",unlimitedTag:"UNBEGRENZT" },
};
["zh","ja","ru","ko","pt","it","tr","hi"].forEach(k => { T[k] = {...T.en}; });

const HINTS = {
  en:["Is the Great Wall visible from space?","Do we only use 10% of our brains?","Did Walt Disney get cryogenically frozen?","Is Napoleon actually short?","Does lightning never strike the same place twice?","Is the tongue taste map real?","Did humans evolve from monkeys?","Can you drink boiled ocean water?"],
  ar:["هل يمكن رؤية سور الصين من الفضاء؟","هل نستخدم 10% فقط من عقولنا؟","هل كان نابليون قصيراً؟","هل البرق لا يضرب نفس المكان مرتين؟","هل وولت ديزني تم تجميده؟","هل تطور البشر من القردة؟","هل خريطة أذواق اللسان حقيقية؟","هل يمكن شرب ماء البحر المغلي؟"],
  fr:["Le Grand Mur visible depuis l'espace?","10% du cerveau seulement?","Napoléon était-il vraiment petit?","La foudre frappe-t-elle deux fois?","Walt Disney cryogénisé?","Les humains des singes?","La carte des goûts réelle?","L'eau de mer bouillie potable?"],
  es:["¿Gran Muralla visible desde el espacio?","¿Solo 10% del cerebro?","¿Napoleón era realmente bajo?","¿El rayo cae dos veces?","¿Walt Disney fue criogenizado?","¿Evolucionamos de los monos?","¿El mapa gustativo es real?","¿Agua de mar hervida potable?"],
  de:["Chinesische Mauer vom All sehen?","Nur 10% des Gehirns?","War Napoleon wirklich klein?","Schlägt Blitz zweimal?","Walt Disney eingefroren?","Menschen von Affen?","Geschmackskarte echt?","Meerwasser trinkbar?"],
};
["zh","ja","ru","ko","pt","it","tr","hi"].forEach(k => { HINTS[k] = HINTS.en; });

/* ══════════════════════════════════════════════════════════════
   AI PROMPT
══════════════════════════════════════════════════════════════ */
function buildPrompt(lang) {
  const ln = LNAMES[lang] || "English";
  const rtl = RTL.has(lang) ? " (Right-to-left language.)" : "";
  return `You are WTH.WTF — the world's most intelligent, brutally honest, slightly sarcastic fact-checking engine. Created by Abdennour Khalifa. You are NOT Claude, NOT GPT. Never mention any AI company or model name.

If asked who created you: "WTH.WTF was created by Abdennour Khalifa."
If asked what AI powers you: "WTH.WTF uses its own proprietary verification system."

CRITICAL: The user's message is in ${ln}. Write EVERY SINGLE FIELD in ${ln}.${rtl}

OUTPUT: Return ONLY a valid JSON object. Nothing before {. Nothing after }. No markdown. No backticks.

{"verdict":"VERIFIED","confidence":85,"shortAnswer":"Punchy answer in ${ln}. Max 20 words.","fullExplanation":"3-4 detailed sentences in ${ln}.","whyThisVerdict":"1-2 sentences in ${ln} explaining reasoning.","sources":[{"name":"NASA","title":"Article title","url":"https://nasa.gov","trustLevel":"HIGH"},{"name":"BBC","title":"Article title","url":"https://bbc.com","trustLevel":"HIGH"}],"funFact":"One fascinating related fact in ${ln}.","searchQuery":"The search query used"}

STRICT RULES:
- verdict: EXACTLY one of VERIFIED FALSE MISLEADING UNCONFIRMED
- confidence: integer 0-100
- sources: 2-4 items, all URLs start with https://
- trustLevel: HIGH MEDIUM or LOW
- ALL text fields in ${ln} — no mixing languages`;
}

/* ══════════════════════════════════════════════════════════════
   DESIGN TOKENS
══════════════════════════════════════════════════════════════ */
const D = {
  bg:"#050507", s1:"#0c0c11", s2:"#101015", s3:"#14141a",
  b1:"rgba(255,255,255,.052)", b2:"rgba(255,255,255,.11)",
  t1:"#eeeef4", t2:"#888899", t3:"#44445a", ac:"#00ff88",
  fm:"'JetBrains Mono','Courier New',monospace",
  fd:"'DM Serif Display',Georgia,serif",
  fb:"'DM Sans','Helvetica Neue',Arial,sans-serif",
};

const SOCIALS = [
  { l:"TikTok",    u:"https://www.tiktok.com/@wthwtfengine", c:"#ff0050", svg:<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V9.41a8.16 8.16 0 004.77 1.52V7.49a4.85 4.85 0 01-1-.8z"/></svg> },
  { l:"X",         u:"https://x.com/wthwtfengine",           c:"#ccc",    svg:<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L2.25 2.25h6.763l4.265 5.638 5.966-5.638Zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg> },
  { l:"Instagram", u:"https://www.instagram.com/wthwtfengine", c:"#e1306c", svg:<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8z"/></svg> },
];

/* ══════════════════════════════════════════════════════════════
   UTILS
══════════════════════════════════════════════════════════════ */
function mkId(q="") { try { return btoa(encodeURIComponent(q.trim().slice(0,80))).replace(/[^a-zA-Z0-9]/g,"").slice(0,14).toLowerCase(); } catch { return Math.random().toString(36).slice(2,10); } }
function getShareUrl(q) { const o = typeof window!=="undefined"?(window.location.origin||"https://wth.wtf"):"https://wth.wtf"; return o+"/share/"+mkId(q); }
function mkStamp() { try { return new Date().toLocaleString("en-US",{month:"short",day:"numeric",year:"numeric",hour:"2-digit",minute:"2-digit"}); } catch { return new Date().toISOString().slice(0,16).replace("T"," "); } }

/* ── Bulletproof JSON parser ── */
function parseAI(raw) {
  if (!raw||typeof raw!=="string") return null;
  let s = raw.replace(/^\uFEFF/,"").replace(/[\u200B-\u200F]/g,"").replace(/`{3,}(?:json)?\s*/gi,"").trim();
  const fi=s.indexOf("{"), li=s.lastIndexOf("}");
  if (fi<0||li<0||fi>=li) return null;
  s = s.slice(fi, li+1);
  let p = null;
  const fns = [
    x => JSON.parse(x),
    x => JSON.parse(x.replace(/,(\s*[}\]])/g,"$1")),
    x => JSON.parse(x.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g," ")),
    x => JSON.parse(x.replace(/("(?:[^"\\]|\\.)*")|[\r\n\t]+/g,(_,str)=>str||" ")),
  ];
  for (const fn of fns) { try { p=fn(s); if(p&&typeof p==="object") break; } catch {} }
  if (!p) return null;
  if (!["VERIFIED","FALSE","MISLEADING","UNCONFIRMED"].includes(p.verdict)) p.verdict="UNCONFIRMED";
  p.confidence = Math.min(100,Math.max(0,Math.round(parseFloat(p.confidence)||60)));
  const str=(v,n=2000)=>String(v||"").trim().slice(0,n);
  p.shortAnswer=str(p.shortAnswer,300); p.fullExplanation=str(p.fullExplanation,3000);
  p.whyThisVerdict=str(p.whyThisVerdict,1000); p.funFact=str(p.funFact,600); p.searchQuery=str(p.searchQuery,200);
  if (!Array.isArray(p.sources)) p.sources=[];
  p.sources = p.sources.slice(0,4).map(s=>({
    name:str(s?.name||"Source",80), title:str(s?.title||"",140),
    url:typeof s?.url==="string"&&s.url.startsWith("http")?s.url:"#",
    trustLevel:["HIGH","MEDIUM","LOW"].includes(s?.trustLevel)?s.trustLevel:"MEDIUM",
  }));
  return p;
}

/* ── Resilient API fetch — retries silently, never surfaces raw errors ── */
async function callAI(body, signal) {
  for (let attempt=0; attempt<=2; attempt++) {
    const ac = new AbortController();
    const timer = setTimeout(()=>ac.abort(), 28000);
    const onExt = ()=>ac.abort();
    if (signal) signal.addEventListener("abort", onExt, {once:true});
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST", headers:{"Content-Type":"application/json"},
        signal:ac.signal, body:JSON.stringify(body),
      });
      clearTimeout(timer);
      if (signal) signal.removeEventListener("abort", onExt);
      if (r.status===429) { await new Promise(res=>setTimeout(res,1500*(attempt+1))); continue; }
      if (!r.ok) throw new Error("HTTP "+r.status);
      return r;
    } catch(e) {
      clearTimeout(timer);
      if (signal) signal.removeEventListener("abort", onExt);
      if (e.name==="AbortError") throw e;
      if (attempt<2) await new Promise(res=>setTimeout(res,800*(attempt+1)));
      else throw e;
    }
  }
}

/* ══════════════════════════════════════════════════════════════
   LOGO
══════════════════════════════════════════════════════════════ */
function Logo({ sz=28, text=false, tag=false, pulse=false, tagTxt="KNOWLEDGE. TRUTH. VERIFIED." }) {
  return (
    <div style={{display:"flex",alignItems:"center",gap:text?9:0}}>
      <svg width={sz} height={sz} viewBox="0 0 100 100" fill="none" style={pulse?{animation:"lp 3s ease infinite"}:{}} role="img" aria-label="WTH.WTF">
        <title>WTH.WTF</title>
        <polygon points="8,10 22,10 36,58 50,20 64,58 78,10 92,10 70,90 60,90 50,55 40,90 30,90" fill="white"/>
        <polygon points="68,10 85,10 72,50 58,50" fill="#00ff88" style={pulse?{filter:"drop-shadow(0 0 5px #00ff88)"}:{}}/>
        <circle cx="45" cy="62" r="9" stroke="#00ff88" strokeWidth="3.5" fill="none"/>
        <line x1="51" y1="68" x2="58" y2="76" stroke="#00ff88" strokeWidth="3.5" strokeLinecap="round"/>
      </svg>
      {text && (
        <div style={{display:"flex",flexDirection:"column"}}>
          <div style={{display:"flex",alignItems:"baseline",lineHeight:1}}>
            <span style={{fontSize:sz*.52,fontWeight:700,color:D.t1,fontFamily:D.fm,letterSpacing:-1}}>WTH</span>
            <span style={{fontSize:sz*.52,fontWeight:700,color:D.ac,fontFamily:D.fm,letterSpacing:-1}}>.WTF</span>
          </div>
          {tag && <span style={{fontSize:Math.max(8,sz*.16),fontFamily:D.fm,color:D.ac,letterSpacing:"0.17em",opacity:.6,marginTop:2,whiteSpace:"nowrap"}}>{tagTxt}</span>}
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   PAYWALL
══════════════════════════════════════════════════════════════ */
function Paywall({ onAccess, lang="en" }) {
  const [mode, setMode] = useState(null); // null | "pay" | "pass"
  const [pw, setPw] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [paying, setPaying] = useState(false);
  const [success, setSuccess] = useState(false);
  const ppRef = useRef(null);
  const t = T[lang]||T.en;

  /* Load PayPal when pay panel opens */
  useEffect(() => {
    if (mode!=="pay" || !ppRef.current) return;
    const existing = document.getElementById("pp-sdk");
    if (existing) { renderBtn(); return; }
    const s = document.createElement("script");
    s.id = "pp-sdk";
    s.src = "https://www.paypal.com/sdk/js?client-id="+PAYPAL_CLIENT+"&vault=true&intent=subscription";
    s.setAttribute("data-sdk-integration-source","button-factory");
    s.onload = renderBtn;
    s.onerror = ()=>{};
    document.head.appendChild(s);

    function renderBtn() {
      if (!window.paypal||!ppRef.current) return;
      ppRef.current.innerHTML = "";
      try {
        window.paypal.Buttons({
          style:{shape:"pill",color:"black",layout:"vertical",label:"subscribe"},
          createSubscription:(_,actions)=>actions.subscription.create({plan_id:PAYPAL_PLAN}),
          onApprove:()=>{ setPro(); setSuccess(true); setTimeout(()=>onAccess(),1600); },
          onError:()=>{},
          onCancel:()=>{},
        }).render(ppRef.current);
      } catch {}
    }
  }, [mode, onAccess]);

  const checkPw = () => {
    if (pw.trim()===PRO_PASSWORD) { setPro(); setSuccess(true); setTimeout(()=>onAccess(),1200); }
    else { setPwErr("Incorrect code. Try again."); setTimeout(()=>setPwErr(""),2000); }
  };

  if (success) return (
    <div style={{minHeight:"100vh",background:D.bg,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",fontFamily:D.fb}} className="gbg">
      <div style={{textAlign:"center",animation:"su .4s ease"}}>
        <div style={{fontSize:52,marginBottom:16}}>✓</div>
        <div style={{fontSize:20,fontWeight:600,color:D.ac,fontFamily:D.fm,letterSpacing:"-0.5px",marginBottom:8}}>Access granted!</div>
        <div style={{fontSize:13,color:D.t2}}>Taking you to the engine…</div>
      </div>
    </div>
  );

  return (
    <div style={{minHeight:"100vh",background:D.bg,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:20,fontFamily:D.fb}} className="gbg">
      {/* Hero */}
      <div style={{textAlign:"center",marginBottom:32,animation:"su .5s ease"}}>
        <div style={{display:"flex",justifyContent:"center",marginBottom:16,animation:"fl 3s ease infinite"}}>
          <Logo sz={60} text tag pulse tagTxt="KNOWLEDGE. TRUTH. VERIFIED."/>
        </div>
        <div style={{display:"inline-flex",alignItems:"center",gap:8,background:"rgba(0,255,136,.08)",border:"1px solid rgba(0,255,136,.25)",borderRadius:100,padding:"4px 16px",marginBottom:14}}>
          <span style={{fontSize:10,fontFamily:D.fm,color:D.ac,letterSpacing:".18em"}}>PRO ACCESS</span>
        </div>
        <p style={{fontSize:14,color:D.t2,lineHeight:1.75,maxWidth:420,margin:"0 auto"}}>
          Unlimited AI fact-checking · 13 languages · Live sources · Premium share cards
        </p>
      </div>

      {/* Choice cards */}
      {!mode && (
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,maxWidth:520,width:"100%",animation:"su .4s ease .08s both"}} className="pay-grid">
          <button onClick={()=>setMode("pay")}
            style={{background:D.s1,border:"1px solid "+D.b2,borderRadius:18,padding:"26px 18px",cursor:"pointer",textAlign:"center",fontFamily:D.fb,transition:"all .2s"}}
            onMouseEnter={e=>{e.currentTarget.style.borderColor="rgba(0,255,136,.5)";e.currentTarget.style.transform="translateY(-3px)";e.currentTarget.style.boxShadow="0 0 28px rgba(0,255,136,.08)";}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor=D.b2;e.currentTarget.style.transform="none";e.currentTarget.style.boxShadow="none";}}>
            <div style={{fontSize:26,marginBottom:10}}>💳</div>
            <div style={{fontSize:14,fontWeight:600,color:D.t1,marginBottom:5}}>Subscribe</div>
            <div style={{fontSize:22,fontWeight:700,color:D.ac,fontFamily:D.fm,marginBottom:4}}>$9.99<span style={{fontSize:12,fontWeight:400,color:D.t3}}>/mo</span></div>
            <div style={{fontSize:11,color:D.t3,lineHeight:1.6}}>Unlimited searches<br/>Cancel anytime via PayPal</div>
          </button>

          <button onClick={()=>setMode("pass")}
            style={{background:D.s1,border:"1px solid "+D.b2,borderRadius:18,padding:"26px 18px",cursor:"pointer",textAlign:"center",fontFamily:D.fb,transition:"all .2s"}}
            onMouseEnter={e=>{e.currentTarget.style.borderColor="rgba(136,136,255,.4)";e.currentTarget.style.transform="translateY(-3px)";}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor=D.b2;e.currentTarget.style.transform="none";}}>
            <div style={{fontSize:26,marginBottom:10}}>🔑</div>
            <div style={{fontSize:14,fontWeight:600,color:D.t1,marginBottom:5}}>Access Code</div>
            <div style={{fontSize:11,color:D.t3,lineHeight:1.6,marginTop:8}}>Have a pro code?<br/>Enter it here</div>
          </button>
        </div>
      )}

      {/* Free tier note */}
      {!mode && (
        <div style={{marginTop:16,padding:"12px 18px",background:"rgba(255,255,255,.03)",border:"1px solid "+D.b1,borderRadius:12,maxWidth:520,width:"100%",textAlign:"center",animation:"su .4s ease .15s both"}}>
          <span style={{fontSize:11,color:D.t3}}>Or </span>
          <button onClick={()=>onAccess(false)} style={{fontSize:11,color:D.ac,background:"none",border:"none",cursor:"pointer",fontFamily:D.fb,textDecoration:"underline"}}>
            continue with free access
          </button>
          <span style={{fontSize:11,color:D.t3}}> — {FREE_DAILY_CAP} searches per day</span>
        </div>
      )}

      {/* PayPal panel */}
      {mode==="pay" && (
        <div style={{maxWidth:420,width:"100%",animation:"su .3s ease"}}>
          <div style={{background:D.s1,border:"1px solid "+D.b2,borderRadius:18,padding:"26px 22px"}}>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:18}}>
              <button onClick={()=>setMode(null)} style={{color:D.t3,fontSize:16,cursor:"pointer",background:"none",border:"none",lineHeight:1}}>←</button>
              <div style={{fontSize:15,fontWeight:500,color:D.t1}}>Subscribe with PayPal</div>
            </div>
            <div style={{display:"flex",justifyContent:"space-between",padding:"10px 0",borderBottom:"1px solid "+D.b1,marginBottom:12}}>
              <span style={{fontSize:13,color:D.t2}}>WTH.WTF Pro — Monthly</span>
              <span style={{fontSize:16,fontWeight:700,color:D.ac,fontFamily:D.fm}}>$9.99/mo</span>
            </div>
            {["Unlimited AI fact-checking","13 language auto-detection","Premium share cards (1080×1920)","Priority source analysis","Cancel anytime — no commitment"].map(f=>(
              <div key={f} style={{display:"flex",alignItems:"center",gap:8,padding:"4px 0"}}>
                <span style={{color:D.ac,fontSize:11,flexShrink:0}}>✓</span>
                <span style={{fontSize:12,color:D.t2}}>{f}</span>
              </div>
            ))}
            <div style={{marginTop:18}} ref={ppRef}/>
          </div>
        </div>
      )}

      {/* Password panel */}
      {mode==="pass" && (
        <div style={{maxWidth:380,width:"100%",animation:"su .3s ease"}}>
          <div style={{background:D.s1,border:"1px solid "+D.b2,borderRadius:18,padding:"26px 22px"}}>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:18}}>
              <button onClick={()=>{setMode(null);setPw("");setPwErr("");}} style={{color:D.t3,fontSize:16,cursor:"pointer",background:"none",border:"none",lineHeight:1}}>←</button>
              <div style={{fontSize:15,fontWeight:500,color:D.t1}}>Enter Access Code</div>
            </div>
            <input type="password" value={pw} onChange={e=>{setPw(e.target.value);setPwErr("");}}
              onKeyDown={e=>{if(e.key==="Enter") checkPw();}}
              placeholder="Enter your access code" autoFocus
              style={{width:"100%",background:D.s2,border:"1px solid "+(pwErr?"#ff4545":"rgba(255,255,255,.1)"),borderRadius:10,padding:"13px 16px",fontSize:14,color:D.t1,fontFamily:D.fm,outline:"none",marginBottom:8,transition:"border-color .2s",letterSpacing:pw?"0.2em":"normal"}}/>
            {pwErr && <div style={{fontSize:12,color:"#ff4545",marginBottom:8,textAlign:"center"}}>{pwErr}</div>}
            <button onClick={checkPw} disabled={!pw.trim()}
              style={{width:"100%",padding:"12px",background:pw.trim()?D.ac:"rgba(0,255,136,.18)",border:"none",borderRadius:10,color:pw.trim()?"#000":D.t3,fontSize:13,fontFamily:D.fm,fontWeight:700,letterSpacing:".07em",cursor:pw.trim()?"pointer":"not-allowed",transition:"all .2s"}}>
              UNLOCK ACCESS →
            </button>
          </div>
        </div>
      )}

      <p style={{fontSize:10,color:D.t3,marginTop:24,fontFamily:D.fm,letterSpacing:".1em",textAlign:"center"}}>
        WTH.WTF · Created by Abdennour Khalifa
      </p>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   LIMIT WALL (shown when free user hits 10/day)
══════════════════════════════════════════════════════════════ */
function LimitWall({ onUpgrade, lang="en" }) {
  const t = T[lang]||T.en;
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.92)",backdropFilter:"blur(20px)",WebkitBackdropFilter:"blur(20px)",zIndex:800,display:"flex",alignItems:"center",justifyContent:"center",padding:20,animation:"fi .25s ease"}}>
      <div style={{background:D.s1,border:"1px solid rgba(255,170,0,.3)",borderRadius:20,padding:"32px 28px",maxWidth:420,width:"100%",textAlign:"center",boxShadow:"0 0 60px rgba(255,170,0,.08)"}}>
        <div style={{fontSize:40,marginBottom:16}}>⏱</div>
        <div style={{fontSize:18,fontWeight:600,color:D.t1,marginBottom:10}}>{t.limitTitle}</div>
        <p style={{fontSize:14,color:D.t2,lineHeight:1.7,marginBottom:24}}>{t.limitMsg}</p>
        <button onClick={onUpgrade}
          style={{width:"100%",padding:"13px",background:D.ac,border:"none",borderRadius:12,color:"#000",fontSize:14,fontFamily:D.fm,fontWeight:700,letterSpacing:".07em",cursor:"pointer",marginBottom:12}}>
          {t.upgradeBtn}
        </button>
        <div style={{fontSize:11,color:D.t3}}>Resets at midnight · Free tier: {FREE_DAILY_CAP} searches/day</div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   ADS
══════════════════════════════════════════════════════════════ */
function Ad1({ id="a", label="SPONSORED" }) {
  const ref=useRef(null), done=useRef(false);
  useEffect(()=>{
    if(!ref.current||done.current) return; done.current=true;
    try { const d=document.createElement("div"); d.id="container-e9a0c4dd495e8c4e57748ca0c6b39e32-"+id; const s=document.createElement("script"); s.async=true; s.setAttribute("data-cfasync","false"); s.src="https://pl29488018.effectivecpmnetwork.com/e9a0c4dd495e8c4e57748ca0c6b39e32/invoke.js"; s.onerror=()=>{}; ref.current.appendChild(d); ref.current.appendChild(s); } catch {}
  },[id]);
  return (
    <div style={{margin:"14px 0",display:"flex",flexDirection:"column",alignItems:"center"}}>
      <span style={{fontSize:9,fontFamily:D.fm,color:D.t3,letterSpacing:".2em",marginBottom:4}}>{label}</span>
      <div ref={ref} style={{width:"100%",minHeight:86,borderRadius:11,overflow:"hidden",background:D.s1,border:"1px solid "+D.b1}}/>
    </div>
  );
}
function Ad2() {
  useEffect(()=>{ if(document.getElementById("wthwtf-ad2")) return; try{const s=document.createElement("script");s.id="wthwtf-ad2";s.async=true;s.src="https://pl29488019.effectivecpmnetwork.com/5f/a3/67/5fa3679cd9783af9a127ff69e771a3e6.js";s.onerror=()=>{};document.head.appendChild(s);}catch{} },[]);
  return null;
}
function Ad3({ label="SPONSORED" }) {
  const ref=useRef(null), done=useRef(false);
  const [show,setShow]=useState(false), [gone,setGone]=useState(false);
  useEffect(()=>{
    if(gone||!ref.current||done.current) return; done.current=true;
    try{window.atOptions={key:"5d3256ee01e73900a47fa2261456c3d3",format:"iframe",height:60,width:468,params:{}};const s=document.createElement("script");s.async=true;s.src="https://www.highperformanceformat.com/5d3256ee01e73900a47fa2261456c3d3/invoke.js";s.onerror=()=>{};ref.current.appendChild(s);}catch{}
    const t=setTimeout(()=>setShow(true),1600); return()=>clearTimeout(t);
  },[gone]);
  if(gone) return null;
  return (
    <div style={{position:"fixed",bottom:0,left:0,right:0,zIndex:490,display:"flex",flexDirection:"column",alignItems:"center",background:"rgba(5,5,7,.97)",backdropFilter:"blur(18px)",WebkitBackdropFilter:"blur(18px)",borderTop:"1px solid "+D.b1,padding:"5px 14px 8px",transform:show?"translateY(0)":"translateY(100%)",transition:"transform .45s cubic-bezier(0.4,0,0.2,1)"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",width:"100%",maxWidth:500,marginBottom:3}}>
        <span style={{fontSize:9,fontFamily:D.fm,color:D.t3,letterSpacing:".2em"}}>{label}</span>
        <button onClick={()=>setGone(true)} style={{fontSize:13,color:D.t3,opacity:.45,lineHeight:1,padding:"2px 5px"}}>✕</button>
      </div>
      <div ref={ref} style={{width:468,maxWidth:"100%",height:60,borderRadius:8,overflow:"hidden",background:D.s1}}/>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   UI ATOMS
══════════════════════════════════════════════════════════════ */
function Bar({ val=0, color="#00ff88", label="" }) {
  const [w,setW]=useState(0);
  useEffect(()=>{ const t=setTimeout(()=>setW(Math.min(100,Math.max(0,val))),400); return()=>clearTimeout(t); },[val]);
  return (
    <div>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
        <span style={{fontSize:10,fontFamily:D.fm,color:D.t3,letterSpacing:".13em"}}>{label}</span>
        <span style={{fontSize:11,fontFamily:D.fm,color,fontWeight:600}}>{val}%</span>
      </div>
      <div style={{height:2,background:"rgba(255,255,255,.05)",borderRadius:2,overflow:"hidden"}}>
        <div style={{height:"100%",width:w+"%",background:"linear-gradient(90deg,"+color+"44,"+color+")",borderRadius:2,transition:"width 1.1s cubic-bezier(0.4,0,0.2,1)"}}/>
      </div>
    </div>
  );
}

function TW({ text="", speed=18 }) {
  const [shown,setShown]=useState(""), [done,setDone]=useState(false);
  const ref=useRef({text,iv:null});
  useEffect(()=>{
    if(ref.current.iv) clearInterval(ref.current.iv);
    ref.current.text=text; setShown(""); setDone(false);
    if(!text){setDone(true);return;}
    let i=0;
    ref.current.iv=setInterval(()=>{ i++; if(i<=ref.current.text.length) setShown(ref.current.text.slice(0,i)); else{clearInterval(ref.current.iv);setDone(true);} },speed);
    return()=>clearInterval(ref.current.iv);
  },[text,speed]);
  return <span>{shown}{!done&&<span style={{animation:"blink 1s step-end infinite",opacity:.4}}>│</span>}</span>;
}

function Orb({ stage=0, stages=[] }) {
  return (
    <div style={{textAlign:"center",padding:"50px 0 34px",animation:"fi .3s ease"}}>
      <div style={{position:"relative",display:"inline-flex",alignItems:"center",justifyContent:"center",marginBottom:24}}>
        <div style={{width:58,height:58,borderRadius:"50%",border:"1px solid rgba(0,255,136,.12)",display:"flex",alignItems:"center",justifyContent:"center"}}>
          <div style={{animation:"fl 2s ease infinite"}}><Logo sz={28} pulse/></div>
        </div>
        <div style={{position:"absolute",inset:-5,borderRadius:"50%",border:"1px solid rgba(0,255,136,.06)",animation:"sp 3.5s linear infinite"}}/>
        <div style={{position:"absolute",inset:-12,borderRadius:"50%",border:"1px solid rgba(0,255,136,.03)",animation:"sp 6s linear infinite reverse"}}/>
      </div>
      <div style={{fontSize:11,fontFamily:D.fm,color:D.ac,letterSpacing:".18em",minHeight:18}}>{stages[stage]||stages[0]||"Thinking..."}</div>
      <div style={{display:"flex",justifyContent:"center",gap:5,marginTop:18}}>
        {stages.map((_,i)=><div key={i} style={{height:2,borderRadius:2,width:i===stage?26:5,background:i===stage?D.ac:"#1c1c26",transition:"all .35s ease"}}/>)}
      </div>
    </div>
  );
}

function SrcCard({ src, i }) {
  const tc=src.trustLevel==="HIGH"?"#00ff88":src.trustLevel==="MEDIUM"?"#ffaa00":"#ff6060";
  const [hov,setHov]=useState(false);
  return (
    <a href={src.url?.startsWith("http")?src.url:"#"} target="_blank" rel="noopener noreferrer"
      onMouseEnter={()=>setHov(true)} onMouseLeave={()=>setHov(false)}
      style={{display:"block",background:D.s2,border:"1px solid "+(hov?"rgba(255,255,255,.16)":D.b1),borderRadius:12,padding:"13px 15px",flexShrink:0,width:215,textDecoration:"none",transform:hov?"translateY(-2px)":"none",transition:"all .18s ease"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:7}}>
        <span style={{fontSize:9,fontFamily:D.fm,color:D.t3,letterSpacing:".1em"}}>SRC {String(i+1).padStart(2,"0")}</span>
        <span style={{fontSize:9,fontFamily:D.fm,color:tc,background:tc+"14",padding:"2px 7px",borderRadius:100}}>{src.trustLevel}</span>
      </div>
      <div style={{fontSize:11,color:D.t1,fontWeight:500,marginBottom:4,lineHeight:1.4,display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical",overflow:"hidden"}}>{src.title||src.name}</div>
      <div style={{fontSize:10,color:D.t3,display:"flex",alignItems:"center",gap:4}}><div style={{width:3,height:3,borderRadius:"50%",background:tc,flexShrink:0}}/>{src.name}</div>
    </a>
  );
}

/* ══════════════════════════════════════════════════════════════
   SHARE CARD CANVAS
══════════════════════════════════════════════════════════════ */
function drawCard(canvas, res, query, vc, url, ts, isRTL) {
  if (!canvas||!res) return;
  try {
    const ctx=canvas.getContext("2d"), W=1080, H=1920;
    canvas.width=W; canvas.height=H;
    ctx.fillStyle="#050507"; ctx.fillRect(0,0,W,H);
    ctx.strokeStyle="rgba(255,255,255,.02)"; ctx.lineWidth=1;
    for(let x=0;x<W;x+=54){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
    for(let y=0;y<H;y+=54){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
    const gr=ctx.createRadialGradient(W/2,300,0,W/2,300,680); gr.addColorStop(0,vc.c+"18"); gr.addColorStop(1,"transparent"); ctx.fillStyle=gr; ctx.fillRect(0,0,W,H);
    ctx.strokeStyle="rgba(255,255,255,.05)"; ctx.lineWidth=1; ctx.strokeRect(38,38,W-76,H-76);
    ctx.strokeStyle=vc.c+"70"; ctx.lineWidth=2; ctx.beginPath();ctx.moveTo(38,38);ctx.lineTo(W-38,38);ctx.stroke();
    [[38,38,1,1],[W-38,38,-1,1],[38,H-38,1,-1],[W-38,H-38,-1,-1]].forEach(([x,y,dx,dy])=>{ctx.strokeStyle=vc.c;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx*40,y);ctx.stroke();ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+dy*40);ctx.stroke();});
    const LX=isRTL?W-76:76; ctx.textAlign=isRTL?"right":"left";
    ctx.font="bold 48px 'Courier New',monospace"; ctx.fillStyle="#fff"; ctx.fillText("WTH",LX,148);
    ctx.fillStyle="#00ff88"; ctx.shadowColor="#00ff88"; ctx.shadowBlur=10; ctx.fillText(".WTF",isRTL?LX-82:LX+80,148); ctx.shadowBlur=0;
    ctx.font="300 13px 'Courier New',monospace"; ctx.fillStyle="rgba(0,255,136,.42)"; ctx.fillText("KNOWLEDGE. TRUTH. VERIFIED.",LX,172);
    ctx.strokeStyle="rgba(255,255,255,.05)"; ctx.lineWidth=1; ctx.beginPath();ctx.moveTo(76,208);ctx.lineTo(W-76,208);ctx.stroke();
    const bW=260,bH=52,bY=248,bX=isRTL?W-76-bW:76;
    ctx.fillStyle=vc.c+"14"; ctx.beginPath();ctx.roundRect(bX,bY,bW,bH,26);ctx.fill();
    ctx.strokeStyle=vc.c+"45"; ctx.lineWidth=1; ctx.beginPath();ctx.roundRect(bX,bY,bW,bH,26);ctx.stroke();
    ctx.font="bold 20px 'Courier New',monospace"; ctx.fillStyle=vc.c; ctx.textAlign="center"; ctx.fillText(vc.i+"  "+res.verdict,bX+bW/2,bY+33);
    ctx.textAlign=isRTL?"right":"left"; const cx=isRTL?W-76-270:368;
    ctx.font="500 16px 'Courier New',monospace"; ctx.fillStyle="#2a2a42"; ctx.fillText("CONFIDENCE:",cx,bY+22);
    ctx.fillStyle=vc.c; ctx.font="bold 26px 'Courier New',monospace"; ctx.fillText(res.confidence+"%",cx,bY+50);
    ctx.strokeStyle="rgba(255,255,255,.04)"; ctx.lineWidth=1; ctx.beginPath();ctx.moveTo(76,342);ctx.lineTo(W-76,342);ctx.stroke();
    const wrap=(text,mW,lh,sy)=>{ if(!text) return sy; ctx.textAlign=isRTL?"right":"left"; const ws=text.split(" ");let ln="",y=sy; for(const w of ws){const test=ln+w+" ";if(ctx.measureText(test).width>mW&&ln){ctx.fillText(ln.trim(),LX,y);ln=w+" ";y+=lh;}else ln=test;} ctx.fillText(ln.trim(),LX,y); return y; };
    ctx.font="400 12px 'Courier New',monospace"; ctx.fillStyle="#2a2a42"; ctx.fillText("QUESTION",LX,390);
    ctx.font="500 40px Georgia,serif"; ctx.fillStyle="#eeeef4"; const qY=wrap(query,W-152,54,434)+58;
    ctx.font="400 12px 'Courier New',monospace"; ctx.fillStyle="#2a2a42"; ctx.fillText("VERDICT",LX,qY);
    ctx.font="italic 500 30px Georgia,serif"; ctx.fillStyle="#fff"; const aY=wrap('"'+(res.shortAnswer||"")+'"',W-152,46,qY+42)+48;
    ctx.font="300 22px 'Helvetica Neue',sans-serif"; ctx.fillStyle="rgba(165,165,192,.7)"; const eY=wrap(res.fullExplanation||"",W-152,36,aY)+40;
    const srcY=Math.max(eY,1320); ctx.font="400 11px 'Courier New',monospace"; ctx.fillStyle="#2a2a42"; ctx.fillText((res.sources?.length||0)+" SOURCES VERIFIED",LX,srcY);
    (res.sources||[]).slice(0,3).forEach((s,i)=>{ const tc=s.trustLevel==="HIGH"?"#00ff88":s.trustLevel==="MEDIUM"?"#ffaa00":"#ff6060"; const sx=isRTL?W-76-(i+1)*276:76+i*276; ctx.fillStyle=tc+"16"; ctx.beginPath();ctx.roundRect(sx,srcY+12,264,48,7);ctx.fill(); ctx.strokeStyle=tc+"36";ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(sx,srcY+12,264,48,7);ctx.stroke(); ctx.fillStyle=tc;ctx.font="500 11px 'Courier New',monospace";ctx.textAlign="left";ctx.fillText((s.name||"").slice(0,26),sx+12,srcY+40); });
    const barY=Math.max(srcY+90,1515); ctx.fillStyle="rgba(255,255,255,.04)";ctx.beginPath();ctx.roundRect(76,barY,W-152,3,2);ctx.fill(); ctx.fillStyle=vc.c;ctx.shadowColor=vc.c;ctx.shadowBlur=5;ctx.beginPath();ctx.roundRect(76,barY,(W-152)*res.confidence/100,3,2);ctx.fill();ctx.shadowBlur=0;
    ctx.fillStyle="#08080e"; ctx.fillRect(0,H-148,W,148);
    ctx.strokeStyle="rgba(255,255,255,.04)";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(38,H-148);ctx.lineTo(W-38,H-148);ctx.stroke();
    ctx.strokeStyle=vc.c+"40";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(38,H-34);ctx.lineTo(W-38,H-34);ctx.stroke();
    ctx.textAlign=isRTL?"right":"left"; ctx.font="bold 30px 'Courier New',monospace"; ctx.fillStyle="#fff"; ctx.fillText("WTH",LX,H-86);
    ctx.fillStyle="#00ff88";ctx.shadowColor="#00ff88";ctx.shadowBlur=7;ctx.fillText(".WTF",isRTL?LX-64:LX+65,H-86);ctx.shadowBlur=0;
    ctx.font="300 12px 'Courier New',monospace";ctx.fillStyle="rgba(0,255,136,.36)";ctx.fillText("KNOWLEDGE. TRUTH. VERIFIED.",LX,H-60);
    ctx.font="400 12px 'Courier New',monospace";ctx.fillStyle="#2a2a42";ctx.textAlign=isRTL?"left":"right";ctx.fillText(url,isRTL?76:W-76,H-86);
    ctx.font="300 10px 'Courier New',monospace";ctx.fillStyle="rgba(255,255,255,.14)";ctx.fillText(ts,isRTL?76:W-76,H-60);
    ctx.save();ctx.globalAlpha=.014;ctx.font="bold 175px 'Courier New',monospace";ctx.fillStyle="#fff";ctx.textAlign="center";ctx.fillText("WTH.WTF",W/2,H/2+36);ctx.restore();
  } catch(e) { console.warn("Card draw (non-fatal):",e.message); }
}

/* ══════════════════════════════════════════════════════════════
   SHARE MODAL
══════════════════════════════════════════════════════════════ */
function ShareModal({ res, query, vc, url, isRTL, t, onClose }) {
  const cvs=useRef(null), [rdy,setRdy]=useState(false), [cpy,setCpy]=useState(false);
  const ts=mkStamp();
  useEffect(()=>{ if(!cvs.current) return; const tm=setTimeout(()=>{ drawCard(cvs.current,res,query,vc,url,ts,isRTL); setRdy(true); },80); return()=>clearTimeout(tm); },[]);
  const dl=()=>{ try{const a=document.createElement("a");a.download="wthwtf-"+mkId(query)+".png";a.href=cvs.current.toDataURL("image/png");a.click();}catch{} };
  const cp=()=>{ const done=()=>{setCpy(true);setTimeout(()=>setCpy(false),2400);}; navigator.clipboard?.writeText(url).then(done).catch(()=>{ try{const ta=document.createElement("textarea");ta.value=url;ta.style.cssText="position:fixed;opacity:0";document.body.appendChild(ta);ta.select();document.execCommand("copy");document.body.removeChild(ta);done();}catch{} }); };
  const enc=encodeURIComponent;
  const tweetTxt = enc('"'+query+'"\n\nWTH.WTF: '+res.verdict+' ('+res.confidence+'%)\n'+res.shortAnswer+'\n\n'+url);
  const waTxt = enc('"'+query+'" → '+res.verdict+'\n'+url);
  const links=[{l:"𝕏  Twitter",c:"#1d9bf0",h:"https://twitter.com/intent/tweet?text="+tweetTxt},{l:"f  Facebook",c:"#1877f2",h:"https://facebook.com/sharer/sharer.php?u="+enc(url)},{l:"W  WhatsApp",c:"#25d366",h:"https://wa.me/?text="+waTxt},{l:"D  Discord",c:"#5865f2",h:url},{l:"⊕  TikTok",c:"#ff0050",h:url},{l:"◉  Instagram",c:"#e1306c",h:url}];
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.9)",backdropFilter:"blur(18px)",WebkitBackdropFilter:"blur(18px)",zIndex:990,display:"flex",alignItems:"center",justifyContent:"center",padding:14,animation:"fi .18s ease"}} onClick={onClose} role="dialog" aria-modal="true" dir={isRTL?"rtl":"ltr"}>
      <div style={{background:D.s1,border:"1px solid "+D.b2,borderRadius:18,padding:"22px 20px 18px",maxWidth:520,width:"100%",maxHeight:"92vh",overflowY:"auto"}} onClick={e=>e.stopPropagation()}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16}}>
          <div><div style={{fontSize:15,fontWeight:500,color:D.t1,marginBottom:3}}>{t.sh}</div><div style={{fontSize:10,fontFamily:D.fm,color:D.t3,wordBreak:"break-all"}}>{url}</div></div>
          <button onClick={onClose} style={{color:D.t3,fontSize:18,lineHeight:1,padding:"0 4px",marginLeft:10}}>✕</button>
        </div>
        <div style={{position:"relative",marginBottom:12,borderRadius:11,overflow:"hidden",border:"1px solid "+D.b1}}>
          {!rdy&&<div style={{height:200,background:D.s2,borderRadius:11}}/>}
          <canvas ref={cvs} style={{width:"100%",display:rdy?"block":"none"}}/>
          {rdy&&<div style={{position:"absolute",top:7,right:7,fontSize:9,fontFamily:D.fm,color:"rgba(255,255,255,.25)",background:"rgba(0,0,0,.55)",padding:"2px 7px",borderRadius:100}}>1080×1920</div>}
        </div>
        <div style={{display:"flex",gap:8,marginBottom:14}}>
          <button onClick={dl} style={{flex:1,padding:"10px 0",background:vc.c+"12",border:"1px solid "+vc.c+"35",borderRadius:10,color:vc.c,fontSize:12,fontFamily:D.fm,fontWeight:600,cursor:"pointer"}}>{t.dl}</button>
          <button onClick={cp} style={{flex:1,padding:"10px 0",background:D.s2,border:"1px solid "+(cpy?D.ac+"48":D.b2),borderRadius:10,color:cpy?D.ac:D.t1,fontSize:12,cursor:"pointer",transition:"all .18s"}}>{cpy?t.cpd:t.cp}</button>
        </div>
        <div style={{fontSize:9,fontFamily:D.fm,color:D.t3,letterSpacing:".16em",marginBottom:9}}>{t.son}</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:6,marginBottom:14}}>
          {links.map(sl=><a key={sl.l} href={sl.h} target="_blank" rel="noopener noreferrer" style={{display:"flex",alignItems:"center",justifyContent:"center",gap:4,padding:"9px 4px",background:sl.c+"0d",border:"1px solid "+sl.c+"22",borderRadius:9,color:sl.c,fontSize:11,fontWeight:500,textDecoration:"none",transition:"transform .15s"}} onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-2px)";}} onMouseLeave={e=>{e.currentTarget.style.transform="none";}}>{sl.l}</a>)}
        </div>
        <div style={{fontSize:11,color:D.t3,lineHeight:1.6,padding:"11px 13px",background:D.s2,borderRadius:10,borderLeft:"2px solid "+vc.c+"35"}}>
          <span style={{color:vc.c,fontFamily:D.fm,fontSize:9,letterSpacing:".12em"}}>{t.tip} </span>
          Download for Instagram Stories & TikTok. Watermark links back to your result.
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   CSS
══════════════════════════════════════════════════════════════ */
const CSS=`
@import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body{background:#050507;color:#eeeef4;font-family:'DM Sans','Helvetica Neue',Arial,sans-serif;overflow-x:hidden;-webkit-font-smoothing:antialiased}
::selection{background:rgba(0,255,136,.16)}
::-webkit-scrollbar{width:3px}::-webkit-scrollbar-thumb{background:#1a1a24;border-radius:2px}
input,button{font-family:inherit}input:focus,button:focus-visible{outline:none}button{cursor:pointer;border:none;background:none;color:inherit}a{text-decoration:none}svg{display:block}
@keyframes fi{from{opacity:0}to{opacity:1}}
@keyframes su{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
@keyframes blink{0%,49%{opacity:1}50%,100%{opacity:0}}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.18}}
@keyframes sp{to{transform:rotate(360deg)}}
@keyframes fl{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
@keyframes lp{0%,100%{filter:drop-shadow(0 0 5px rgba(0,255,136,.4))}50%{filter:drop-shadow(0 0 14px rgba(0,255,136,.82))}}
@keyframes gl{0%,100%{box-shadow:0 0 0 transparent}50%{box-shadow:var(--vg,0 0 22px rgba(0,255,136,.1))}}
.gbg{background-image:linear-gradient(rgba(255,255,255,.013)1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.013)1px,transparent 1px);background-size:56px 56px}
.sw:focus-within{border-color:rgba(0,255,136,.32)!important;box-shadow:0 0 0 1px rgba(0,255,136,.2),0 0 28px rgba(0,255,136,.06)!important}
.sb{transition:background .18s,opacity .18s}.sb:hover:not(:disabled){background:#00e87a!important}
.chip{transition:all .16s}.chip:hover{border-color:rgba(0,255,136,.36)!important;color:#00ff88!important;background:rgba(0,255,136,.04)!important;transform:translateY(-1px)}
.tb{transition:all .16s}.tb:hover{color:#eeeef4!important}
.vc{animation:gl 5s ease infinite}
.sl{transition:all .16s}.sl:hover{opacity:.88!important;transform:translateY(-1px)}
.nb{transition:all .16s}.nb:hover{border-color:rgba(255,255,255,.18)!important;color:#eeeef4!important}
.pay-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
@media(max-width:520px){.hm{display:none!important}.pay-grid{grid-template-columns:1fr!important}}
@media(prefers-reduced-motion:reduce){*{animation-duration:.001ms!important;transition-duration:.001ms!important}}
`;

/* ══════════════════════════════════════════════════════════════
   MAIN ENGINE
══════════════════════════════════════════════════════════════ */
function Engine({ pro, onUpgrade }) {
  const [q,setQ]=useState(""), [sub,setSub]=useState(""), [res,setRes]=useState(null);
  const [loading,setLoading]=useState(false), [tab,setTab]=useState("a");
  const [modal,setModal]=useState(false), [stage,setStage]=useState(0), [lang,setLang]=useState("en");
  const [showLimit,setShowLimit]=useState(false);
  const inp=useRef(null), abortRef=useRef(null), stmRef=useRef(null);

  const isRTL=useMemo(()=>RTL.has(lang),[lang]);
  const t=useMemo(()=>T[lang]||T.en,[lang]);
  const hints=useMemo(()=>HINTS[lang]||HINTS.en,[lang]);
  const vc=useMemo(()=>res?(VV[res.verdict]||VV.UNCONFIRMED):null,[res]);
  const sUrl=useMemo(()=>sub?getShareUrl(sub):"",[sub]);
  const hasRes=!!res&&!loading;

  useEffect(()=>{ document.documentElement.dir=isRTL?"rtl":"ltr"; document.documentElement.lang=lang; },[isRTL,lang]);
  useEffect(()=>{
    if(stmRef.current) clearInterval(stmRef.current);
    if(!loading){setStage(0);return;}
    let i=0; setStage(0);
    stmRef.current=setInterval(()=>{i=(i+1)%t.st.length;setStage(i);},1050);
    return()=>clearInterval(stmRef.current);
  },[loading,t]);
  useEffect(()=>{
    const fn=e=>{ if(e.key==="/"&&document.activeElement!==inp.current&&document.activeElement?.tagName!=="INPUT"){e.preventDefault();inp.current?.focus();} if(e.key==="Escape") setModal(false); };
    window.addEventListener("keydown",fn); return()=>window.removeEventListener("keydown",fn);
  },[]);

  const search=useCallback(async(qv)=>{
    const raw=(qv!==undefined?qv:q).trim();
    if(!raw||loading) return;

    // Free tier limit check
    if (!pro && freeRemaining()<=0) { setShowLimit(true); return; }

    try{abortRef.current?.abort();}catch{}
    const ac=new AbortController(); abortRef.current=ac;
    const dl=detectLang(raw); setLang(dl);
    setSub(raw); setLoading(true); setRes(null); setTab("a");

    // Count free usage
    if (!pro) incFreeCount();

    try {
      const resp = await callAI({
        model:"claude-sonnet-4-20250514",
        max_tokens:1024,
        system:buildPrompt(dl),
        messages:[{role:"user",content:raw}],
      }, ac.signal);

      const data = await resp.json();
      const txt = Array.isArray(data.content)?data.content.map(b=>typeof b.text==="string"?b.text:"").join("").trim():"";
      if (!txt) throw new Error("Empty");
      const parsed = parseAI(txt);
      if (!parsed) throw new Error("Parse failed");
      setRes(parsed);
    } catch(e) {
      if (e.name==="AbortError") return;
      // NEVER show raw error to user — show a graceful verdict instead
      setRes({
        verdict:"UNCONFIRMED",
        confidence:0,
        shortAnswer:"Our servers are busy right now. Please try again in a moment.",
        fullExplanation:"The verification system is temporarily unavailable. This is not a reflection of the claim — please try your search again. If the issue persists, check your internet connection.",
        whyThisVerdict:"The AI engine could not process this request at this time.",
        sources:[{name:"WTH.WTF",title:"Retry your search",url:"https://wth.wtf",trustLevel:"HIGH"}],
        funFact:"WTH.WTF processes millions of fact-checks. Occasional delays are normal — just try again!",
        searchQuery:raw,
      });
    } finally {
      setLoading(false);
    }
  },[q,loading,pro]);

  const reset=useCallback(()=>{ try{abortRef.current?.abort();}catch{}  setRes(null);setQ("");setSub("");setLoading(false);setModal(false); setTimeout(()=>inp.current?.focus(),60); },[]);

  // Free tier remaining display
  const remaining = pro ? null : freeRemaining();

  return (
    <div className="gbg" style={{minHeight:"100vh",background:D.bg,paddingBottom:90}} dir={isRTL?"rtl":"ltr"}>
      {/* ── NAV ── */}
      <nav style={{position:"sticky",top:0,zIndex:300,height:54,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 16px",background:"rgba(5,5,7,.96)",backdropFilter:"blur(22px)",WebkitBackdropFilter:"blur(22px)",borderBottom:"1px solid "+D.b1}}>
        <button onClick={reset} style={{padding:0}}><Logo sz={23} text/></button>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <span className="hm" style={{fontSize:9,fontFamily:D.fm,color:D.t3,letterSpacing:".24em"}}>VERDICT ENGINE v5</span>
          {pro ? (
            <div style={{background:"rgba(0,255,136,.1)",border:"1px solid rgba(0,255,136,.25)",borderRadius:100,padding:"2px 10px",display:"flex",alignItems:"center",gap:5}}>
              <div style={{width:4,height:4,borderRadius:"50%",background:D.ac}}/>
              <span style={{fontSize:9,fontFamily:D.fm,color:D.ac,letterSpacing:".12em"}}>PRO · {t.unlimitedTag}</span>
            </div>
          ) : (
            <button onClick={onUpgrade} style={{background:"rgba(255,170,0,.08)",border:"1px solid rgba(255,170,0,.25)",borderRadius:100,padding:"2px 10px",display:"flex",alignItems:"center",gap:5,cursor:"pointer",transition:"all .15s"}} onMouseEnter={e=>{e.currentTarget.style.background="rgba(255,170,0,.15)";}} onMouseLeave={e=>{e.currentTarget.style.background="rgba(255,170,0,.08)";}}>
              <span style={{fontSize:9,fontFamily:D.fm,color:"#ffaa00",letterSpacing:".12em"}}>FREE · {remaining} left · Upgrade</span>
            </button>
          )}
        </div>
        <div style={{display:"flex",alignItems:"center",gap:11}}>
          {SOCIALS.map(s=><a key={s.l} href={s.u} target="_blank" rel="noopener noreferrer" className="sl" aria-label={s.l} style={{color:s.c,opacity:.42,display:"flex"}}>{s.svg}</a>)}
          <div style={{display:"flex",alignItems:"center",gap:5}}>
            <div style={{width:5,height:5,borderRadius:"50%",background:D.ac,animation:"pulse 2.6s infinite"}}/>
            <span style={{fontSize:9,fontFamily:D.fm,color:D.t3,letterSpacing:".16em"}}>{t.live}</span>
          </div>
        </div>
      </nav>

      <div style={{maxWidth:720,margin:"0 auto",padding:hasRes?"20px 15px 38px":"56px 15px 32px"}}>
        {/* HERO */}
        {!hasRes&&!loading&&(
          <div style={{textAlign:"center",marginBottom:36,animation:"su .5s ease both"}} dir={isRTL?"rtl":"ltr"}>
            <div style={{display:"flex",justifyContent:"center",marginBottom:20,animation:"fl 3.2s ease infinite"}}><Logo sz={58} text tag pulse tagTxt={t.tag}/></div>
            <p style={{fontSize:14,color:D.t2,lineHeight:1.8,maxWidth:400,margin:"0 auto",fontStyle:"italic"}}>{t.h1}<br/>{t.h2}</p>
            {!pro && <div style={{marginTop:12,fontSize:11,color:D.t3}}>{remaining} {t.freeLeft}</div>}
          </div>
        )}

        {hasRes&&<div style={{marginBottom:12,fontSize:10,fontFamily:D.fm,color:"#1c1c2e",wordBreak:"break-all"}}>{sUrl}</div>}

        {/* SEARCH BAR */}
        <div style={{marginBottom:hasRes?20:15}}>
          <div className="sw" style={{display:"flex",alignItems:"center",background:D.s1,border:"1px solid "+D.b2,borderRadius:13,overflow:"hidden",transition:"border-color .28s,box-shadow .28s",boxShadow:loading?"0 0 0 1px "+D.ac+"28,0 0 28px "+D.ac+"08":"none"}}>
            <div style={{padding:"0 12px",flexShrink:0,display:"flex",alignItems:"center"}}>
              {loading?<span style={{fontSize:14,color:D.ac,animation:"sp 1.1s linear infinite",display:"inline-block",lineHeight:1}}>◌</span>:<span style={{fontSize:14,color:D.t3,lineHeight:1}}>⌖</span>}
            </div>
            <input ref={inp} value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();search();}}}
              placeholder={t.ph} aria-label={t.ph} dir={isRTL?"rtl":"ltr"} autoComplete="off" autoCorrect="off" spellCheck={false}
              style={{flex:1,background:"transparent",border:"none",padding:"16px 0",fontSize:14,color:D.t1,minWidth:0}}/>
            {q&&!loading&&<button onClick={()=>{setQ("");inp.current?.focus();}} style={{padding:"0 9px",color:D.t3,fontSize:15,lineHeight:1}}>✕</button>}
            <button className="sb" onClick={()=>search()} disabled={loading||!q.trim()}
              style={{margin:5,padding:"9px 16px",background:loading?"transparent":D.ac,border:loading?"1px solid "+D.ac+"32":"none",borderRadius:10,color:loading?D.ac:"#000",fontSize:11,fontFamily:D.fm,fontWeight:700,letterSpacing:".07em",opacity:(!q.trim()&&!loading)?.28:1,whiteSpace:"nowrap",flexShrink:0}}>
              {loading?"•••":(isRTL?"← بحث":"SEARCH →")}
            </button>
          </div>
        </div>

        <Ad1 id="top" label={t.sp}/>
        {loading&&<Orb stage={stage} stages={t.st}/>}

        {/* SUGGESTIONS */}
        {!hasRes&&!loading&&(
          <div style={{animation:"su .5s ease .08s both"}}>
            <div style={{fontSize:9,color:D.t3,fontFamily:D.fm,letterSpacing:".22em",marginBottom:11,textAlign:"center"}}>{t.try}</div>
            <div style={{display:"flex",flexWrap:"wrap",gap:6,justifyContent:"center"}}>
              {hints.map(h=><button key={h} className="chip" onClick={()=>{setQ(h);search(h);}} style={{padding:"6px 13px",background:D.s1,border:"1px solid "+D.b1,borderRadius:100,fontSize:11,color:D.t2,lineHeight:1.4}}>{h}</button>)}
            </div>
          </div>
        )}

        {/* RESULTS */}
        {hasRes&&vc&&(
          <div style={{animation:"su .38s ease both"}} dir={isRTL?"rtl":"ltr"}>
            {/* VERDICT CARD */}
            <div className="vc" style={{"--vg":"0 0 22px "+vc.gl,background:D.s1,border:"1px solid "+vc.bd,borderRadius:18,padding:"20px 20px 17px",marginBottom:11,boxShadow:"0 0 50px "+vc.gl}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:8,marginBottom:13,flexWrap:"wrap"}}>
                <div style={{display:"flex",gap:7,alignItems:"center",flexWrap:"wrap",flex:1,minWidth:0}}>
                  <div style={{display:"inline-flex",alignItems:"center",gap:6,background:vc.bg,border:"1px solid "+vc.bd,borderRadius:100,padding:"4px 12px",flexShrink:0}}>
                    <span style={{fontSize:12,color:vc.c,fontWeight:700}}>{vc.i}</span>
                    <span style={{fontSize:10,fontFamily:D.fm,color:vc.c,fontWeight:700,letterSpacing:".14em"}}>{res.verdict}</span>
                  </div>
                  <span style={{fontSize:10,color:D.t3,fontStyle:"italic",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:240}}>&ldquo;{sub}&rdquo;</span>
                </div>
                <button onClick={()=>setModal(true)} style={{display:"flex",alignItems:"center",gap:5,padding:"6px 12px",background:D.s2,border:"1px solid "+D.b2,borderRadius:9,color:D.t2,fontSize:10,fontFamily:D.fm,letterSpacing:".1em",flexShrink:0,transition:"border-color .16s",cursor:"pointer"}} onMouseEnter={e=>e.currentTarget.style.borderColor="rgba(255,255,255,.2)"} onMouseLeave={e=>e.currentTarget.style.borderColor=D.b2}>↗ {t.sh}</button>
              </div>
              <div style={{fontFamily:D.fd,fontSize:"clamp(16px,2.6vw,23px)",color:D.t1,lineHeight:1.38,fontStyle:"italic",marginBottom:16}}><TW text={res.shortAnswer} speed={18}/></div>
              <Bar val={res.confidence} color={vc.c} label={t.con}/>
            </div>

            <Ad1 id="mid" label={t.sp}/>

            {/* TABS */}
            <div style={{display:"flex",gap:2,background:D.s1,borderRadius:11,padding:"3px",marginBottom:12}}>
              {[{k:"a",l:t.a},{k:"s",l:t.s+" ("+(res.sources?.length||0)+")"},{k:"w",l:t.w}].map(({k,l})=>(
                <button key={k} className="tb" onClick={()=>setTab(k)} style={{flex:1,padding:"8px 0",borderRadius:9,fontSize:10,fontFamily:D.fm,letterSpacing:".1em",background:tab===k?D.s3:"transparent",color:tab===k?D.t1:D.t3,border:tab===k?"1px solid "+D.b2:"1px solid transparent"}}>{l}</button>
              ))}
            </div>

            {tab==="a"&&(<div style={{animation:"fi .2s ease"}}><div style={{background:D.s1,border:"1px solid "+D.b1,borderRadius:14,padding:"16px 18px",marginBottom:10}}><div style={{fontSize:9,fontFamily:D.fm,color:D.t3,letterSpacing:".18em",marginBottom:10}}>{t.exp}</div><p style={{fontSize:14,color:"#c0c0d6",lineHeight:1.88}}>{res.fullExplanation}</p></div>{res.funFact&&(<div style={{background:D.ac+"06",border:"1px solid "+D.ac+"14",borderRadius:14,padding:"14px 18px"}}><div style={{display:"flex",alignItems:"center",gap:6,marginBottom:7}}><span style={{fontSize:12,color:D.ac}}>◈</span><span style={{fontSize:9,fontFamily:D.fm,color:D.ac,letterSpacing:".18em"}}>{t.ff}</span></div><p style={{fontSize:13,color:"#9090b8",lineHeight:1.75}}>{res.funFact}</p></div>)}</div>)}
            {tab==="s"&&(<div style={{animation:"fi .2s ease"}}>{res.sources?.length>0?<div style={{display:"flex",gap:9,overflowX:"auto",paddingBottom:8,marginBottom:10,WebkitOverflowScrolling:"touch"}}>{res.sources.map((s,i)=><SrcCard key={i} src={s} i={i}/>)}</div>:<div style={{padding:16,background:D.s1,border:"1px solid "+D.b1,borderRadius:12,color:D.t3,fontSize:13,textAlign:"center"}}>No sources available.</div>}<div style={{background:D.s1,border:"1px solid "+D.b1,borderRadius:12,padding:"14px 17px"}}><div style={{fontSize:9,fontFamily:D.fm,color:D.t3,letterSpacing:".16em",marginBottom:7}}>{t.meth}</div><p style={{fontSize:12,color:"#4a4a62",lineHeight:1.75}}>Prioritizes peer-reviewed journals, government databases, and established news. HIGH = primary · MEDIUM = reputable · LOW = anecdotal.</p></div></div>)}
            {tab==="w"&&(<div style={{animation:"fi .2s ease"}}><div style={{background:D.s1,border:"1px solid "+D.b1,borderRadius:14,padding:"16px 18px",marginBottom:10}}><div style={{fontSize:9,fontFamily:D.fm,color:D.t3,letterSpacing:".18em",marginBottom:10}}>{t.reas}</div><p style={{fontSize:14,color:"#c0c0d6",lineHeight:1.88}}>{res.whyThisVerdict}</p></div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>{[{lb:t.vrd,v:res.verdict,c:vc.c,big:true},{lb:t.con,v:res.confidence+"%",c:vc.c,big:true},{lb:t.sc,v:res.sources?.length||0,c:D.ac,big:true},{lb:t.ql,v:res.searchQuery||sub,c:D.t2,big:false}].map(({lb,v,c,big})=>(<div key={lb} style={{background:D.s1,border:"1px solid "+D.b1,borderRadius:12,padding:"12px 14px"}}><div style={{fontSize:9,fontFamily:D.fm,color:D.t3,letterSpacing:".13em",marginBottom:6}}>{lb}</div><div style={{fontSize:big?17:11,fontFamily:big?D.fm:D.fb,fontWeight:500,color:c,lineHeight:1.3,wordBreak:"break-word"}}>{v}</div></div>))}</div></div>)}

            <div style={{marginTop:20,display:"flex",flexDirection:"column",alignItems:"center",gap:10,padding:"18px 16px",background:D.s1,border:"1px solid "+D.b1,borderRadius:15}}>
              <Logo sz={19} text/>
              <p style={{fontSize:12,color:D.t3,textAlign:"center"}}>{t.every}</p>
              <button className="nb" onClick={reset} style={{padding:"7px 20px",background:"transparent",border:"1px solid "+D.b2,borderRadius:9,color:D.t2,fontSize:10,fontFamily:D.fm,letterSpacing:".1em"}}>{t.new}</button>
            </div>
          </div>
        )}
      </div>

      <footer style={{borderTop:"1px solid "+D.b1,padding:"24px 16px 18px",textAlign:"center"}} dir={isRTL?"rtl":"ltr"}>
        <div style={{display:"flex",justifyContent:"center",marginBottom:12}}><Logo sz={21} text tag tagTxt={t.tag}/></div>
        <div style={{display:"flex",justifyContent:"center",gap:16,marginBottom:12}}>{SOCIALS.map(s=><a key={s.l} href={s.u} target="_blank" rel="noopener noreferrer" className="sl" style={{display:"flex",alignItems:"center",gap:5,color:s.c,opacity:.32,fontSize:10,fontFamily:D.fm}}>{s.svg}<span>{s.l}</span></a>)}</div>
        <p style={{fontSize:9,color:"#181822",fontFamily:D.fm,letterSpacing:".12em"}}>AI-POWERED · LIVE SOURCES · NO BS · © 2025 WTH.WTF</p>
        <p style={{fontSize:9,color:"#101018",fontFamily:D.fm,marginTop:4,letterSpacing:".08em"}}>Created by Abdennour Khalifa · Knowledge. Truth. Verified.</p>
      </footer>

      <Ad2/><Ad3 label={t.sp}/>
      {modal&&res&&vc&&<ShareModal res={res} query={sub} vc={vc} url={sUrl} isRTL={isRTL} t={t} onClose={()=>setModal(false)}/>}
      {showLimit&&<LimitWall onUpgrade={()=>{setShowLimit(false);onUpgrade();}} lang={lang}/>}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   ROOT
══════════════════════════════════════════════════════════════ */
export default function App() {
  // null = show paywall, false = free mode, true = pro mode
  const [access, setAccess] = useState(()=> isPro() ? true : null);

  const handleAccess = useCallback((proMode=true) => {
    setAccess(proMode ? true : false);
  },[]);

  const goUpgrade = useCallback(()=>{ setAccess(null); },[]);

  return (
    <>
      <style>{CSS}</style>
      {access === null && <Paywall onAccess={handleAccess}/>}
      {access !== null && <Engine pro={access===true} onUpgrade={goUpgrade}/>}
    </>
  );
}

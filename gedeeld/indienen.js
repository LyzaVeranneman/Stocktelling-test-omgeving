// Indienen per maand + duidelijke melding "Automatisch opgeslagen".
// Gebruikt door stocktelling/ en kassa/. Zet vóór dit script: window.INDIENEN_DEEL = "stock" of "kassa".
// - stock: tijdstip in de maandgegevens (data.ingediend / data.gewijzigd)
// - kassa: tijdstip in het kassadeel (data.kassa.ingediend / data.kassa.gewijzigd)
// Het hotel dient in; beheerders zien de status. Wijzigt het hotel na het indienen nog iets,
// dan wordt dat bijgehouden ("nadien gewijzigd") en kan het opnieuw indienen.
(function(){
var DEEL=window.INDIENEN_DEEL==="kassa"?"kassa":"stock";
function $(i){return document.getElementById(i)}
function fdt(s){var d=new Date(s);return !s||isNaN(d)?"":d.toLocaleString("nl-BE",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}
function tijd(){return new Date().toLocaleTimeString("nl-BE",{hour:"2-digit",minute:"2-digit"})}
function deel(m,maak){if(!m)return null;if(DEEL==="stock")return m;if(!m.kassa||typeof m.kassa!=="object"){if(!maak)return null;m.kassa={}}return m.kassa}
function changedAfter(p){return !!(p&&p.ingediend&&p.gewijzigd&&p.gewijzigd>p.ingediend)}
function inView(){return (typeof allView!=="undefined"&&allView)||(typeof impView!=="undefined"&&impView)||(typeof catView!=="undefined"&&catView)}

// ---- Melding "Automatisch opgeslagen" ----
var css=document.createElement("style");
css.textContent="#st.ok{color:var(--pos,#15803d);font-weight:600}#st.bezig{color:var(--mut)}#st.fout{color:var(--bad,#b91c1c);font-weight:600}"+
"#subinfo.ok{color:var(--pos,#15803d)}#subinfo.warn{color:#b45309}#subinfo.neg{color:var(--bad,#b91c1c)}";
document.head.appendChild(css);
window.status=function(){
var d=Object.keys(dirty).some(function(k){return dirty[k]}),e=$("st");if(!e)return;
e.className=d?"bezig":"ok";e.textContent=d?"Opslaan…":"✓ Automatisch opgeslagen ("+tijd()+")";
};
var oldErr=window.showErr;
window.showErr=function(x){if(oldErr)oldErr(x);var e=$("st");if(e){e.className="fout";e.textContent="⚠ Opslaan mislukt"+(x&&x.code?" ("+x.code+")":"")+". Controleer je verbinding."}};

// ---- Knop en status ----
var meta=document.querySelector(".card.meta");
if(meta){var w=document.createElement("div");w.innerHTML='<label>Indienen</label><button id="indbtn" class="p" hidden>Indienen</button> <span id="subinfo" class="hint"></span>';meta.appendChild(w)}

function subUi(){
var b=$("indbtn"),i=$("subinfo");if(!b||!i)return;
var m=(typeof cm!=="undefined"&&cm&&S.months[cm])?S.months[cm]:null;
if(!m||!hid||inView()){b.hidden=true;i.textContent="";i.className="hint";return}
var p=deel(m,false)||{},ch=changedAfter(p);
i.className="hint "+(p.ingediend?(ch?"warn":"ok"):"");
i.textContent=p.ingediend?"✓ Ingediend op "+fdt(p.ingediend)+(ch?" · nadien gewijzigd op "+fdt(p.gewijzigd)+(isAdmin?"":", dien opnieuw in"):""):(isAdmin?"Nog niet ingediend door het hotel":"Nog niet ingediend");
b.hidden=isAdmin||!canWrite||lockedFor(cm);b.disabled=false;b.removeAttribute("data-sure");
b.textContent=p.ingediend?"Opnieuw indienen":"Indienen";
}
window.indienenUi=subUi;

function check(m){
if(DEEL==="kassa")return (typeof hasVal==="function"&&!hasVal(Object.assign({},m.kassa||{},{ingediend:"",gewijzigd:""})))?{stop:"Er is voor deze maand nog niets ingevuld in de kassa."}:{};
if(typeof warnCount==="function"&&typeof curCats==="function"){
var W=curCats().reduce(function(a,c){return a+warnCount(c)},0);
if(W)return{stop:"Bevestig eerst de "+W+" rode product"+(W>1?"en":"")+" (waarde eind te hoog)."};
var E=0;curCats().forEach(function(c){((m.cats||{})[c]||[]).forEach(function(it){if(String(it.e==null?"":it.e).trim()==="")E++})});
if(E)return{warn:E+" product"+(E>1?"en hebben":" heeft")+" nog geen eindvoorraad."};
}
return{};
}
function submit(){
var b=$("indbtn"),i=$("subinfo"),m=S.months[cm];
if(isAdmin||!m||!canWrite||lockedFor(cm))return;
var c=check(m);
if(c.stop){i.className="hint neg";i.textContent=c.stop;return}
if(!b.getAttribute("data-sure")){
b.setAttribute("data-sure","1");b.textContent="Zeker indienen?";
i.className="hint "+(c.warn?"neg":"");
i.textContent=(c.warn?c.warn+" ":"")+"Klik nogmaals om "+(DEEL==="kassa"?"de kassa":"de telling")+" van "+label(cm)+" in te dienen.";
return}
var p=deel(m,true);p.ingediend=new Date().toISOString();delete p.gewijzigd;
scheduleSave(cm);subUi();
}
document.addEventListener("click",function(e){if(e.target&&e.target.id==="indbtn")submit()});

// Een wijziging door het hotel na het indienen wordt bijgehouden.
function touched(e){
if(isAdmin||!e.target||!e.target.closest)return;
if(!e.target.closest("#view")&&e.target.id!=="datum")return;
var m=(cm&&S.months[cm])||null,p=deel(m,false);
if(p&&p.ingediend){p.gewijzigd=new Date().toISOString();setTimeout(subUi,0)}
}
document.addEventListener("input",touched,true);
document.addEventListener("click",function(e){if(e.target&&e.target.closest&&e.target.closest("#view button[data-del],#view button[data-ok]"))touched(e)},true);

var oldShow=window.show;
window.show=function(){var r=oldShow.apply(this,arguments);subUi();return r};
// Was de pagina al geladen voor dit script startte? Dan nu meteen bijwerken,
// en ook telkens wanneer de inhoud opnieuw getekend wordt.
subUi();try{if(typeof cm!=="undefined"&&cm)window.status()}catch(e){}
var v=$("view");if(v&&window.MutationObserver)new MutationObserver(function(){subUi()}).observe(v,{childList:true});
})();

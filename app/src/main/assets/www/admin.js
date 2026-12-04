function exportLinebetJSON(){
  var d=(document.getElementById("api_d")||{}).value||dayOff(0);
  var payload=PronomaxAPI.exportLinebetPayload(d);
  var blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
  var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="pronomax-linebet-"+d+".json";a.click();
}

var APIMSG="",APIERR=false,APIBUSY=false;
function apiUpd(k,val){APICFG[k]=val;apiSaveCfg();if(k==="provider")render()}
function apiTestBtn(){
  var d=(document.getElementById("api_d")||{}).value||dayOff(0);
  APIBUSY=true;APIERR=false;APIMSG="Test de connexion en cours...";render();
  PronomaxAPI.testConnection(d).then(function(res){
    APIERR=false;APIMSG="Connexion réussie ("+res.ms+" ms) · "+res.count+" match(s) détecté(s).";
  }).catch(function(e){
    APIERR=true;APIMSG="Échec connexion : "+(e.message||"Erreur réseau / CORS");
  }).then(function(){APIBUSY=false;render()});
}
function apiSyncBtn(){
  var d=(document.getElementById("api_d")||{}).value||dayOff(0);
  APIBUSY=true;APIERR=false;APIMSG="Synchronisation en cours...";render();
  PronomaxAPI.syncDate(d).then(function(res){
    APIERR=false;APIMSG="Synchronisé : "+res.added+" ajouté(s), "+res.updated+" mis à jour (sur "+res.total+").";
  }).catch(function(e){
    APIERR=true;APIMSG="Échec synchro : "+(e.message||"Erreur");
  }).then(function(){APIBUSY=false;render()});
}
function exportBackup(){
  var payload={exportedAt:new Date().toISOString(),matches:M,cotepro:CP,promax:PM,winwin:WW};
  var blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
  var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="pronomax-backup-"+dayOff(0)+".json";a.click();
}
function importBackup(inp){
  var f=inp.files[0];if(!f)return;
  var r=new FileReader();
  r.onload=function(){
    try{
      var j=JSON.parse(r.result);
      if(Array.isArray(j.matches)){M=j.matches;save()}
      if(Array.isArray(j.cotepro)){CP=j.cotepro;saveCP()}
      if(Array.isArray(j.promax)){PM=j.promax;savePM()}
      if(Array.isArray(j.winwin)){WW=j.winwin;saveWW()}
      pmAlert("Sauvegarde restaurée !");render();
    }catch(e){pmAlert("Fichier JSON invalide.")}
  };
  r.readAsText(f);
}
function apiProCard(){
  var pv=APICFG.provider||"api-football";
  return '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h2 style="margin:0">🔌 Connecteur API Professionnel</h2><span class="api-status"><span class="api-dot"></span>'+esc(pv.toUpperCase())+'</span></div>'+
    '<p style="font-size:13px;color:var(--mu);margin:8px 0">Branchez votre propre API REST (ou API-Football, Football-Data, TheSportsDB) pour synchroniser automatiquement les matchs, scores finaux et statistiques.</p>'+
    '<label>Fournisseur API</label><select onchange="apiUpd(\'provider\',this.value)">'+
      '<option value="api-football"'+(pv==="api-football"?" selected":"")+'>API-Football (v3.football.api-sports.io)</option>'+
      '<option value="football-data"'+(pv==="football-data"?" selected":"")+'>Football-Data.org (v4)</option>'+
      '<option value="thesportsdb"'+(pv==="thesportsdb"?" selected":"")+'>TheSportsDB</option>'+
      '<option value="linebet"'+(pv==="linebet"?" selected":"")+'>Linebet / Flux Partenaire (BetB2B JSON)</option><option value="custom"'+(pv==="custom"?" selected":"")+'>API Personnalisée (Votre serveur / Endpoint JSON)</option>'+
    '</select>'+
    (pv==="custom"||pv==="linebet"?'<label>URL de votre endpoint (utilisez {date} pour AAAA-MM-JJ)</label><input value="'+esc(APICFG.customEndpoint||"")+'" placeholder="https://mon-api.com/matchs?date={date}" onchange="apiUpd(\'customEndpoint\',this.value)"><label>Nom de l\'en-tête d\'authentification</label><input value="'+esc(APICFG.authHeader||"Authorization")+'" placeholder="Authorization ou x-api-key" onchange="apiUpd(\'authHeader\',this.value)">':'')+
    '<label>Clé API / Token</label><input type="password" value="'+esc(APICFG.apiKey||"")+'" placeholder="Collez votre clé API ou token Bearer" onchange="apiUpd(\'apiKey\',this.value)">'+
    '<label>Date à synchroniser</label><input type="date" id="api_d" value="'+dayOff(0)+'">'+
    '<div class="acts"><button type="button" class="btn s" '+(APIBUSY?"disabled":"")+' onclick="apiTestBtn()">Tester la connexion</button><button type="button" class="btn" '+(APIBUSY?"disabled":"")+' onclick="apiSyncBtn()">🔄 Synchroniser les matchs</button></div>'+
    (APIMSG?'<p class="'+(APIERR?"ko":"ok")+'" style="font-size:13px;margin:10px 0 0">'+esc(APIMSG)+'</p>':'')+
    '</div>'+
    '<div class="card"><h2 style="margin-top:0">💾 Sauvegarde & Export JSON</h2><p style="font-size:13px;color:var(--mu);margin:0 0 8px">Exportez toutes vos données (matchs, CotePro, ProMax, WinWin) ou importez un fichier JSON.</p>'+
    '<div class="acts"><button type="button" class="btn s" onclick="exportBackup()">⬇ Exporter JSON</button><button type="button" class="btn s" onclick="exportLinebetJSON()">📤 Export Linebet</button><label class="btn s" style="margin:0;cursor:pointer">⬆ Importer JSON<input type="file" accept=".json" style="display:none" onchange="importBackup(this)"></label></div></div>';
}
function kpiBar(){
  var act=M.filter(function(m){return m.pub&&!m.arch}).length;
  var fin=M.filter(function(m){return m.rh!==""&&m.ra!==""&&m.rh!=null&&m.ra!=null});
  var won=fin.filter(function(m){var t=(m.tips||"").split("\n")[0]||tipLbl(m);return checkPick(t,m.rh,m.ra)==="win"}).length;
  var rate=fin.length?Math.round(won*100/fin.length)+"%":"—";
  return '<div class="kpi-grid"><div class="kpi"><b>'+act+'</b><span>Matchs actifs</span></div><div class="kpi"><b>'+(CP.length+PM.length+WW.length)+'</b><span>Coupons</span></div><div class="kpi"><b>'+rate+'</b><span>Réussite ('+fin.length+')</span></div></div>';
}

var ICMSG="";
function copyDaySlips(btn){
  var out=[];
  [["CotePro",CP,"cp"],["ProMax",PM,"pm"],["WinWin",WW,"ww"]].forEach(function(g){
    var c=g[1][0];if(!c||!c.rows||!c.rows.length)return;
    out.push("=== "+g[0]+" ===");
    c.rows.forEach(function(r){
      if(g[2]==="cp")out.push(r.h+" - "+r.a+" : "+r.p);
      else if(g[2]==="pm")out.push(r.h+" - "+r.a+" : "+r.s);
      else out.push(r.t+(r.v?" (vs "+r.v+")":"")+" : Victoire");
    });
  });
  if(!out.length){if(typeof pmAlert==="function")pmAlert("Aucun coupon actif à copier.");return}
  if(typeof copyTxt==="function")copyTxt(btn,out.join("\n"),"Sélections du jour copiées !");
}
function importCodes1Clic(){
  var raw=((document.getElementById("ic_in")||{}).value||"").trim();
  if(!raw){ICMSG="Collez d'abord vos codes 1xBet et Linebet.";render();return}
  var cnt=0;
  function setC(arr,saveFn,x1,lb){
    if(!arr.length)return;
    var c=arr[0];
    if(x1){c.code1x=x1.toUpperCase();cnt++}
    if(lb){c.codelb=lb.toUpperCase();cnt++}
    saveFn();
  }
  if(raw[0]==="{"){
    try{
      var j=JSON.parse(raw);
      if(j.cotepro)setC(CP,saveCP,j.cotepro["1xbet"]||j.cotepro.code1x,j.cotepro.linebet||j.cotepro.codelb);
      if(j.promax)setC(PM,savePM,j.promax["1xbet"]||j.promax.code1x,j.promax.linebet||j.promax.codelb);
      if(j.winwin)setC(WW,saveWW,j.winwin["1xbet"]||j.winwin.code1x,j.winwin.linebet||j.winwin.codelb);
    }catch(e){ICMSG="Format JSON invalide.";render();return}
  }else{
    raw.split(/\n+/).forEach(function(line){
      var l=line.trim();if(!l)return;
      var low=l.toLowerCase();
      var m1=l.match(/1xbet\s*[:=\-]?\s*([A-Za-z0-9_-]{3,})/i);
      var ml=l.match(/linebet\s*[:=\-]?\s*([A-Za-z0-9_-]{3,})/i);
      var x1=m1?m1[1]:"",lb=ml?ml[1]:"";
      if(!x1&&!lb){
        var toks=l.replace(/^(cotepro|promax|winwin)\s*[:\-]?\s*/i,"").trim().split(/[\s,;\/]+/).filter(Boolean);
        if(toks.length>=1)x1=toks[0];
        if(toks.length>=2)lb=toks[1];
      }
      if(low.indexOf("cotepro")>=0)setC(CP,saveCP,x1,lb);
      else if(low.indexOf("promax")>=0)setC(PM,savePM,x1,lb);
      else if(low.indexOf("winwin")>=0)setC(WW,saveWW,x1,lb);
    });
  }
  ICMSG=cnt?cnt+" code(s) importé(s) et publié(s) sur le site !":"Aucun code reconnu. Exemple : CotePro: 1xbet=A1B2C linebet=X9Y8Z";
  render();
}
function importCodesCard(){
  return '<div class="card"><h2 style="margin-top:0">⚡ Import 1 clic (1xBet & Linebet)</h2>'+
    '<p style="font-size:13px;color:var(--mu);margin:0 0 8px">Copiez vos sélections du jour, créez vos codes sur 1xBet/Linebet, puis collez-les ici pour tout mettre à jour en 1 clic.</p>'+
    '<div class="acts" style="margin:0 0 10px"><button type="button" class="btn s" onclick="copyDaySlips(this)">📋 Copier les sélections du jour</button></div>'+
    '<label for="ic_in">Codes à importer (1 ligne par rubrique)</label>'+
    '<textarea id="ic_in" rows="4" placeholder="CotePro: 1xbet=A1B2C linebet=X9Y8Z&#10;ProMax: 1xbet=D3E4F linebet=W7V6U&#10;WinWin: 1xbet=G5H6J linebet=T4S3R" style="width:100%;padding:10px;border-radius:10px;border:1px solid var(--bd);background:var(--in);color:var(--tx);font:inherit;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px"></textarea>'+
    '<div class="acts"><button type="button" class="btn" onclick="importCodes1Clic()">⚡ Importer en 1 clic</button></div>'+
    (ICMSG?'<p class="ok" style="font-size:13px;margin:10px 0 0">'+esc(ICMSG)+'</p>':'')+
    '</div>';
}
function stOpts(sel){return'<option value=""'+(!sel?" selected":"")+'>En cours</option><option value="win"'+(sel==="win"?" selected":"")+'>✓ Gagné</option><option value="lose"'+(sel==="lose"?" selected":"")+'>✕ Perdu</option>'}
function cpCode(i,k,v){CP[i][k]=v.trim().toUpperCase();saveCP()}
function pmCode(i,k,v){PM[i][k]=v.trim().toUpperCase();savePM()}
function wwCode(i,k,v){WW[i][k]=v.trim().toUpperCase();saveWW()}
var adTab="matchs";
var ed=null,lh="",la="";
var CL={"Premier League (Angleterre)":"Arsenal,Aston Villa,Bournemouth,Brentford,Brighton,Burnley,Chelsea,Crystal Palace,Everton,Fulham,Leeds United,Liverpool,Manchester City,Manchester United,Newcastle,Nottingham Forest,Sunderland,Tottenham,West Ham,Wolverhampton","LaLiga (Espagne)":"Athletic Club,Atlético,Osasuna,Celta Vigo,Alavés,Elche,Barcelona,Getafe,Girona,Levante,Rayo Vallecano,Espanyol,Real Madrid,Real Betis,Real Sociedad,Mallorca,Séville,Valence,Villarreal,Oviedo","Serie A (Italie)":"AC Milan,Atalanta,Bologna,Cagliari,Como,Cremonese,Fiorentina,Genoa,Hellas Vérone,Inter,Juventus,Lazio,Lecce,Naples,Parme,Pise,Roma,Sassuolo,Torino,Udinese","Bundesliga (Allemagne)":"Augsburg,Union Berlin,Bayer Leverkusen,Bayern München,Dortmund,Eintracht Francfort,Fribourg,Hambourg,Heidenheim,Hoffenheim,Cologne,RB Leipzig,Mayence,Mönchengladbach,St. Pauli,Stuttgart,Werder Brême,Wolfsburg","Ligue 1 (France)":"Angers,Auxerre,Brest,Le Havre,Lens,Lille,Lorient,Lyon,Marseille,Metz,Monaco,Nantes,Nice,Paris FC,PSG,Rennes,Strasbourg,Toulouse","Liga Portugal":"Benfica,Porto,Sporting CP,Braga,Vitória Guimarães,Famalicão,Gil Vicente,Estoril,Moreirense,Casa Pia,Rio Ave,Arouca,Santa Clara,Nacional,Estrela Amadora,Alverca,AVS,Tondela","Eredivisie (Pays-Bas)":"Ajax,PSV,Feyenoord,AZ Alkmaar,FC Twente,FC Utrecht,Go Ahead Eagles,Heerenveen,Sparta Rotterdam,NEC Nimègue,Fortuna Sittard,PEC Zwolle,Groningen,Heracles,NAC Breda,Excelsior,Telstar,Volendam","Pro League (Belgique)":"Club Brugge,Anderlecht,Union Saint-Gilloise,Genk,Gand,Standard Liège,Antwerp,Cercle Brugge,Malines,Charleroi,Saint-Trond,Westerlo,OH Louvain,Zulte Waregem,Dender,RAAL La Louvière","Süper Lig (Turquie)":"Galatasaray SK,Fenerbahçe,Beşiktaş,Trabzonspor,Başakşehir,Samsunspor,Göztepe,Konyaspor,Antalyaspor,Alanyaspor,Kasımpaşa,Rizespor,Gaziantep,Kayserispor,Eyüpspor,Gençlerbirliği,Kocaelispor,Fatih Karagümrük","Brasileirão (Brésil)":"Flamengo,Palmeiras,Corinthians,São Paulo,Santos,Fluminense,Botafogo,Vasco da Gama,Grêmio,Internacional,Atlético Mineiro,Cruzeiro,Bahia,Fortaleza,Bragantino,Vitória,Juventude,Ceará,Mirassol,Sport Recife","Autres clubs européens":"Viking Stavanger,Celtic,Olympiacos,Red Bull Salzbourg,FC Copenhague,Chakhtar Donetsk"};
var CG={"Rubriques":["Match du jour","Programmes du jour"],"Compétitions européennes":["Ligue des Champions","Ligue Europa","Ligue Conférence"],"Top 10 championnats":["Premier League (Angleterre)","LaLiga (Espagne)","Serie A (Italie)","Bundesliga (Allemagne)","Ligue 1 (France)","Liga Portugal","Eredivisie (Pays-Bas)","Pro League (Belgique)","Süper Lig (Turquie)","Brasileirão (Brésil)"]};
CL["Bundesliga (Allemagne)"]+=",Holstein Kiel";CL["LaLiga (Espagne)"]+=",Real Valladolid,Las Palmas,Leganés";CL["Ligue 1 (France)"]+=",Montpellier,Saint-Étienne,Reims";CL["Serie A (Italie)"]+=",Venezia,Monza,Empoli";CL["Premier League (Angleterre)"]+=",Ipswich Town,Leicester City,Southampton";
function tipsField(m){return'<label>Pronostics (un par ligne : V1, V2, N, X1, X2…; vide = automatique)</label><textarea id="tips" rows="3" placeholder="Plus de 2,5 buts&#10;Les deux équipes marquent" style="width:100%;padding:10px;border-radius:10px;border:1px solid var(--bd);background:var(--in);color:var(--tx);font:inherit">'+esc(m.tips||"")+'</textarea>'}
function field(id,l,t,v){return'<label>'+l+'</label><input id="'+id+'" type="'+(t||"text")+'" value="'+esc(v)+'">'}
function admin(){
var m=ed?M.filter(function(x){return x.id===ed})[0]:{league:"Ligue des Champions",date:"",home:"",away:"",ph:0,pa:0,tip:"auto",odd:"",rh:"",ra:"",pub:true,hl:"",al:""};
lh=m.hl;la=m.al;
var f='<div class="card"><h2 style="margin-top:0">'+(ed?"Modifier le match":"Ajouter un match")+'</h2>'+compSel(m.league)+field("dat","Date et heure","datetime-local",m.date)+
'<div class="vs"><div><label>Équipe domicile</label>'+clubSel("h")+'<input id="hn" style="margin-top:6px" placeholder="ou saisir un nom" value="'+esc(m.home)+'" onchange="auto(\'h\')"><label>Logo</label><input type="file" accept="image/*" onchange="pick(this,\'h\')"><div id="ph1">'+(m.hl?'<img class="mini" src="'+m.hl+'">':"")+'</div></div><div class="mid">VS</div>'+
'<div><label>Équipe extérieur</label>'+clubSel("a")+'<input id="an" style="margin-top:6px" placeholder="ou saisir un nom" value="'+esc(m.away)+'" onchange="auto(\'a\')"><label>Logo</label><input type="file" accept="image/*" onchange="pick(this,\'a\')"><div id="ph2">'+(m.al?'<img class="mini" src="'+m.al+'">':"")+'</div></div></div>'+
'<div class="g2">'+field("ph","Score prédit domicile","number",m.ph)+field("pa","Score prédit extérieur","number",m.pa)+'</div>'+
''+
'<details style="margin:10px 0;border:1px solid var(--bd);border-radius:10px;padding:10px;background:var(--in)"><summary style="cursor:pointer;font-weight:700;font-size:13px">📊 Prédiction auto (5 derniers matchs, H2H & forme)</summary>'+
'<div class="g2"><input id="d_gh" type="number" step="0.1" placeholder="Buts marqués Dom (moy.)" value="'+(m.d&&m.d.gh!=null?m.d.gh:"")+'"><input id="d_ga" type="number" step="0.1" placeholder="Buts marqués Ext (moy.)" value="'+(m.d&&m.d.ga!=null?m.d.ga:"")+'"></div>'+
'<div class="g2" style="margin-top:6px"><input id="d_ch" type="number" step="0.1" placeholder="Buts concédés Dom (moy.)" value="'+(m.d&&m.d.ch!=null?m.d.ch:"")+'"><input id="d_ca" type="number" step="0.1" placeholder="Buts concédés Ext (moy.)" value="'+(m.d&&m.d.ca!=null?m.d.ca:"")+'"></div>'+
'<div class="g2" style="margin-top:6px"><input id="d_fh" placeholder="Forme Dom (ex: VVNDV)" value="'+esc(m.d&&m.d.fh||"")+'"><input id="d_fa" placeholder="Forme Ext (ex: NDVND)" value="'+esc(m.d&&m.d.fa||"")+'"></div>'+
'<div class="g2" style="margin-top:6px"><input id="d_hh" type="number" step="0.1" placeholder="H2H Buts Dom" value="'+(m.d&&m.d.hh!=null?m.d.hh:"")+'"><input id="d_ha" type="number" step="0.1" placeholder="H2H Buts Ext" value="'+(m.d&&m.d.ha!=null?m.d.ha:"")+'"></div>'+
'<input id="d_n" type="number" min="0" max="5" placeholder="Nb de face-à-face (0 à 5)" style="margin-top:6px" value="'+(m.d&&m.d.n!=null?m.d.n:"")+'">'+
'<div class="acts" style="margin-top:8px"><button type="button" class="btn s" onclick="calcFromStats()">⚡ Calculer score & pronostic</button></div></details>'+
tipsField(m)+field("odd","Cote (optionnel)","text",m.odd)+'<div class="g2">'+field("rh","Score final domicile (optionnel)","number",m.rh)+field("ra","Score final extérieur (optionnel)","number",m.ra)+'</div>'+
'<label><input type="checkbox" id="pub" style="width:auto" '+(m.pub?"checked":"")+'> Visible sur le site</label>'+
'<div class="acts"><button class="btn" onclick="saveM()">Enregistrer</button>'+(ed?'<button class="btn s" onclick="ed=null;render()">Annuler</button>':"")+'</div></div>';
var listHtml='<h2>Matchs ('+M.length+')</h2>'+M.map(function(x){return'<div class="card item"><div class="t">'+(x.hl?'<img class="mini" src="'+x.hl+'"> ':"")+esc(x.home)+' <b>'+x.ph+'-'+x.pa+'</b> '+esc(x.away)+(x.al?' <img class="mini" src="'+x.al+'">':"")+'<small>'+esc(x.league)+(x.arch?" · archivé":dayOf(x)>tdy()?" · programmé (visible le jour J)":"")+(x.pub?"":(x.auto?" · à compléter":" · masqué"))+'</small></div><div class="acts" style="margin:0"><button class="btn s" onclick="edit(\''+x.id+'\')">Modifier</button><button class="btn d" onclick="del(\''+x.id+'\')">Suppr.</button></div></div>'}).join("");
var foot='<p class="empty" style="font-size:12px">Les données sont enregistrées dans ce navigateur. Pour un site partagé entre visiteurs, il faudra une vraie base de données.</p>';
if(adTab==="championnats")return champAdminCard()+foot;
if(adTab==="cotepro")return cpCard()+foot;
if(adTab==="promax")return pmCard()+foot;
if(adTab==="winwin")return wwCard()+foot;
if(adTab==="zmax")return zmAdminCard()+foot;
if(adTab==="weekmax")return wmAdminCard()+foot;
if(adTab==="archiva")return archives()+foot;
if(adTab==="outils")return videosCard()+photosCard()+apiProCard()+importCodesCard()+claudeCard()+autoCard()+bulkCard()+foot;
return kpiBar()+f+listHtml+foot}
function pick(i,w){var f=i.files[0];if(!f)return;var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){var c=document.createElement("canvas"),s=Math.min(1,96/Math.max(im.width,im.height));c.width=im.width*s;c.height=im.height*s;c.getContext("2d").drawImage(im,0,0,c.width,c.height);var u=c.toDataURL("image/png");if(w==="h"){lh=u}else{la=u}
document.getElementById(w==="h"?"ph1":"ph2").innerHTML='<img class="mini" src="'+u+'">'};im.src=r.result};r.readAsDataURL(f)}
function auto(w){var n=document.getElementById(w==="h"?"hn":"an").value.trim().toLowerCase();M.forEach(function(m){if(m.home.toLowerCase()===n&&m.hl&&w==="h"&&!lh)lh=m.hl;if(m.away.toLowerCase()===n&&m.al&&w==="a"&&!la)la=m.al})}
function v(i){return document.getElementById(i).value}
function calcFromStats(){var g=function(i){return parseFloat(v(i))||0},d={gh:g("d_gh"),ga:g("d_ga"),ch:v("d_ch")===""?null:g("d_ch"),ca:v("d_ca")===""?null:g("d_ca"),fh:v("d_fh").trim().toUpperCase(),fa:v("d_fa").trim().toUpperCase(),hh:g("d_hh"),ha:g("d_ha"),n:parseInt(v("d_n"),10)||0};var tmp={home:v("hn").trim()||"Domicile",away:v("an").trim()||"Extérieur"};applyData(tmp,d);document.getElementById("ph").value=tmp.ph;document.getElementById("pa").value=tmp.pa;document.getElementById("tips").value=tmp.tips;pmAlert("Score prédit : "+tmp.ph+"-"+tmp.pa+" ("+tmp.tips+")")}
function saveM(){if(!v("hn").trim()||!v("an").trim()){pmAlert("Renseignez les deux équipes");return}
var o={id:ed||"m"+Date.now(),league:v("lea"),date:v("dat"),home:v("hn").trim(),away:v("an").trim(),hl:lh,al:la,ph:+v("ph")||0,pa:+v("pa")||0,tip:"auto",odd:v("odd"),tips:v("tips"),form:(M.filter(function(x){return x.id===ed})[0]||{}).form||"",rh:v("rh"),ra:v("ra"),pub:document.getElementById("pub").checked};
if(ed){M=M.map(function(x){return x.id===ed?o:x})}else{M.unshift(o)}
ed=null;save();purgePast();render();window.scrollTo(0,0)}
function edit(id){adTab="matchs";ed=id;render();window.scrollTo(0,0)}
function del(id){pmConfirm("Supprimer ce match ?",function(){autoSkip(id);M=M.filter(function(x){return x.id!==id});save();render()})}
CL["Pro League (Belgique)"]+=",Beveren,Kortrijk,Lommel";
CL["Brasileirão (Brésil)"]+=",Athletico Paranaense,Chapecoense,Clube do Remo,Coritiba";
CL["Équipes nationales (Coupe du monde 2026)"]="Algeria,Argentina,Australia,Austria,Belgium,Bosnia And Herzegovina,Brazil,Cabo Verde,Canada,Colombia,RD Congo,Cote D Ivoire,Croatia,Curacao,Czech Republic,Dutch,Ecuador,Egypt,England,France,Germany,Ghana,Haiti,Iran,Iraq,Japan,Jordan,Mexico,Morocco,New Zealand,Norway,Panama,Paraguay,Portuguese Football Federation,Qatar,Saudi Arabia,Scotland,Senegal,South Africa,South Korea,Spain,Sweden,Switzerland,Tunisia,Turkey,Uruguay,États-Unis,Uzbekistan";
CL["Eredivisie (Pays-Bas)"]+=",ADO Den Haag,SC Cambuur,Willem II";
CL["Süper Lig (Turquie)"]+=",Amed,Çorum,Erzurumspor";
CL["Autres clubs européens"]+=",AEK Athènes,Bodø/Glimt,LASK,Slovan Bratislava,Sabah,Slavia Prague,AGF,Borac Banja Luka,Brann,Étoile Rouge,CSKA Sofia,Egnatia,Hajduk Split,Hearts,Iberia 1999,Inter Club d’Escaldes,Jablonec,Kairat Almaty,Žalgiris Kaunas,KuPS,Lincoln Red Imps,Lugano,Midtjylland,Mjällby,Nordsjælland,Pafos,Panathinaïkos,Rīgas FS,Thoune,Universitatea Craiova,Ararat-Armenia,Celje,Dinamo Zagreb,Ferencváros,Hapoel Be’er-Sheva,Jagiellonia,Lech Poznań,Levski Sofia,Lillestrøm,OFI Crète,Omonoia,Sparta Prague,Sturm Graz,Torreense,Viktoria Plzeň";
var ALIAS={parissaintgermain:"PSG",atleticomadrid:"Atlético",napoli:"Naples",milan:"AC Milan",borussiadortmund:"Dortmund",borussiamonchengladbach:"Mönchengladbach",koln:"Cologne",celta:"Celta Vigo",sevilla:"Séville",valencia:"Valence",newcastleunited:"Newcastle",wolves:"Wolverhampton",bayernmunich:"Bayern München",galatasaray:"Galatasaray SK",sportingcp:"Sporting CP",sportinglisbon:"Sporting CP",realbetisbalompie:"Real Betis"};
function nz(s){return s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"")}
function allClubs(){var a=[];Object.keys(CL).forEach(function(k){a=a.concat(CL[k].split(","))});return a}
function clubSel(w){var h=clubSel0(w),all=allClubs(),ex=Object.keys(LX).filter(function(k){return all.indexOf(k)<0}).sort();
if(ex.length)h=h.replace(/<\/select>$/,'<optgroup label="Mes logos importés">'+ex.map(function(c){return'<option>'+esc(c)+'</option>'}).join("")+'</optgroup></select>');return h}
function bulkCard(){return'<div class="card"><h2 style="margin-top:0">Importer des logos en masse</h2><p style="font-size:13px;color:var(--mu);margin:0 0 8px">Sélectionnez plusieurs fichiers PNG/SVG d’un coup (téléchargés sur football-logos.cc). Le nom du fichier sert de nom de club : <b>liverpool.png</b> → Liverpool. Les clubs absents de la liste sont ajoutés automatiquement.</p><input type="file" accept="image/*" multiple onchange="bulk(this)">'+(IMPMSG?'<p class="ok" style="margin:10px 0 0">'+esc(IMPMSG)+'</p>':'')+'</div>'}
function bulk(inp){var fs=[].slice.call(inp.files);if(!fs.length)return;var n=0,okc=0,all=allClubs();
fs.forEach(function(f){var r=new FileReader();
function fin(){n++;if(n===fs.length){try{localStorage.setItem("pronomax_logos",JSON.stringify(LX))}catch(e){IMPMSG="Espace plein : importez moins de logos à la fois.";render();return}IMPMSG=okc+" logo(s) importé(s) sur "+fs.length+".";render()}}
r.onerror=fin;r.onload=function(){var im=new Image();im.onerror=fin;im.onload=function(){
var raw=f.name.replace(/\.[^.]+$/,"").replace(/[-_ ]*\d+x\d+$/,"").replace(/[-_]+/g," ").trim(),k=nz(raw),lab=ALIAS[k]||all.filter(function(c){return nz(c)===k})[0]||raw.replace(/\b\w/g,function(u){return u.toUpperCase()});
var W=im.width||96,H=im.height||96,s=Math.min(1,96/Math.max(W,H)),c=document.createElement("canvas");c.width=Math.max(1,Math.round(W*s));c.height=Math.max(1,Math.round(H*s));c.getContext("2d").drawImage(im,0,0,c.width,c.height);LX[lab]=c.toDataURL("image/webp",.85);okc++;fin()};im.src=r.result};r.readAsDataURL(f)})}
var AUTO=(function(){var a={on:false,token:"",last:"",skip:[]};try{var s=JSON.parse(localStorage.getItem("pronomax_auto")||"{}");for(var k in s)a[k]=s[k]}catch(e){}return a})(),AMSG="",AERR=false;
function autoSave(){try{localStorage.setItem("pronomax_auto",JSON.stringify(AUTO))}catch(e){}}
function p2(n){return(n<10?"0":"")+n}
function dstr(d){return d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate())}
function dayOff(n){var d=new Date();d.setDate(d.getDate()+n);return dstr(d)}
Object.assign(ALIAS,{clubatleticodemadrid:"Atlético",atleti:"Atlético",internazionalemilano:"Inter",olympiquedemarseille:"Marseille",olympiquelyonnais:"Lyon",eintrachtfrankfurt:"Eintracht Francfort",wolverhamptonwanderers:"Wolverhampton",brightonhovealbion:"Brighton",brightonhove:"Brighton",westhamunited:"West Ham",tottenhamhotspur:"Tottenham",spurs:"Tottenham",mancity:"Manchester City",manunited:"Manchester United",bayern:"Bayern München",fcbayernmunchen:"Bayern München",leverkusen:"Bayer Leverkusen",barca:"Barcelona",bmgladbach:"Mönchengladbach",mgladbach:"Mönchengladbach",sslazio:"Lazio",hellasverona:"Hellas Vérone",genoacfc:"Genoa",udinesecalcio:"Udinese",cagliaricalcio:"Cagliari",parmacalcio1913:"Parme",acpisa1909:"Pise",bolognafc1909:"Bologna",sportingclubdeportugal:"Sporting CP",slbenfica:"Benfica",fcporto:"Porto",sportingbraga:"Braga",psveindhoven:"PSV",afcajax:"Ajax"});
var COMPC={PL:"Premier League (Angleterre)",PD:"LaLiga (Espagne)",SA:"Serie A (Italie)",BL1:"Bundesliga (Allemagne)",FL1:"Ligue 1 (France)",PPL:"Liga Portugal",DED:"Eredivisie (Pays-Bas)",CL:"Ligue des Champions",BSA:"Brasileirão (Brésil)"};
function teamName(t){var all=allClubs().concat(Object.keys(LG)),c=[t.shortName,t.name,(t.name||"").replace(/\b(FC|CF|AFC|SSC|AC|AS|SC|SV|VfL|VfB|RC|OGC|SL|CD|UD|RCD|US|ACF|1\.)\b\.?/gi,"")];
for(var i=0;i<c.length;i++){var k=nz(c[i]||"");if(!k)continue;if(ALIAS[k])return ALIAS[k];for(var j=0;j<all.length;j++)if(nz(all[j])===k)return all[j]}return t.shortName||t.name}
function autoCard(){return'<div class="card"><h2 style="margin-top:0">Rencontres automatiques</h2><label style="display:flex;gap:8px;align-items:center;color:var(--tx);font-size:14px;margin:0"><input type="checkbox" style="width:auto" '+(AUTO.on?"checked":"")+' onchange="autoToggle(this.checked)"> Importer les matchs du jour chaque jour</label><label>Clé API football-data.org</label><input type="password" value="'+esc(AUTO.token)+'" onchange="autoTok(this.value)" placeholder="Votre clé gratuite">'+predUI()+'<div class="acts"><button class="btn s" onclick="autoRun()">Importer maintenant</button><button class="btn s" onclick="predAll(true)">Générer les pronostics</button></div>'+(AMSG?'<p class="'+(AERR?"ko":"ok")+'" style="margin:10px 0 0;font-size:13px">'+esc(AMSG)+'</p>':'')+'<p style="font-size:12px;color:var(--mu);margin:10px 0 0">'+(AUTO.last?"Dernier import : "+esc(AUTO.last)+". ":"")+'Les matchs du jour et du lendemain sont ajoutés masqués : saisissez le score prédit puis cochez « Visible sur le site ».</p></div>'}
function autoToggle(c){AUTO.on=c;autoSave();AERR=false;AMSG=c?"Importation automatique activée.":"Importation automatique désactivée.";render()}
function autoTok(v){AUTO.token=v.trim();autoSave()}
function autoSkip(id){if(/^a\d+$/.test(id)){AUTO.skip.push(id);autoSave()}}
function autoBoot(){if(AUTO.on&&AUTO.token&&AUTO.last!==dayOff(0))autoRun();else if(AUTO.pred&&AUTO.lastPred!==dayOff(0))predAll()}
function autoRun(){if(!AUTO.token){AERR=true;AMSG="Renseignez d’abord votre clé API.";render();return}
var d1=dayOff(0),d2=dayOff(1);
fetch("https://api.football-data.org/v4/matches?dateFrom="+d1+"&dateTo="+dayOff(2),{headers:{"X-Auth-Token":AUTO.token}}).then(function(r){if(!r.ok)throw new Error("erreur "+r.status);return r.json()}).then(function(j){var n=0;
(j.matches||[]).forEach(function(m){var id="a"+m.id,d=new Date(m.utcDate);if(dstr(d)>d2||M.some(function(x){return x.id===id})||AUTO.skip.indexOf(id)>=0)return;
var f=m.status==="FINISHED"&&m.score&&m.score.fullTime&&m.score.fullTime.home!=null;
M.unshift({id:id,league:COMPC[m.competition.code]||m.competition.name,date:dstr(d)+"T"+p2(d.getHours())+":"+p2(d.getMinutes()),home:teamName(m.homeTeam),away:teamName(m.awayTeam),hl:"",al:"",ph:0,pa:0,tip:"auto",odd:"",rh:f?m.score.fullTime.home:"",ra:f?m.score.fullTime.away:"",pub:AUTO.pub!==false,auto:true});n++});
save();AUTO.last=d1;autoSave();AERR=false;AMSG=n+" rencontre(s) importée(s).";render();if(AUTO.pred)predAll()}).catch(function(e){AERR=true;AMSG="Import impossible ("+(e.message||"erreur")+"). Vérifiez la clé API et la connexion. Cette fonction ne marche pas dans l’aperçu en ligne, seulement dans le site hébergé ou ouvert depuis les fichiers.";render()})}
if(AUTO.pred===undefined)AUTO.pred=true;if(AUTO.pub===undefined)AUTO.pub=true;if(!AUTO.lastPred)AUTO.lastPred="";
var EN={"Naples":"Napoli","Séville":"Sevilla","Valence":"Valencia","Atlético":"Atletico Madrid","Fribourg":"Freiburg","Cologne":"FC Koln","Mayence":"Mainz 05","Hambourg":"Hamburger SV","PSG":"Paris SG","Bayern München":"Bayern Munich","Dortmund":"Borussia Dortmund","Mönchengladbach":"Borussia Monchengladbach","Eintracht Francfort":"Eintracht Frankfurt","Hellas Vérone":"Hellas Verona","Parme":"Parma","Pise":"Pisa","Gand":"Gent","Malines":"Mechelen","Saint-Trond":"Sint-Truiden","OH Louvain":"OH Leuven","FC Copenhague":"Copenhagen","Red Bull Salzbourg":"Red Bull Salzburg","Chakhtar Donetsk":"Shakhtar Donetsk","Galatasaray SK":"Galatasaray","Wolverhampton":"Wolverhampton Wanderers","Newcastle":"Newcastle United","Tottenham":"Tottenham Hotspur","West Ham":"West Ham United","Brighton":"Brighton and Hove Albion","Athletic Club":"Athletic Bilbao","Roma":"AS Roma","Inter":"Inter Milan","AC Milan":"AC Milan","Lyon":"Olympique Lyonnais","Marseille":"Olympique de Marseille","Monaco":"AS Monaco","Strasbourg":"RC Strasbourg","Sporting CP":"Sporting CP","Famalicão":"Famalicao","Étoile Rouge":"Red Star Belgrade","Thoune":"FC Thun","NEC Nimègue":"NEC Nijmegen","Séville FC":"Sevilla"};
var TC={},PRUN=false;try{TC=JSON.parse(localStorage.getItem("pronomax_tc")||"{}")}catch(e){}
function tcSave(){try{localStorage.setItem("pronomax_tc",JSON.stringify(TC))}catch(e){}}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms)})}
function api(p){return sleep(2200).then(function(){return fetch("https://www.thesportsdb.com/api/v1/json/123/"+p)}).then(function(r){if(!r.ok)throw new Error("erreur "+r.status);return r.json()})}
function enName(n){return EN[n]||n.normalize("NFD").replace(/[\u0300-\u036f]/g,"")}
function teamInfo(n){var k=nz(n),c=TC[k];if(c&&c.day===dayOff(0))return Promise.resolve(c);
return api("searchteams.php?t="+encodeURIComponent(enName(n))).then(function(j){var t=(j.teams||[]).filter(function(x){return x.strSport==="Soccer"})[0];if(!t)throw new Error("équipe introuvable : "+n);
return api("eventslast.php?id="+t.idTeam).then(function(e){var ev=(e.results||e.events||[]).filter(function(x){return x.intHomeScore!=null&&x.intHomeScore!==""&&x.intAwayScore!=null&&x.intAwayScore!==""}).slice(0,5),gf=0,ga=0,f="";
ev.forEach(function(x){var h=String(x.idHomeTeam)===String(t.idTeam),a=+(h?x.intHomeScore:x.intAwayScore),b=+(h?x.intAwayScore:x.intHomeScore);gf+=a;ga+=b;f+=a>b?"V":a<b?"D":"N"});
if(!ev.length)throw new Error("pas de matchs récents : "+n);
var o={day:dayOff(0),id:t.idTeam,n:ev.length,gf:gf/ev.length,ga:ga/ev.length,f:f,badge:t.strBadge||t.strTeamBadge||""};TC[k]=o;tcSave();return o})})}
function h2h(hn,an,a,b){if(!a.id||!b.id)return Promise.resolve({n:0,h:0,a:0});
var q=function(x,y){return api("searchevents.php?e="+encodeURIComponent(enName(x).replace(/ /g,"_")+"_vs_"+enName(y).replace(/ /g,"_"))).then(function(j){return j.event||[]}).catch(function(){return[]})};
return q(hn,an).then(function(e1){return q(an,hn).then(function(e2){var ids=[String(a.id),String(b.id)],t=dayOff(0),all=e1.concat(e2).filter(function(x){return x.intHomeScore!=null&&x.intHomeScore!==""&&x.intAwayScore!=null&&x.intAwayScore!==""&&(x.dateEvent||"")<t&&ids.indexOf(String(x.idHomeTeam))>=0&&ids.indexOf(String(x.idAwayTeam))>=0&&String(x.idHomeTeam)!==String(x.idAwayTeam)}).filter(function(x,i,r){return r.findIndex(function(y){return y.idEvent===x.idEvent})===i}).sort(function(p,z){return p.dateEvent<z.dateEvent?1:-1}).slice(0,5),sh=0,sa=0;
all.forEach(function(x){var ha=String(x.idHomeTeam)===String(a.id);sh+=+(ha?x.intHomeScore:x.intAwayScore);sa+=+(ha?x.intAwayScore:x.intHomeScore)});var n=all.length;return{n:n,h:n?sh/n:0,a:n?sa/n:0}})})}
function predMatch(m){return teamInfo(m.home).then(function(a){return teamInfo(m.away).then(function(b){return h2h(m.home,m.away,a,b).then(function(H){var n=H.n,r=engine(a.gf,b.gf,n?H.h:a.gf,n?H.a:b.gf,n);m.ph=r.sh;m.pa=r.sa;m.tip="auto";m.tips=engTips(m,r).join("\n");
m.form="Buts marqués (5 derniers) : "+m.home+" "+fmt1(a.gf)+" · "+m.away+" "+fmt1(b.gf)+(n?" · Face à face ("+n+") : "+fmt1(H.h)+"–"+fmt1(H.a):"");m.pred=true;if(AUTO.pub)m.pub=true;
if(!m.hl&&!LG[m.home]&&!LX[m.home]&&a.badge)m.hl=a.badge+"/small";if(!m.al&&!LG[m.away]&&!LX[m.away]&&b.badge)m.al=b.badge+"/small"})})})}
function predAll(force){if(PRUN)return;var t=dayOff(0),L=M.filter(function(m){return m.auto&&(!m.pred||m.pred==="odds")&&(m.rh===""||m.rh==null)&&(m.pred==="odds"||m.ph===""||(m.ph===0&&m.pa===0))&&(m.date||"").slice(0,10)>=t}).slice(0,12);
if(!L.length){AUTO.lastPred=t;autoSave();if(force){AERR=false;AMSG="Aucun match à pronostiquer.";render()}return}
PRUN=true;AERR=false;AMSG="Calcul des pronostics d’après les 5 derniers matchs…";render();var ok=0,ko=0,er="";
L.reduce(function(p,m){return p.then(function(){return predMatch(m).then(function(){ok++}).catch(function(e){ko++;er=e.message||"erreur"})})},Promise.resolve()).then(function(){PRUN=false;save();if(ok)AUTO.lastPred=t;autoSave();AERR=ko>0&&!ok;AMSG=ok+" pronostic(s) généré(s)"+(ko?" ; "+ko+" échec(s) ("+er+"). Cette fonction ne marche pas dans l’aperçu en ligne.":".");render()})}
function predUI(){var cb='display:flex;gap:8px;align-items:center;color:var(--tx);font-size:13px;margin:10px 0 0';return'<label style="'+cb+'"><input type="checkbox" style="width:auto" '+(AUTO.pred?"checked":"")+' onchange="AUTO.pred=this.checked;autoSave()"> Générer chaque jour le score et les pronostics (5 derniers matchs de chaque équipe)</label><label style="'+cb+'"><input type="checkbox" style="width:auto" '+(AUTO.pub?"checked":"")+' onchange="AUTO.pub=this.checked;autoSave()"> Publier automatiquement les matchs et les pronostics</label><label style="'+cb+'"><input type="checkbox" style="width:auto" '+(AUTO.purge!==false?"checked":"")+' onchange="AUTO.purge=this.checked;autoSave()"> Archiver automatiquement les matchs des jours passés (menu Archiva)</label>'}
function predict(a,b){return predictL(Math.max(.3,(a.gf+b.ga)/2*1.1),Math.max(.3,(b.gf+a.ga)/2*.95))}
var CLMSG="",CLERR=false,CLRUN=false;
function ckeySave(v){AUTO.ckey=v.trim();autoSave()}
function claudeAsk(prompt){
if(AUTO.ckey)return fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"content-type":"application/json","x-api-key":AUTO.ckey,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},body:JSON.stringify({model:"claude-sonnet-5-5",max_tokens:4000,tools:[{type:"web_search_20250305",name:"web_search",max_uses:8}],messages:[{role:"user",content:prompt}]})}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error&&j.error.message||"erreur "+r.status);return j.content.filter(function(b){return b.type==="text"}).map(function(b){return b.text}).join("\n")})});
if(typeof claude!=="undefined"&&claude.use)return claude.use("sample").then(function(s){if(!s)throw new Error("Claude n’est pas disponible ici.");return s(prompt)}).then(function(r){return r.text});
return Promise.reject(new Error("Claude n’est pas disponible ici."))}
function cn(n){n=String(n||"").trim();var k=nz(n),R={};Object.keys(EN).forEach(function(f){R[nz(EN[f])]=f});if(R[k])return R[k];var all=allClubs().concat(Object.keys(LG),Object.keys(LX)),m="";all.forEach(function(x){if(!m&&nz(x)===k)m=x});return m||n}
function toLoc(s){var x=new Date(s);if(isNaN(x))return"";return x.getFullYear()+"-"+p2(x.getMonth()+1)+"-"+p2(x.getDate())+"T"+p2(x.getHours())+":"+p2(x.getMinutes())}
function claudeGen(){if(CLRUN)return;var inp=((document.getElementById("cl_in")||{}).value||"").trim(),hasSearch=!!AUTO.ckey;
if(!hasSearch&&!inp){CLERR=true;CLMSG="Ajoutez votre clé API Anthropic (Claude cherchera les matchs sur internet) ou collez la liste des matchs à analyser.";render();return}
var prompt="Nous sommes le "+dayOff(0)+". "+(inp?"Voici la liste de matchs fournie (un par ligne) :\n"+inp+"\n":"Cherche sur le web les 5 à 8 meilleurs matchs de football du jour et de demain (championnats européens, Ligue des champions, Ligue Europa, Süper Lig, Brasileirão…). ")+"Pour chaque match, analyse la forme des 5 derniers matchs de chaque équipe et propose un score prédit et des pronostics. Réponds UNIQUEMENT par un tableau JSON, sans aucun texte autour, trié du match le plus intéressant au moins intéressant, au format : [{\"home\":\"équipe à domicile\",\"away\":\"équipe extérieure\",\"date\":\"AAAA-MM-JJTHH:MM:00Z (heure UTC)\",\"score\":\"2-1\",\"tips\":[\"V1\",\"X1\",\"Plus de 2,5 buts\"],\"form\":\"Forme (5 derniers) : Équipe A VVNDV · Équipe B DVDNV\"}]. Codes des pronostics : V1 victoire domicile, V2 victoire extérieur, N nul, X1 domicile ou nul, X2 nul ou extérieur, 12 pas de nul. Utilise les noms d’équipes courants en français (PSG, Naples, Séville…). N’invente aucun match : si tu n’es pas sûr qu’un match existe, ne le mets pas.";
CLRUN=true;CLERR=false;CLMSG="Claude prépare les matchs…";render();
claudeAsk(prompt).then(function(t){var a=t.indexOf("["),b=t.lastIndexOf("]");if(a<0||b<a)throw new Error("Réponse de Claude illisible.");var L=JSON.parse(t.slice(a,b+1)),n=0,now=Date.now();
L.forEach(function(x,i){if(!x||!x.home||!x.away)return;var h=cn(x.home),w=cn(x.away),d=x.date?toLoc(x.date):dayOff(0)+"T20:00";if(!d)d=dayOff(0)+"T20:00";if(new Date(d).getTime()<now-3*36e5)return;
var dup=M.some(function(m){return nz(m.home)===nz(h)&&nz(m.away)===nz(w)&&(m.date||"").slice(0,10)===d.slice(0,10)});if(dup)return;
var sc=String(x.score||"").match(/(\d+)\s*[-–:]\s*(\d+)/),m={id:"c"+now+"_"+i,league:n===0?"Match du jour":"Programmes du jour",date:d,home:h,away:w,hl:"",al:"",ph:sc?+sc[1]:"",pa:sc?+sc[2]:"",tip:"auto",tips:(x.tips||[]).join("\n"),form:x.form||"",odd:"",rh:"",ra:"",pub:AUTO.pub!==false,auto:true,pred:"claude"};normTips(m);m.tips=m.tips.split("\n").filter(function(l,i,r){return r.indexOf(l)===i}).join("\n");M.push(m);n++});
if(n)save();CLERR=false;CLMSG=n?n+" match(s) généré(s) par Claude et ajouté(s) au site.":"Claude n’a trouvé aucun nouveau match à ajouter."}).catch(function(e){CLERR=true;CLMSG="Échec : "+(e.message||"erreur")}).then(function(){CLRUN=false;render()})}
function claudeCard(){return'<div class="card"><h2 style="margin-top:0">✨ Générer avec Claude</h2><p style="font-size:13px;color:var(--mu);margin:0 0 8px">Claude choisit les meilleurs matchs du jour, analyse la forme des 5 derniers matchs de chaque équipe, puis propose le score prédit et les pronostics.</p><label>Clé API Anthropic (pour la recherche sur internet)</label><input type="password" id="cl_key" value="'+esc(AUTO.ckey||"")+'" placeholder="sk-ant-…" onchange="ckeySave(this.value)"><label>Matchs à analyser (facultatif, un par ligne : Équipe A - Équipe B, 20h45)</label><textarea id="cl_in" rows="3" style="width:100%;padding:10px;border-radius:10px;border:1px solid var(--bd);background:var(--in);color:var(--tx);font:inherit"></textarea><div class="acts"><button class="btn" onclick="claudeGen()">✨ Générer les matchs</button></div>'+(CLMSG?'<p class="'+(CLERR?"ko":"ok")+'" style="font-size:13px;margin:10px 0 0">'+esc(CLMSG)+'</p>':"")+'<p style="font-size:12px;color:var(--mu);margin:8px 0 0">La clé reste enregistrée uniquement dans ce navigateur. Utilisez une clé avec une limite de dépenses.</p></div>'}
var CPK=["V.1","V.2","N","X.1","X.2","1.2","G.G","+1,5","+2,5","-2,5","-3,5","-1,5"],CPMSG="";
function cpDate(d){var x=new Date(d+"T12:00:00");return isNaN(x)?d:x.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}
function cpMarket(m){var lh=Math.max(.4,+m.ph+.25),la=Math.max(.4,+m.pa+.25),P1=0,PN=0,P2=0,T=[],q,i,j;for(q=0;q<20;q++)T.push(0);
for(i=0;i<=8;i++)for(j=0;j<=8;j++){var p=pois(lh,i)*pois(la,j);if(i>j)P1+=p;else if(i===j)PN+=p;else P2+=p;T[i+j]+=p}
var s=P1+PN+P2;P1/=s;PN/=s;P2/=s;var hasO=m.o&&m.o.length===3;if(hasO){var q1=1/m.o[0],qn=1/m.o[1],q2=1/m.o[2],qs=q1+qn+q2;P1=q1/qs;PN=qn/qs;P2=q2/qs}var cum=function(k){var x=0;for(var z=0;z<=k;z++)x+=T[z]/s;return x},GG=(1-Math.exp(-lh))*(1-Math.exp(-la)),
mk=[["V.1",P1,.6,hasO?m.o[0]:0],["V.2",P2,.6,hasO?m.o[2]:0],["X.1",P1+PN,.7,0],["X.2",P2+PN,.7,0],["G.G",GG,.58,0],["+2,5",1-cum(2),.6,0],["-2,5",cum(2),.62,0],["+1,5",1-cum(1),.82,0],["-3,5",cum(3),.85,0]],b=mk[0],ch=mk[0];
for(var k=0;k<mk.length;k++){if(mk[k][1]>=mk[k][2]){ch=mk[k];break}if(mk[k][1]>b[1])b=mk[k];ch=b}
var od=ch[3]>0?ch[3]:Math.max(1.03,Math.round(93/Math.max(.05,ch[1]))/100);return{p:ch[0],o:od}}
function cpDay(){return(document.getElementById("cp_d")||{}).value||dayOff(0)}
function cpGen(){var d=cpDay(),L=M.filter(function(m){return(m.date||"").slice(0,10)===d&&m.ph!==""&&m.ph!=null&&!pend(m)}).sort(function(a,b){return(a.date||"")<(b.date||"")?-1:1}).slice(0,10);
if(!L.length){CPMSG="Aucun match avec un score prédit à cette date. Ajoutez ou générez d’abord les matchs du jour.";render();return}
var c={id:"cp"+d,date:d,title:"CotePro du "+cpDate(d),pub:true,rows:L.map(function(m){var r=cpMarket(m);return{h:m.home,a:m.away,p:r.p,o:r.o}})};
CP=CP.filter(function(x){return x.id!==c.id});CP.unshift(c);saveCP();CPMSG=L.length+" pronostic(s) généré(s) pour le "+cpDate(d)+".";render()}
function cpNew(){var d=cpDay();CP=CP.filter(function(x){return x.id!=="cp"+d});CP.unshift({id:"cp"+d,date:d,title:"CotePro du "+cpDate(d),pub:true,rows:[]});saveCP();CPMSG="";render()}
function cpSet(i,j,k,v){if(k==="o")v=parseFloat(String(v).replace(",","."))||1;CP[i].rows[j][k]=v;saveCP();if(k==="o")render()}
function cpDelRow(i,j){CP[i].rows.splice(j,1);saveCP();render()}
function cpAddRow(i){var h=(document.getElementById("cp_h"+i)||{}).value||"",a=(document.getElementById("cp_a"+i)||{}).value||"",p=(document.getElementById("cp_p"+i)||{}).value||"V.1",o=parseFloat(String((document.getElementById("cp_o"+i)||{}).value||"1.30").replace(",","."))||1.3;if(!h.trim()||!a.trim()){CPMSG="Saisissez les deux équipes.";render();return}CP[i].rows.push({h:cn(h),a:cn(a),p:p,o:o});saveCP();CPMSG="";render()}
function cpPub(i,c){CP[i].pub=c;saveCP()}
function cpDel(i){pmConfirm("Supprimer ce coupon ?",function(){CP.splice(i,1);saveCP();render()})}
function cpOpts(sel){return CPK.map(function(k){return'<option'+(k===sel?" selected":"")+'>'+k+'</option>'}).join("")}
function cpCard(){var h='<div class="card"><h2 style="margin-top:0">CotePro</h2><p style="font-size:13px;color:var(--mu);margin:0 0 8px">Génère la liste de pronostics du jour avec la cote de chaque pronostic et le total combiné.</p><label>Date</label><input type="date" id="cp_d" value="'+dayOff(0)+'"><div class="acts"><button class="btn" onclick="cpGen()">Générer le CotePro</button><button class="btn s" onclick="cpNew()">Coupon vide</button></div>'+(CPMSG?'<p class="ok" style="font-size:13px;margin:10px 0 0">'+esc(CPMSG)+'</p>':'')+'</div>';
CP.forEach(function(c,i){var tot=cpTotal(c);h+='<div class="card"><div class="item"><div class="t">'+esc(c.title)+'<small>'+c.rows.length+' ligne(s)'+(tot?' · total '+tot:'')+'</small></div><label style="display:flex;gap:6px;align-items:center;margin:0;font-size:13px;color:var(--tx)"><input type="checkbox" style="width:auto" '+(c.pub!==false?"checked":"")+' onchange="cpPub('+i+',this.checked)"> Visible</label><button class="btn d" onclick="cpDel('+i+')">Suppr.</button></div>'+
c.rows.map(function(r,j){return'<div class="item" style="margin-top:8px"><div class="t">'+esc(r.h)+' – '+esc(r.a)+'</div><select style="width:auto" onchange="cpSet('+i+','+j+',\'p\',this.value)">'+cpOpts(r.p)+'</select><input style="width:72px" value="'+esc(String(r.o||"").replace(".",","))+'" placeholder="Cote" onchange="cpSet('+i+','+j+',\'o\',this.value)"><select style="width:auto" onchange="cpSet('+i+','+j+',\'st\',this.value)">'+stOpts(r.st)+'</select><button class="btn s" onclick="cpDelRow('+i+','+j+')">✕</button></div>'}).join("")+
'<div class="g2" style="margin-top:10px"><input id="cp_h'+i+'" placeholder="Équipe domicile"><input id="cp_a'+i+'" placeholder="Équipe extérieur"></div><div class="acts"><select id="cp_p'+i+'" style="width:auto">'+cpOpts("V.1")+'</select><input id="cp_o'+i+'" style="width:90px" placeholder="Cote (1,30)"><button class="btn s" onclick="cpAddRow('+i+')">Ajouter une ligne</button></div><div class="g2" style="margin-top:8px"><input placeholder="Code 1xBet (ex: A1B2C)" value="'+esc(c.code1x||"")+'" onchange="cpCode('+i+',\'code1x\',this.value)"><input placeholder="Code Linebet (ex: X9Y8Z)" value="'+esc(c.codelb||"")+'" onchange="cpCode('+i+',\'codelb\',this.value)"></div></div>'});return h}
var PMMSG="";
function pmProb(m){var a=+m.ph,b=+m.pa,k=a>b?0:a===b?1:2,lh=Math.max(.4,a+.25),la=Math.max(.4,b+.25),P;
if(m.o&&m.o.length===3){var q=[1/m.o[0],1/m.o[1],1/m.o[2]],s=q[0]+q[1]+q[2],d=q[0]/s-q[2]/s;lh=Math.max(.35,1.3*(1+d));la=Math.max(.35,1.3*(1-d));var ps=pois(lh,a)*pois(la,b);return{p:q[k]/s,o:m.o[k],so:Math.max(3.5,Math.round(92/Math.max(.03,ps))/100)}}
var p1=0,pn=0,p2=0,i,j;for(i=0;i<=8;i++)for(j=0;j<=8;j++){var x=pois(lh,i)*pois(la,j);if(i>j)p1+=x;else if(i===j)pn+=x;else p2+=x}
var t=p1+pn+p2;P=[p1,pn,p2][k]/t;var ps0=pois(lh,a)*pois(la,b);return{p:P,o:Math.max(1.05,Math.round(93/P)/100),so:Math.max(3.5,Math.round(92/Math.max(.03,ps0))/100)}}
function pmDay(){return(document.getElementById("pm_d")||{}).value||dayOff(0)}
function pmGen(){var d=pmDay(),L=M.filter(function(m){return(m.date||"").slice(0,10)===d&&m.ph!==""&&m.ph!=null&&!pend(m)}).map(function(m){return{m:m,r:pmProb(m)}}).sort(function(x,y){return y.r.p-x.r.p}).slice(0,5);
if(L.length<2){PMMSG="Il faut au moins 2 matchs avec un score prédit à cette date. Ajoutez ou générez d’abord les matchs du jour.";render();return}
var c={id:"pm"+d,date:d,title:"ProMax du "+cpDate(d),pub:true,rows:L.map(function(x){return{h:x.m.home,a:x.m.away,s:x.m.ph+"-"+x.m.pa,o:x.r.so}})};
PM=PM.filter(function(x){return x.id!==c.id});PM.unshift(c);savePM();PMMSG=L.length+" match(s) combiné(s), total "+pmTotal(c)+".";render()}
function pmNew(){var d=pmDay();PM=PM.filter(function(x){return x.id!=="pm"+d});PM.unshift({id:"pm"+d,date:d,title:"ProMax du "+cpDate(d),pub:true,rows:[]});savePM();PMMSG="";render()}
function pmSet(i,j,k,v){if(k==="o")v=parseFloat(String(v).replace(",","."))||1;PM[i].rows[j][k]=v;savePM();render()}
function pmDelRow(i,j){PM[i].rows.splice(j,1);savePM();render()}
function pmAddRow(i){var g=function(n){return((document.getElementById(n+i)||{}).value||"").trim()},h=g("pm_h"),a=g("pm_a"),s=g("pm_s"),o=parseFloat(g("pm_o").replace(",","."));if(!h||!a||!/\d\s*[-–:]\s*\d/.test(s)||!(o>=1)){PMMSG="Saisissez les deux équipes, le score (ex. 2-1) et la cote (ex. 1,50).";render();return}PM[i].rows.push({h:cn(h),a:cn(a),s:s.replace(/\s*[-–:]\s*/,"-"),o:o});savePM();PMMSG="";render()}
function pmPub(i,c){PM[i].pub=c;savePM()}
function pmDel(i){pmConfirm("Supprimer ce ProMax ?",function(){PM.splice(i,1);savePM();render()})}
function pmCard(){var h='<div class="card"><h2 style="margin-top:0">ProMax</h2><p style="font-size:13px;color:var(--mu);margin:0 0 8px">Combine 5 matchs avec leur score prédit et les cotes des scores exacts.</p><label>Date</label><input type="date" id="pm_d" value="'+dayOff(0)+'"><div class="acts"><button class="btn" onclick="pmGen()">Générer le ProMax (5 matchs)</button><button class="btn s" onclick="pmNew()">Combiné vide</button></div>'+(PMMSG?'<p class="ok" style="font-size:13px;margin:10px 0 0">'+esc(PMMSG)+'</p>':'')+'</div>';
PM.forEach(function(c,i){h+='<div class="card"><div class="item"><div class="t">'+esc(c.title)+'<small>'+c.rows.length+' match(s) · total '+pmTotal(c)+'</small></div><label style="display:flex;gap:6px;align-items:center;margin:0;font-size:13px;color:var(--tx)"><input type="checkbox" style="width:auto" '+(c.pub!==false?"checked":"")+' onchange="pmPub('+i+',this.checked)"> Visible</label><button class="btn d" onclick="pmDel('+i+')">Suppr.</button></div>'+
c.rows.map(function(r,j){return'<div class="item" style="margin-top:8px"><div class="t">'+esc(r.h)+' – '+esc(r.a)+'</div><input style="width:64px" value="'+esc(r.s)+'" onchange="pmSet('+i+','+j+',\'s\',this.value)"><input style="width:72px" value="'+esc(String(r.o).replace(".",","))+'" onchange="pmSet('+i+','+j+',\'o\',this.value)"><select style="width:auto" onchange="pmSet('+i+','+j+',\'st\',this.value)">'+stOpts(r.st)+'</select><button class="btn s" onclick="pmDelRow('+i+','+j+')">✕</button></div>'}).join("")+
'<div class="g2" style="margin-top:10px"><input id="pm_h'+i+'" placeholder="Équipe domicile"><input id="pm_a'+i+'" placeholder="Équipe extérieur"></div><div class="g2" style="margin-top:8px"><input id="pm_s'+i+'" placeholder="Score (2-1)"><input id="pm_o'+i+'" placeholder="Cote (1,50)"></div><div class="acts"><button class="btn s" onclick="pmAddRow('+i+')">Ajouter un match</button></div><div class="g2" style="margin-top:8px"><input placeholder="Code 1xBet (ex: A1B2C)" value="'+esc(c.code1x||"")+'" onchange="pmCode('+i+',\'code1x\',this.value)"><input placeholder="Code Linebet (ex: X9Y8Z)" value="'+esc(c.codelb||"")+'" onchange="pmCode('+i+',\'codelb\',this.value)"></div></div>'});return h}
var WWMSG="";
function wwDay(){return(document.getElementById("ww_d")||{}).value||dayOff(0)}
function wwGen(){var d=wwDay(),L=[];M.forEach(function(m){if((m.date||"").slice(0,10)!==d||m.ph===""||m.ph==null||pend(m))return;var a=+m.ph,b=+m.pa;if(a===b)return;var x=pmProb(m);L.push({t:a>b?m.home:m.away,v:a>b?m.away:m.home,p:x.p,o:x.o})});
if(L.length<2){WWMSG="Pas assez de matchs avec un vainqueur prédit à cette date. Ajoutez ou générez d’abord les matchs du jour.";render();return}
L.sort(function(a,b){return b.p-a.p});var S=L.filter(function(x){return x.p>=.5});if(S.length<3)S=L.slice(0,5);S=S.slice(0,9);
var c={id:"ww"+d,date:d,title:"WinWin du "+cpDate(d),pub:true,rows:S.map(function(x){return{t:x.t,v:x.v,o:x.o}})};
WW=WW.filter(function(x){return x.id!==c.id});WW.unshift(c);saveWW();WWMSG=S.length+" équipe(s) favorite(s) pour le "+cpDate(d)+".";render()}
function wwNew(){var d=wwDay();WW=WW.filter(function(x){return x.id!=="ww"+d});WW.unshift({id:"ww"+d,date:d,title:"WinWin du "+cpDate(d),pub:true,rows:[]});saveWW();WWMSG="";render()}
function wwSet(i,j,k,v){if(k==="o")v=parseFloat(String(v).replace(",","."))||1;WW[i].rows[j][k]=v;saveWW();render()}
function wwDelRow(i,j){WW[i].rows.splice(j,1);saveWW();render()}
function wwAddRow(i){var t=((document.getElementById("ww_t"+i)||{}).value||"").trim(),v=((document.getElementById("ww_v"+i)||{}).value||"").trim(),o=parseFloat(String((document.getElementById("ww_o"+i)||{}).value||"1.30").replace(",","."))||1.3;if(!t){WWMSG="Saisissez l’équipe.";render();return}WW[i].rows.push({t:cn(t),v:v?cn(v):"",o:o});saveWW();WWMSG="";render()}
function wwPub(i,c){WW[i].pub=c;saveWW()}
function wwDel(i){pmConfirm("Supprimer ce WinWin ?",function(){WW.splice(i,1);saveWW();render()})}
function wwCard(){var h='<div class="card"><h2 style="margin-top:0">WinWin</h2><p style="font-size:13px;color:var(--mu);margin:0 0 8px">Liste des équipes qui devraient gagner aujourd’hui avec la cote du pronostic et le total combiné.</p><label>Date</label><input type="date" id="ww_d" value="'+dayOff(0)+'"><div class="acts"><button class="btn" onclick="wwGen()">Générer le WinWin</button><button class="btn s" onclick="wwNew()">Liste vide</button></div>'+(WWMSG?'<p class="ok" style="font-size:13px;margin:10px 0 0">'+esc(WWMSG)+'</p>':'')+'</div>';
WW.forEach(function(c,i){var tot=wwTotal(c);h+='<div class="card"><div class="item"><div class="t">'+esc(c.title)+'<small>'+c.rows.length+' équipe(s)'+(tot?' · total '+tot:'')+'</small></div><label style="display:flex;gap:6px;align-items:center;margin:0;font-size:13px;color:var(--tx)"><input type="checkbox" style="width:auto" '+(c.pub!==false?"checked":"")+' onchange="wwPub('+i+',this.checked)"> Visible</label><button class="btn d" onclick="wwDel('+i+')">Suppr.</button></div>'+
c.rows.map(function(r,j){return'<div class="item" style="margin-top:8px"><div class="t">'+esc(r.t)+'<small>'+(r.v?'face à '+esc(r.v):"")+'</small></div><input style="width:72px" value="'+esc(String(r.o||"").replace(".",","))+'" placeholder="Cote" onchange="wwSet('+i+','+j+',\'o\',this.value)"><select style="width:auto" onchange="wwSet('+i+','+j+',\'st\',this.value)">'+stOpts(r.st)+'</select><button class="btn s" onclick="wwDelRow('+i+','+j+')">✕</button></div>'}).join("")+
'<div class="g2" style="margin-top:10px"><input id="ww_t'+i+'" placeholder="Équipe qui gagne"><input id="ww_v'+i+'" placeholder="Adversaire (facultatif)"></div><div class="acts"><input id="ww_o'+i+'" style="width:90px" placeholder="Cote (1,30)"><button class="btn s" onclick="wwAddRow('+i+')">Ajouter une équipe</button></div><div class="g2" style="margin-top:8px"><input placeholder="Code 1xBet (ex: A1B2C)" value="'+esc(c.code1x||"")+'" onchange="wwCode('+i+',\'code1x\',this.value)"><input placeholder="Code Linebet (ex: X9Y8Z)" value="'+esc(c.codelb||"")+'" onchange="wwCode('+i+',\'codelb\',this.value)"></div></div>'});return h}
function compSel(cur){var all=[],h='<label>Compétition</label><select id="lea">';Object.keys(CG).forEach(function(k){h+='<optgroup label="'+k+'">'+CG[k].map(function(c){all.push(c);return'<option'+(c===cur?' selected':'')+'>'+c+'</option>'}).join("")+'</optgroup>'});if(cur&&all.indexOf(cur)<0)h+='<option selected>'+esc(cur)+'</option>';return h+'</select>'}
function clubSel0(w){var h='<select id="cs'+w+'" onchange="pickClub(\''+w+'\')"><option value="">— Choisir un club —</option>';Object.keys(CL).forEach(function(k){h+='<optgroup label="'+k+'">'+CL[k].split(",").map(function(c){return'<option>'+c+'</option>'}).join("")+'</optgroup>'});return h+'</select>'}
function pickClub(w){var n=document.getElementById("cs"+w).value;if(!n)return;document.getElementById(w==="h"?"hn":"an").value=n;var u=logoOf(n);if(w==="h"){lh=u}else{la=u}document.getElementById(w==="h"?"ph1":"ph2").innerHTML='<img class="mini" src="'+u+'">'}

function setAdTab(t){adTab=t;if(typeof renderNav==="function")renderNav("admin");render();window.scrollTo(0,0)}
function render(){if(typeof renderNav==="function")renderNav("admin");document.getElementById("app").innerHTML=admin();var t=document.getElementById("tip");if(t){var m=ed?M.filter(function(x){return x.id===ed})[0]:null;t.value=m?m.tip:"auto"}}
function logout(){try{sessionStorage.removeItem("pm_auth")}catch(e){}location.href="index.html"}
load();daySeed();purgePast();autoPublish();render();autoBoot();
// --- Admin Video 12s ZIP Generator ---
var VIDBUSY=false,VIDMSG="",VIDERR=false,VIDSRC="active";
function pmCrc32(buf){
  var c,t=pmCrc32.t;
  if(!t){t=[];for(var n=0;n<256;n++){c=n;for(var k=0;k<8;k++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);t[n]=c}pmCrc32.t=t}
  c=0xffffffff;
  for(var i=0;i<buf.length;i++)c=t[(c^buf[i])&0xff]^(c>>>8);
  return(c^0xffffffff)>>>0;
}
function pmBuildZip(entries){
  var parts=[],cent=[],off=0,enc=new TextEncoder();
  entries.forEach(function(e){
    var nb=enc.encode(e.name),d=e.data,crc=pmCrc32(d);
    var lh=new Uint8Array(30+nb.length),lv=new DataView(lh.buffer);
    lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x0800,true);
    lv.setUint16(8,0,true);lv.setUint16(10,0,true);lv.setUint16(12,0,true);
    lv.setUint32(14,crc,true);lv.setUint32(18,d.length,true);lv.setUint32(22,d.length,true);
    lv.setUint16(26,nb.length,true);lv.setUint16(28,0,true);
    lh.set(nb,30);
    parts.push(lh,d);
    var ch=new Uint8Array(46+nb.length),cv=new DataView(ch.buffer);
    cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x0800,true);
    cv.setUint16(10,0,true);cv.setUint16(12,0,true);cv.setUint16(14,0,true);
    cv.setUint32(16,crc,true);cv.setUint32(20,d.length,true);cv.setUint32(24,d.length,true);
    cv.setUint16(28,nb.length,true);cv.setUint16(30,0,true);cv.setUint16(32,0,true);
    cv.setUint16(34,0,true);cv.setUint16(36,0,true);cv.setUint32(38,0,true);
    cv.setUint32(42,off,true);
    ch.set(nb,46);
    cent.push(ch);
    off+=lh.length+d.length;
  });
  var csz=0;cent.forEach(function(c){csz+=c.length});
  var end=new Uint8Array(22),ev=new DataView(end.buffer);
  ev.setUint32(0,0x06054b50,true);ev.setUint16(8,entries.length,true);ev.setUint16(10,entries.length,true);
  ev.setUint32(12,csz,true);ev.setUint32(16,off,true);
  return new Blob(parts.concat(cent,[end]),{type:"application/zip"});
}
function pmVidMatches(){
  var src=(document.getElementById("vid_src")||{}).value||VIDSRC||"active";
  VIDSRC=src;
  if(src==="active"){
    return M.filter(function(m){return m.pub&&!m.arch&&!pend(m)});
  }
  if(typeof champMatches==="function"){
    return champMatches(src);
  }
  return [];
}
function pmRecord12s(m){
  return new Promise(function(resolve,reject){
    if(typeof MediaRecorder==="undefined"){reject(new Error("MediaRecorder non supporté par ce navigateur"));return}
    var cv=document.createElement("canvas");cv.width=720;cv.height=1280;
    var ctx=cv.getContext("2d");
    var tip=(m.tips||"").split("\n")[0]||tipLbl(m);
    var mime=MediaRecorder.isTypeSupported("video/webm;codecs=vp9")?"video/webm;codecs=vp9":"video/webm";
    var stream=cv.captureStream(24);
    var rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:1400000});
    var chunks=[];
    rec.ondataavailable=function(e){if(e.data&&e.data.size>0)chunks.push(e.data)};
    rec.onstop=function(){
      var b=new Blob(chunks,{type:mime});
      b.arrayBuffer().then(function(ab){resolve(new Uint8Array(ab))}).catch(reject);
    };
    var t0=Date.now(),dur=12000;
    function draw(){
      var el=Date.now()-t0,p=Math.min(1,el/dur),rev=el>=6000;
      ctx.fillStyle="#0d1310";ctx.fillRect(0,0,720,1280);
      ctx.fillStyle="#12a150";ctx.fillRect(0,0,720,10);
      ctx.fillStyle="#16201a";ctx.strokeStyle="#25332b";ctx.lineWidth=3;
      ctx.beginPath();ctx.roundRect(36,90,648,1100,32);ctx.fill();ctx.stroke();
      ctx.textAlign="center";
      ctx.fillStyle="#12a150";ctx.font="bold 46px system-ui,sans-serif";ctx.fillText("PRONOMAX",360,175);
      ctx.fillStyle="#93a39a";ctx.font="22px system-ui,sans-serif";ctx.fillText((m.league||"").toUpperCase()+" · "+(m.date||"").replace("T"," "),360,220);
      ctx.fillStyle="#eaf2ed";ctx.font="bold 32px system-ui,sans-serif";
      ctx.fillText(m.home,185,430);ctx.fillText(m.away,535,430);
      ctx.fillStyle="#93a39a";ctx.font="bold 34px system-ui,sans-serif";ctx.fillText("VS",360,360);
      ctx.strokeStyle="#25332b";ctx.beginPath();ctx.moveTo(80,520);ctx.lineTo(640,520);ctx.stroke();
      if(!rev){
        ctx.fillStyle="#93a39a";ctx.font="bold 24px system-ui,sans-serif";ctx.fillText("ANALYSE EN COURS ("+Math.ceil((6000-el)/1000)+"s)",360,640);
        ctx.fillStyle="#101813";ctx.strokeStyle="#12a150";ctx.beginPath();ctx.roundRect(140,700,440,170,24);ctx.fill();ctx.stroke();
        ctx.fillStyle="#eaf2ed";ctx.font="bold 96px system-ui,sans-serif";ctx.fillText("? - ?",360,815);
      }else{
        ctx.fillStyle="#93a39a";ctx.font="bold 24px system-ui,sans-serif";ctx.fillText("SCORE EXACT PRÉDIT",360,625);
        ctx.fillStyle="#101813";ctx.strokeStyle="#12a150";ctx.lineWidth=4;ctx.beginPath();ctx.roundRect(140,670,440,170,24);ctx.fill();ctx.stroke();
        ctx.fillStyle="#ffffff";ctx.font="bold 100px system-ui,sans-serif";ctx.fillText(m.ph+" - "+m.pa,360,788);
        ctx.fillStyle="#93a39a";ctx.font="bold 24px system-ui,sans-serif";ctx.fillText("PRONOSTIC UNIQUE",360,910);
        ctx.fillStyle="#12a150";ctx.beginPath();ctx.roundRect(190,945,340,86,43);ctx.fill();
        ctx.fillStyle="#ffffff";ctx.font="bold 46px system-ui,sans-serif";ctx.fillText(tip,360,1004);
      }
      ctx.fillStyle="#12a150";ctx.fillRect(72,1130,Math.round(576*p),10);
      ctx.fillStyle="#93a39a";ctx.font="20px system-ui,sans-serif";ctx.fillText("Poisson + H2H (55%) · Vidéo 12s",360,1175);
    }
    rec.start();
    var iv=setInterval(function(){
      draw();
      if(Date.now()-t0>=dur){clearInterval(iv);rec.stop()}
    },42);
    draw();
  });
}
function pmGenVideosZip(){
  if(VIDBUSY)return;
  var list=pmVidMatches();
  if(!list.length){VIDERR=true;VIDMSG="Aucun pronostic disponible pour cette sélection.";render();return}
  VIDBUSY=true;VIDERR=false;VIDMSG="Création des vidéos 12s : 0/"+list.length+"…";render();
  var entries=[],idx=0;
  list.reduce(function(p,m){
    return p.then(function(){
      idx++;VIDMSG="Création de la vidéo "+idx+"/"+list.length+" ("+m.home+" - "+m.away+") · 12s…";
      var st=document.getElementById("vid_st");if(st)st.textContent=VIDMSG;
      return pmRecord12s(m).then(function(bytes){
        var slug=(String(m.date||"").slice(0,10)+"_"+m.home+"_vs_"+m.away).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
        entries.push({name:slug+".webm",data:bytes});
      });
    });
  },Promise.resolve()).then(function(){
    var blob=pmBuildZip(entries);
    var a=document.createElement("a");
    a.href=URL.createObjectURL(blob);
    a.download="pronomax-videos-12s-"+VIDSRC+".zip";
    a.click();
    VIDERR=false;VIDMSG=entries.length+" vidéo(s) de 12s prêtes dans le ZIP !";
  }).catch(function(e){
    VIDERR=true;VIDMSG="Erreur génération vidéo : "+(e.message||"navigateur incompatible");
  }).then(function(){VIDBUSY=false;render()});
}
function videosCard(){
  var opts='<option value="active"'+(VIDSRC==="active"?" selected":"")+'>Matchs actifs du jour</option>'+
    (typeof CHAMPS!=="undefined"?CHAMPS.map(function(c){return'<option value="'+esc(c)+'"'+(VIDSRC===c?" selected":"")+'>'+esc(c)+'</option>'}).join(""):"");
  return '<div class="card"><h2 style="margin-top:0">🎬 Vidéos 12s des pronostics (ZIP Admin)</h2>'+
    '<p style="font-size:13px;color:var(--mu);margin:0 0 8px">Réservé uniquement à la zone administrateur : téléchargez le pack MP4 prêt (12s par match) ou générez un nouveau ZIP vidéo en direct pour vos pronostics.</p>'+
    '<div class="acts" style="margin-top:6px"><a class="btn" href="pronomax-videos.zip" download="pronomax-videos.zip">⬇ Télécharger le pack MP4 prêt (ZIP)</a></div>'+
    '<label>Ou générer en direct (12s / match, format vertical 9:16)</label>'+
    '<select id="vid_src" onchange="VIDSRC=this.value">' + opts + '</select>'+
    '<div class="acts"><button type="button" class="btn s" '+(VIDBUSY?"disabled":"")+' onclick="pmGenVideosZip()">🎥 Générer &amp; télécharger ZIP (12s/match)</button></div>'+
    (VIDMSG?'<p id="vid_st" class="'+(VIDERR?"ko":"ok")+'" style="font-size:13px;margin:10px 0 0">'+esc(VIDMSG)+'</p>':'<p id="vid_st" class="ok" style="font-size:13px;margin:10px 0 0"></p>')+
    '</div>';
}
// --- End Admin Video 12s ZIP Generator ---
// --- Admin Championnats & Zmax ---
var adChampSel="Ligue des Champions",adZmCat="Cote 2",ZMMSG="";
function champAdminCard(){
  var opts=(typeof CHAMPS!=="undefined"?CHAMPS:[]).map(function(c){
    return '<option value="'+esc(c)+'"'+(adChampSel===c?' selected':'')+'>'+esc(c)+'</option>';
  }).join("");
  var list=typeof champMatches==="function"?champMatches(adChampSel):[];
  var h='<div class="card"><h2 style="margin-top:0">Championnats (Europe &amp; Coupes UEFA)</h2>'+
    '<label>Compétition</label><select onchange="adChampSel=this.value;render()">'+opts+'</select>'+
    '<p style="font-size:12px;color:var(--mu);margin:8px 0 0">'+list.length+' match(s) programmé(s) dans cette compétition.</p></div>';
  list.forEach(function(x){
    var tip=(x.tips||"").split("\n")[0]||tipLbl(x);
    h+='<div class="card item"><div class="t">'+esc(x.home)+' <b>'+x.ph+'-'+x.pa+'</b> '+esc(x.away)+' <span class="badge">'+esc(tip)+'</span><small>'+fd(x.date)+'</small></div></div>';
  });
  return h;
}
function zmSet(id,j,k,v){
  var c=ZM.filter(function(x){return x.id===id})[0];if(!c)return;
  if(k==="o")v=parseFloat(String(v).replace(",","."))||1;
  c.rows[j][k]=v;saveZM();if(k==="o")render();
}
function zmDelRow(id,j){var c=ZM.filter(function(x){return x.id===id})[0];if(!c)return;c.rows.splice(j,1);saveZM();render()}
function zmAddRow(id){
  var c=ZM.filter(function(x){return x.id===id})[0];if(!c)return;
  var h=((document.getElementById("zm_h_"+id)||{}).value||"").trim();
  var a=((document.getElementById("zm_a_"+id)||{}).value||"").trim();
  var p=((document.getElementById("zm_p_"+id)||{}).value||"V1").trim();
  var o=parseFloat(String((document.getElementById("zm_o_"+id)||{}).value||"1.45").replace(",","."))||1.45;
  if(!h||!a){ZMMSG="Saisissez les deux équipes.";render();return}
  c.rows.push({h:cn(h),a:cn(a),p:p,o:o});saveZM();ZMMSG="";render();
}
function zmCode(id,k,v){var c=ZM.filter(function(x){return x.id===id})[0];if(!c)return;c[k]=v.trim().toUpperCase();saveZM()}
function zmAdminCard(){
  var cats=typeof ZMAX_CATS!=="undefined"?ZMAX_CATS:[];
  var opts=cats.map(function(c){return'<option value="'+esc(c)+'"'+(adZmCat===c?' selected':'')+'>'+esc(c)+'</option>'}).join("");
  var h='<div class="card"><h2 style="margin-top:0">Zmax (Combinés &amp; Compartiments)</h2>'+
    '<label>Compartiment</label><select onchange="adZmCat=this.value;render()">'+opts+'</select>'+
    (ZMMSG?'<p class="ko" style="font-size:13px;margin:8px 0 0">'+esc(ZMMSG)+'</p>':'')+
    '</div>';
  var list=ZM.filter(function(c){return c.cat===adZmCat});
  list.forEach(function(c){
    var tot=cpTotal(c);
    h+='<div class="card"><div class="item"><div class="t">'+esc(c.title)+'<small>'+c.rows.length+' équipe(s)'+(tot?' · total '+tot:'')+'</small></div></div>'+
      c.rows.map(function(r,j){
        return'<div class="item" style="margin-top:8px"><div class="t">'+esc(r.h)+' – '+esc(r.a)+'</div>'+
          '<input style="width:120px" value="'+esc(r.p)+'" onchange="zmSet(\''+c.id+'\','+j+',\'p\',this.value)">'+
          '<input style="width:72px" value="'+esc(String(r.o||"").replace(".",","))+'" onchange="zmSet(\''+c.id+'\','+j+',\'o\',this.value)">'+
          '<select style="width:auto" onchange="zmSet(\''+c.id+'\','+j+',\'st\',this.value)">'+stOpts(r.st)+'</select>'+
          '<button class="btn s" onclick="zmDelRow(\''+c.id+'\','+j+')">✕</button></div>';
      }).join("")+
      '<div class="g2" style="margin-top:10px"><input id="zm_h_'+c.id+'" placeholder="Équipe domicile"><input id="zm_a_'+c.id+'" placeholder="Équipe extérieur"></div>'+
      '<div class="acts"><input id="zm_p_'+c.id+'" style="width:130px" placeholder="Pronostic (ex: V1)"><input id="zm_o_'+c.id+'" style="width:90px" placeholder="Cote (1,45)"><button class="btn s" onclick="zmAddRow(\''+c.id+'\')">Ajouter</button></div>'+
      '<div class="g2" style="margin-top:8px"><input placeholder="Code 1xBet" value="'+esc(c.code1x||"")+'" onchange="zmCode(\''+c.id+'\',\'code1x\',this.value)"><input placeholder="Code Linebet" value="'+esc(c.codelb||"")+'" onchange="zmCode(\''+c.id+'\',\'codelb\',this.value)"></div></div>';
  });
  return h;
}
// --- End Admin Championnats & Zmax ---
// --- Admin WeekMax ---
var WMMSG="";
function wmNew(){
  var d=(document.getElementById("wm_d")||{}).value||dayOff(0);
  WM=WM.filter(function(x){return x.id!=="wm-"+d});
  WM.unshift({id:"wm-"+adWmCat.toLowerCase().replace(/[^a-z0-9]/g,"")+"-"+d,cat:adWmCat,date:d,title:"WeekMax "+adWmCat+" · "+cpDate(d),pub:true,rows:[]});
  saveWM();WMMSG="";render();
}
function wmSet(i,j,k,v){if(k==="o")v=parseFloat(String(v).replace(",","."))||1;WM[i].rows[j][k]=v;saveWM();if(k==="o")render()}
function wmDelRow(i,j){WM[i].rows.splice(j,1);saveWM();render()}
function wmAddRow(i){
  var h=((document.getElementById("wm_h"+i)||{}).value||"").trim();
  var a=((document.getElementById("wm_a"+i)||{}).value||"").trim();
  var p=((document.getElementById("wm_p"+i)||{}).value||"V1").trim();
  var o=parseFloat(String((document.getElementById("wm_o"+i)||{}).value||"1.40").replace(",","."))||1.4;
  if(!h||!a){WMMSG="Saisissez les deux équipes.";render();return}
  WM[i].rows.push({h:cn(h),a:cn(a),p:p,o:o});saveWM();WMMSG="";render();
}
function wmPub(i,c){WM[i].pub=c;saveWM()}
function wmCode(i,k,v){WM[i][k]=v.trim().toUpperCase();saveWM()}
function wmDel(i){pmConfirm("Supprimer ce WeekMax ?",function(){WM.splice(i,1);saveWM();render()})}
var adWmCat="Cote 2";
function wmAdminCard(){
  var cats=typeof ZMAX_CATS!=="undefined"?ZMAX_CATS:[];
  var opts=cats.map(function(c){return'<option value="'+esc(c)+'"'+(adWmCat===c?' selected':'')+'>'+esc(c)+'</option>'}).join("");
  var h='<div class="card"><h2 style="margin-top:0">WeekMax (Coupons &amp; Pronostics de la semaine)</h2>'+
    '<label>Compartiment</label><select onchange="adWmCat=this.value;render()">'+opts+'</select>'+
    '<label>Date de fin de semaine</label><input type="date" id="wm_d" value="'+dayOff(6)+'">'+
    '<div class="acts"><button type="button" class="btn" onclick="wmNew()">Nouveau WeekMax ('+esc(adWmCat)+')</button></div>'+
    (WMMSG?'<p class="ko" style="font-size:13px;margin:10px 0 0">'+esc(WMMSG)+'</p>':'')+'</div>';
  WM.forEach(function(c,i){
    if(c.cat&&c.cat!==adWmCat)return;
    var tot=cpTotal(c);
    h+='<div class="card"><div class="item"><div class="t">'+esc(c.title)+'<small>'+c.rows.length+' ligne(s)'+(tot?' · total '+tot:'')+'</small></div>'+
      '<label style="display:flex;gap:6px;align-items:center;margin:0;font-size:13px;color:var(--tx)"><input type="checkbox" style="width:auto" '+(c.pub!==false?"checked":"")+' onchange="wmPub('+i+',this.checked)"> Visible</label>'+
      '<button type="button" class="btn d" onclick="wmDel('+i+')">Suppr.</button></div>'+
      c.rows.map(function(r,j){
        return'<div class="item" style="margin-top:8px"><div class="t">'+esc(r.h)+' – '+esc(r.a)+'</div>'+
          '<input style="width:110px" value="'+esc(r.p)+'" onchange="wmSet('+i+','+j+',\'p\',this.value)">'+
          '<input style="width:72px" value="'+esc(String(r.o||"").replace(".",","))+'" onchange="wmSet('+i+','+j+',\'o\',this.value)">'+
          '<select style="width:auto" onchange="wmSet('+i+','+j+',\'st\',this.value)">'+stOpts(r.st)+'</select>'+
          '<button type="button" class="btn s" onclick="wmDelRow('+i+','+j+')">✕</button></div>';
      }).join("")+
      '<div class="g2" style="margin-top:10px"><input id="wm_h'+i+'" placeholder="Équipe domicile"><input id="wm_a'+i+'" placeholder="Équipe extérieur"></div>'+
      '<div class="acts"><input id="wm_p'+i+'" style="width:120px" placeholder="Pronostic (V1)"><input id="wm_o'+i+'" style="width:90px" placeholder="Cote (1,40)"><button type="button" class="btn s" onclick="wmAddRow('+i+')">Ajouter</button></div>'+
      '<div class="g2" style="margin-top:8px"><input placeholder="Code 1xBet" value="'+esc(c.code1x||"")+'" onchange="wmCode('+i+',\'code1x\',this.value)"><input placeholder="Code Linebet" value="'+esc(c.codelb||"")+'" onchange="wmCode('+i+',\'codelb\',this.value)"></div></div>';
  });
  return h;
}
// --- End Admin WeekMax ---
// --- Admin Coupon Photos PNG ZIP ---
var PHOTOBUSY=false,PHOTOMSG="",PHOTOERR=false,PHOTOSRC="all";
function pmLoadImg(src){
  return new Promise(function(res){
    if(!src){res(null);return}
    var im=new Image();
    im.onload=function(){res(im)};
    im.onerror=function(){res(null)};
    im.src=src;
  });
}
function pmRenderCouponPng(c,kind){
  var rows=c.rows||[];
  var loaders=rows.map(function(r){
    var lName=kind==="ww"?(r.t||""):(r.h||"");
    var rName=kind==="ww"?(r.v||""):(r.a||"");
    return Promise.all([
      pmLoadImg(typeof logoOf==="function"?logoOf(lName):""),
      rName?pmLoadImg(typeof logoOf==="function"?logoOf(rName):""):Promise.resolve(null)
    ]);
  });
  return Promise.all(loaders).then(function(imgs){
    return new Promise(function(resolve){
      var W=860,rowH=90,hdrH=92,ftrH=98;
      var H=hdrH+rows.length*rowH+ftrH;
      var cv=document.createElement("canvas");cv.width=W;cv.height=H;
      var ctx=cv.getContext("2d");
      ctx.fillStyle="#f3f6f4";ctx.fillRect(0,0,W,H);
      ctx.fillStyle="#66736b";ctx.font="bold 20px system-ui,sans-serif";ctx.textAlign="center";
      ctx.fillText((c.title||"COUPON PRONOMAX").toUpperCase(),W/2,44);
      ctx.fillStyle="#ffffff";ctx.strokeStyle="#dfe6e1";ctx.lineWidth=2;
      ctx.beginPath();ctx.roundRect(24,64,W-48,H-88,20);ctx.fill();ctx.stroke();
      rows.forEach(function(r,idx){
        var y=64+idx*rowH;
        if(idx>0){ctx.strokeStyle="#dfe6e1";ctx.beginPath();ctx.moveTo(44,y);ctx.lineTo(W-44,y);ctx.stroke()}
        var lg=typeof leagueOfRow==="function"?lgBadge(leagueOfRow(r)):"";
        ctx.fillStyle="#66736b";ctx.font="bold 14px system-ui,sans-serif";ctx.textAlign="center";
        ctx.fillText(lg,W/2,y+22);
        var pick=kind==="pm"?String(r.s||"").replace(/\s*[-–]\s*/," - "):kind==="ww"?"Victoire":String(r.p||"");
        var left=kind==="ww"?(r.t||""):(r.h||"");
        var right=kind==="ww"?(r.v?"face à "+r.v:""):(r.a||"");
        var imL=imgs[idx][0],imR=imgs[idx][1];
        if(imL){
          var sL=Math.min(40/imL.width,40/imL.height),wL=imL.width*sL,hL=imL.height*sL;
          ctx.drawImage(imL,W/2-132+(40-wL)/2,y+32+(40-hL)/2,wL,hL);
        }
        if(imR&&kind!=="ww"){
          var sR=Math.min(40/imR.width,40/imR.height),wR=imR.width*sR,hR=imR.height*sR;
          ctx.drawImage(imR,W/2+92+(40-wR)/2,y+32+(40-hR)/2,wR,hR);
        }
        ctx.fillStyle="#101a14";ctx.font="bold 18px system-ui,sans-serif";
        ctx.textAlign="right";ctx.fillText(left,W/2-144,y+58);
        if(kind!=="ww"){
          ctx.textAlign="left";ctx.fillText(right,W/2+144,y+58);
        }else if(right){
          ctx.fillStyle="#66736b";ctx.font="14px system-ui,sans-serif";ctx.textAlign="left";
          ctx.fillText(right,W/2+94,y+57);
        }
        ctx.fillStyle="#7d7d7d";ctx.beginPath();ctx.roundRect(W/2-80,y+34,160,36,10);ctx.fill();
        ctx.fillStyle="#ffffff";ctx.font="bold 18px system-ui,sans-serif";ctx.textAlign="center";
        ctx.fillText(pick,W/2,y+58);
      });
      var tot=kind==="pm"?pmTotal(c):kind==="ww"?wwTotal(c):cpTotal(c);
      if(tot){
        var ty=64+rows.length*rowH+20;
        ctx.fillStyle="#12a150";ctx.beginPath();ctx.roundRect(W/2-125,ty,250,50,14);ctx.fill();
        ctx.fillStyle="#ffffff";ctx.font="bold 24px system-ui,sans-serif";ctx.textAlign="center";
        ctx.fillText("Total "+tot,W/2,ty+33);
      }
      cv.toBlob(function(blob){
        blob.arrayBuffer().then(function(ab){resolve(new Uint8Array(ab))});
      },"image/png");
    });
  });
}
function pmGenCouponPhotos(){
  if(PHOTOBUSY)return;
  var src=(document.getElementById("photo_src")||{}).value||PHOTOSRC||"all";
  PHOTOSRC=src;
  var td=ldate(),jobs=[];
  if(src==="all"||src==="cp"){
    CP.filter(function(c){return c.pub!==false&&c.rows.length&&!isCouponFinished(c,"cp")&&(!c.date||c.date===td)}).forEach(function(c){jobs.push({c:c,k:"cp",n:"cotepro/"+c.id+".png"})});
  }
  if(src==="all"||src==="pm"){
    PM.filter(function(c){return c.pub!==false&&c.rows.length&&!isCouponFinished(c,"pm")&&(!c.date||c.date===td)}).forEach(function(c){jobs.push({c:c,k:"pm",n:"promax/"+c.id+".png"})});
  }
  if(src==="all"||src==="ww"){
    WW.filter(function(c){return c.pub!==false&&c.rows.length&&!isCouponFinished(c,"ww")&&(!c.date||c.date===td)}).forEach(function(c){jobs.push({c:c,k:"ww",n:"winwin/"+c.id+".png"})});
  }
  if(src==="all"||src==="zm"){
    (ZM.length?ZM:DAYZMAX).filter(function(c){return !c.date||c.date===td}).forEach(function(c){jobs.push({c:c,k:"cp",n:"zmax/"+c.id+".png"})});
  }
  if(src==="all"||src==="wm"){
    (WM.length?WM:DAYWEEKMAX).filter(function(c){return c.pub!==false&&c.rows.length&&(!c.date||c.date>=td)&&!isCouponFinished(c,"cp")}).forEach(function(c){jobs.push({c:c,k:"cp",n:"weekmax/"+c.id+".png"})});
  }
  if(!jobs.length){PHOTOERR=true;PHOTOMSG="Aucun coupon actif à capturer pour cette sélection.";render();return}
  PHOTOBUSY=true;PHOTOERR=false;PHOTOMSG="Génération des captures PNG : 0/"+jobs.length+"…";render();
  var entries=[];
  jobs.reduce(function(p,j,idx){
    return p.then(function(){
      return pmRenderCouponPng(j.c,j.k).then(function(bytes){
        entries.push({name:j.n,data:bytes});
        var el=document.getElementById("photo_st");if(el)el.textContent="Captures PNG : "+(idx+1)+"/"+jobs.length+"…";
      });
    });
  },Promise.resolve()).then(function(){
    var blob=pmBuildZip(entries);
    var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="pronomax-coupons-photos-"+src+".zip";a.click();
    PHOTOERR=false;PHOTOMSG=entries.length+" capture(s) PNG téléchargée(s) dans le ZIP !";
  }).catch(function(e){
    PHOTOERR=true;PHOTOMSG="Erreur capture PNG : "+(e.message||"erreur");
  }).then(function(){PHOTOBUSY=false;render()});
}
function photosCard(){
  return '<div class="card"><h2 style="margin-top:0">📸 Captures Photos des Coupons (PNG ZIP Admin)</h2>'+
    '<p style="font-size:13px;color:var(--mu);margin:0 0 8px">Téléchargez directement les captures d’écran en photo PNG haute résolution de tous vos coupons générés (CotePro, ProMax, WinWin, Zmax, WeekMax).</p>'+
    '<div class="acts" style="margin-top:6px"><a class="btn" href="pronomax-coupons-photos.zip" download="pronomax-coupons-photos.zip">⬇ Télécharger le pack photos PNG prêt (ZIP)</a></div>'+
    '<label>Ou capturer en direct par catégorie</label>'+
    '<select id="photo_src" onchange="PHOTOSRC=this.value">'+
      '<option value="all"'+(PHOTOSRC==="all"?" selected":"")+'>Tous les coupons actifs (CotePro, ProMax, WinWin, Zmax, WeekMax)</option>'+
      '<option value="cp"'+(PHOTOSRC==="cp"?" selected":"")+'>CotePro uniquement</option>'+
      '<option value="pm"'+(PHOTOSRC==="pm"?" selected":"")+'>ProMax uniquement</option>'+
      '<option value="ww"'+(PHOTOSRC==="ww"?" selected":"")+'>WinWin uniquement</option>'+
      '<option value="zm"'+(PHOTOSRC==="zm"?" selected":"")+'>Zmax uniquement</option>'+
      '<option value="wm"'+(PHOTOSRC==="wm"?" selected":"")+'>WeekMax uniquement</option>'+
    '</select>'+
    '<div class="acts"><button type="button" class="btn s" '+(PHOTOBUSY?"disabled":"")+' onclick="pmGenCouponPhotos()">📸 Capturer &amp; télécharger les photos PNG (ZIP)</button></div>'+
    (PHOTOMSG?'<p id="photo_st" class="'+(PHOTOERR?"ko":"ok")+'" style="font-size:13px;margin:10px 0 0">'+esc(PHOTOMSG)+'</p>':'<p id="photo_st" class="ok" style="font-size:13px;margin:10px 0 0"></p>')+
    '</div>';
}
// --- End Admin Coupon Photos PNG ZIP ---

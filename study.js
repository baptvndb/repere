/* Espace Programmes, khôlles prépa et PDF par thèmes */
function ensureStudyData(){ensureCompleteData();ensureProfile();if(!Array.isArray(data.kholles))data.kholles=[]}
ensureStudyData();
function programmeTasks(horizon){
  ensureStudyData();const end=addDaysIso(today(),horizon-1),tasks=[];
  upcomingDs().forEach(ds=>{
    generateAutoPlan(ds,{duration:data.profile?.schedule?.sessionMinutes||45,time:data.profile?.schedule?.time||'17:00',announce:false});
  });
  data.planner.filter(x=>x.source==='auto-plan'&&x.date>=today()&&x.date<=end&&!x.done).forEach(x=>tasks.push({subject:x.subject,topic:x.topic,detail:x.detail,source:'DS',score:100-Math.max(0,diffDaysIso(today(),x.date))*2,preferredDate:x.date,duration:x.duration}));
  data.subjects.forEach(subject=>(subject.resources||[]).forEach(resource=>{
    const rank=masteryRank[resource.mastery]??0;
    tasks.push({subject:subject.name,topic:`${rank<=1?'Apprendre':'Consolider'} : ${resource.title}`,detail:`Ressource classée « ${resource.mastery||'nouveau'} ». Travaille le cours, puis fais un exercice sans regarder la correction.`,source:'Cours',score:78-rank*13});
  }));
  const due=dueCards();
  if(due.length)tasks.push({subject:'Flashcards',topic:`Réviser ${due.length} carte(s) due(s)`,detail:'Priorité à la mémoire active : réponds avant de retourner chaque carte.',source:'Cartes',score:88,preferredDate:today(),duration:25});
  data.errors.filter(errorDue).slice(0,8).forEach(error=>tasks.push({subject:error.subject,topic:`Refaire : ${error.chapter||error.type}`,detail:error.correction||error.description,source:'Erreur',score:92,preferredDate:today()}));
  data.kholles.filter(x=>x.status!=='done'&&x.date>=today()&&x.date<=addDaysIso(end,2)).forEach(k=>{
    tasks.push({subject:k.subject,topic:`Préparer la khôlle : ${k.chapter||'programme du jour'}`,detail:k.program||'Définitions, théorèmes, méthodes et exercices types à voix haute.',source:'Khôlle',score:96,preferredDate:addDaysIso(k.date,-1)>=today()?addDaysIso(k.date,-1):today()});
  });
  if(!tasks.length){
    const subjects=data.profile?.subjects?.length?data.profile.subjects:data.subjects.map(x=>x.name);
    (subjects.length?subjects:['Révision générale']).forEach(subject=>tasks.push({subject,topic:'Session de révision active',detail:'Relis le cours, fais un exercice, puis note ce qui bloque.',source:'Profil',score:50}));
  }
  return tasks.sort((a,b)=>b.score-a.score);
}
function generateProgramme(){
  ensureStudyData();
  const horizon=Number($('#programme-horizon').value)||14,intensity=Number($('#programme-intensity').value)||2;
  const duration=Number($('#programme-duration').value)||45,startTime=$('#programme-time').value||data.profile?.schedule?.time||'17:00';
  const tasks=programmeTasks(horizon);
  data.planner=data.planner.filter(x=>!(x.source==='smart-program'&&x.date>=today()&&!x.done));
  const preferred=data.profile?.schedule?.days?.length?data.profile.schedule.days:['0','1','2','3','4','5','6'];
  const planned=[];let taskIndex=0;
  for(let offset=0;offset<horizon&&taskIndex<tasks.length;offset++){
    const date=addDaysIso(today(),offset),day=String(new Date(`${date}T12:00:00`).getDay());
    if(!preferred.includes(day))continue;
    for(let slot=0;slot<intensity&&taskIndex<tasks.length;slot++){
      let chosenIndex=tasks.findIndex((task,i)=>i>=taskIndex&&(!task.preferredDate||task.preferredDate===date));
      if(chosenIndex<0)chosenIndex=taskIndex;
      const [task]=tasks.splice(chosenIndex,1);
      const minutes=task.duration||duration;
      const time=availableTime(date,shiftTime(startTime,slot*(duration+15)),minutes,planned);
      planned.push({id:uid(),source:'smart-program',subject:task.subject,topic:task.topic,detail:task.detail,phase:task.source,date,time,duration:minutes,done:false});
    }
  }
  data.planner.push(...planned);save();
  toast(planned.length?`Programme généré : ${planned.length} session(s) sur ${horizon} jours.`:'Ajoute un DS, un cours ou une khôlle pour générer un programme.');
}
function renderProgramme(){
  const list=$('#programme-list');if(!list)return;ensureStudyData();
  const sessions=data.planner.filter(x=>['smart-program','auto-plan'].includes(x.source)&&x.date>=today()).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const smart=sessions.filter(x=>x.source==='smart-program');
  const minutes=smart.reduce((a,x)=>a+(Number(x.duration)||0),0);
  $('#programme-summary').innerHTML=`<div class="stat-card"><strong>${smart.length}</strong><span>sessions programmées</span></div><div class="stat-card"><strong>${Math.round(minutes/60*10)/10} h</strong><span>de révision prévue</span></div><div class="stat-card"><strong>${upcomingDs().length}</strong><span>DS à venir</span></div><div class="stat-card"><strong>${data.kholles.filter(x=>x.status!=='done'&&x.date>=today()).length}</strong><span>khôlles à préparer</span></div>`;
  const weak=data.subjects.flatMap(s=>(s.resources||[]).map(r=>({subject:s.name,...r}))).sort((a,b)=>(masteryRank[a.mastery]??0)-(masteryRank[b.mastery]??0)).slice(0,3);
  const insights=[];
  if(upcomingDs().length)insights.push(`Prochain DS : <strong>${esc(upcomingDs()[0].subject)}</strong> le ${esc(fmtDate(upcomingDs()[0].date,{day:'numeric',month:'long'}))}. Les sessions liées sont prioritaires.`);
  if(weak.length)insights.push(`Chapitres à renforcer : <strong>${weak.map(x=>esc(x.subject+' · '+x.title)).join(', ')}</strong>.`);
  if(dueCards().length)insights.push(`<strong>${dueCards().length} carte(s)</strong> sont dues aujourd’hui.`);
  if(data.errors.filter(errorDue).length)insights.push(`<strong>${data.errors.filter(errorDue).length} erreur(s)</strong> attendent d’être refaites.`);
  if(data.profile?.schedule?.days?.length)insights.push(`Rythme pris en compte : <strong>${data.profile.schedule.days.length} jour(s) par semaine</strong>, à partir de ${esc(data.profile.schedule.time||'17:00')}.`);
  $('#programme-insights').innerHTML=insights.length?insights.map(x=>`<p>${x}</p>`).join(''):'<p>Ajoute des DS, des cours ou une khôlle : Repère construira ensuite un programme adapté.</p>';
  const byDate={};smart.forEach(x=>(byDate[x.date]??=[]).push(x));
  list.innerHTML=Object.keys(byDate).length?Object.entries(byDate).map(([date,items])=>`<article class="programme-day"><h2>${esc(fmtDate(date,{weekday:'long',day:'numeric',month:'long'}))}</h2>${items.map(x=>`<label class="programme-session ${x.done?'done':''}"><input type="checkbox" data-plan-done="${esc(x.id)}" ${x.done?'checked':''}><time>${esc(x.time)}<br>${esc(x.duration)} min</time><span><strong>${esc(x.subject)} — ${esc(x.topic)}</strong><small>${esc(x.detail||'')}</small></span><span class="programme-source">${esc(x.phase||'Programme')}</span></label>`).join('')}</article>`).join(''):'<div class="empty-state"><strong>Aucun programme généré pour l’instant.</strong>Choisis un horizon et une intensité, puis clique sur « Générer mon programme ».</div>';
  if(data.profile?.schedule){
    $('#programme-time').value=data.profile.schedule.time||'17:00';
    $('#programme-duration').value=String(data.profile.schedule.sessionMinutes||45);
  }
}
function exportProgrammeIcs(){
  const sessions=data.planner.filter(x=>x.date>=today()&&!x.done).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  if(!sessions.length){toast('Génère d’abord un programme.');return}
  const stamp=new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
  const escIcs=s=>String(s||'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n');
  const events=sessions.map(x=>{
    const start=`${x.date.replace(/-/g,'')}T${String(x.time||'17:00').replace(':','')}00`;
    const endDate=new Date(`${x.date}T${x.time||'17:00'}:00`);endDate.setMinutes(endDate.getMinutes()+(Number(x.duration)||45));
    const end=`${isoLocal(endDate).replace(/-/g,'')}T${String(endDate.getHours()).padStart(2,'0')}${String(endDate.getMinutes()).padStart(2,'0')}00`;
    return ['BEGIN:VEVENT',`UID:${x.id}@repere`,`DTSTAMP:${stamp}`,`DTSTART:${start}`,`DTEND:${end}`,`SUMMARY:${escIcs('Repère · '+x.subject+' — '+x.topic)}`,`DESCRIPTION:${escIcs(x.detail||'')}`,'END:VEVENT'].join('\r\n');
  });
  downloadText('programme-repere.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Repere//Programme//FR',...events,'END:VCALENDAR'].join('\r\n'),'text/calendar');
  toast('Programme exporté au format calendrier.');
}

/* Khôlles */
let kholleFilter='upcoming',oralInterval=null,oralRemaining=1200;
function openKholle(id){
  ensureStudyData();const x=data.kholles.find(k=>k.id===id);$('#kholle-form').reset();$('#kholle-id').value=x?.id||'';
  $('#kholle-dialog-title').textContent=x?'Modifier une khôlle':'Ajouter une khôlle';
  $('#kholle-subject').value=x?.subject||'';$('#kholle-chapter').value=x?.chapter||'';$('#kholle-date').value=x?.date||today();$('#kholle-time').value=x?.time||'17:00';
  $('#kholle-examiner').value=x?.examiner||'';$('#kholle-room').value=x?.room||'';$('#kholle-program').value=x?.program||'';
  $('#kholle-grade').value=x?.grade??'';$('#kholle-status').value=x?.status||'upcoming';$('#kholle-feedback').value=x?.feedback||'';
  $('#kholle-dialog').showModal();
}
function renderKholles(){
  const list=$('#kholles-list');if(!list)return;ensureStudyData();
  const upcoming=data.kholles.filter(x=>x.status!=='done'&&x.date>=today()).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const graded=data.kholles.filter(x=>x.grade!==''&&x.grade!=null&&!Number.isNaN(Number(x.grade)));
  const average=graded.length?Math.round(graded.reduce((a,x)=>a+Number(x.grade),0)/graded.length*100)/100:null;
  $('#kholles-count').textContent=upcoming.length;
  $('#kholles-stats').innerHTML=`<div class="stat-card"><strong>${upcoming.length}</strong><span>khôlles à venir</span></div><div class="stat-card"><strong>${average??'—'}${average!=null?' /20':''}</strong><span>moyenne des notes</span></div><div class="stat-card"><strong>${data.kholles.filter(x=>x.status==='done').length}</strong><span>khôlles terminées</span></div><div class="stat-card"><strong>${upcoming[0]?esc(fmtDate(upcoming[0].date,{day:'numeric',month:'short'})):'—'}</strong><span>prochaine khôlle</span></div>`;
  $$('#kholles-filters [data-kholle-filter]').forEach(b=>b.classList.toggle('active',b.dataset.kholleFilter===kholleFilter));
  const shown=data.kholles.filter(x=>kholleFilter==='all'||(kholleFilter==='upcoming'?x.status!=='done'&&x.date>=today():x.status==='done'||x.date<today())).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  list.innerHTML=shown.length?shown.map(x=>`<article class="error-card ${x.status==='done'?'done':''}"><div class="error-head"><div><h2>${esc(x.subject)}${x.chapter?' · '+esc(x.chapter):''}</h2><p>${esc(fmtDate(x.date,{weekday:'long',day:'numeric',month:'long'}))} à ${esc(x.time||'')} ${x.room?'· salle '+esc(x.room):''} ${x.examiner?'· avec '+esc(x.examiner):''}</p></div>${x.grade!==''&&x.grade!=null?`<span class="kholle-grade">${esc(x.grade)}/20</span>`:`<span class="error-type">J-${Math.max(0,diffDaysIso(today(),x.date))}</span>`}</div>${x.program?`<div class="kholle-prep"><strong>À préparer :</strong><br>${esc(x.program)}</div>`:''}${x.feedback?`<div class="error-correction"><strong>Retour :</strong><br>${esc(x.feedback)}</div>`:''}<div class="error-actions"><button data-kholle-simulate="${esc(x.id)}">Simuler l’oral</button>${x.status!=='done'?`<button data-kholle-done="${esc(x.id)}">Marquer terminée</button>`:''}<button data-kholle-error="${esc(x.id)}">Noter une erreur</button><button data-kholle-card="${esc(x.id)}">Créer une flashcard</button><button data-kholle-edit="${esc(x.id)}">Modifier</button><button data-kholle-delete="${esc(x.id)}">Supprimer</button></div></article>`).join(''):'<div class="empty-state"><strong>Aucune khôlle dans cette liste.</strong>Ajoute ta prochaine khôlle pour préparer son programme.</div>';
}
const ORAL_PROMPTS=[
  s=>`Énonce les définitions essentielles de ${s}, puis donne un exemple et un contre-exemple.`,
  s=>`Présente le théorème central de ${s}, ses hypothèses exactes et une application.`,
  s=>`Résous un exercice type de ${s} en expliquant chaque choix de méthode.`,
  s=>`Quelles sont les erreurs classiques en ${s}, et comment les éviter ?`,
  s=>`Fais une synthèse de ${s} en trois idées, puis relie-les entre elles.`,
  s=>`L’examinateur te demande : « Pourquoi cette hypothèse est-elle indispensable ? » Réponds pour ${s}.`
];
function oralPrompt(){
  const chapter=$('#oral-chapter').value.trim()||$('#oral-subject').value.trim()||'ce chapitre';
  $('#oral-prompt').textContent=ORAL_PROMPTS[Math.floor(Math.random()*ORAL_PROMPTS.length)](chapter);
}
function renderOralTimer(){const m=Math.floor(oralRemaining/60),s=oralRemaining%60;$('#oral-timer').textContent=`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`}
function stopOral(){if(oralInterval)clearInterval(oralInterval);oralInterval=null}
document.addEventListener('click',e=>{
  if(e.target.closest('#programme-generate')){generateProgramme();return}
  if(e.target.closest('#programme-export-ics')){exportProgrammeIcs();return}
  if(e.target.closest('#programme-print')){window.print();return}
  if(e.target.closest('[data-action="add-kholle"]')){openKholle();return}
  const filter=e.target.closest('[data-kholle-filter]');if(filter){kholleFilter=filter.dataset.kholleFilter;renderKholles();return}
  const edit=e.target.closest('[data-kholle-edit]');if(edit){openKholle(edit.dataset.kholleEdit);return}
  const done=e.target.closest('[data-kholle-done]');if(done){const x=data.kholles.find(k=>k.id===done.dataset.kholleDone);if(x){x.status='done';save();toast('Khôlle marquée terminée. Note le retour de l’examinateur !')}return}
  const del=e.target.closest('[data-kholle-delete]');if(del&&confirm('Supprimer cette khôlle ?')){data.kholles=data.kholles.filter(x=>x.id!==del.dataset.kholleDelete);save();return}
  const simulate=e.target.closest('[data-kholle-simulate]');if(simulate){const x=data.kholles.find(k=>k.id===simulate.dataset.kholleSimulate);if(x){$('#oral-subject').value=x.subject;$('#oral-chapter').value=x.chapter||'';oralPrompt();window.scrollTo({top:0,behavior:'smooth'})}return}
  const error=e.target.closest('[data-kholle-error]');if(error){const x=data.kholles.find(k=>k.id===error.dataset.kholleError);if(x){data.errors.push({id:uid(),subject:x.subject,chapter:x.chapter||'',type:'Raisonnement',description:`Erreur repérée en khôlle du ${fmtDate(x.date)}.`,correction:x.feedback||'',redoDate:addDaysIso(today(),3),status:'open',created:today()});save();toast('Erreur ajoutée au journal, rappel dans 3 jours.')}return}
  const card=e.target.closest('[data-kholle-card]');if(card){const x=data.kholles.find(k=>k.id===card.dataset.kholleCard);if(x){makeCard(`Khôlle ${x.subject} — ${x.chapter||'point clé'} : que faut-il savoir expliquer ?`,x.feedback||x.program||'À compléter après la khôlle.',x.subject);save();toast('Flashcard créée depuis la khôlle.')}return}
  if(e.target.closest('#oral-start')){stopOral();oralRemaining=(Number($('#oral-duration').value)||20)*60;oralPrompt();renderOralTimer();oralInterval=setInterval(()=>{oralRemaining=Math.max(0,oralRemaining-1);renderOralTimer();if(!oralRemaining){stopOral();toast('Temps écoulé. Fais ton bilan comme après une vraie khôlle.');}},1000);return}
  if(e.target.closest('#oral-next')){oralPrompt();return}
  if(e.target.closest('#oral-stop')){stopOral();return}
  if(e.target.closest('#kholle-import-pdf')){$('#pdf-import-type').value='Khôlle';$('#pdf-import-theme').value='Khôlles';go('pdf');setTimeout(()=>$('#pdf-file').click(),100);return}
});
$('#kholle-form').addEventListener('submit',e=>{
  e.preventDefault();ensureStudyData();const id=$('#kholle-id').value;
  const entry={id:id||uid(),subject:$('#kholle-subject').value.trim(),chapter:$('#kholle-chapter').value.trim(),date:$('#kholle-date').value,time:$('#kholle-time').value||'17:00',examiner:$('#kholle-examiner').value.trim(),room:$('#kholle-room').value.trim(),program:$('#kholle-program').value.trim(),grade:$('#kholle-grade').value,status:$('#kholle-status').value,feedback:$('#kholle-feedback').value.trim()};
  if(id)data.kholles=data.kholles.map(x=>x.id===id?{...x,...entry}:x);else data.kholles.push(entry);
  $('#kholle-dialog').close();save();toast('Khôlle enregistrée dans ton espace prépa.');
});

/* Bibliothèque PDF par thèmes et types */
const saveCurrentPdfBeforeThemes=saveCurrentPdf;
saveCurrentPdf=async function(patch={}){
  await saveCurrentPdfBeforeThemes(patch);
  if(currentPdfRecord){currentPdfRecord={...currentPdfRecord,theme:$('#pdf-meta-theme').value.trim(),kind:$('#pdf-meta-type').value};await pdfPut(currentPdfRecord)}
};
const openStoredPdfBeforeThemes=openStoredPdf;
openStoredPdf=async function(id,page){
  await openStoredPdfBeforeThemes(id,page);
  if(currentPdfRecord){$('#pdf-meta-theme').value=currentPdfRecord.theme||'';$('#pdf-meta-type').value=currentPdfRecord.kind||'Cours'}
};
renderPdfLibrary=async function(){
  const list=$('#pdf-library-list');if(!list)return;populatePdfDsSelects();
  let records=[];try{records=await pdfGetAll()}catch{list.innerHTML='<div class="empty-state"><strong>Bibliothèque indisponible.</strong>Ce navigateur bloque le stockage local des PDF.</div>';return}
  records.sort((a,b)=>String(b.lastOpenedAt||b.addedAt).localeCompare(String(a.lastOpenedAt||a.addedAt)));
  updatePdfStorage(records);
  const subjects=[...new Set(records.map(x=>x.subject).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'));
  const themes=[...new Set(records.map(x=>x.theme).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'));
  const subjectFilter=$('#pdf-filter-subject'),themeFilter=$('#pdf-filter-theme'),typeFilter=$('#pdf-filter-type');
  const previousSubject=subjectFilter.value,previousTheme=themeFilter.value;
  subjectFilter.innerHTML='<option value="">Toutes les matières</option>'+subjects.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');
  themeFilter.innerHTML='<option value="">Tous les thèmes</option>'+themes.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');
  if(subjects.includes(previousSubject))subjectFilter.value=previousSubject;
  if(themes.includes(previousTheme))themeFilter.value=previousTheme;
  $('#pdf-themes').innerHTML=themes.length?themes.map(theme=>`<button class="pdf-theme-chip ${themeFilter.value===theme?'active':''}" data-pdf-theme="${esc(theme)}">${esc(theme)} · ${records.filter(x=>x.theme===theme).length}</button>`).join(''):'<span class="help-text">Ajoute un thème à tes PDF pour créer tes collections : algèbre, optique, annales, khôlles…</span>';
  const q=normalizeText($('#pdf-search').value);
  const shown=records.filter(x=>(!subjectFilter.value||x.subject===subjectFilter.value)&&(!themeFilter.value||x.theme===themeFilter.value)&&(!typeFilter.value||(x.kind||'Cours')===typeFilter.value)&&(!q||normalizeText(`${x.name} ${x.subject} ${x.chapter} ${x.theme} ${x.kind} ${x.notes}`).includes(q)));
  const card=x=>`<article class="pdf-item"><div class="pdf-item-head"><span class="pdf-item-icon">PDF</span><div><h3>${esc(x.name)}</h3><p>${esc([x.kind||'Cours',x.subject,x.theme,x.chapter].filter(Boolean).join(' · ')||'Non classé')} · ${formatBytes(x.size)}${x.lastPage?` · dernière page ${esc(x.lastPage)}`:''}</p></div></div><div class="pdf-item-actions"><button data-pdf-open="${esc(x.id)}">Ouvrir</button><button data-pdf-download="${esc(x.id)}">Télécharger</button><button data-pdf-delete="${esc(x.id)}">Supprimer</button></div></article>`;
  list.innerHTML=shown.length?shown.map(card).join(''):'<div class="empty-state" style="grid-column:1/-1"><strong>Aucun PDF dans ce filtre.</strong>Essaie un autre thème ou importe un document.</div>';
  const khollePdfs=records.filter(x=>(x.kind||'')==='Khôlle'||normalizeText(x.theme).includes('kholle'));
  const kholleList=$('#kholle-pdf-list');
  if(kholleList)kholleList.innerHTML=khollePdfs.length?khollePdfs.map(card).join(''):'<div class="empty-state" style="grid-column:1/-1"><strong>Aucune planche de khôlle pour l’instant.</strong>Importe tes sujets en PDF, ils resteront classés ici.</div>';
};
document.addEventListener('change',e=>{
  if(['pdf-filter-theme','pdf-filter-type'].includes(e.target.id))renderPdfLibrary();
});
document.addEventListener('click',e=>{
  const chip=e.target.closest('[data-pdf-theme]');if(chip){$('#pdf-filter-theme').value=$('#pdf-filter-theme').value===chip.dataset.pdfTheme?'':chip.dataset.pdfTheme;renderPdfLibrary()}
});
const renderBeforeStudy=render;
render=function(){ensureStudyData();renderBeforeStudy();renderProgramme();renderKholles()};
ensureStudyData();renderProgramme();renderKholles();renderPdfLibrary();


/* Synchronisation automatique PC ↔ téléphone */
let syncPushTimer=null,syncBusy=false,lastSyncCheck=0;
function syncConfigured(){const s=syncSettings();return s.auto!==false&&s.repo&&localStorage.getItem('repere-sync-token')}
async function autoSyncPull(){
  if(!syncConfigured()||syncBusy||Date.now()-lastSyncCheck<30000)return;
  lastSyncCheck=Date.now();syncBusy=true;
  try{
    const settings=syncSettings();if(!settings.lastSyncAt)return;
    const path=settings.path.split('/').map(encodeURIComponent).join('/');
    const response=await fetch(`https://api.github.com/repos/${settings.repo}/contents/${path}`,{headers:{Accept:'application/vnd.github+json',Authorization:`Bearer ${localStorage.getItem('repere-sync-token')}`,'X-GitHub-Api-Version':'2022-11-28'}});
    if(!response.ok)return;
    const file=await response.json(),payload=JSON.parse(decodeBase64Utf8(file.content));
    const remoteAt=payload.exported_at||payload.updated_at||'';
    if(remoteAt&&remoteAt>settings.lastSyncAt){
      if(data.updatedAt&&data.updatedAt>settings.lastSyncAt){toast('Conflit de synchronisation : choisis Envoyer ou Récupérer dans Réglages.');return}
      data={...blank(),...payload};ensureCompleteData();ensureStudyData();
      localStorage.setItem('repere-focus-v1',JSON.stringify(data));
      settings.lastSyncAt=remoteAt;localStorage.setItem(SYNC_SETTINGS_KEY,JSON.stringify(settings));
      render();loadNews();updateSyncStatus();toast('Données mises à jour depuis ton autre appareil.');
    }
  }catch{}finally{syncBusy=false}
}
const saveBeforeAutoSync=save;
save=function(){
  data.updatedAt=new Date().toISOString();
  saveBeforeAutoSync();
  if(syncConfigured()){
    clearTimeout(syncPushTimer);
    syncPushTimer=setTimeout(async()=>{
      if(syncBusy)return;syncBusy=true;
      try{await githubSync(true)}finally{syncBusy=false}
    },4000);
  }
};
window.addEventListener('focus',autoSyncPull);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)autoSyncPull()});
setTimeout(autoSyncPull,1500);

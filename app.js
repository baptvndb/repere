const KEY='repere-focus-v1';
const blank=()=>({ds:[],subjects:[],cards:[],sessions:[],planner:[],pythonProgress:{attempts:[],completed:[]},goal:120});
function load(){try{const d=JSON.parse(localStorage.getItem(KEY)||'{}');return {...blank(),...d,planner:Array.isArray(d.planner)?d.planner:[],pythonProgress:{attempts:Array.isArray(d.pythonProgress?.attempts)?d.pythonProgress.attempts:[],completed:Array.isArray(d.pythonProgress?.completed)?d.pythonProgress.completed:[]}}}catch{return blank()}}
let data=load(),filter='all',newsCategory='all',reviewCard=null,answerShown=false,pdfUrl=null;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isoLocal=d=>{const x=new Date(d);x.setMinutes(x.getMinutes()-x.getTimezoneOffset());return x.toISOString().slice(0,10)},today=()=>isoLocal(new Date()),uid=()=>crypto.randomUUID?.()||`${Date.now()}-${Math.random().toString(16).slice(2)}`;
function save(){localStorage.setItem(KEY,JSON.stringify(data));render()}
let toastTimer;function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2500)}
function go(view){$$('.view').forEach(x=>x.classList.toggle('active',x.id===`view-${view}`));$$('[data-view]').forEach(x=>x.classList.toggle('active',x.dataset.view===view));$('#sidebar').classList.remove('open');$('#scrim').classList.remove('show');window.scrollTo(0,0);if(view==='review')renderReview()}
function fmtDate(s,opts={day:'numeric',month:'short'}){if(!s)return '';return new Intl.DateTimeFormat('fr-FR',opts).format(new Date(`${s}T12:00:00`))}
function dateBits(s){const d=new Date(`${s}T12:00:00`);return `<div class="date-badge"><span>${new Intl.DateTimeFormat('fr-FR',{weekday:'short'}).format(d).replace('.','').toUpperCase()}</span><strong>${d.getDate()}</strong></div>`}
function dueCards(){return data.cards.filter(c=>!c.due||c.due<=today())}
function weekStats(){const now=new Date(),start=new Date(now),day=(now.getDay()+6)%7;start.setDate(now.getDate()-day);start.setHours(0,0,0,0);const sessions=data.sessions.filter(s=>new Date(`${s.date}T12:00:00`)>=start);return {minutes:sessions.reduce((a,s)=>a+(Number(s.minutes)||0),0),dates:new Set(sessions.map(s=>s.date))}}
function renderHome(){const now=new Date();$('#today-label').textContent=new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long'}).format(now).toUpperCase();const ds=[...data.ds].filter(x=>x.status!=='terminé'&&x.date>=today()).sort((a,b)=>a.date.localeCompare(b.date));const due=dueCards();let title='Ajoute un cours ou une échéance',copy='Ton tableau de bord se personnalisera au fur et à mesure.',label='Ajouter un DS',action='add-ds';if(due.length){title=`Révise ${due.length} carte${due.length>1?'s':''} arrivée${due.length>1?'s':''} à échéance`;copy='Une courte session maintenant aide à garder les notions en mémoire.';label='Commencer ma session';action='review'}else if(ds.length){title=`Prépare ton DS de ${ds[0].subject}`;copy=`${ds[0].topic||'Révise les chapitres prévus'} · dans ${Math.max(0,Math.ceil((new Date(ds[0].date+'T12:00:00')-new Date())/86400000))} jour(s).`;label='Voir mon planning';action='planning'}$('#suggestion-title').textContent=title;$('#suggestion-copy').textContent=copy;$('#suggestion-time').textContent=due.length?'· 5–10 MIN':'';const act=$('#suggestion-action');act.innerHTML=`${esc(label)} <span>→</span>`;act.dataset.action=action;
$('#upcoming-list').innerHTML=ds.length?ds.slice(0,3).map(x=>`<div class="upcoming-item">${dateBits(x.date)}<div><div class="event-name">${esc(x.subject)}</div><div class="event-sub">${esc(x.topic||'DS')}</div></div><span class="priority ${esc(x.priority)}">${esc(x.priority)}</span></div>`).join(''):'<div class="empty-state" style="padding:23px 10px">Aucun DS à venir.</div>';
const subjects=[...data.subjects];$('#quick-subjects').innerHTML=subjects.length?subjects.slice(0,3).map((s,i)=>`<div class="quick-subject" data-open-subject="${esc(s.id)}"><span class="subject-mark">${['∑','⚛','◉'][i%3]}</span><strong>${esc(s.name)}</strong><small>${(s.resources||[]).length} ressource(s)</small></div>`).join(''):'<div class="empty-state" style="grid-column:1/-1;padding:20px">Ajoute une matière pour créer ta bibliothèque.</div>';
const w=weekStats();$('#week-minutes').textContent=w.minutes;$('#goal-minutes').textContent=data.goal||120;$('#week-progress').style.width=`${Math.min(100,w.minutes/(data.goal||120)*100)}%`;const monday=new Date();monday.setDate(monday.getDate()-(monday.getDay()+6)%7);$('#week-days').innerHTML=Array.from({length:7},(_,i)=>{const d=new Date(monday);d.setDate(monday.getDate()+i);const iso=isoLocal(d);return `<span class="week-day ${w.dates.has(iso)?'done':''}">${['L','M','M','J','V','S','D'][i]}<i></i></span>`}).join('');}
function renderPlanning(){const list=[...data.ds].sort((a,b)=>a.date.localeCompare(b.date));const shown=list.filter(x=>filter==='all'||(filter==='done'?x.status==='terminé':x.status!=='terminé'&&x.date>=today()));$('#planning-list').innerHTML=shown.length?shown.map(x=>`<article class="planning-row">${dateBits(x.date)}<div class="planning-info"><strong>${esc(x.subject)}</strong><p>${esc(x.topic||'Aucun chapitre précisé')} · <span class="priority ${esc(x.priority)}">${esc(x.priority)}</span></p></div><span class="status-chip ${x.status==='terminé'?'termine':''}">${esc(x.status)}</span><div class="row-actions"><button data-edit-ds="${esc(x.id)}" aria-label="Modifier ce DS">Modifier</button><button data-delete-ds="${esc(x.id)}" aria-label="Supprimer ce DS">Supprimer</button></div></article>`).join(''):'<div class="empty-state"><strong>Rien à afficher pour l’instant.</strong>Ajoute une échéance pour organiser tes révisions.</div>';$('#ds-count').textContent=data.ds.filter(x=>x.status!=='terminé').length}
function renderSubjects(){const q=$('#subject-search').value.toLowerCase(),rows=data.subjects.filter(s=>(s.name+' '+(s.resources||[]).map(r=>r.title+' '+r.kind+' '+r.notes).join(' ')).toLowerCase().includes(q));$('#subjects-list').innerHTML=rows.length?rows.map(s=>`<article class="subject-card"><div class="subject-card-top"><div><h2>${esc(s.name)}</h2><span class="subject-count">${(s.resources||[]).length} ressource(s)</span></div><div class="subject-card-actions"><button data-add-resource="${esc(s.id)}">＋ Ajouter</button><button data-delete-subject="${esc(s.id)}">Supprimer</button></div></div>${(s.resources||[]).map(r=>{const current=r.mastery||'nouveau',pct=({'nouveau':0,'en-cours':35,'a-revoir':65,'maitrise':100}[current]||0);return `<div class="resource"><span class="resource-kind">${esc(r.kind)}</span><h3>${esc(r.title||'Sans titre')}</h3>${r.notes?`<p>${esc(r.notes)}</p>`:''}<div class="mastery-widget"><div class="mastery-top"><span>Maîtrise du chapitre</span><strong>${pct}%</strong></div><div class="mastery-track"><i style="width:${pct}%"></i></div><select class="mastery-select" data-mastery-subject="${esc(s.id)}" data-mastery-resource="${esc(r.id)}" aria-label="Niveau de maîtrise de ${esc(r.title)}"><option value="nouveau" ${current==='nouveau'?'selected':''}>À découvrir</option><option value="en-cours" ${current==='en-cours'?'selected':''}>En cours</option><option value="a-revoir" ${current==='a-revoir'?'selected':''}>À revoir</option><option value="maitrise" ${current==='maitrise'?'selected':''}>Maîtrisé</option></select></div><div class="resource-tools"><button data-resource-cards="${esc(r.id)}">Créer des cartes depuis ces notes</button><button data-delete-resource="${esc(s.id)}|${esc(r.id)}">Supprimer</button></div></div>`}).join('')||'<div class="resource"><p>Ajoute un cours, une khôlle, une fiche ou un exercice.</p></div>'}</article>`).join(''):'<div class="empty-state" style="grid-column:1/-1"><strong>Ta bibliothèque est prête.</strong>Ajoute une matière puis range tes cours, khôlles et fiches.</div>'}
function renderReview(){const due=dueCards();$('#due-count').textContent=due.length;$('#review-summary').innerHTML=`<div class="summary-chip"><strong>${due.length}</strong> à revoir aujourd’hui</div><div class="summary-chip"><strong>${data.cards.length}</strong> cartes au total</div><div class="summary-chip"><strong>${data.subjects.length}</strong> matières</div>`;if(!reviewCard||!due.some(c=>c.id===reviewCard.id))reviewCard=due[0]||null;if(!reviewCard){$('#review-stage').innerHTML='<div class="empty-state" style="width:100%"><strong>Tout est à jour.</strong>Crée quelques cartes depuis un cours pour démarrer ta répétition espacée.<br><br><button class="primary-btn" data-action="add-card">Créer une carte</button></div>';return}answerShown=false;$('#review-stage').innerHTML=`<article class="flash-card"><div class="eyebrow">${esc(reviewCard.subject||'CARTE')} · QUESTION</div><h2>${esc(reviewCard.question)}</h2><div class="flash-answer ${answerShown?'':'hidden'}" id="flash-answer">${esc(reviewCard.answer)}</div><div class="flash-controls">${answerShown?`<span class="help-text">À quel point la réponse te semblait-elle facile ?</span><div class="rating-buttons"><button data-rate="again">À revoir</button><button data-rate="hard">Difficile</button><button data-rate="good">Bien</button><button data-rate="easy">Facile</button></div>`:`<button class="primary-btn" id="show-answer">Afficher la réponse</button>`}<div class="row-actions"><button data-edit-card="${esc(reviewCard.id)}">Modifier</button><button data-delete-card="${esc(reviewCard.id)}">Supprimer</button></div></div></article>`}
const PYTHON_THEMES=[['bases','Bases'],['conditions','Conditions'],['boucles','Boucles'],['listes','Listes'],['fonctions','Fonctions'],['chaines','Chaînes']];
const PYTHON_EXERCISES=[
{id:'b1',theme:'bases',level:'Débutant',title:'Additionner deux nombres',task:'Affiche la somme de a et b. Le test attend 12.',starter:'a = 7\nb = 5\n\n# Affiche la somme de a et b',hint:'La fonction print() affiche une valeur. Utilise le signe +.',tests:'assert __repere_output.strip() == "12", "Le résultat affiché doit être 12."',solution:'a = 7\nb = 5\nprint(a + b)'},
{id:'b2',theme:'bases',level:'Intermédiaire',title:'Convertir des minutes',task:'À partir de total_minutes, calcule le nombre d’heures et les minutes restantes. Affiche-les sous la forme « 2 h 15 ». ',starter:'total_minutes = 135\n\n# Calcule heures et minutes_restantes\n# Puis affiche-les au format demandé',hint:'La division entière // donne les heures complètes. Le reste % donne les minutes restantes.',tests:'assert __repere_output.strip() == "2 h 15", "Pour 135 minutes, affiche 2 h 15."',solution:'total_minutes = 135\nheures = total_minutes // 60\nminutes_restantes = total_minutes % 60\nprint(f"{heures} h {minutes_restantes}")'},
{id:'b3',theme:'bases',level:'Défi',title:'Calculer un prix remisé',task:'Calcule le prix après une réduction de 20 %, puis affiche le résultat avec deux décimales.',starter:'prix = 45.0\nreduction = 20\n\n# Calcule le prix final\n# Affiche-le avec deux chiffres après la virgule',hint:'Une réduction de 20 % laisse 80 % du prix. La méthode format peut arrondir à deux décimales.',tests:'assert __repere_output.strip() == "36.00", "Le prix remisé doit être 36.00."',solution:'prix = 45.0\nreduction = 20\nprix_final = prix * (1 - reduction / 100)\nprint(f"{prix_final:.2f}")'},
{id:'c1',theme:'conditions',level:'Débutant',title:'Pair ou impair',task:'Complète la fonction pour qu’elle renvoie « pair » si le nombre est pair et « impair » sinon.',starter:'def pair_ou_impair(n):\n    # Complète la fonction\n    pass',hint:'Un nombre est pair si n % 2 vaut 0.',tests:'assert pair_ou_impair(8) == "pair"\nassert pair_ou_impair(5) == "impair"',solution:'def pair_ou_impair(n):\n    if n % 2 == 0:\n        return "pair"\n    return "impair"'},
{id:'c2',theme:'conditions',level:'Intermédiaire',title:'Tarif de cinéma',task:'Écris une fonction qui renvoie 8 € avant 12 ans, 12 € de 12 à 17 ans, et 15 € à partir de 18 ans.',starter:'def tarif(age):\n    # Ajoute les conditions\n    pass',hint:'Teste d’abord age < 12, puis age < 18. Termine avec le tarif adulte.',tests:'assert tarif(7) == 8\nassert tarif(15) == 12\nassert tarif(18) == 15',solution:'def tarif(age):\n    if age < 12:\n        return 8\n    elif age < 18:\n        return 12\n    else:\n        return 15'},
{id:'c3',theme:'conditions',level:'Défi',title:'FizzBuzz',task:'Écris fizzbuzz(n) : renvoie « FizzBuzz » si n est divisible par 3 et 5, « Fizz » par 3, « Buzz » par 5, sinon le nombre lui-même.',starter:'def fizzbuzz(n):\n    # Pense à tester le cas divisible par 3 ET 5 en premier\n    pass',hint:'L’ordre des conditions compte : commence par n % 15 == 0.',tests:'assert fizzbuzz(15) == "FizzBuzz"\nassert fizzbuzz(9) == "Fizz"\nassert fizzbuzz(10) == "Buzz"\nassert fizzbuzz(7) == 7',solution:'def fizzbuzz(n):\n    if n % 15 == 0:\n        return "FizzBuzz"\n    if n % 3 == 0:\n        return "Fizz"\n    if n % 5 == 0:\n        return "Buzz"\n    return n'},
{id:'l1',theme:'boucles',level:'Débutant',title:'Additionner avec une boucle',task:'Calcule et affiche la somme des entiers de 1 à n inclus.',starter:'n = 5\ntotal = 0\n\n# Parcours les nombres de 1 à n\n# Ajoute chacun à total\n# Affiche total',hint:'range(1, n + 1) inclut 1 et permet d’atteindre n.',tests:'assert __repere_output.strip() == "15", "La somme de 1 à 5 doit être 15."',solution:'n = 5\ntotal = 0\nfor nombre in range(1, n + 1):\n    total += nombre\nprint(total)'},
{id:'l2',theme:'boucles',level:'Intermédiaire',title:'Compter les voyelles',task:'Compte les voyelles dans mot et affiche le nombre. Pour « programmation », le résultat est 5.',starter:'mot = "programmation"\nvoyelles = "aeiouy"\ncompte = 0\n\n# Parcours les lettres de mot\n# Incrémente compte si la lettre est une voyelle\n# Affiche compte',hint:'Tu peux tester « lettre in voyelles » dans une boucle for.',tests:'assert __repere_output.strip() == "5", "Il y a 5 voyelles dans programmation."',solution:'mot = "programmation"\nvoyelles = "aeiouy"\ncompte = 0\nfor lettre in mot:\n    if lettre in voyelles:\n        compte += 1\nprint(compte)'},
{id:'l3',theme:'boucles',level:'Défi',title:'Tester un nombre premier',task:'Écris est_premier(n), qui renvoie True si n est premier, False sinon. On considère que n ≥ 2.',starter:'def est_premier(n):\n    # Cherche un diviseur entre 2 et n exclu\n    pass',hint:'Si n % diviseur == 0, tu as trouvé un diviseur. Tu peux t’arrêter.',tests:'assert est_premier(2) is True\nassert est_premier(29) is True\nassert est_premier(21) is False',solution:'def est_premier(n):\n    for diviseur in range(2, n):\n        if n % diviseur == 0:\n            return False\n    return True'},
{id:'li1',theme:'listes',level:'Débutant',title:'Additionner une liste',task:'Calcule et affiche la somme de toutes les valeurs de nombres.',starter:'nombres = [4, 8, 3, 5]\ntotal = 0\n\n# Parcours la liste et ajoute chaque valeur à total\n# Affiche total',hint:'Utilise for nombre in nombres, puis total += nombre.',tests:'assert __repere_output.strip() == "20", "La somme doit être 20."',solution:'nombres = [4, 8, 3, 5]\ntotal = 0\nfor nombre in nombres:\n    total += nombre\nprint(total)'},
{id:'li2',theme:'listes',level:'Intermédiaire',title:'Garder les nombres positifs',task:'Crée une nouvelle liste positifs contenant uniquement les valeurs strictement positives.',starter:'nombres = [-3, 4, 0, 7, -1, 2]\npositifs = []\n\n# Parcours nombres et ajoute les valeurs positives\n# Ne garde pas zéro',hint:'La condition à tester est nombre > 0. La méthode append ajoute à la liste.',tests:'assert positifs == [4, 7, 2], "La liste attendue est [4, 7, 2]."',solution:'nombres = [-3, 4, 0, 7, -1, 2]\npositifs = []\nfor nombre in nombres:\n    if nombre > 0:\n        positifs.append(nombre)'},
{id:'li3',theme:'listes',level:'Défi',title:'Supprimer les doublons',task:'Construis sans doublon une liste unique qui conserve l’ordre de première apparition.',starter:'valeurs = [3, 1, 3, 2, 1, 4]\nunique = []\n\n# Ajoute une valeur seulement si elle n’est pas déjà dans unique',hint:'L’opérateur « not in » vérifie qu’une valeur n’est pas encore présente.',tests:'assert unique == [3, 1, 2, 4], "Conserve l’ordre et retire les doublons."',solution:'valeurs = [3, 1, 3, 2, 1, 4]\nunique = []\nfor valeur in valeurs:\n    if valeur not in unique:\n        unique.append(valeur)'},
{id:'f1',theme:'fonctions',level:'Débutant',title:'Créer une fonction carré',task:'Écris carre(n) pour renvoyer le carré du nombre reçu.',starter:'def carre(n):\n    # Renvoie le carré de n\n    pass',hint:'Le carré d’un nombre est ce nombre multiplié par lui-même.',tests:'assert carre(4) == 16\nassert carre(-3) == 9',solution:'def carre(n):\n    return n * n'},
{id:'f2',theme:'fonctions',level:'Intermédiaire',title:'Convertir des degrés',task:'Écris celsius_vers_fahrenheit(c) avec la formule F = C × 9/5 + 32.',starter:'def celsius_vers_fahrenheit(c):\n    # Calcule et renvoie la température en Fahrenheit\n    pass',hint:'Applique les opérations dans l’ordre : multiplication, division, puis addition.',tests:'assert celsius_vers_fahrenheit(0) == 32\nassert celsius_vers_fahrenheit(100) == 212',solution:'def celsius_vers_fahrenheit(c):\n    return c * 9 / 5 + 32'},
{id:'f3',theme:'fonctions',level:'Défi',title:'Calculer une factorielle',task:'Écris factorielle(n) avec une boucle. La factorielle de 0 vaut 1.',starter:'def factorielle(n):\n    resultat = 1\n    # Multiplie resultat par les nombres de 1 à n\n    return resultat',hint:'Parcours range(1, n + 1) et multiplie resultat par chaque nombre.',tests:'assert factorielle(0) == 1\nassert factorielle(1) == 1\nassert factorielle(5) == 120',solution:'def factorielle(n):\n    resultat = 1\n    for nombre in range(1, n + 1):\n        resultat *= nombre\n    return resultat'},
{id:'s1',theme:'chaines',level:'Débutant',title:'Inverser un mot',task:'Crée inverse qui contient les caractères de mot en sens inverse.',starter:'mot = "python"\n\n# Utilise une tranche pour inverser mot\ninverse = ""',hint:'Une tranche avec un pas de -1 lit la chaîne à l’envers.',tests:'assert inverse == "nohtyp", "Le mot inversé doit être nohtyp."',solution:'mot = "python"\ninverse = mot[::-1]'},
{id:'s2',theme:'chaines',level:'Intermédiaire',title:'Compter une lettre',task:'Compte combien de fois lettre apparaît dans texte, sans tenir compte des majuscules.',starter:'texte = "Banane"\nlettre = "a"\n\n# Normalise les deux chaînes puis compte lettre dans texte',hint:'Passe les chaînes en minuscules avec .lower(), puis utilise .count().',tests:'assert compte == 3, "La lettre a apparaît trois fois."',solution:'texte = "Banane"\nlettre = "a"\ncompte = texte.lower().count(lettre.lower())'},
{id:'s3',theme:'chaines',level:'Défi',title:'Vérifier un palindrome',task:'Écris est_palindrome(mot), qui renvoie True si le mot se lit pareil à l’envers, sans tenir compte de la casse.',starter:'def est_palindrome(mot):\n    # Normalise mot, puis compare-le à son inverse\n    pass',hint:'Compare mot.lower() avec mot.lower()[::-1].',tests:'assert est_palindrome("Radar") is True\nassert est_palindrome("Python") is False',solution:'def est_palindrome(mot):\n    mot = mot.lower()\n    return mot == mot[::-1]'}
];
let pythonTheme='all',pythonCurrent=null,pythonDrafts={},pyWorker=null,pyWorkerReady=null,pyPending=null,pyRunCounter=0;
function dailyPythonExercise(){const n=Math.floor(Date.parse(`${today()}T12:00:00`)/86400000);return PYTHON_EXERCISES[((n%PYTHON_EXERCISES.length)+PYTHON_EXERCISES.length)%PYTHON_EXERCISES.length]}
function completedPython(id){return data.pythonProgress.completed.includes(id)}
function renderPython(){if(!pythonCurrent)pythonCurrent=pythonTheme==='all'?PYTHON_EXERCISES[0]:PYTHON_EXERCISES.find(x=>x.theme===pythonTheme)||PYTHON_EXERCISES[0];const ex=pythonCurrent,themeLabel=PYTHON_THEMES.find(t=>t[0]===ex.theme)?.[1]||ex.theme,runs=data.pythonProgress.attempts,done=data.pythonProgress.completed,correct=runs.filter(x=>x.ok).length,dates=new Set(runs.map(x=>x.date));$('#python-daily-title').textContent=dailyPythonExercise().title;$('#python-daily-copy').textContent=completedPython(dailyPythonExercise().id)?'Défi du jour réussi. Tu peux continuer ton parcours.':'Un exercice court pour entretenir ton rythme.';$('#python-stats').innerHTML=`<div class="python-stat"><strong>${done.length}</strong><span>exercices réussis</span></div><div class="python-stat"><strong>${runs.length?Math.round(correct/runs.length*100):0}%</strong><span>de réussites</span></div><div class="python-stat"><strong>${completedPython(dailyPythonExercise().id)?'✓':'1'}</strong><span>défi du jour</span></div>`;let streak=0,d=new Date(`${today()}T12:00:00`);while(dates.has(isoLocal(d))){streak++;d.setDate(d.getDate()-1)}$('#python-streak').textContent=streak;$$('#python-themes [data-python-theme]').forEach(b=>b.classList.toggle('active',b.dataset.pythonTheme===pythonTheme));const exerciseIndex=PYTHON_EXERCISES.findIndex(x=>x.id===ex.id);$('#python-exercise').innerHTML=`<article class="card python-exercise"><div class="python-exercise-head"><span class="category-chip">${esc(themeLabel)}</span><span class="python-level">${esc(ex.level)} · ${exerciseIndex+1}/${PYTHON_EXERCISES.length}</span></div><h2>${esc(ex.title)} ${completedPython(ex.id)?'✓':''}</h2><p>${esc(ex.task)}</p><details class="python-hint"><summary>Afficher un indice</summary><p>${esc(ex.hint)}</p></details><label class="python-editor-label" for="python-editor">Ton code Python</label><textarea class="python-editor" id="python-editor" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Écris ton code Python ici">${esc(pythonDrafts[ex.id]??ex.starter)}</textarea><div class="python-runtime" id="python-runtime">${pyWorkerReady?'Moteur Python prêt.':'Le moteur Python se chargera au premier lancement.'}</div><div class="python-editor-actions"><button class="primary-btn" data-action="python-run">▶ Exécuter et vérifier</button><button class="secondary-btn" data-action="python-reset">Réinitialiser le code</button></div><div class="python-result" id="python-result" aria-live="polite">${completedPython(ex.id)?'<strong>Exercice réussi.</strong> Tu peux le refaire ou passer au suivant.':'Le résultat et les tests apparaîtront ici.'}</div><details class="python-solution"><summary>Voir la solution</summary><pre><code>${esc(ex.solution)}</code></pre></details><div class="python-navigation"><button class="text-btn" data-action="python-previous">← Précédent</button><button class="primary-btn" data-action="python-next">Exercice suivant →</button></div></article>`;const progress=PYTHON_THEMES.map(([id,label])=>{const bank=PYTHON_EXERCISES.filter(x=>x.theme===id),count=bank.filter(x=>completedPython(x.id)).length,pct=Math.round(count/bank.length*100);return `<div class="python-theme-progress"><div><strong>${esc(label)}</strong><span>${count}/${bank.length} réussis</span></div><div class="progress-track"><i style="width:${pct}%"></i></div></div>`});$('#python-theme-progress').innerHTML=progress.join('')}
function movePython(step){let pool=PYTHON_EXERCISES.filter(x=>pythonTheme==='all'||x.theme===pythonTheme);if(!pool.length)pool=PYTHON_EXERCISES;let index=pool.findIndex(x=>x.id===pythonCurrent?.id);index=(index+step+pool.length)%pool.length;pythonCurrent=pool[index];renderPython()}
function loadPythonWorker(){if(pyWorkerReady)return Promise.resolve();if(pyWorker)return pyWorkerReady;pyWorker=new Worker('./python-worker.mjs',{type:'module'});pyWorkerReady=new Promise((resolve,reject)=>{pyWorker.onmessage=e=>{const m=e.data;if(m.type==='ready'){resolve();return}if(m.type==='boot-error'){pyWorker.terminate();pyWorker=null;pyWorkerReady=null;reject(new Error(m.message));return}if(m.type==='result'&&pyPending&&m.id===pyPending.id){clearTimeout(pyPending.timer);const resolveRun=pyPending.resolve;pyPending=null;resolveRun(m)}};pyWorker.onerror=e=>{pyWorker?.terminate();pyWorker=null;pyWorkerReady=null;reject(new Error(e.message||'Le moteur Python n’a pas pu démarrer.'))}});return pyWorkerReady}
async function runPythonExercise(){const ex=pythonCurrent,editor=$('#python-editor'),button=$('[data-action="python-run"]'),result=$('#python-result'),runtime=$('#python-runtime');if(!editor||!button)return;const code=editor.value;pythonDrafts[ex.id]=code;button.disabled=true;button.textContent='Chargement du moteur…';runtime.textContent='Premier démarrage : chargement de Python depuis le CDN officiel…';result.textContent='';try{await loadPythonWorker();runtime.textContent='Python prêt. Exécution locale dans ton navigateur.';button.textContent='Exécution…';const id=++pyRunCounter,outcome=await new Promise(resolve=>{const timer=setTimeout(()=>{if(pyWorker){pyWorker.terminate();pyWorker=null;pyWorkerReady=null}pyPending=null;resolve({ok:false,error:'Le code a dépassé le temps autorisé (8 s). Vérifie qu’il ne contient pas une boucle infinie.'})},8000);pyPending={id,timer,resolve};pyWorker.postMessage({type:'run',id,code,tests:ex.tests})});if(pythonCurrent.id!==ex.id)return;data.pythonProgress.attempts.push({id:ex.id,date:today(),ok:!!outcome.ok});if(outcome.ok&&!completedPython(ex.id))data.pythonProgress.completed.push(ex.id);save();const panel=$('#python-result');if(outcome.ok){panel.className='python-result success';panel.innerHTML=`<strong>Tests réussis !</strong>${outcome.output?`<pre>${esc(outcome.output)}</pre>`:''}<p>Tu peux passer à la suite quand tu veux.</p>`;$('#python-runtime').textContent='Python prêt. Exécution locale dans ton navigateur.'}else{panel.className='python-result failure';panel.innerHTML=`<strong>Il reste quelque chose à corriger.</strong><pre>${esc(outcome.error||'Un test n’a pas réussi.')}</pre><p>Relis l’indice ou modifie ton code, puis relance les tests.</p>`}}catch(error){if(pythonCurrent.id!==ex.id)return;runtime.textContent='Le moteur Python n’a pas pu démarrer.';result.className='python-result failure';result.innerHTML=`<strong>Connexion au moteur impossible.</strong><p>${esc(error.message)} Vérifie ta connexion et ouvre le site avec un serveur local ou une adresse HTTPS (pas directement en file://).</p>`}finally{if(pythonCurrent.id===ex.id){const b=$('[data-action="python-run"]');if(b){b.disabled=false;b.textContent='▶ Exécuter et vérifier'}}}}
function render(){renderHome();renderPlanning();renderPlanner();renderSubjects();renderReview();renderPython();$('#goal-input').value=data.goal||120}
let weekOffset=0;
function weekStart(offset=weekOffset){const d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7+offset*7);d.setHours(0,0,0,0);return d}
function renderPlanner(){const start=weekStart(),end=new Date(start);end.setDate(end.getDate()+6);$('#week-label').textContent=start.getMonth()===end.getMonth()?`${start.getDate()}–${end.getDate()} ${new Intl.DateTimeFormat('fr-FR',{month:'long'}).format(end)}`:`${fmtDate(isoLocal(start))} – ${fmtDate(isoLocal(end))}`;$('#weekly-planner').innerHTML=Array.from({length:7},(_,i)=>{const d=new Date(start);d.setDate(d.getDate()+i);const iso=isoLocal(d),items=data.planner.filter(x=>x.date===iso).sort((a,b)=>a.time.localeCompare(b.time));return `<div class="planner-day ${iso===today()?'today':''}"><div class="planner-day-head"><span>${new Intl.DateTimeFormat('fr-FR',{weekday:'short'}).format(d).replace('.','')}</span><strong>${d.getDate()}</strong></div>${items.map(x=>`<div class="planner-event"><time>${esc(x.time||'17:00')}</time><b>${esc(x.subject)}</b><small>${esc(x.topic||'Session')} · ${esc(x.duration)} min</small><div class="row-actions"><button data-edit-session="${esc(x.id)}">Modifier</button><button data-delete-session="${esc(x.id)}">Supprimer</button></div></div>`).join('')||'<button class="planner-add" data-add-session-date="'+iso+'">＋ Ajouter</button>'}</div>`}).join('')}
function openSession(id,date){const x=data.planner.find(s=>s.id===id);$('#session-form').reset();$('#session-id').value=x?.id||'';$('#session-title').textContent=x?'Modifier la session':'Planifier une session';$('#session-subject').value=x?.subject||'';$('#session-topic').value=x?.topic||'';$('#session-date').value=x?.date||date||today();$('#session-time').value=x?.time||'17:00';$('#session-duration').value=x?.duration||25;$('#session-dialog').showModal()}
function openDs(id){const x=data.ds.find(d=>d.id===id);$('#ds-form').reset();$('#ds-id').value=x?.id||'';$('#ds-dialog-title').textContent=x?'Modifier un DS':'Ajouter un DS';$('#ds-subject').value=x?.subject||'';$('#ds-topic').value=x?.topic||'';$('#ds-date').value=x?.date||today();$('#ds-priority').value=x?.priority||'normale';$('#ds-status').value=x?.status||'à préparer';$('#ds-dialog').showModal()}
function openSubject(id){const s=data.subjects.find(x=>x.id===id);$('#subject-form').reset();$('#subject-id').value=s?.id||'';$('#subject-dialog-title').textContent=s?'Ajouter une ressource':'Ajouter une matière';$('#subject-name').value=s?.name||'';$('#subject-name').readOnly=!!s;$('#subject-kind').value='Cours';$('#subject-topic').value='';$('#subject-notes').value='';$('#subject-dialog').showModal()}
function openCard(){ $('#card-form').reset();$('#card-dialog').showModal() }
function makeCard(question,answer,subject=''){data.cards.push({id:uid(),question,answer,subject,created:today(),due:today(),repetitions:0,interval:0,ease:2.5});}
function createFromLines(text,subject=''){const lines=text.split(/\n+/).map(s=>s.trim()).filter(Boolean);for(const line of lines){const parts=line.split(/\s*\|\s*/);if(parts.length>1){makeCard(parts.shift(),parts.join(' | '),subject);continue}const m=line.match(/^(.+?)\s+(est|sont|vaut|correspond à|désigne|se définit par)\s+(.+?)[.!?]?$/i);if(m)makeCard(`Complète : ${m[1]} ${m[2]} … ?`,m[3],subject);else makeCard(`Explique ou définis : ${line}`,line,subject)}return lines.length}
function answerCard(){answerShown=true;const a=$('#flash-answer');a.classList.remove('hidden');const controls=$('.flash-controls');controls.innerHTML=`<span class="help-text">À quel point la réponse te semblait-elle facile ?</span><div class="rating-buttons"><button data-rate="again">À revoir</button><button data-rate="hard">Difficile</button><button data-rate="good">Bien</button><button data-rate="easy">Facile</button></div><div class="row-actions"><button data-edit-card="${esc(reviewCard.id)}">Modifier</button><button data-delete-card="${esc(reviewCard.id)}">Supprimer</button></div>`}
function rateCard(r){const c=reviewCard;if(!c)return;const intervals={again:1,hard:Math.max(1,Math.round((c.interval||1)*1.2)),good:[1,3,7,14,30,60][Math.min(c.repetitions||0,5)],easy:[3,7,14,30,60,90][Math.min(c.repetitions||0,5)]};c.interval=intervals[r];const dueDate=new Date();dueDate.setDate(dueDate.getDate()+c.interval);dueDate.setMinutes(dueDate.getMinutes()-dueDate.getTimezoneOffset());c.due=dueDate.toISOString().slice(0,10);if(r==='again')c.repetitions=0;else c.repetitions=(c.repetitions||0)+1;c.ease=Math.max(1.3,(c.ease||2.5)+(r==='easy'?.15:r==='hard'?-.15:0));data.sessions.push({date:today(),minutes:0,cardId:c.id});reviewCard=null;save();toast(`Prochaine révision : ${fmtDate(c.due,{day:'numeric',month:'long'})}`)}
function exportData(){const blob=new Blob([JSON.stringify({format:'repere-backup-v1',exported_at:new Date().toISOString(),...data},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`repere-sauvegarde-${today()}.json`;a.click();URL.revokeObjectURL(a.href);toast('Sauvegarde téléchargée.')}
function htmlNewsCard(x,fallbackDate=''){const cat=x.category||'physique';let url='',imageUrl='';try{const parsed=new URL(x.source_url);if(parsed.protocol==='https:'||parsed.protocol==='http:')url=parsed.href}catch{}try{const parsed=new URL(x.image_url);if(parsed.protocol==='https:')imageUrl=parsed.href}catch{}const photo=imageUrl?`<figure class="news-photo"><img src="${esc(imageUrl)}" alt="${esc(x.image_alt||x.title||'')}" loading="lazy" referrerpolicy="no-referrer">${x.image_credit?`<figcaption>${esc(x.image_credit)}</figcaption>`:''}</figure>`:'';return `<article class="news-card">${photo}<div class="news-card-head"><span class="category-chip ${esc(cat)}">${esc(cat)}</span><time>${esc(x.date||fallbackDate||'')}</time></div><h2>${esc(x.title)}</h2><p>${esc(x.summary)}</p>${x.why_it_matters?`<div class="why"><strong>Pourquoi c’est intéressant</strong><br>${esc(x.why_it_matters)}</div>`:''}<div class="news-meta">${(x.tags||[]).map(esc).join(' · ')}</div>${url?`<a class="source-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Source : ${esc(x.source_name||'Lire l’article')} ↗</a>`:''}</article>`}
async function loadNews(){let pack;try{const response=await fetch('./data/infos.json',{cache:'no-store'});if(!response.ok)throw Error();pack=await response.json()}catch{pack={items:[],date:''}}const items=Array.isArray(pack.items)?pack.items:[];$('#news-updated').textContent=pack.date?`Mise à jour · ${fmtDate(pack.date,{day:'numeric',month:'long',year:'numeric'})}`:'';const visible=items.filter(x=>newsCategory==='all'||x.category===newsCategory);$('#news-list').innerHTML=visible.length?visible.map(x=>htmlNewsCard(x,pack.date)).join(''):'<div class="empty-state" style="grid-column:1/-1"><strong>Pas encore de nouvelles aujourd’hui.</strong>Le fichier <code>data/infos.json</code> est vide ou aucune info ne correspond à ce filtre.</div>';$('#news-teaser-content').innerHTML=items.length?`<div class="news-meta">${esc(items[0].category||'INFO')} · ${esc(items[0].date||pack.date||'')}</div><h3>${esc(items[0].title)}</h3><p>${esc(items[0].summary)}</p>`:'<p>Les nouvelles du jour apparaîtront ici quand <code>data/infos.json</code> sera renseigné.</p>'}
function editCard(id){const c=data.cards.find(x=>x.id===id);if(!c)return;openCard();$('#card-subject').value=c.subject||'';$('#card-question').value=c.question;$('#card-answer').value=c.answer;$('#card-dialog').dataset.editId=id;$('#card-dialog').querySelector('.dialog-head h2').textContent='Modifier une carte'}
function subjectForResource(resourceId){for(const s of data.subjects)for(const r of s.resources||[])if(r.id===resourceId)return {s,r}}
document.addEventListener('click',e=>{
 const view=e.target.closest('[data-view]');if(view){go(view.dataset.view);return}const nav=e.target.closest('[data-go]');if(nav){go(nav.dataset.go);return}
 const action=e.target.closest('[data-action]')?.dataset.action;if(action){if(action==='add-ds')openDs();if(action==='add-subject')openSubject();if(action==='add-card')openCard();if(action==='export')exportData();if(['review','planning','news','pdf','subjects','settings'].includes(action))go(action);return}
 const edit=e.target.closest('[data-edit-ds]');if(edit){openDs(edit.dataset.editDs);return}const del=e.target.closest('[data-delete-ds]');if(del&&confirm('Supprimer ce DS ?')){data.ds=data.ds.filter(x=>x.id!==del.dataset.deleteDs);save();return}
 const addR=e.target.closest('[data-add-resource]');if(addR){openSubject(addR.dataset.addResource);return}const ds=e.target.closest('[data-delete-subject]');if(ds&&confirm('Supprimer cette matière et ses ressources ?')){data.subjects=data.subjects.filter(s=>s.id!==ds.dataset.deleteSubject);save();return}
 const dr=e.target.closest('[data-delete-resource]');if(dr){const [sid,rid]=dr.dataset.deleteResource.split('|');const s=data.subjects.find(x=>x.id===sid);if(s){s.resources=s.resources.filter(x=>x.id!==rid);save()}return}
 const rc=e.target.closest('[data-resource-cards]');if(rc){const hit=subjectForResource(rc.dataset.resourceCards);if(hit){const n=createFromLines(hit.r.notes||hit.r.title,hit.s.name);save();toast(`${n} carte(s) créée(s).`)}return}
 if(e.target.closest('#show-answer')){answerCard();return}const rate=e.target.closest('[data-rate]');if(rate){rateCard(rate.dataset.rate);return}const ec=e.target.closest('[data-edit-card]');if(ec){editCard(ec.dataset.editCard);return}const dc=e.target.closest('[data-delete-card]');if(dc&&confirm('Supprimer cette carte ?')){data.cards=data.cards.filter(c=>c.id!==dc.dataset.deleteCard);reviewCard=null;save();toast('Carte supprimée.');return}
});
$$('.nav-item[data-view]').forEach(x=>x.addEventListener('click',()=>go(x.dataset.view)));$$('.bottom-nav [data-view]').forEach(x=>x.addEventListener('click',()=>go(x.dataset.view)));
$$('[data-filter]').forEach(x=>x.addEventListener('click',()=>{$$('[data-filter]').forEach(b=>b.classList.toggle('active',b===x));filter=x.dataset.filter;renderPlanning()}));$$('#news-filters [data-category]').forEach(x=>x.addEventListener('click',()=>{$$('#news-filters [data-category]').forEach(b=>b.classList.toggle('active',b===x));newsCategory=x.dataset.category;loadNews()}));
$('#menu-open').addEventListener('click',()=>{$('#sidebar').classList.add('open');$('#scrim').classList.add('show')});$('#scrim').addEventListener('click',()=>{$('#sidebar').classList.remove('open');$('#scrim').classList.remove('show')});
$('#ds-form').addEventListener('submit',e=>{e.preventDefault();const id=$('#ds-id').value,entry={id:id||uid(),subject:$('#ds-subject').value.trim(),topic:$('#ds-topic').value.trim(),date:$('#ds-date').value,priority:$('#ds-priority').value,status:$('#ds-status').value};if(id)data.ds=data.ds.map(x=>x.id===id?entry:x);else data.ds.push(entry);$('#ds-dialog').close();save();toast('DS enregistré.')});
$('#subject-form').addEventListener('submit',e=>{e.preventDefault();const id=$('#subject-id').value,name=$('#subject-name').value.trim(),title=$('#subject-topic').value.trim(),notes=$('#subject-notes').value.trim(),kind=$('#subject-kind').value;if(id){const s=data.subjects.find(x=>x.id===id);if(s&&title)s.resources.push({id:uid(),kind,title,notes});$('#subject-dialog').close();save();toast(title?'Ressource ajoutée.':'Aucune ressource ajoutée.');return}if(!name)return;data.subjects.push({id:uid(),name,resources:title?[{id:uid(),kind,title,notes}]:[]});$('#subject-dialog').close();save();toast('Matière ajoutée.')});
$('#card-form').addEventListener('submit',e=>{e.preventDefault();const id=$('#card-dialog').dataset.editId,subject=$('#card-subject').value.trim(),question=$('#card-question').value.trim(),answer=$('#card-answer').value.trim();if(id){const c=data.cards.find(x=>x.id===id);if(c)Object.assign(c,{subject,question,answer});delete $('#card-dialog').dataset.editId;$('#card-dialog').querySelector('.dialog-head h2').textContent='Créer une carte'}else makeCard(question,answer,subject);$('#card-dialog').close();save();toast(id?'Carte modifiée.':'Carte créée.')});
$('#generate-cards').addEventListener('click',()=>{const n=createFromLines($('#notes-input').value);if(!n){toast('Colle d’abord tes notes, une idée par ligne.');return}$('#notes-input').value='';save();toast(`${n} carte(s) créée(s).`)});
$('#bulk-import').addEventListener('click',()=>{let n=0;for(const line of $('#bulk-input').value.split(/\n+/)){const p=line.split('|');if(p.length>=2&&p[0].trim()&&p.slice(1).join('|').trim()){makeCard(p[0].trim(),p.slice(1).join('|').trim());n++}}if(n){$('#bulk-input').value='';save();toast(`${n} carte(s) importée(s).`)}else toast('Aucune ligne au format question | réponse.')});$('#subject-search').addEventListener('input',renderSubjects);
$('#save-goal').addEventListener('click',()=>{data.goal=Math.max(15,Math.min(2000,Number($('#goal-input').value)||120));save();toast('Objectif hebdomadaire enregistré.')});$('#reset-data').addEventListener('click',()=>{if(confirm('Effacer tous tes DS, matières et cartes de ce navigateur ? Cette action est définitive.')){data=blank();save();toast('Données effacées.')}});
function openPdf(file){if(!file)return;if(file.type!=='application/pdf'&&!file.name.toLowerCase().endsWith('.pdf')){toast('Choisis un fichier PDF.');return}if(pdfUrl)URL.revokeObjectURL(pdfUrl);pdfUrl=URL.createObjectURL(file);$('#pdf-frame').src=pdfUrl;$('#pdf-name').textContent=file.name;$('#pdf-drop').classList.add('hidden');$('#pdf-viewer').classList.remove('hidden')}
function closePdf(){if(pdfUrl)URL.revokeObjectURL(pdfUrl);pdfUrl=null;$('#pdf-frame').removeAttribute('src');$('#pdf-viewer').classList.add('hidden');$('#pdf-drop').classList.remove('hidden');$('#pdf-file').value=''}$('#pdf-file').addEventListener('change',e=>openPdf(e.target.files[0]));$('#pdf-close').addEventListener('click',closePdf);$('#pdf-drop').addEventListener('dragover',e=>{e.preventDefault();$('#pdf-drop').style.borderColor='var(--accent)'});$('#pdf-drop').addEventListener('dragleave',()=>$('#pdf-drop').style.borderColor='');$('#pdf-drop').addEventListener('drop',e=>{e.preventDefault();$('#pdf-drop').style.borderColor='';openPdf(e.dataTransfer.files[0])});
$('#json-file').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{const p=JSON.parse(await f.text());if(!Array.isArray(p.ds)||!Array.isArray(p.subjects)||!Array.isArray(p.cards))throw Error();data={...blank(),...p,planner:Array.isArray(p.planner)?p.planner:[],pythonProgress:{attempts:Array.isArray(p.pythonProgress?.attempts)?p.pythonProgress.attempts:[],completed:Array.isArray(p.pythonProgress?.completed)?p.pythonProgress.completed:[]}};save();toast('Sauvegarde importée.')}catch{toast('Ce fichier ne ressemble pas à une sauvegarde Repère.')}e.target.value=''});
loadNews();render();




let timerRemaining=25*60,timerInterval=null,timerRunning=false;
function paintTimer(){const m=String(Math.floor(timerRemaining/60)).padStart(2,'0'),s=String(timerRemaining%60).padStart(2,'0');$('#timer-display').textContent=`${m}:${s}`;$('#timer-toggle').textContent=timerRunning?'Pause':timerRemaining<25*60?'Reprendre':'Démarrer'}
function stopTimer(){clearInterval(timerInterval);timerInterval=null;timerRunning=false}
$('#timer-toggle').addEventListener('click',()=>{if(timerRunning){stopTimer();paintTimer();return}timerRunning=true;paintTimer();timerInterval=setInterval(()=>{timerRemaining--;paintTimer();if(timerRemaining<=0){stopTimer();timerRemaining=0;data.sessions.push({date:today(),minutes:25,type:'focus'});save();paintTimer();toast('Session de 25 minutes terminée. Bien joué !')}},1000)});
$('#timer-reset').addEventListener('click',()=>{stopTimer();timerRemaining=25*60;paintTimer()});paintTimer();
document.addEventListener('click',e=>{const action=e.target.closest('[data-action]')?.dataset.action;if(action==='add-session'){openSession();return}const add=e.target.closest('[data-add-session-date]');if(add){openSession('',add.dataset.addSessionDate);return}const edit=e.target.closest('[data-edit-session]');if(edit){openSession(edit.dataset.editSession);return}const del=e.target.closest('[data-delete-session]');if(del&&confirm('Supprimer cette session du planning ?')){data.planner=data.planner.filter(x=>x.id!==del.dataset.deleteSession);save();return}if(e.target.closest('#week-prev')){weekOffset--;renderPlanner()}if(e.target.closest('#week-next')){weekOffset++;renderPlanner()}});
document.addEventListener('change',e=>{const select=e.target.closest('[data-mastery-resource]');if(!select)return;const s=data.subjects.find(x=>x.id===select.dataset.masterySubject),r=s?.resources.find(x=>x.id===select.dataset.masteryResource);if(r){r.mastery=select.value;save();toast('Maîtrise du chapitre mise à jour.')}});
$('#session-form').addEventListener('submit',e=>{e.preventDefault();const id=$('#session-id').value,entry={id:id||uid(),subject:$('#session-subject').value.trim(),topic:$('#session-topic').value.trim(),date:$('#session-date').value,time:$('#session-time').value,duration:Number($('#session-duration').value)};if(id)data.planner=data.planner.map(x=>x.id===id?entry:x);else data.planner.push(entry);$('#session-dialog').close();save();toast('Session planifiée.')});


document.addEventListener('input',e=>{if(e.target.id==='python-editor'&&pythonCurrent)pythonDrafts[pythonCurrent.id]=e.target.value});
document.addEventListener('click',e=>{const theme=e.target.closest('[data-python-theme]');if(theme){pythonTheme=theme.dataset.pythonTheme;pythonCurrent=pythonTheme==='all'?PYTHON_EXERCISES[0]:PYTHON_EXERCISES.find(x=>x.theme===pythonTheme)||PYTHON_EXERCISES[0];renderPython();return}if(e.target.closest('#python-go-daily')){pythonTheme='all';pythonCurrent=dailyPythonExercise();go('python');renderPython();return}const action=e.target.closest('[data-action]')?.dataset.action;if(action==='python-run'){runPythonExercise();return}if(action==='python-next'){movePython(1);return}if(action==='python-previous'){movePython(-1);return}if(action==='python-reset'&&pythonCurrent){pythonDrafts[pythonCurrent.id]=pythonCurrent.starter;renderPython()}});
document.addEventListener('input',e=>{if(e.target.id==='python-editor'&&pythonCurrent)pythonDrafts[pythonCurrent.id]=e.target.value});



/* Améliorations Repère : plan automatique, bibliothèque PDF, application installable */
const normalizeText=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const addDaysIso=(iso,days)=>{const d=new Date(`${iso}T12:00:00`);d.setDate(d.getDate()+days);return isoLocal(d)};
const diffDaysIso=(from,to)=>Math.round((new Date(`${to}T12:00:00`)-new Date(`${from}T12:00:00`))/86400000);
const masteryRank={nouveau:0,'en-cours':1,'a-revoir':2,maitrise:3};
function splitTopics(topic){return String(topic||'').split(/[,;•\n]+|\s+et\s+/i).map(x=>x.trim()).filter(Boolean)}
function chaptersForDs(ds){
  const subject=normalizeText(ds.subject);
  const matching=data.subjects.filter(s=>{const name=normalizeText(s.name);return name&&(name.includes(subject)||subject.includes(name))});
  const resources=matching.flatMap(s=>(s.resources||[]).map(r=>({title:r.title,mastery:r.mastery||'nouveau'}))).filter(r=>r.title);
  resources.sort((a,b)=>(masteryRank[a.mastery]??0)-(masteryRank[b.mastery]??0)||a.title.localeCompare(b.title,'fr'));
  const chapters=[...new Set(resources.map(r=>r.title))];
  return chapters.length?chapters:(splitTopics(ds.topic).length?splitTopics(ds.topic):[ds.topic||ds.subject||'Révision générale']);
}
function shiftTime(time,minutes){const [h,m]=String(time||'17:00').split(':').map(Number);const total=Math.min(23*60+30,Math.max(0,(h||17)*60+(m||0)+minutes));return `${String(Math.floor(total/60)).padStart(2,'0')}:${String(total%60).padStart(2,'0')}`}
function availableTime(date,time,duration,planned){
  let candidate=time||'17:00';
  const busy=[...data.planner.filter(x=>x.date===date&&x.source!=='auto-plan'),...planned.filter(x=>x.date===date)];
  for(let guard=0;guard<12;guard++){
    const start=Number(candidate.slice(0,2))*60+Number(candidate.slice(3,5));
    const conflict=busy.find(x=>{const xs=Number(String(x.time||'17:00').slice(0,2))*60+Number(String(x.time||'17:00').slice(3,5));return start<xs+(Number(x.duration)||25)&&start+duration>xs});
    if(!conflict)return candidate;
    candidate=shiftTime(candidate,(Number(conflict.duration)||25)+10);
  }
  return candidate;
}
function buildAutoPlan(ds,duration=45,time='17:00'){
  const daysLeft=diffDaysIso(today(),ds.date),chapters=chaptersForDs(ds),planned=[];
  const phaseFor=offset=>{
    if(offset>=10)return ['Diagnostic + cours','Repère ce que tu sais déjà, puis reprends le cours et les définitions.'];
    if(offset>=7)return ['Cours approfondi','Revois les méthodes, les démonstrations et les exemples du cours.'];
    if(offset>=5)return ['Exercices ciblés','Fais des exercices progressifs et note chaque erreur dans tes notes.'];
    if(offset>=3)return ['Annale chronométrée','Travaille en conditions réelles, sans regarder la correction avant la fin.'];
    if(offset===2)return ['Erreurs + flashcards','Corrige l’annale, refais les questions ratées et révise les cartes dues.'];
    return ['Synthèse légère','Relis ta fiche, les formules et les erreurs fréquentes. Évite de découvrir un nouveau chapitre.'];
  };
  let offsets;
  if(daysLeft<=0)offsets=[0];
  else{
    offsets=[28,21,14,10,7,5,3,2,1].filter(x=>x<=daysLeft);
    if(daysLeft<=10&&!offsets.includes(daysLeft))offsets.push(daysLeft);
    offsets=[...new Set(offsets)].sort((a,b)=>b-a);
  }
  offsets.forEach((offset,index)=>{
    const date=addDaysIso(ds.date,-offset);
    if(date<today())return;
    const [phase,advice]=offset===0?['Synthèse express','Relis uniquement ta fiche, les formules et tes erreurs fréquentes.']:phaseFor(offset);
    const chapter=phase.includes('Annale')||phase.includes('Synthèse')?chapters.join(', '):chapters[index%chapters.length];
    let minutes=Number(duration)||45;
    if(phase.includes('Annale'))minutes=Math.max(minutes,60);
    if(offset<=1)minutes=Math.min(minutes,30);
    planned.push({id:uid(),source:'auto-plan',dsId:ds.id,subject:ds.subject,topic:`${offset===0?'Jour J':'J-'+offset} · ${phase} — ${chapter}`,detail:advice,phase,date,time:availableTime(date,time,minutes,planned),duration:minutes,done:false});
  });
  return planned;
}
function generateAutoPlan(ds,{duration=45,time='17:00',announce=true}={}){
  if(!ds)return [];
  const planned=buildAutoPlan(ds,duration,time);
  data.planner=data.planner.filter(x=>!(x.source==='auto-plan'&&x.dsId===ds.id));
  data.planner.push(...planned);
  save();
  if(announce)toast(planned.length?`Plan créé : ${planned.length} session(s) jusqu’au DS de ${ds.subject}.`:'Aucune session à planifier pour ce DS.');
  return planned;
}
function upcomingDs(){return [...data.ds].filter(x=>x.status!=='terminé'&&x.date>=today()).sort((a,b)=>a.date.localeCompare(b.date))}
function renderAutoPlan(){
  const select=$('#auto-plan-ds');if(!select)return;
  const previous=select.value,items=upcomingDs();
  select.innerHTML=items.length?items.map(x=>`<option value="${esc(x.id)}">${esc(x.subject)} — ${esc(fmtDate(x.date,{day:'numeric',month:'long'}))}${x.topic?' · '+esc(x.topic):''}</option>`).join(''):'<option value="">Aucun DS à venir</option>';
  if(items.some(x=>x.id===previous))select.value=previous;
  $('#auto-plan-generate').disabled=!items.length;
  const ds=items.find(x=>x.id===select.value)||items[0];
  const summary=$('#auto-plan-summary'),list=$('#auto-plan-list');
  if(!ds){summary.textContent='Ajoute un DS pour générer automatiquement ton rétroplanning.';list.innerHTML='';return}
  const sessions=data.planner.filter(x=>x.source==='auto-plan'&&x.dsId===ds.id).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const daysLeft=diffDaysIso(today(),ds.date);
  summary.innerHTML=sessions.length?`<strong>${sessions.filter(x=>x.done).length}/${sessions.length} session(s) terminée(s)</strong> · DS dans ${daysLeft} jour(s) · ${sessions.reduce((a,x)=>a+(Number(x.duration)||0),0)} minutes prévues.`:`Aucun plan généré pour ce DS, prévu dans ${daysLeft} jour(s). Clique sur « Générer mon plan ».`;
  list.innerHTML=sessions.map(x=>`<label class="auto-plan-item ${x.done?'done':''}"><input type="checkbox" data-plan-done="${esc(x.id)}" ${x.done?'checked':''}><time>${esc(fmtDate(x.date,{weekday:'short',day:'numeric',month:'short'}))}<br>${esc(x.time)} · ${esc(x.duration)} min</time><span><strong>${esc(x.topic)}</strong><small>${esc(x.detail||'')}</small></span><span class="auto-plan-phase">${esc(x.phase||'Révision')}</span></label>`).join('');
}
function renderTodayPlan(){
  const list=$('#today-plan-list');if(!list)return;
  const sessions=data.planner.filter(x=>x.date===today()).sort((a,b)=>String(a.time).localeCompare(String(b.time)));
  list.innerHTML=sessions.length?sessions.map(x=>`<label class="today-plan-item ${x.done?'done':''}"><input type="checkbox" data-plan-done="${esc(x.id)}" ${x.done?'checked':''}><span><strong>${esc(x.time||'')} · ${esc(x.subject)} — ${esc(x.topic||'Session')}</strong><small>${esc(x.duration||25)} minutes${x.detail?' · '+esc(x.detail):''}</small></span></label>`).join(''):'<p class="help-text">Aucune session prévue aujourd’hui. Génère un plan depuis l’onglet Planning.</p>';
}
document.addEventListener('click',e=>{
  if(e.target.closest('#auto-plan-generate')){
    const ds=data.ds.find(x=>x.id===$('#auto-plan-ds').value);
    generateAutoPlan(ds,{duration:Number($('#auto-plan-duration').value),time:$('#auto-plan-time').value||'17:00'});
  }
});
document.addEventListener('change',e=>{
  const box=e.target.closest('[data-plan-done]');if(!box)return;
  const session=data.planner.find(x=>x.id===box.dataset.planDone);
  if(session){session.done=box.checked;save();toast(box.checked?'Session terminée. Bien joué !':'Session remise à faire.')}
  if(e.target.id==='auto-plan-ds')renderAutoPlan();
});
$('#ds-form').addEventListener('submit',()=>{
  if(!$('#ds-auto-plan').checked)return;
  const id=$('#ds-id').value;
  const ds=(id&&data.ds.find(x=>x.id===id))||[...data.ds].reverse().find(x=>x.subject===$('#ds-subject').value.trim()&&x.date===$('#ds-date').value);
  if(ds&&ds.status!=='terminé'&&ds.date>=today())generateAutoPlan(ds,{duration:45,time:'17:00'});
});

/* Bibliothèque PDF persistante dans IndexedDB */
let pdfDbPromise=null,currentPdfId=null,currentPdfRecord=null;
function openPdfDb(){
  if(pdfDbPromise)return pdfDbPromise;
  pdfDbPromise=new Promise((resolve,reject)=>{
    const request=indexedDB.open('repere-pdf-library',1);
    request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains('pdfs')){const store=db.createObjectStore('pdfs',{keyPath:'id'});store.createIndex('subject','subject',{unique:false});store.createIndex('addedAt','addedAt',{unique:false})}};
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
  return pdfDbPromise;
}
async function pdfStore(mode,action){
  const db=await openPdfDb();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('pdfs',mode),store=tx.objectStore('pdfs');let request;
    try{request=action(store)}catch(error){reject(error);return}
    tx.oncomplete=()=>resolve(request?.result);
    tx.onerror=()=>reject(tx.error);
    tx.onabort=()=>reject(tx.error);
  });
}
const pdfGetAll=()=>pdfStore('readonly',store=>store.getAll());
const pdfGet=id=>pdfStore('readonly',store=>store.get(id));
const pdfPut=record=>pdfStore('readwrite',store=>store.put(record));
const pdfDelete=id=>pdfStore('readwrite',store=>store.delete(id));
function formatBytes(bytes){if(!bytes)return '0 octet';const units=['octets','Ko','Mo','Go'];const i=Math.min(units.length-1,Math.floor(Math.log(bytes)/Math.log(1024)));return `${(bytes/Math.pow(1024,i)).toFixed(i?1:0).replace('.',',')} ${units[i]}`}
async function updatePdfStorage(records){
  const el=$('#pdf-storage');if(!el)return;
  const total=(records||[]).reduce((a,x)=>a+(x.size||0),0);
  let text=`${(records||[]).length} PDF · ${formatBytes(total)} dans ce navigateur`;
  try{const estimate=await navigator.storage?.estimate?.();if(estimate?.quota)text+=`<br>Quota estimé : ${formatBytes(estimate.quota)}`}catch{}
  el.innerHTML=text;
}
function populatePdfDsSelects(){
  const options='<option value="">Aucun DS lié</option>'+upcomingDs().map(x=>`<option value="${esc(x.id)}">${esc(x.subject)} — ${esc(fmtDate(x.date))}${x.topic?' · '+esc(x.topic):''}</option>`).join('');
  ['#pdf-import-ds','#pdf-meta-ds'].forEach(selector=>{const select=$(selector);if(!select)return;const value=select.value;select.innerHTML=options;if([...select.options].some(o=>o.value===value))select.value=value});
}
async function renderPdfLibrary(){
  const list=$('#pdf-library-list');if(!list)return;
  populatePdfDsSelects();
  let records=[];
  try{records=await pdfGetAll()}catch{list.innerHTML='<div class="empty-state"><strong>Bibliothèque indisponible.</strong>Ce navigateur bloque le stockage local des PDF.</div>';return}
  records.sort((a,b)=>String(b.lastOpenedAt||b.addedAt).localeCompare(String(a.lastOpenedAt||a.addedAt)));
  updatePdfStorage(records);
  const subjects=[...new Set(records.map(x=>x.subject).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'));
  const filter=$('#pdf-filter-subject'),previous=filter.value;
  filter.innerHTML='<option value="">Toutes les matières</option>'+subjects.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');
  if(subjects.includes(previous))filter.value=previous;
  const q=normalizeText($('#pdf-search').value);
  const shown=records.filter(x=>(!filter.value||x.subject===filter.value)&&(!q||normalizeText(`${x.name} ${x.subject} ${x.chapter} ${x.notes}`).includes(q)));
  list.innerHTML=shown.length?shown.map(x=>`<article class="pdf-item"><div class="pdf-item-head"><span class="pdf-item-icon">PDF</span><div><h3>${esc(x.name)}</h3><p>${esc([x.subject,x.chapter].filter(Boolean).join(' · ')||'Non classé')} · ${formatBytes(x.size)}${x.lastPage?` · dernière page ${esc(x.lastPage)}`:''}</p></div></div><div class="pdf-item-actions"><button data-pdf-open="${esc(x.id)}">Ouvrir</button><button data-pdf-download="${esc(x.id)}">Télécharger</button><button data-pdf-delete="${esc(x.id)}">Supprimer</button></div></article>`).join(''):'<div class="empty-state" style="grid-column:1/-1"><strong>Aucun PDF enregistré.</strong>Dépose ton premier cours ci-dessous, il restera disponible à ta prochaine visite.</div>';
}
async function saveCurrentPdf(patch={}){
  if(!currentPdfRecord)return;
  currentPdfRecord={...currentPdfRecord,subject:$('#pdf-meta-subject').value.trim(),chapter:$('#pdf-meta-chapter').value.trim(),dsId:$('#pdf-meta-ds').value,notes:$('#pdf-notes').value,lastPage:Math.max(1,Number($('#pdf-page').value)||1),...patch};
  await pdfPut(currentPdfRecord);
}
function renderPdfBookmarks(){
  const box=$('#pdf-bookmarks');if(!box)return;
  const bookmarks=[...(currentPdfRecord?.bookmarks||[])].sort((a,b)=>a-b);
  box.innerHTML=bookmarks.length?bookmarks.map(page=>`<button data-pdf-bookmark="${page}">Page ${page}</button>`).join(''):'<span class="help-text">Aucun marque-page pour ce document.</span>';
}
async function openStoredPdf(id,page){
  const record=await pdfGet(id);if(!record){toast('Ce PDF est introuvable dans la bibliothèque.');return}
  currentPdfId=id;currentPdfRecord={...record,lastOpenedAt:new Date().toISOString(),lastPage:page||record.lastPage||1,bookmarks:record.bookmarks||[],notes:record.notes||''};
  await pdfPut(currentPdfRecord);
  if(pdfUrl)URL.revokeObjectURL(pdfUrl);
  pdfUrl=URL.createObjectURL(record.blob);
  $('#pdf-frame').src=`${pdfUrl}#page=${currentPdfRecord.lastPage}`;
  $('#pdf-name').textContent=record.name;
  $('#pdf-page').value=currentPdfRecord.lastPage;
  $('#pdf-meta-subject').value=record.subject||'';
  $('#pdf-meta-chapter').value=record.chapter||'';
  populatePdfDsSelects();$('#pdf-meta-ds').value=record.dsId||'';
  $('#pdf-notes').value=currentPdfRecord.notes;
  renderPdfBookmarks();
  $('#pdf-drop').classList.add('hidden');$('#pdf-viewer').classList.remove('hidden');
  $('#pdf-viewer').scrollIntoView({behavior:'smooth',block:'start'});
  renderPdfLibrary();
}
async function storePdfFiles(files){
  const list=[...files].filter(file=>file.type==='application/pdf'||file.name.toLowerCase().endsWith('.pdf'));
  if(!list.length){toast('Choisis au moins un fichier PDF.');return}
  try{
    await navigator.storage?.persist?.();
    const subject=$('#pdf-import-subject').value.trim(),chapter=$('#pdf-import-chapter').value.trim(),dsId=$('#pdf-import-ds').value;
    let firstId=null;
    for(const file of list){
      const record={id:uid(),name:file.name,size:file.size,type:file.type||'application/pdf',blob:file,subject,chapter,theme:$('#pdf-import-theme')?.value.trim()||'',kind:$('#pdf-import-type')?.value||'Cours',dsId,notes:'',bookmarks:[],lastPage:1,addedAt:new Date().toISOString(),lastOpenedAt:new Date().toISOString()};
      await pdfPut(record);firstId=firstId||record.id;
    }
    toast(`${list.length} PDF enregistré(s) dans ta bibliothèque.`);
    await renderPdfLibrary();
    if(firstId)await openStoredPdf(firstId,1);
  }catch(error){toast('Impossible d’enregistrer ce PDF : stockage local plein ou bloqué.')}
}
openPdf=file=>storePdfFiles([file]);
closePdf=async()=>{try{await saveCurrentPdf()}catch{}if(pdfUrl)URL.revokeObjectURL(pdfUrl);pdfUrl=null;currentPdfId=null;currentPdfRecord=null;$('#pdf-frame').removeAttribute('src');$('#pdf-viewer').classList.add('hidden');$('#pdf-drop').classList.remove('hidden');$('#pdf-file').value='';renderPdfLibrary()};
document.addEventListener('change',e=>{
  if(e.target.id==='pdf-file'){e.stopImmediatePropagation();storePdfFiles(e.target.files);e.target.value=''}
  if(e.target.id==='pdf-filter-subject')renderPdfLibrary();
},true);
document.addEventListener('drop',e=>{
  const drop=e.target.closest('#pdf-drop');if(!drop)return;
  e.preventDefault();e.stopPropagation();drop.style.borderColor='';storePdfFiles(e.dataTransfer.files);
},true);
document.addEventListener('input',e=>{if(e.target.id==='pdf-search')renderPdfLibrary()});
document.addEventListener('click',async e=>{
  const open=e.target.closest('[data-pdf-open]');if(open){openStoredPdf(open.dataset.pdfOpen);return}
  const download=e.target.closest('[data-pdf-download]');if(download){const record=await pdfGet(download.dataset.pdfDownload);if(record){const url=URL.createObjectURL(record.blob),a=document.createElement('a');a.href=url;a.download=record.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}return}
  const del=e.target.closest('[data-pdf-delete]');if(del&&confirm('Supprimer définitivement ce PDF de la bibliothèque locale ?')){if(currentPdfId===del.dataset.pdfDelete)await closePdf();await pdfDelete(del.dataset.pdfDelete);renderPdfLibrary();toast('PDF supprimé.');return}
  const bookmark=e.target.closest('[data-pdf-bookmark]');if(bookmark&&currentPdfId){const page=Number(bookmark.dataset.pdfBookmark);$('#pdf-page').value=page;await saveCurrentPdf({lastPage:page});$('#pdf-frame').src=`${pdfUrl}#page=${page}`;return}
  if(e.target.closest('#pdf-go-page')&&currentPdfId){const page=Math.max(1,Number($('#pdf-page').value)||1);await saveCurrentPdf({lastPage:page});$('#pdf-frame').src=`${pdfUrl}#page=${page}`;toast(`Page ${page} enregistrée comme dernière page.`);return}
  if(e.target.closest('#pdf-add-bookmark')&&currentPdfRecord){const page=Math.max(1,Number($('#pdf-page').value)||1);const bookmarks=[...new Set([...(currentPdfRecord.bookmarks||[]),page])];await saveCurrentPdf({bookmarks,lastPage:page});currentPdfRecord.bookmarks=bookmarks;renderPdfBookmarks();toast(`Marque-page ajouté à la page ${page}.`);return}
  if(e.target.closest('#pdf-save-meta')){await saveCurrentPdf();renderPdfLibrary();toast('Classement du PDF enregistré.');return}
  if(e.target.closest('#pdf-save-notes')){await saveCurrentPdf();toast('Notes du PDF enregistrées.');return}
  if(e.target.closest('#pdf-notes-to-cards')){const notes=$('#pdf-notes').value.trim();if(!notes){toast('Écris d’abord une note, une idée par ligne.');return}await saveCurrentPdf();const n=createFromLines(notes,$('#pdf-meta-subject').value.trim());save();toast(`${n} carte(s) créée(s) depuis tes notes PDF.`);return}
});

/* Application web installable et mode hors ligne */
let deferredInstallPrompt=null;
function updateInstallStatus(){
  const status=$('#install-status'),button=$('#install-app');if(!status||!button)return;
  const standalone=window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone;
  if(standalone){status.textContent='Repère est ouvert comme une application installée.';button.hidden=true;return}
  if(deferredInstallPrompt){status.textContent='Repère est prêt à être installé sur cet appareil.';button.hidden=false;return}
  status.textContent='Repère est prêt pour l’installation. Si le bouton n’apparaît pas, utilise le menu du navigateur : Installer l’application ou Ajouter à l’écran d’accueil.';
  button.hidden=true;
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstallPrompt=e;updateInstallStatus()});
window.addEventListener('appinstalled',()=>{deferredInstallPrompt=null;updateInstallStatus();toast('Repère est installé. Bienvenue dans l’application !')});
document.addEventListener('click',async e=>{
  if(e.target.closest('#install-app')&&deferredInstallPrompt){deferredInstallPrompt.prompt();await deferredInstallPrompt.userChoice;deferredInstallPrompt=null;updateInstallStatus();return}
  if(e.target.closest('#check-offline')){
    if(!('serviceWorker' in navigator)){toast('Ce navigateur ne prend pas en charge le mode hors ligne.');return}
    const registration=await navigator.serviceWorker.getRegistration();
    toast(registration?.active?'Mode hors ligne actif : l’interface de Repère est en cache.':'Le mode hors ligne se prépare, recharge la page dans quelques secondes.');
  }
});
if('serviceWorker' in navigator&&(location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname))){
  window.addEventListener('load',async()=>{
    try{
      const registration=await navigator.serviceWorker.register('./service-worker.js');
      registration.addEventListener('updatefound',()=>toast('Une nouvelle version de Repère se prépare en arrière-plan.'));
    }catch{}
    updateInstallStatus();
  });
}

/* Branche les nouvelles vues sur le rendu existant */
const originalRender=render;
render=function(){originalRender();renderAutoPlan();renderTodayPlan();populatePdfDsSelects()};
renderAutoPlan();renderTodayPlan();renderPdfLibrary();updateInstallStatus();

/* Version complète : erreurs, flashcards avancées, infos interactives, sync, identité goat */
function ensureCompleteData(){
  if(!Array.isArray(data.errors))data.errors=[];
  if(!Array.isArray(data.reviewLog))data.reviewLog=[];
  if(!data.newsState||typeof data.newsState!=='object')data.newsState={favorites:[],read:[]};
  if(!Array.isArray(data.newsState.favorites))data.newsState.favorites=[];
  if(!Array.isArray(data.newsState.read))data.newsState.read=[];
  if(!data.theme)data.theme=localStorage.getItem('repere-theme')||'classic';
}
ensureCompleteData();

/* Journal d’erreurs */
let errorFilter='due';
function errorDue(x){return x.status!=='done'&&(!x.redoDate||x.redoDate<=today())}
function openError(id){
  const x=data.errors.find(e=>e.id===id);$('#error-form').reset();$('#error-id').value=x?.id||'';
  $('#error-dialog-title').textContent=x?'Modifier une erreur':'Noter une erreur';
  $('#error-subject').value=x?.subject||'';$('#error-chapter').value=x?.chapter||'';$('#error-type').value=x?.type||'Calcul';
  $('#error-description').value=x?.description||'';$('#error-correction').value=x?.correction||'';
  $('#error-redo-date').value=x?.redoDate||addDaysIso(today(),3);$('#error-status').value=x?.status||'open';
  $('#error-dialog').showModal();
}
function renderErrors(){
  const list=$('#errors-list');if(!list)return;
  const due=data.errors.filter(errorDue),open=data.errors.filter(x=>x.status!=='done'),done=data.errors.filter(x=>x.status==='done');
  $('#errors-due-count').textContent=due.length;
  const typeCounts={};data.errors.forEach(x=>typeCounts[x.type]=(typeCounts[x.type]||0)+1);
  const topType=Object.entries(typeCounts).sort((a,b)=>b[1]-a[1])[0];
  $('#errors-stats').innerHTML=`<div class="stat-card"><strong>${due.length}</strong><span>à refaire maintenant</span></div><div class="stat-card"><strong>${open.length}</strong><span>erreurs en cours</span></div><div class="stat-card"><strong>${done.length}</strong><span>erreurs corrigées</span></div><div class="stat-card"><strong>${esc(topType?topType[0]:'—')}</strong><span>type le plus fréquent</span></div>`;
  $$('#errors-filters [data-error-filter]').forEach(b=>b.classList.toggle('active',b.dataset.errorFilter===errorFilter));
  const q=normalizeText($('#errors-search').value);
  let shown=data.errors.filter(x=>{
    if(errorFilter==='due'&&!errorDue(x))return false;
    if(errorFilter==='open'&&x.status==='done')return false;
    if(errorFilter==='done'&&x.status!=='done')return false;
    return !q||normalizeText(`${x.subject} ${x.chapter} ${x.type} ${x.description} ${x.correction}`).includes(q);
  }).sort((a,b)=>String(a.redoDate||'9999').localeCompare(String(b.redoDate||'9999')));
  list.innerHTML=shown.length?shown.map(x=>`<article class="error-card ${errorDue(x)?'due':''} ${x.status==='done'?'done':''}"><div class="error-head"><div><h2>${esc(x.subject)}${x.chapter?' · '+esc(x.chapter):''}</h2><p>Notée le ${esc(fmtDate(x.created,{day:'numeric',month:'long'}))} · à refaire le ${esc(fmtDate(x.redoDate,{day:'numeric',month:'long'}))}</p></div><span class="error-type">${esc(x.type)}</span></div><p>${esc(x.description)}</p>${x.correction?`<div class="error-correction"><strong>Correction / règle :</strong><br>${esc(x.correction)}</div>`:''}<div class="error-actions">${x.status!=='done'?`<button data-error-done="${esc(x.id)}">✓ Je l’ai refaite correctement</button><button data-error-postpone="${esc(x.id)}">Reporter de 3 jours</button>`:''}<button data-error-card="${esc(x.id)}">Créer une flashcard</button><button data-error-edit="${esc(x.id)}">Modifier</button><button data-error-delete="${esc(x.id)}">Supprimer</button></div></article>`).join(''):'<div class="empty-state"><strong>Rien à refaire ici.</strong>Note une erreur après un exercice ou un DS pour la transformer en progrès.</div>';
}
document.addEventListener('click',e=>{
  if(e.target.closest('[data-action="add-error"]')){openError();return}
  const filter=e.target.closest('[data-error-filter]');if(filter){errorFilter=filter.dataset.errorFilter;renderErrors();return}
  const edit=e.target.closest('[data-error-edit]');if(edit){openError(edit.dataset.errorEdit);return}
  const done=e.target.closest('[data-error-done]');if(done){const x=data.errors.find(v=>v.id===done.dataset.errorDone);if(x){x.status='done';x.doneAt=today();save();toast('Erreur corrigée. Elle reste dans ton journal.')}return}
  const postpone=e.target.closest('[data-error-postpone]');if(postpone){const x=data.errors.find(v=>v.id===postpone.dataset.errorPostpone);if(x){x.redoDate=addDaysIso(today(),3);save();toast('Rappel reporté de 3 jours.')}return}
  const card=e.target.closest('[data-error-card]');if(card){const x=data.errors.find(v=>v.id===card.dataset.errorCard);if(x){makeCard(`Piège ${x.type.toLowerCase()} en ${x.subject}${x.chapter?' ('+x.chapter+')':''} : que faut-il vérifier ?`,x.correction||x.description,x.subject);save();toast('Flashcard créée depuis cette erreur.')}return}
  const del=e.target.closest('[data-error-delete]');if(del&&confirm('Supprimer cette erreur du journal ?')){data.errors=data.errors.filter(x=>x.id!==del.dataset.errorDelete);save();return}
});
document.addEventListener('input',e=>{if(e.target.id==='errors-search')renderErrors()});
$('#error-form').addEventListener('submit',e=>{
  e.preventDefault();const id=$('#error-id').value;
  const entry={id:id||uid(),subject:$('#error-subject').value.trim(),chapter:$('#error-chapter').value.trim(),type:$('#error-type').value,description:$('#error-description').value.trim(),correction:$('#error-correction').value.trim(),redoDate:$('#error-redo-date').value||addDaysIso(today(),3),status:$('#error-status').value,created:data.errors.find(x=>x.id===id)?.created||today()};
  if(id)data.errors=data.errors.map(x=>x.id===id?{...x,...entry}:x);else data.errors.push(entry);
  $('#error-dialog').close();save();toast('Erreur ajoutée au journal. Rappel programmé.');
});

/* Flashcards : historique, rétention, Anki, OCR */
const originalRateCard=rateCard;
rateCard=function(rating){
  const card=reviewCard;
  if(card){ensureCompleteData();data.reviewLog.push({cardId:card.id,subject:card.subject||'',rating,date:today()})}
  originalRateCard(rating);
};
function renderFlashStats(){
  const box=$('#flash-stats');if(!box)return;ensureCompleteData();
  const since=addDaysIso(today(),-29),recent=data.reviewLog.filter(x=>x.date>=since);
  const success=recent.filter(x=>['good','easy'].includes(x.rating)).length;
  const retention=recent.length?Math.round(success/recent.length*100):0;
  const mature=data.cards.filter(c=>(c.interval||0)>=21).length;
  const dueToday=dueCards().length;
  box.innerHTML=`<div class="stat-card"><strong>${retention}%</strong><span>rétention sur 30 jours</span></div><div class="stat-card"><strong>${recent.length}</strong><span>révisions sur 30 jours</span></div><div class="stat-card"><strong>${dueToday}</strong><span>cartes dues aujourd’hui</span></div><div class="stat-card"><strong>${mature}</strong><span>cartes matures (21 j +)</span></div>`;
  $('#flash-forecast').innerHTML=Array.from({length:7},(_,i)=>{
    const date=addDaysIso(today(),i);
    const count=i===0?dueToday:data.cards.filter(c=>c.due===date).length;
    return `<div class="forecast-day"><strong>${count}</strong><span>${i===0?'Aujourd’hui':fmtDate(date,{weekday:'short'})}</span></div>`;
  }).join('');
}
function downloadText(filename,text,type='text/plain'){
  const blob=new Blob([text],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
document.addEventListener('click',e=>{
  if(e.target.closest('#anki-export')){
    const clean=s=>String(s||'').replace(/\t/g,' ').replace(/\r?\n/g,'<br>');
    const text=data.cards.map(c=>[clean(c.question),clean(c.answer),clean(c.subject||'Repère').replace(/\s+/g,'_')].join('\t')).join('\n');
    downloadText(`repere-anki-${today()}.txt`,text);toast(`${data.cards.length} carte(s) exportée(s) pour Anki.`);return;
  }
  if(e.target.closest('#ocr-create-cards')){
    const text=$('#ocr-text').value.trim();if(!text){toast('Analyse d’abord une photo ou colle le texte reconnu.');return}
    const n=createFromLines(text);save();toast(`${n} carte(s) créée(s) depuis la photo.`);return;
  }
});
document.addEventListener('change',async e=>{
  if(e.target.id==='anki-file'&&e.target.files[0]){
    const text=await e.target.files[0].text();let n=0;
    for(const line of text.split(/\r?\n/)){
      if(!line.trim()||line.startsWith('#'))continue;
      const parts=line.includes('\t')?line.split('\t'):line.split(';');
      if(parts.length>=2&&parts[0].trim()&&parts[1].trim()){
        makeCard(parts[0].replace(/<br\s*\/?>/gi,'\n').trim(),parts[1].replace(/<br\s*\/?>/gi,'\n').trim(),(parts[2]||'').replace(/_/g,' ').trim());n++;
      }
    }
    e.target.value='';save();toast(n?`${n} carte(s) importée(s) depuis Anki.`:'Aucune carte reconnue dans ce fichier.');return;
  }
  if(e.target.id==='ocr-photo'&&e.target.files[0]){
    const file=e.target.files[0],status=$('#ocr-status');
    status.textContent='Chargement de la reconnaissance de texte…';
    try{
      if(!window.Tesseract){
        await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';script.onload=resolve;script.onerror=reject;document.head.appendChild(script)});
      }
      status.textContent='Analyse de la photo en cours…';
      const result=await window.Tesseract.recognize(file,'fra+eng');
      $('#ocr-text').value=result.data.text.trim();
      status.textContent='Texte reconnu. Corrige-le avant de créer les cartes.';
    }catch{status.textContent='La reconnaissance a échoué. Essaie une photo plus nette et bien éclairée.'}
    e.target.value='';
  }
});

/* Infos interactives : archives, favoris, lu, quiz, programme, explication simple */
let currentNewsPack={items:[],date:''},newsArchivesLoaded=false;
const newsKey=x=>x.id||`${x.category}-${x.title}`;
function programmeMatch(item){
  const haystack=normalizeText(`${item.title} ${item.summary} ${(item.tags||[]).join(' ')}`);
  const candidates=[];
  data.subjects.forEach(s=>{candidates.push(s.name);(s.resources||[]).forEach(r=>candidates.push(r.title))});
  data.ds.forEach(x=>{candidates.push(x.subject);candidates.push(x.topic)});
  const terms=[...new Set(candidates.flatMap(x=>normalizeText(x).split(/[^a-z0-9]+/)).filter(x=>x.length>=5))];
  const hit=terms.find(term=>haystack.includes(term));
  if(hit)return hit;
  if(item.category==='physique'&&data.subjects.some(s=>normalizeText(s.name).includes('phys')))return 'physique';
  if(item.category==='maths'&&data.subjects.some(s=>normalizeText(s.name).includes('math')))return 'maths';
  return '';
}
function simpleExplanation(item){
  const firstSentence=String(item.summary||'').split(/(?<=[.!?])\s+/)[0]||item.summary;
  const analogy={physique:'Imagine que les chercheurs ont réussi à filmer un phénomène habituellement invisible, puis à mesurer exactement ce qui change.',maths:'Imagine un labyrinthe de raisonnements : la question est de savoir si un raccourci existe toujours, ou si certains chemins sont forcément longs.',film:'C’est un signal sur les films dont on va parler, ceux qui sortent, gagnent des prix ou attirent le public.'}[item.category]||'';
  return `${firstSentence} ${analogy} Le point important : ${String(item.why_it_matters||'').split(/(?<=[.!?])\s+/)[0]||''}`;
}
htmlNewsCard=function(x,fallbackDate=''){
  ensureCompleteData();
  const cat=x.category||'physique',key=newsKey(x);
  const favorite=data.newsState.favorites.includes(key),read=data.newsState.read.includes(key);
  let url='',imageUrl='';
  try{const parsed=new URL(x.source_url);if(['https:','http:'].includes(parsed.protocol))url=parsed.href}catch{}
  try{const parsed=new URL(x.image_url);if(parsed.protocol==='https:')imageUrl=parsed.href}catch{}
  const photo=imageUrl?`<figure class="news-photo"><img src="${esc(imageUrl)}" alt="${esc(x.image_alt||x.title||'')}" loading="lazy" referrerpolicy="no-referrer">${x.image_credit?`<figcaption>${esc(x.image_credit)}</figcaption>`:''}</figure>`:'';
  const match=programmeMatch(x);
  return `<article class="news-card">${photo}<div class="news-card-head"><span class="category-chip ${esc(cat)}">${esc(cat)}</span><time>${esc(x.date||fallbackDate||'')}</time></div><h2>${esc(x.title)}</h2><p>${esc(x.summary)}</p>${x.why_it_matters?`<div class="why"><strong>Pourquoi c’est intéressant</strong><br>${esc(x.why_it_matters)}</div>`:''}${match?`<div class="programme-link">✦ Lié à ton programme : <strong>${esc(match)}</strong></div>`:''}<div class="news-meta">${(x.tags||[]).map(esc).join(' · ')}</div><div class="news-actions"><button data-news-favorite="${esc(key)}" class="${favorite?'active':''}">${favorite?'★ Favori':'☆ Favori'}</button><button data-news-read="${esc(key)}" class="${read?'active':''}">${read?'✓ Lu':'Marquer comme lu'}</button><button data-news-explain="${esc(key)}">Explique-moi simplement</button></div><div data-news-explanation="${esc(key)}"></div>${url?`<a class="source-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Source : ${esc(x.source_name||'Lire l’article')} ↗</a>`:''}</article>`;
};
async function populateNewsArchives(){
  if(newsArchivesLoaded)return;newsArchivesLoaded=true;
  try{
    const response=await fetch('./data/archives.json',{cache:'no-store'});if(!response.ok)return;
    const payload=await response.json(),archives=Array.isArray(payload.archives)?payload.archives:[];
    $('#news-archive').innerHTML='<option value="">Édition du jour</option>'+archives.map(x=>`<option value="${esc(x.path)}">${esc(fmtDate(x.date,{day:'numeric',month:'long',year:'numeric'}))}</option>`).join('');
  }catch{}
}
loadNews=async function(){
  ensureCompleteData();await populateNewsArchives();
  const archivePath=$('#news-archive')?.value;
  let pack;
  try{
    const response=await fetch(archivePath?`./${archivePath}`:'./data/infos.json',{cache:'no-store'});
    if(!response.ok)throw Error();pack=await response.json();
  }catch{pack={items:[],date:''}}
  currentNewsPack=pack;
  const items=Array.isArray(pack.items)?pack.items:[];
  $('#news-updated').textContent=pack.date?`Édition · ${fmtDate(pack.date,{day:'numeric',month:'long',year:'numeric'})}`:'';
  const visible=items.filter(x=>{
    if(newsCategory==='all')return true;
    if(newsCategory==='favorites')return data.newsState.favorites.includes(newsKey(x));
    if(newsCategory==='unread')return !data.newsState.read.includes(newsKey(x));
    return x.category===newsCategory;
  });
  $('#news-list').innerHTML=visible.length?visible.map(x=>htmlNewsCard(x,pack.date)).join(''):'<div class="empty-state" style="grid-column:1/-1"><strong>Aucune info dans ce filtre.</strong>Essaie une autre catégorie ou une autre édition dans les archives.</div>';
  $('#news-teaser-content').innerHTML=items.length?`<div class="news-meta">${esc(items[0].category||'INFO')} · ${esc(items[0].date||pack.date||'')}</div><h3>${esc(items[0].title)}</h3><p>${esc(items[0].summary)}</p>`:'<p>Les nouvelles du jour apparaîtront ici quand <code>data/infos.json</code> sera renseigné.</p>';
};
function shuffledOptions(values,seed){
  const unique=[...new Set(values.filter(Boolean))];
  return unique.map((value,i)=>({value,score:(i*37+seed*17)%101})).sort((a,b)=>a.score-b.score).map(x=>x.value).slice(0,4);
}
function startNewsQuiz(){
  const items=currentNewsPack.items||[],box=$('#news-quiz');
  if(items.length<3){box.innerHTML='<p class="help-text">Il faut au moins trois infos pour lancer le quiz.</p>';return}
  const questions=[
    {question:`À quelle catégorie appartient « ${items[0].title} » ?`,answer:items[0].category,options:shuffledOptions(['physique','maths','film'],1),feedback:'La catégorie est indiquée en haut de la carte.'},
    {question:`Quelle source rapporte « ${items[1].title} » ?`,answer:items[1].source_name,options:shuffledOptions(items.map(x=>x.source_name),2),feedback:`La source est ${items[1].source_name}.`},
    {question:'Quel titre correspond à ce résumé ?',prompt:String(items[2].summary||'').split(/(?<=[.!?])\s+/)[0],answer:items[2].title,options:shuffledOptions(items.map(x=>x.title),3),feedback:'Relis la troisième carte pour vérifier les détails.'}
  ];
  box.innerHTML=questions.map((q,qi)=>`<div class="quiz-question"><h3>${qi+1}. ${esc(q.question)}</h3>${q.prompt?`<p class="help-text">${esc(q.prompt)}</p>`:''}<div class="quiz-options">${q.options.map(option=>`<button data-quiz-answer="${esc(option)}" data-quiz-correct="${esc(q.answer)}" data-quiz-feedback="${esc(q.feedback)}">${esc(option)}</button>`).join('')}</div><div class="quiz-feedback"></div></div>`).join('');
}
document.addEventListener('click',e=>{
  const favorite=e.target.closest('[data-news-favorite]');
  if(favorite){ensureCompleteData();const key=favorite.dataset.newsFavorite;data.newsState.favorites=data.newsState.favorites.includes(key)?data.newsState.favorites.filter(x=>x!==key):[...data.newsState.favorites,key];save();loadNews();return}
  const read=e.target.closest('[data-news-read]');
  if(read){ensureCompleteData();const key=read.dataset.newsRead;data.newsState.read=data.newsState.read.includes(key)?data.newsState.read.filter(x=>x!==key):[...data.newsState.read,key];save();loadNews();return}
  const explain=e.target.closest('[data-news-explain]');
  if(explain){const item=(currentNewsPack.items||[]).find(x=>newsKey(x)===explain.dataset.newsExplain);const target=document.querySelector(`[data-news-explanation="${CSS.escape(explain.dataset.newsExplain)}"]`);if(item&&target)target.innerHTML=target.innerHTML?'':`<div class="simple-explanation"><strong>En simple :</strong> ${esc(simpleExplanation(item))}</div>`;return}
  if(e.target.closest('#news-quiz-start')){startNewsQuiz();return}
  const answer=e.target.closest('[data-quiz-answer]');
  if(answer){
    const correct=answer.dataset.quizAnswer===answer.dataset.quizCorrect;
    answer.classList.add(correct?'correct':'wrong');
    const feedback=answer.closest('.quiz-question').querySelector('.quiz-feedback');
    feedback.textContent=correct?'✓ Bonne réponse. '+answer.dataset.quizFeedback:'Pas tout à fait. '+answer.dataset.quizFeedback;
  }
});
document.addEventListener('change',e=>{if(e.target.id==='news-archive')loadNews()});

/* Synchronisation GitHub optionnelle et publication */
const SYNC_SETTINGS_KEY='repere-sync-settings';
function syncSettings(){
  try{return {siteUrl:'',repo:'',path:'repere-data.json',...JSON.parse(localStorage.getItem(SYNC_SETTINGS_KEY)||'{}')}}catch{return {siteUrl:'',repo:'',path:'repere-data.json'}}
}
function loadSyncSettings(){
  const settings=syncSettings();
  if($('#sync-site-url'))$('#sync-site-url').value=settings.siteUrl||'';
  if($('#sync-repo'))$('#sync-repo').value=settings.repo||'';
  if($('#sync-path'))$('#sync-path').value=settings.path||'repere-data.json';
  if($('#sync-token'))$('#sync-token').value=localStorage.getItem('repere-sync-token')||sessionStorage.getItem('repere-sync-token')||'';if($('#sync-auto'))$('#sync-auto').checked=settings.auto!==false;
  updateSyncStatus();
}
function saveSyncSettings(){
  const previous=syncSettings();const settings={...previous,siteUrl:$('#sync-site-url').value.trim(),repo:$('#sync-repo').value.trim(),path:$('#sync-path').value.trim()||'repere-data.json',auto:$('#sync-auto')?.checked!==false};
  localStorage.setItem(SYNC_SETTINGS_KEY,JSON.stringify(settings));
  const token=$('#sync-token').value.trim();
  if(token)localStorage.setItem('repere-sync-token',token);else localStorage.removeItem('repere-sync-token');sessionStorage.removeItem('repere-sync-token');
  updateSyncStatus();return settings;
}
function updateSyncStatus(){
  const el=$('#sync-status');if(!el)return;
  const settings=syncSettings(),published=location.protocol==='https:'&&!['localhost','127.0.0.1'].includes(location.hostname);
  const configured=settings.repo&&localStorage.getItem('repere-sync-token');el.textContent=configured?`Synchronisation ${settings.auto!==false?'automatique':'manuelle'} active avec ${settings.repo}.${settings.lastSyncAt?' Dernière synchronisation : '+new Date(settings.lastSyncAt).toLocaleString('fr-FR')+'.':''}`:'Connecte ton dépôt GitHub privé pour retrouver les mêmes données sur ton PC et ton téléphone.';
}
function syncRequestParts(){
  const settings=saveSyncSettings(),token=localStorage.getItem('repere-sync-token')||'';
  if(!/^[^/\s]+\/[^/\s]+$/.test(settings.repo))throw new Error('Indique un dépôt au format utilisateur/depot.');
  if(!token)throw new Error('Colle un jeton GitHub à accès limité dans le champ prévu.');
  const path=settings.path.split('/').map(encodeURIComponent).join('/');
  return {settings,token,url:`https://api.github.com/repos/${settings.repo}/contents/${path}`};
}
const encodeBase64Utf8=text=>btoa(String.fromCharCode(...new TextEncoder().encode(text)));
const decodeBase64Utf8=text=>new TextDecoder().decode(Uint8Array.from(atob(text.replace(/\n/g,'')),c=>c.charCodeAt(0)));
async function githubSync(push){
  try{
    const {settings,token,url}=syncRequestParts();
    const headers={Accept:'application/vnd.github+json',Authorization:`Bearer ${token}`,'X-GitHub-Api-Version':'2022-11-28'};
    const current=await fetch(url,{headers});
    if(push){
      let sha;if(current.ok)sha=(await current.json()).sha;else if(current.status!==404)throw new Error(`GitHub a répondu ${current.status}.`);
      const now=new Date().toISOString();const payload={format:'repere-backup-v1',exported_at:now,updated_at:data.updatedAt||now,...data};
      const response=await fetch(url,{method:'PUT',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({message:`Synchronisation Repère ${today()}`,content:encodeBase64Utf8(JSON.stringify(payload,null,2)),...(sha?{sha}:{})})});
      if(!response.ok)throw new Error(`Envoi refusé par GitHub (${response.status}). Vérifie le dépôt et les droits du jeton.`);
      settings.lastSyncAt=now;localStorage.setItem(SYNC_SETTINGS_KEY,JSON.stringify(settings));updateSyncStatus();toast('Données synchronisées vers ton dépôt privé.');return true;
    }else{
      if(!current.ok)throw new Error(`Fichier introuvable ou accès refusé (${current.status}).`);
      const file=await current.json(),payload=JSON.parse(decodeBase64Utf8(file.content));
      if(!Array.isArray(payload.ds)||!Array.isArray(payload.subjects)||!Array.isArray(payload.cards))throw new Error('Le fichier distant ne ressemble pas à une sauvegarde Repère.');
      if(!confirm('Remplacer les données de ce navigateur par celles du dépôt GitHub ?'))return;
      data={...blank(),...payload};ensureCompleteData();localStorage.setItem('repere-focus-v1',JSON.stringify(data));settings.lastSyncAt=payload.exported_at||new Date().toISOString();localStorage.setItem(SYNC_SETTINGS_KEY,JSON.stringify(settings));render();loadNews();updateSyncStatus();toast('Données récupérées depuis ton dépôt privé.');return true;
    }
  }catch(error){toast(error.message||'Synchronisation impossible.');return false}
}
document.addEventListener('click',e=>{
  if(e.target.closest('#sync-save-settings')){saveSyncSettings();toast('Réglages enregistrés sur cet appareil.');return}
  if(e.target.closest('#sync-push')){githubSync(true);return}
  if(e.target.closest('#sync-pull')){githubSync(false);return}
});

/* Identité goat, thème néon et badges */
function applyTheme(){
  ensureCompleteData();
  const enabled=data.theme==='goat';
  document.body.classList.toggle('goat-theme',enabled);
  const label=enabled?'☀ Mode classique':'✦ Mode goat néon';
  if($('#theme-toggle'))$('#theme-toggle').textContent=label;
  if($('#theme-toggle-settings'))$('#theme-toggle-settings').textContent=enabled?'Revenir au mode classique':'Activer le mode goat néon';
  const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=enabled?'#090716':'#f8f5ee';
}
function toggleTheme(){
  ensureCompleteData();data.theme=data.theme==='goat'?'classic':'goat';
  localStorage.setItem('repere-theme',data.theme);save();applyTheme();
  toast(data.theme==='goat'?'Mode goat néon activé. Full aura.':'Mode classique activé.');
}
document.addEventListener('click',e=>{
  if(e.target.closest('#theme-toggle')||e.target.closest('#theme-toggle-settings'))toggleTheme();
});
function activityDates(){
  ensureCompleteData();
  const dates=new Set();
  data.sessions.forEach(x=>x.date&&dates.add(x.date));
  data.planner.filter(x=>x.done).forEach(x=>x.date&&dates.add(x.date));
  data.reviewLog.forEach(x=>x.date&&dates.add(x.date));
  data.pythonProgress.attempts.forEach(x=>x.date&&dates.add(x.date));
  data.errors.filter(x=>x.status==='done').forEach(x=>x.doneAt&&dates.add(x.doneAt));
  return dates;
}
function currentStreak(){
  const dates=activityDates();let streak=0,date=today();
  if(!dates.has(date))date=addDaysIso(date,-1);
  while(dates.has(date)){streak++;date=addDaysIso(date,-1)}
  return streak;
}
function renderBadges(){
  const box=$('#badges-list');if(!box)return;ensureCompleteData();
  const streak=currentStreak(),reviews=data.reviewLog.length,python=data.pythonProgress.completed.length,errors=data.errors.filter(x=>x.status==='done').length,plans=data.planner.filter(x=>x.source==='auto-plan'&&x.done).length,favorites=data.newsState.favorites.length;
  const badges=[
    ['🔥','Série en cours',`${streak} jour(s) d’activité`,streak>=3],
    ['✦','Mémoire active',`${reviews} révision(s) de cartes`,reviews>=20],
    ['⌘','Codeur Python',`${python} exercice(s) réussi(s)`,python>=5],
    ['◎','Chasseur d’erreurs',`${errors} erreur(s) corrigée(s)`,errors>=3],
    ['▦','Stratège DS',`${plans} session(s) du plan terminée(s)`,plans>=5],
    ['◉','Curieux du jour',`${favorites} info(s) en favori`,favorites>=3]
  ];
  box.innerHTML=badges.map(([icon,title,copy,unlocked])=>`<div class="badge ${unlocked?'unlocked':''}"><span class="badge-icon">${icon}</span><strong>${esc(title)}</strong><small>${esc(copy)}${unlocked?' · débloqué':''}</small></div>`).join('');
}

/* Rendu complet et initialisation */
const renderBeforeComplete=render;
render=function(){ensureCompleteData();renderBeforeComplete();renderErrors();renderFlashStats();renderBadges();applyTheme()};
ensureCompleteData();loadSyncSettings();applyTheme();renderErrors();renderFlashStats();renderBadges();loadNews();

/* Profil local et accueil personnalisé */
const PROFILE_SUBJECTS=['Maths','Physique-Chimie','SVT','Français','Histoire-Géographie','Anglais','Espagnol','Allemand','Philosophie','SES','NSI','Sciences de l’ingénieur','Arts','Sport'];
const PROFILE_INTERESTS=['Physique','Maths','Film','Espace','Informatique','Jeux vidéo','Sport','Musique','Histoire','Géographie','Littérature','Art','Santé','Économie','Nature','Technologie'];
const PROFILE_DAYS=[['1','Lun'],['2','Mar'],['3','Mer'],['4','Jeu'],['5','Ven'],['6','Sam'],['0','Dim']];
let onboardingStep=0;
function ensureProfile(){ensureCompleteData();if(!data.profile||typeof data.profile!=='object')data.profile=null}
function profileName(){ensureProfile();return data.profile?.nickname||data.profile?.firstName||''}
function choiceChips(container,values,name,selected=[]){
  container.innerHTML=values.map(value=>`<label class="choice-chip"><input type="checkbox" name="${name}" value="${esc(Array.isArray(value)?value[0]:value)}" ${selected.includes(Array.isArray(value)?value[0]:value)?'checked':''}><span>${esc(Array.isArray(value)?value[1]:value)}</span></label>`).join('');
}
function checkedValues(name){return [...document.querySelectorAll(`input[name="${name}"]:checked`)].map(x=>x.value)}
function splitList(value){return String(value||'').split(',').map(x=>x.trim()).filter(Boolean).slice(0,12)}
function fillOnboarding(){
  ensureProfile();const p=data.profile||{};
  $('#profile-first-name').value=p.firstName||'';$('#profile-nickname').value=p.nickname||'';
  $('#profile-track').value=p.track||'';$('#profile-level').value=p.level||'';
  choiceChips($('#profile-subjects'),PROFILE_SUBJECTS,'profile-subject',p.subjects||[]);
  $('#profile-custom-subjects').value=(p.subjects||[]).filter(x=>!PROFILE_SUBJECTS.includes(x)).join(', ');
  $('#profile-favorite-subject').value=p.favoriteSubject||'';
  choiceChips($('#profile-days'),PROFILE_DAYS,'profile-day',p.schedule?.days||['1','2','3','4','5']);
  $('#profile-study-time').value=p.schedule?.time||'17:00';
  $('#profile-session-minutes').value=String(p.schedule?.sessionMinutes||45);
  $('#profile-weekly-goal').value=String(p.schedule?.weeklyGoal||data.goal||120);
  choiceChips($('#profile-interests'),PROFILE_INTERESTS,'profile-interest',p.interests||[]);
  $('#profile-custom-interests').value=(p.interests||[]).filter(x=>!PROFILE_INTERESTS.includes(x)).join(', ');
  $('#profile-theme').value=data.theme||'classic';
  onboardingStep=0;showOnboardingStep();
}
function showOnboardingStep(){
  $$('.onboarding-step').forEach(section=>section.classList.toggle('hidden',Number(section.dataset.step)!==onboardingStep));
  $('#onboarding-progress-bar').style.width=`${(onboardingStep+1)*20}%`;
  $('#onboarding-step-label').textContent=`Étape ${onboardingStep+1} sur 5`;
  $('#onboarding-back').classList.toggle('hidden',onboardingStep===0);
  $('#onboarding-next').textContent=onboardingStep===4?'Créer mon espace ✦':'Continuer';
}
function openOnboarding(){fillOnboarding();$('#onboarding').classList.remove('hidden');document.body.style.overflow='hidden';setTimeout(()=>$('#profile-first-name').focus(),50)}
function closeOnboarding(){$('#onboarding').classList.add('hidden');document.body.style.overflow=''}
function applyProfile(){
  ensureProfile();const p=data.profile,name=profileName();
  $('#home-greeting').textContent=name?`Salut ${name}, ta prochaine étape`:'Ta prochaine étape';
  $('#home-subtitle').textContent=p?.track?`${p.track}${p.level?' · '+p.level:''} — un plan simple pour avancer un peu chaque jour.`:'Un plan simple pour avancer un peu chaque jour.';
  $('#profile-avatar').textContent=(name||'R').slice(0,1).toUpperCase();
  $('#profile-summary').textContent=p?.onboardedAt?`${name||'Profil'}${p.track?' · '+p.track:''}${p.level?' · '+p.level:''}${p.subjects?.length?' · '+p.subjects.join(', '):''}`:'Personnalise Repère avec ton prénom, ta filière, tes matières, ton emploi du temps et tes centres d’intérêt.';
  if(p?.schedule){
    if($('#auto-plan-time'))$('#auto-plan-time').value=p.schedule.time||'17:00';
    if($('#auto-plan-duration'))$('#auto-plan-duration').value=String(p.schedule.sessionMinutes||45);
  }
}
function saveProfileFromOnboarding(){
  const subjects=[...new Set([...checkedValues('profile-subject'),...splitList($('#profile-custom-subjects').value)])];
  const interests=[...new Set([...checkedValues('profile-interest'),...splitList($('#profile-custom-interests').value)])];
  data.profile={
    firstName:$('#profile-first-name').value.trim().slice(0,40),
    nickname:$('#profile-nickname').value.trim().slice(0,40),
    track:$('#profile-track').value,
    level:$('#profile-level').value.trim().slice(0,40),
    subjects,
    favoriteSubject:$('#profile-favorite-subject').value.trim().slice(0,60),
    schedule:{days:checkedValues('profile-day'),time:$('#profile-study-time').value||'17:00',sessionMinutes:Number($('#profile-session-minutes').value)||45,weeklyGoal:Number($('#profile-weekly-goal').value)||120},
    interests,
    onboardedAt:new Date().toISOString()
  };
  data.goal=data.profile.schedule.weeklyGoal;
  data.theme=$('#profile-theme').value==='goat'?'goat':'classic';
  localStorage.setItem('repere-theme',data.theme);
  const colors=['#bb522e','#315c4d','#5b4b8a','#9a6b1f','#256d85','#8a3b5e','#4f6f2f','#7a4a21'];
  subjects.forEach((subject,index)=>{
    if(!data.subjects.some(s=>normalizeText(s.name)===normalizeText(subject))){
      data.subjects.push({id:uid(),name:subject,color:colors[index%colors.length],resources:[]});
    }
  });
  save();applyProfile();applyTheme();closeOnboarding();loadNews();
  toast(`Bienvenue${profileName()?' '+profileName():''} ! Ton espace Repère est personnalisé.`);
}
document.addEventListener('click',e=>{
  if(e.target.closest('#onboarding-next')){
    if(onboardingStep<4){onboardingStep++;showOnboardingStep()}else saveProfileFromOnboarding();
    return;
  }
  if(e.target.closest('#onboarding-back')){onboardingStep=Math.max(0,onboardingStep-1);showOnboardingStep();return}
  if(e.target.closest('#onboarding-skip')){
    ensureProfile();data.profile={...(data.profile||{}),skippedAt:new Date().toISOString()};save();closeOnboarding();toast('Pas de souci, tu pourras personnaliser Repère depuis les réglages.');return;
  }
  if(e.target.closest('#profile-edit')){openOnboarding();return}
  if(e.target.closest('#profile-delete')&&confirm('Effacer uniquement ton profil local ? Tes DS, cartes et PDF resteront conservés.')){
    data.profile=null;save();applyProfile();toast('Profil local effacé.');return;
  }
});
$('#onboarding-form').addEventListener('submit',e=>e.preventDefault());

/* Personnalisation locale des infos et du planning */
const INTEREST_SYNONYMS={
  physique:['physique','quantique','electron','particule','energie','supraconduct'],
  maths:['maths','mathemat','conjecture','preuve','nombre','geometr','algorithme'],
  film:['film','cinema','box-office','festival','acteur','realisateur'],
  espace:['espace','etoile','planete','trou noir','galaxie','univers','astronom'],
  informatique:['informatique','algorithme','ia','intelligence artificielle','code','ordinateur'],
  technologie:['technologie','ia','intelligence artificielle','ordinateur','capteur']
};
function newsPersonalScore(item){
  ensureProfile();const p=data.profile;if(!p?.interests?.length)return 0;
  const haystack=normalizeText(`${item.category} ${item.title} ${item.summary} ${(item.tags||[]).join(' ')}`);
  let score=0;
  p.interests.forEach(interest=>{
    const key=normalizeText(interest),terms=INTEREST_SYNONYMS[key]||[key];
    if(terms.some(term=>haystack.includes(normalizeText(term))))score+=3;
  });
  if(p.favoriteSubject&&haystack.includes(normalizeText(p.favoriteSubject)))score+=2;
  if((p.subjects||[]).some(subject=>haystack.includes(normalizeText(subject))))score+=1;
  return score;
}
const htmlNewsCardBeforeProfile=htmlNewsCard;
htmlNewsCard=function(item,fallbackDate=''){
  const score=newsPersonalScore(item);
  let html=htmlNewsCardBeforeProfile(item,fallbackDate);
  html=html.replace('<article class="news-card">',`<article class="news-card" data-news-score="${score}">`);
  if(score>0)html=html.replace('</span><time>',`</span><span class="for-you-chip">Pour toi</span><time>`);
  return html;
};
const loadNewsBeforeProfile=loadNews;
loadNews=async function(){
  await loadNewsBeforeProfile();
  const list=$('#news-list');if(!list)return;
  [...list.children].sort((a,b)=>(Number(b.dataset.newsScore)||0)-(Number(a.dataset.newsScore)||0)).forEach(card=>list.appendChild(card));
};
const buildAutoPlanBeforeProfile=buildAutoPlan;
buildAutoPlan=function(ds,duration=45,time='17:00'){
  ensureProfile();const preferred=data.profile?.schedule?.days||[];
  const sessions=buildAutoPlanBeforeProfile(ds,duration,time);
  if(!preferred.length)return sessions;
  return sessions.map(session=>{
    if(session.phase?.includes('Synthèse')||session.date>=ds.date)return session;
    let date=session.date;
    for(let i=0;i<7;i++){
      const day=String(new Date(`${date}T12:00:00`).getDay());
      if(preferred.includes(day)||date>=addDaysIso(ds.date,-1))break;
      date=addDaysIso(date,1);
    }
    return {...session,date};
  }).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
};
const renderBeforeProfile=render;
render=function(){ensureProfile();renderBeforeProfile();applyProfile()};
ensureProfile();applyProfile();
if(!data.profile?.onboardedAt&&!data.profile?.skippedAt)openOnboarding();

document.addEventListener('error',e=>{if(e.target.matches?.('.news-photo img'))e.target.closest('figure')?.remove()},true);


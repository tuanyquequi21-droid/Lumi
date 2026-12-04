import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.89.0';
const SUPABASE_URL='https://vraycsltwnhwngikurly.supabase.co';
const SUPABASE_KEY='sb_publishable_AQ4RsLMeIPOnyVXTfLQGrQ_9Te6cYSe';
const supabase=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const $=id=>document.getElementById(id);
const API=SUPABASE_URL+'/functions/v1/lumi-kids-api';
let deviceToken=localStorage.getItem('lumi_kids_device_token')||'',snapshot=null,scannerStream=null,scanFrame=0,challengeIndex=0;
const challenges=[
 {title:'Contando estrelinhas',question:'Você tem duas estrelas e ganha mais três. Quantas estrelas tem agora?',options:['4','5','6'],icons:['🌟🌟🌟🌟','🌟🌟🌟🌟🌟','🌟🌟🌟🌟🌟🌟'],answer:'5',explain:'Isso mesmo! Cinco estrelinhas!'},
 {title:'A letra B',question:'Qual figura começa com o som da letra B?',options:['BOLA','CASA','DADO'],icons:['⚽','🏠','🎲'],answer:'BOLA',explain:'Muito bem! B de bola!'},
 {title:'Qual vem depois?',question:'Vamos contar! Qual número vem depois do oito?',options:['7','9','10'],icons:['7️⃣','9️⃣','🔟'],answer:'9',explain:'Isso! Depois do oito vem o nove!'},
 {title:'Quem tem tromba?',question:'Qual bichinho tem uma tromba comprida?',options:['Leão','Elefante','Girafa'],icons:['🦁','🐘','🦒'],answer:'Elefante',explain:'Acertou! O elefante tem uma tromba!'}
];
let preferredVoice=null,voiceUnlocked=false,queuedSpeech='',activeAudio=null;
const LUMI_LINES={
 welcome:['Oba, {name}! Que alegria ter você aqui! Eu sou o Lumi. Vamos descobrir coisas legais juntos?','Oiii, {name}! Seu amiguinho Lumi chegou! Estou pronto para brincar, aprender e ajudar.'],
 mission:['Sua missão de agora é {title}. Vamos fazer juntinhos?','Olha só, {name}! Temos uma missão especial: {title}. Você consegue!'],
 done:['Uhuuu! Você conseguiu! Estou muito orgulhoso de você!','Que demais, {name}! Mais uma missão concluída. Você está arrasando!','Missão cumprida! Manda ver nessa comemoração!'],
 try:['Quase lá! Não tem problema errar. Vamos tentar mais uma vez?','Boa tentativa! Respira, olha com atenção e tenta de novo. Eu acredito em você!']
};
function lumiLine(key,vars={}){const list=LUMI_LINES[key]||[];let line=list[Math.floor(Math.random()*list.length)]||'';for(const [k,v] of Object.entries(vars))line=line.replaceAll('{'+k+'}',String(v));return line;}
const LUMI_VOICE_API=SUPABASE_URL+'/functions/v1/lumi-voice';
const voiceCache=new Map();
function chooseLumiVoice(){
 if(!('speechSynthesis'in window))return;
 const voices=window.speechSynthesis.getVoices();
 const pt=voices.filter(v=>/^pt[-_]br/i.test(v.lang));
 preferredVoice=pt.find(v=>/luciana|francisca|camila|female|femin/i.test(v.name))||pt.find(v=>/google/i.test(v.name))||pt[0]||null;
}
if('speechSynthesis'in window){chooseLumiVoice();window.speechSynthesis.onvoiceschanged=chooseLumiVoice;}
function unlockLumiVoice(){
 voiceUnlocked=true;
 if('speechSynthesis'in window){chooseLumiVoice();window.speechSynthesis.resume();}
 if(queuedSpeech){const pending=queuedSpeech;queuedSpeech='';say(pending);}
}
function fallbackSpeech(text){
 if(!('speechSynthesis'in window))return false;
 chooseLumiVoice();window.speechSynthesis.cancel();
 const u=new SpeechSynthesisUtterance(text);u.lang='pt-BR';u.rate=.88;u.pitch=1.24;u.volume=1;
 if(preferredVoice)u.voice=preferredVoice;
 window.speechSynthesis.speak(u);return true;
}
async function say(text){
 if(!text)return false;
 if(!voiceUnlocked){queuedSpeech=text;return false;}
 try{
  if(activeAudio){activeAudio.pause();activeAudio=null;}
  window.speechSynthesis?.cancel();
  let blob=voiceCache.get(text);
  if(!blob){
   const response=await fetch(LUMI_VOICE_API,{method:'POST',headers:{'Content-Type':'application/json','apikey':SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY,'x-lumi-device-token':deviceToken},body:JSON.stringify({text})});
   if(!response.ok)throw new Error('Lumi TTS indisponível');
   blob=await response.blob();voiceCache.set(text,blob);
   if(voiceCache.size>60)voiceCache.delete(voiceCache.keys().next().value);
  }
  const audio=new Audio(URL.createObjectURL(blob));activeAudio=audio;
  await audio.play();return true;
 }catch(error){
  console.warn('Voz neural do Lumi indisponível; usando voz de apoio.',error);
  return fallbackSpeech(text);
 }
}
function show(view){$('pair-view').classList.toggle('hidden',view!=='pair');$('kids-view').classList.toggle('hidden',view!=='kids');}
function message(t){$('pair-message').textContent=t||'';}
async function api(action,payload={},token=deviceToken){const response=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json','apikey':SUPABASE_KEY,...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({action,...payload})});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'Não foi possível concluir.');return data;}
function stopScanner(){if(scannerStream)scannerStream.getTracks().forEach(t=>t.stop());scannerStream=null;cancelAnimationFrame(scanFrame);$('camera-box').classList.add('hidden');}
async function connect(code){unlockLumiVoice();if(!/^\d{6}$/.test(code||'')){message('Peça ao responsável um código de seis números.');return;}message('Conectando…');try{const data=await api('claim_pairing',{code},'');deviceToken=data.device_token;localStorage.setItem('lumi_kids_device_token',deviceToken);snapshot=data;stopScanner();show('kids');render();startRoutineReminders();say(lumiLine('welcome',{name:snapshot.child?.display_name||'amiguinha'}));}catch(e){message(e.message);}}
$('pair-code').addEventListener('input',e=>e.target.value=e.target.value.replace(/\D/g,'').slice(0,6));
$('connect-code').addEventListener('click',()=>connect($('pair-code').value));
$('pair-code').addEventListener('keydown',e=>{if(e.key==='Enter')connect($('pair-code').value);});
$('start-scan').addEventListener('click',async()=>{try{if(!('BarcodeDetector'in window))throw new Error('A câmera deste navegador não lê QR automaticamente. Digite o código de seis números.');const detector=new BarcodeDetector({formats:['qr_code']});scannerStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});$('camera-video').srcObject=scannerStream;$('camera-box').classList.remove('hidden');await $('camera-video').play();const scan=async()=>{if(!scannerStream)return;try{const found=await detector.detect($('camera-video'));if(found.length){const code=String(found[0].rawValue||'').replace(/\D/g,'');if(/^\d{6}$/.test(code)){stopScanner();await connect(code);return;}}}catch(_){}scanFrame=requestAnimationFrame(scan);};scan();}catch(e){message(e.message||'Não foi possível abrir a câmera.');stopScanner();}});
function speakPrompt(){const c=challenges[challengeIndex%challenges.length];say(c.question);}
function iconFor(title){const t=(title||'').toLowerCase();if(/escov|dente|banho/.test(t))return '🪥';if(/ler|livro|hist/.test(t))return '📚';if(/comer|lanche|almo|jantar/.test(t))return '🍎';if(/arrum|brinqu/.test(t))return '🧸';if(/dorm|cama/.test(t))return '🌙';if(/escola|estud/.test(t))return '🎒';if(/danç|movi|exerc/.test(t))return '💃';return '🌟';}
const reminderTimerKey='lumi_routine_reminders_v1';
const reminderMemory=JSON.parse(localStorage.getItem(reminderTimerKey)||'{}');
let reminderLoop=null;
function localDayNumber(){return (new Date().getDay()+6)%7+1;}
function reminderMessage(r,name){
 const title=r.title||'sua missão';
 const options=[
  name+', oi, meu bem! Chegou a hora de '+title.toLowerCase()+'. Quer fazer comigo? Eu fico aqui torcendo por você!',
  'Psiu, '+name+'! Passando com um lembrete carinhoso: agora é hora de '+title.toLowerCase()+'. Vamos nessa, no seu tempinho?',
  'Oi, '+name+'! Nosso próximo passinho é '+title.toLowerCase()+'. Você consegue! Depois me conta como foi.'
 ];
 const seed=(new Date().getDate()+new Date().getHours()+title.length)%options.length;
 return options[seed]+(r.description?' '+r.description+'.':'');
}
function checkRoutineReminders(){
 if(!snapshot?.routines||!$('kids-view')||$('kids-view').classList.contains('hidden'))return;
 if(document.visibilityState!=='visible'||!voiceUnlocked)return;
 const now=new Date(),nowMinutes=now.getHours()*60+now.getMinutes(),day=localDayNumber();
 const done=new Set((snapshot.completions||[]).filter(x=>new Date(x.completed_at).toDateString()===now.toDateString()).map(x=>x.routine_id));
 for(const r of snapshot.routines){
  if(!r.scheduled_time||done.has(r.id))continue;
  const days=Array.isArray(r.weekdays)?r.weekdays:[1,2,3,4,5];
  if(!days.includes(day))continue;
  const [hour,minute]=String(r.scheduled_time).slice(0,5).split(':').map(Number);
  const delta=nowMinutes-(hour*60+minute);
  const phase=delta>=0&&delta<=10?'now':delta>=-5&&delta<=-4?'soon':null;
  if(!phase)continue;
  const localDate=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
  const key=localDate+'_'+r.id+'_'+phase;
  if(reminderMemory[key])continue;
  const childName=snapshot.child?.display_name||'pequena';
  const speech=phase==='soon'?childName+', meu bem! Daqui a cinco minutinhos chega a hora de '+r.title.toLowerCase()+'. Vamos nos preparando, sem pressa?':reminderMessage(r,childName);
  say(speech);
  reminderMemory[key]=true;localStorage.setItem(reminderTimerKey,JSON.stringify(reminderMemory));
  const old=$('kids-name').textContent;
  $('kids-name').textContent='💜 '+childName+', o Lumi lembrou de você!';
  setTimeout(()=>{if($('kids-name'))$('kids-name').textContent=old;},9000);
  if('Notification'in window&&Notification.permission==='granted'){
   try{new Notification('💜 O Lumi lembrou de você!',{body:phase==='soon'?'Daqui a cinco minutinhos: '+r.title:childName+', chegou a hora de '+r.title+'. Toque para voltar ao seu mundinho.',icon:'./assets/lumi-3d.webp',tag:'lumi-'+key});}catch(_){}
  }
 }
}
async function refreshRoutineData(){
 try{const fresh=await api('bootstrap');snapshot={...snapshot,...fresh};}catch(_){}
}
function startRoutineReminders(){
 if(reminderLoop)clearInterval(reminderLoop);
 checkRoutineReminders();
 reminderLoop=setInterval(async()=>{await refreshRoutineData();checkRoutineReminders();},5000);
 document.addEventListener('visibilitychange',async()=>{if(document.visibilityState==='visible'){await refreshRoutineData();checkRoutineReminders();}});
}
function render(){const name=snapshot.child?.display_name||'exploradora';$('kids-name').textContent='Oi, '+name+'! 💜';$('routine-list').innerHTML='';const done=new Set((snapshot.completions||[]).map(c=>c.routine_id));const routines=snapshot.routines||[];if(!routines.length){$('routine-list').innerHTML='<div class="empty-kid"><span>🦄</span><p>Hoje não tem missão marcada. Vamos brincar com um desafio?</p></div>';}for(const r of routines){const b=document.createElement('button');b.className='mission-tile'+(done.has(r.id)?' mission-done':'');b.innerHTML='<span class="mission-art">'+iconFor(r.title)+'</span><span class="mission-name"></span><span class="mission-state">'+(done.has(r.id)?'⭐':'➜')+'</span>';b.querySelector('.mission-name').textContent=r.title;b.setAttribute('aria-label',r.title+(done.has(r.id)?', concluída':', tocar para ouvir'));let ready=false;b.addEventListener('click',()=>{if(done.has(r.id)){say('Essa missão já foi feita! Você arrasou!');return;}if(!ready){ready=true;say(lumiLine('mission',{name:snapshot.child?.display_name||'amiguinha',title:r.title})+' Quando terminar, toque na estrelinha!');const finish=document.createElement('button');finish.type='button';finish.className='mission-finish';finish.textContent='⭐';finish.setAttribute('aria-label','Consegui terminar');finish.addEventListener('click',async ev=>{ev.stopPropagation();finish.disabled=true;try{await api('complete_routine',{routine_id:r.id});const fresh=await api('bootstrap');snapshot={...snapshot,...fresh};render();say(lumiLine('done',{name:snapshot.child?.display_name||'amiguinha'}));}catch(e){finish.disabled=false;say('Ops, não consegui salvar agora. Vamos tentar de novo.');}});b.append(finish);}else say('Quando terminar, toque na estrelinha!');});$('routine-list').append(b);}
const awards=snapshot.achievements||[];$('achievement-list').innerHTML='';if(!awards.length)$('achievement-list').innerHTML='<span class="empty-stars">🌟 Sua primeira estrela está esperando por você!</span>';awards.forEach(a=>{const chip=document.createElement('span');chip.className='star-award';chip.textContent='⭐ '+(a.achievements?.title||'Conquista');$('achievement-list').append(chip);});loadChallenge();}
function mascotReaction(kind){document.body.classList.remove('lumi-happy','lumi-try');void document.body.offsetWidth;document.body.classList.add(kind==='happy'?'lumi-happy':'lumi-try');setTimeout(()=>document.body.classList.remove('lumi-happy','lumi-try'),1500);}
function loadChallenge(){const c=challenges[challengeIndex%challenges.length];$('game-title').textContent=c.title;$('game-question').textContent=c.question;$('game-feedback').textContent='Toque na figura certa!';$('next-game').classList.add('hidden');$('game-options').innerHTML='';c.options.forEach((o,i)=>{const b=document.createElement('button');b.className='answer-tile';b.innerHTML='<span class="answer-art">'+c.icons[i]+'</span><span class="answer-label"></span>';b.querySelector('.answer-label').textContent=o;b.addEventListener('click',async()=>{if(o===c.answer){[...$('game-options').children].forEach(x=>x.disabled=true);mascotReaction('happy');$('game-feedback').textContent='🌟 '+c.explain;say(c.explain+' Você conseguiu!');try{await api('log_activity',{category:'learning',title:c.title,duration_seconds:30});}catch(_){}$('next-game').classList.remove('hidden');}else{mascotReaction('try');$('game-feedback').textContent='Quase! Vamos tentar mais uma vez! 💛';say(lumiLine('try'));}});$('game-options').append(b);});}
$('next-game').addEventListener('click',()=>{challengeIndex++;loadChallenge();speakPrompt();});
$('hear-question').addEventListener('click',speakPrompt);
$('kids-greet').addEventListener('click',()=>{unlockLumiVoice();say(lumiLine('welcome',{name:snapshot?.child?.display_name||'amiguinha'})+' Toque nas figuras para escolher o que quer fazer!');});
$('kids-sound').addEventListener('click',async()=>{unlockLumiVoice();if('Notification'in window&&Notification.permission==='default'){try{await Notification.requestPermission();}catch(_){}}say('Oi, minha amiga! Eu sou o Lumi. Estou aqui pertinho para brincar, conversar e lembrar das nossas missões!');checkRoutineReminders();});
document.addEventListener('pointerdown',()=>{if(!voiceUnlocked)unlockLumiVoice();},{once:true});
$('talk-lumi').addEventListener('click',()=>{unlockLumiVoice();const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){say('Oi! Meu microfone não está disponível neste navegador. Você pode tocar nas figuras para brincar comigo!');return;}const rec=new SR();rec.lang='pt-BR';rec.interimResults=false;rec.maxAlternatives=1;rec.continuous=false; say('Estou ouvindo! Pode falar.');rec.onstart=()=>{ $('talk-lumi').textContent='🎙️ Estou ouvindo…'; };rec.onend=()=>{ $('talk-lumi').textContent='🎤 Conversar com o Lumi'; };rec.onresult=e=>{const heard=e.results[0][0].transcript;const words=heard.toLowerCase();if(/rotina|missão|tarefa/.test(words)){document.getElementById('routine-zone').scrollIntoView({behavior:'smooth'});say('Vamos fazer nossas missões!');}else if(/brinc|jogo|aprender/.test(words)){document.getElementById('play-zone').scrollIntoView({behavior:'smooth'});speakPrompt();}else if(/estrela|conquista/.test(words)){document.getElementById('stars-zone').scrollIntoView({behavior:'smooth'});say('Olha quantas conquistas você já tem!');}else say('Eu ouvi: '+heard+'. Ainda estou aprendendo a conversar, mas posso abrir sua rotina, os jogos ou suas estrelinhas. O que você prefere?');};rec.onerror=e=>{ $('talk-lumi').textContent='🎤 Conversar com o Lumi';say(e.error==='not-allowed'?'Precisamos permitir o uso do microfone nas configurações do navegador.':'Não consegui ouvir. Toque no microfone e tente novamente.');};try{rec.start();}catch(_){say('Vamos brincar! Toque em uma das figuras.');}});
document.querySelectorAll('[data-world]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.world;const el=$(id+'-zone');el?.scrollIntoView({behavior:'smooth'});if(id==='play')speakPrompt();else say(id==='routine'?'Vamos fazer nossas missões!':'Vamos ver suas estrelinhas!');}));
document.querySelectorAll('[data-say]').forEach(b=>b.addEventListener('click',()=>say(b.dataset.say)));
$('kids-exit').addEventListener('click',()=>{if(!confirm('Desconectar este aparelho?'))return;localStorage.removeItem('lumi_kids_device_token');deviceToken='';snapshot=null;show('pair');$('pair-code').value='';message('Aparelho desconectado.');});
async function init(){if(!deviceToken){show('pair');return;}try{snapshot=await api('bootstrap');show('kids');render();startRoutineReminders();say(lumiLine('welcome',{name:snapshot.child?.display_name||'amiguinha'}));}catch(_){localStorage.removeItem('lumi_kids_device_token');deviceToken='';show('pair');message('O acesso precisa ser conectado novamente pelo responsável.');}}
init();

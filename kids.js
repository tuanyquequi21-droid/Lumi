import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.89.0';
const SUPABASE_URL='https://vraycsltwnhwngikurly.supabase.co';
const SUPABASE_KEY='sb_publishable_AQ4RsLMeIPOnyVXTfLQGrQ_9Te6cYSe';
const supabase=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const $=id=>document.getElementById(id);
const API=SUPABASE_URL+'/functions/v1/lumi-kids-api';
let deviceToken=localStorage.getItem('lumi_kids_device_token')||'';
let snapshot=null,scannerStream=null,scanFrame=0,challengeIndex=0;
const challenges=[
 {category:'math',title:'Continha de estrelas',question:'Você tem 2 estrelas e ganha mais 3. Quantas ficam?',options:['4','5','6','7'],answer:'5',explain:'Isso mesmo! 2 + 3 = 5 estrelas!'},
 {category:'literacy',title:'Caça à letra',question:'Qual destas palavras começa com a letra B?',options:['BOLA','CASA','DADO','FADA'],answer:'BOLA',explain:'Muito bem! BOLA começa com B.'},
 {category:'math',title:'Contando pulinhos',question:'Qual número vem depois do 8?',options:['7','8','9','10'],answer:'9',explain:'Acertou! Depois do 8 vem o 9.'},
 {category:'curiosity',title:'Olho de exploradora',question:'Qual destes animais é conhecido por ter uma tromba?',options:['Leão','Elefante','Girafa','Macaco'],answer:'Elefante',explain:'Isso! O elefante usa a tromba para muitas coisas.'}
];
function show(view){$('pair-view').classList.toggle('hidden',view!=='pair');$('kids-view').classList.toggle('hidden',view!=='kids');}
function message(text){$('pair-message').textContent=text||'';}
async function api(action,payload={},token=deviceToken){
 const response=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json','apikey':SUPABASE_KEY,...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({action,...payload})});
 const data=await response.json().catch(()=>({}));
 if(!response.ok) throw new Error(data.error||'Não foi possível concluir.');
 return data;
}
function stopScanner(){if(scannerStream)scannerStream.getTracks().forEach(t=>t.stop());scannerStream=null;cancelAnimationFrame(scanFrame);$('camera-box').classList.add('hidden');}
async function connect(code){
 message('Conectando ao seu cantinho…');
 try{
   const data=await api('claim_pairing',{code},'');
   deviceToken=data.device_token;localStorage.setItem('lumi_kids_device_token',deviceToken);
   snapshot=data;stopScanner();show('kids');render();
 }catch(error){message(error.message);}
}
$('pair-code').addEventListener('input',e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,6);});
$('connect-code').addEventListener('click',()=>connect($('pair-code').value));
$('pair-code').addEventListener('keydown',e=>{if(e.key==='Enter')connect($('pair-code').value);});
$('start-scan').addEventListener('click',async()=>{
 try{
  if(!('BarcodeDetector' in window))throw new Error('A leitura automática não está disponível neste navegador. Digite o código de 6 números.');
  const detector=new BarcodeDetector({formats:['qr_code']});
  scannerStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
  $('camera-video').srcObject=scannerStream;$('camera-box').classList.remove('hidden');await $('camera-video').play();
  const scan=async()=>{
   if(!scannerStream)return;
   try{const codes=await detector.detect($('camera-video'));if(codes.length){const code=String(codes[0].rawValue||'').replace(/\D/g,'');if(/^\d{6}$/.test(code)){stopScanner();await connect(code);return;}}}catch(_){}
   scanFrame=requestAnimationFrame(scan);
  };scan();
 }catch(error){message(error.message||'Não foi possível abrir a câmera. Use o código manual.');stopScanner();}
});
function render(){
 const name=snapshot.child?.display_name||'exploradora';
 $('kids-name').textContent='Olá, '+name+'!';
 $('welcome-name').textContent=name;
 const done=new Set((snapshot.completions||[]).map(c=>c.routine_id));
 const routines=snapshot.routines||[];
 $('routine-list').innerHTML=routines.length?'':'<p class="muted">Hoje não há missões cadastradas. Que tal fazer um desafio com o Lumi?</p>';
 for(const routine of routines){
  const row=document.createElement('div');row.className='mission';
  const icon=document.createElement('span');icon.className='mission-icon';icon.textContent='🌼';
  const label=document.createElement('strong');label.textContent=routine.title;
  const button=document.createElement('button');button.className='kids-button';button.textContent=done.has(routine.id)?'Feito ✓':'Concluir';button.disabled=done.has(routine.id);
  button.addEventListener('click',async()=>{button.disabled=true;try{await api('complete_routine',{routine_id:routine.id});const fresh=await api('bootstrap');snapshot={...snapshot,...fresh};render();}catch(e){button.disabled=false;alert(e.message);}});
  row.append(icon,label,button);$('routine-list').append(row);
 }
 const awards=snapshot.achievements||[];
 $('achievement-list').innerHTML=awards.length?'':'<span class="muted">Sua primeira estrelinha está esperando por você!</span>';
 awards.forEach(a=>{const chip=document.createElement('span');chip.className='star-chip';chip.textContent='⭐ '+(a.achievements?.title||'Conquista');$('achievement-list').append(chip);});
 loadChallenge();
}
function mascotReaction(kind){document.body.classList.remove('lumi-happy','lumi-try');void document.body.offsetWidth;document.body.classList.add(kind==='happy'?'lumi-happy':'lumi-try');window.setTimeout(()=>document.body.classList.remove('lumi-happy','lumi-try'),1600);}
function loadChallenge(){
 const item=challenges[challengeIndex%challenges.length];
 $('game-title').textContent=item.title;$('game-question').textContent=item.question;$('game-feedback').textContent='Escolha uma resposta!';
 $('next-game').classList.add('hidden');$('game-options').innerHTML='';
 item.options.forEach(option=>{
  const button=document.createElement('button');button.textContent=option;
  button.addEventListener('click',async()=>{
   [...$('game-options').children].forEach(b=>b.disabled=true);
   if(option===item.answer){
    mascotReaction('happy');
    $('game-feedback').textContent='🌟 '+item.explain;
    try{await api('log_activity',{category:item.category,title:item.title,duration_seconds:30});}catch(_){}
   }else{mascotReaction('try');$('game-feedback').textContent='Quase! Vamos tentar outra vez. 💛';button.disabled=false;[...$('game-options').children].forEach(b=>{if(b!==button)b.disabled=false;});return;}
   $('next-game').classList.remove('hidden');
  });$('game-options').append(button);
 });
}
$('next-game').addEventListener('click',()=>{challengeIndex++;loadChallenge();});
$('kids-exit').addEventListener('click',()=>{localStorage.removeItem('lumi_kids_device_token');deviceToken='';snapshot=null;show('pair');$('pair-code').value='';message('Dispositivo desconectado. Peça um novo acesso aos responsáveis.');});
async function init(){
 if(!deviceToken){show('pair');return;}
 try{snapshot=await api('bootstrap');show('kids');render();}
 catch(_){localStorage.removeItem('lumi_kids_device_token');deviceToken='';show('pair');message('Seu acesso expirou. Peça um novo código aos responsáveis.');}
}
init();

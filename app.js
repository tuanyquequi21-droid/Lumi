import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.89.0';
import QRCode from 'https://esm.sh/qrcode@1.5.4';
const SUPABASE_URL='https://vraycsltwnhwngikurly.supabase.co';
const SUPABASE_KEY='sb_publishable_AQ4RsLMeIPOnyVXTfLQGrQ_9Te6cYSe';
const supabase=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $=id=>document.getElementById(id);
const views=['auth-view','setup-view','dashboard-view'];
function show(id){views.forEach(v=>$(v).classList.toggle('hidden',v!==id));}
function msg(id,text){$(id).textContent=text||'';}
function friendly(error){return error?.message||'Não foi possível concluir. Tente novamente.';}
let familyId=null, childId=null, settingsId=null;
let routinesCache=[];
function renderParentRoutines(){const box=$('routine-admin-list');if(!box)return;box.innerHTML='';if(!routinesCache.length){box.textContent='Ainda não há missões criadas.';return;}const dayNames=['','Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];for(const r of routinesCache){const row=document.createElement('div');row.className='routine-admin-item';const title=document.createElement('strong');title.textContent=r.title;const detail=document.createElement('span');const days=(r.weekdays||[1,2,3,4,5]).map(d=>dayNames[Number(d)]).filter(Boolean).join(', ');detail.textContent=(r.scheduled_time?' · '+String(r.scheduled_time).slice(0,5):' · sem horário')+' · '+days+(r.description?' · '+r.description:'');const del=document.createElement('button');del.type='button';del.className='text-button';del.textContent='Desativar';del.addEventListener('click',async()=>{const {error}=await supabase.from('routines').update({is_active:false}).eq('id',r.id).eq('family_id',familyId);if(error){msg('routine-message',friendly(error));return;}await loadRoutines();});row.append(title,detail,del);box.append(row);}}
async function loadRoutines(){const {data,error}=await supabase.from('routines').select('id,title,description,scheduled_time,weekdays,is_active').eq('family_id',familyId).eq('child_id',childId).eq('is_active',true).order('scheduled_time');if(error)throw error;routinesCache=data||[];renderParentRoutines();}
async function loadFamily(user){
  const {data:members,error}=await supabase.from('family_members').select('family_id,role').eq('user_id',user.id).limit(1);
  if(error) throw error;
  if(!members?.length){show('setup-view');return;}
  familyId=members[0].family_id;
  const {data:children,error:childError}=await supabase.from('children').select('id,display_name').eq('family_id',familyId).order('created_at').limit(1);
  if(childError) throw childError;
  if(!children?.length){show('setup-view');return;}
  childId=children[0].id;$('child-heading').textContent=children[0].display_name;
  await loadRoutines();
  await loadSettings(user.id);
  show('dashboard-view');
}
async function loadSettings(userId){
  const {data,error}=await supabase.from('parent_settings').select('*').eq('user_id',userId).eq('family_id',familyId).maybeSingle();
  if(error) throw error;
  settingsId=data?.id||null;
  $('voice-setting').checked=data?.voice_interaction_enabled??true;
  $('reminder-setting').checked=data?.reminders_enabled??true;
  $('transcript-setting').checked=data?.save_transcripts??false;
}
$('auth-form').addEventListener('submit',async e=>{
  e.preventDefault();
  const button=$('login-btn');
  const email=$('email').value.trim();
  const password=$('password').value;
  if(!email||!password){msg('auth-message','Informe seu e-mail e sua senha.');return;}
  button.disabled=true;
  button.textContent='Entrando…';
  msg('auth-message','Verificando seu acesso…');
  try{
    const {data,error}=await supabase.auth.signInWithPassword({email,password});
    if(error) throw error;
    if(!data?.user) throw new Error('O acesso não retornou um usuário. Tente novamente.');
    msg('auth-message','Acesso confirmado. Carregando seu painel…');
    await loadFamily(data.user);
    if(!$('dashboard-view').classList.contains('hidden')){
      msg('auth-message','');
    }else if(!$('setup-view').classList.contains('hidden')){
      msg('setup-message','Sua conta entrou corretamente. Vamos concluir o espaço da família.');
    }
  }catch(error){
    console.error('[LUMI] Falha no login do responsável:',error);
    msg('auth-message',friendly(error));
    show('auth-view');
  }finally{
    button.disabled=false;
    button.textContent='Entrar';
  }
});
$('signup-btn').addEventListener('click',async()=>{
  msg('auth-message','Criando sua conta…');
  const {data,error}=await supabase.auth.signUp({email:$('email').value.trim(),password:$('password').value});
  if(error){msg('auth-message',friendly(error));return;}
  msg('auth-message',data.session?'Conta criada! Preparando seu espaço…':'Conta criada. Confira seu e-mail para confirmar o cadastro e depois entre.');
});
$('family-form').addEventListener('submit',async e=>{
  e.preventDefault();msg('setup-message','Criando o espaço da família…');
  const {data:family,error}=await supabase.rpc('create_family',{p_name:$('family-name').value.trim()});
  if(error){msg('setup-message',friendly(error));return;}
  familyId=family;
  const child={family_id:familyId,display_name:$('child-name').value.trim()};
  if($('birth-date').value) child.birth_date=$('birth-date').value;
  const {data:created,error:childError}=await supabase.from('children').insert(child).select('id,display_name').single();
  if(childError){msg('setup-message',friendly(childError));return;}
  childId=created.id;$('child-heading').textContent=created.display_name;
  const {data:{user}}=await supabase.auth.getUser();
  const {error:settingsError}=await supabase.from('parent_settings').insert({family_id:familyId,user_id:user.id});
  if(settingsError){msg('setup-message','Perfil criado; configurações iniciais poderão ser salvas depois.');}
  await loadFamily(user);
});
$('logout-btn').addEventListener('click',async()=>{await supabase.auth.signOut();familyId=null;childId=null;show('auth-view');});
document.querySelectorAll('.tab').forEach(btn=>btn.addEventListener('click',()=>{
  document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b===btn));
  document.querySelectorAll('.tab-panel').forEach(p=>p.classList.add('hidden'));
  $(btn.dataset.tab+'-panel').classList.remove('hidden');
}));
$('save-settings').addEventListener('click',async()=>{
  msg('settings-message','Salvando…');
  const {data:{user}}=await supabase.auth.getUser();
  const payload={family_id:familyId,user_id:user.id,voice_interaction_enabled:$('voice-setting').checked,reminders_enabled:$('reminder-setting').checked,save_transcripts:$('transcript-setting').checked,updated_at:new Date().toISOString()};
  const query=settingsId?supabase.from('parent_settings').update(payload).eq('id',settingsId):supabase.from('parent_settings').insert(payload);
  const {data,error}=await query.select('id').single();
  if(error){msg('settings-message',friendly(error));return;}
  settingsId=data.id;msg('settings-message','Configurações salvas.');
});
supabase.auth.onAuthStateChange((event)=>{
  if(event==='SIGNED_OUT'){familyId=null;childId=null;settingsId=null;show('auth-view');}
});
const {data:{session},error:sessionError}=await supabase.auth.getSession();
if(sessionError) msg('auth-message',friendly(sessionError));
if(session?.user){try{await loadFamily(session.user);}catch(e){show('auth-view');msg('auth-message',friendly(e));}}
else show('auth-view');
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{});

$('generate-pairing').addEventListener('click',async()=>{
  const button=$('generate-pairing');button.disabled=true;button.textContent='Gerando…';
  msg('pairing-message','Preparando acesso seguro…');
  try{
    const {data:{session}}=await supabase.auth.getSession();
    if(!session) throw new Error('Sua sessão expirou. Entre novamente.');
    const {data,error}=await supabase.functions.invoke('lumi-kids-api',{body:{action:'create_pairing',family_id:familyId,child_id:childId}});
    if(error) throw error;
    $('pairing-code').textContent=data.code;
    sessionStorage.setItem('lumi_last_pairing',JSON.stringify({code:data.code,expires_at:data.expires_at,qr_payload:data.qr_payload}));
    $('pairing-expiry').textContent='Expira em '+new Date(data.expires_at).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
    $('pairing-result').classList.remove('hidden');
    await QRCode.toCanvas($('pairing-qr-canvas'),data.qr_payload,{width:190,margin:2,color:{dark:'#263653',light:'#ffffff'}});
    msg('pairing-message','Acesso gerado. Use o QR Code ou digite o código no LUMI Kids.');
  }catch(error){msg('pairing-message',error?.message||'Não foi possível gerar o acesso.');}
  finally{button.disabled=false;button.textContent='Gerar novo acesso';}
});

$('routine-form')?.addEventListener('submit',async e=>{e.preventDefault();msg('routine-message','Criando missão…');const title=$('routine-title').value.trim();if(!title)return;const weekdays=[...document.querySelectorAll('input[name="routine-weekday"]:checked')].map(x=>Number(x.value));if(!weekdays.length){msg('routine-message','Escolha pelo menos um dia da semana.');return;}const payload={family_id:familyId,child_id:childId,title,description:$('routine-description').value.trim()||null,scheduled_time:$('routine-time').value||null,weekdays};const {error}=await supabase.from('routines').insert(payload);if(error){msg('routine-message',friendly(error));return;}e.target.reset();document.querySelectorAll('input[name="routine-weekday"]').forEach(x=>x.checked=['1','2','3','4','5'].includes(x.value));await loadRoutines();msg('routine-message','Rotina semanal criada! O Lumi vai lembrar nos dias e horário escolhidos, com o app infantil aberto.');});
$('copy-pairing-code')?.addEventListener('click',async()=>{const code=$('pairing-code').textContent.trim();if(!/^\d{6}$/.test(code))return;try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(code);}else{const field=document.createElement('textarea');field.value=code;field.setAttribute('readonly','');field.style.position='fixed';field.style.opacity='0';document.body.append(field);field.select();const copied=document.execCommand('copy');field.remove();if(!copied)throw new Error('copy_failed');}$('copy-pairing-code').textContent='✓ Copiado';setTimeout(()=>$('copy-pairing-code').textContent='📋 Copiar',1800);}catch(_){msg('pairing-message','Não foi possível copiar neste navegador. Toque e segure o código para copiá-lo manualmente.');}});

(function restorePairingCode(){try{const saved=JSON.parse(sessionStorage.getItem('lumi_last_pairing')||'null');if(!saved||new Date(saved.expires_at).getTime()<=Date.now())return;$('pairing-code').textContent=saved.code;$('pairing-expiry').textContent='Expira em '+new Date(saved.expires_at).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});$('pairing-result').classList.remove('hidden');if(saved.qr_payload)QRCode.toCanvas($('pairing-qr-canvas'),saved.qr_payload,{width:190,margin:2,color:{dark:'#263653',light:'#ffffff'}}).catch(()=>{});msg('pairing-message','Último código ainda válido. Use-o somente se ainda não foi utilizado.');}catch(_){} })();

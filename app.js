(function(){
'use strict';
var SB_URL='https://fgtewfszndrcthsexeck.supabase.co';
var SB_KEY='sb_publishable_QO65QQhAiQ8ECankbCHspA_NgAJSJ8L';
var sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
var $=function(i){return document.getElementById(i)};
var papel=null;

function say(el,t,ok){el.textContent=t;el.className='msg '+(ok?'ok':'err');}
function clearMsg(){$('msg').className='msg';$('msg').textContent='';}
function traduz(m){
  m=(m||'').toLowerCase();
  if(m.indexOf('invalid login')>-1)return 'E-mail ou senha incorretos. Se for o primeiro acesso, use "Primeiro acesso: criar senha".';
  if(m.indexOf('email not confirmed')>-1)return 'Falta confirmar o e-mail. Abra a mensagem que enviamos e clique no link.';
  if(m.indexOf('rate limit')>-1||m.indexOf('too many')>-1)return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
  if(m.indexOf('password')>-1&&m.indexOf('6')>-1)return 'A senha precisa ter pelo menos 8 caracteres.';
  return 'Não foi possível concluir. Tente novamente.';
}
function mostraLogin(){$('login').style.display='flex';$('app').style.display='none';$('frame').srcdoc='';}

async function abre(){
  var u=(await sb.auth.getUser()).data.user;
  if(!u){mostraLogin();return;}
  var r=await sb.from('painel_acesso').select('papel').maybeSingle();
  if(!r.data){
    await sb.auth.signOut();
    mostraLogin();
    say($('msg'),'Este e-mail não tem autorização para ver o painel. Fale com a presidência da FIKARJ.',false);
    return;
  }
  papel=r.data.papel;
  $('login').style.display='none';$('app').style.display='flex';
  $('who').textContent=u.email+' · '+(papel==='admin'?'administrador':'leitor');
  $('upd').style.display=papel==='admin'?'':'none';
  var a=await sb.from('painel_arquivo').select('html').eq('id',1).maybeSingle();
  if(a.data&&a.data.html){$('admin').style.display='none';$('frame').style.display='block';$('frame').srcdoc=a.data.html;}
  else if(papel==='admin'){mostraEnvio();}
  else{$('frame').style.display='none';$('admin').style.display='block';$('admin').innerHTML='<b>O painel ainda não foi publicado.</b>';}
}
function mostraEnvio(){$('frame').style.display='none';$('admin').style.display='block';}

$('f').addEventListener('submit',async function(e){
  e.preventDefault();clearMsg();$('go').disabled=true;
  var r=await sb.auth.signInWithPassword({email:$('em').value.trim().toLowerCase(),password:$('pw').value});
  $('go').disabled=false;
  if(r.error){say($('msg'),traduz(r.error.message),false);return;}
  $('pw').value='';await abre();
});
$('mk').addEventListener('click',async function(){
  clearMsg();var em=$('em').value.trim().toLowerCase(),pw=$('pw').value;
  if(!em||pw.length<8){say($('msg'),'Digite seu e-mail e escolha uma senha de pelo menos 8 caracteres.',false);return;}
  var r=await sb.auth.signUp({email:em,password:pw,options:{emailRedirectTo:location.origin+location.pathname}});
  if(r.error){say($('msg'),traduz(r.error.message),false);return;}
  $('pw').value='';
  say($('msg'),'Enviamos uma mensagem de confirmação para o seu e-mail. Clique no link e depois volte aqui para entrar.',true);
});
$('fg').addEventListener('click',async function(){
  clearMsg();var em=$('em').value.trim().toLowerCase();
  if(!em){say($('msg'),'Digite seu e-mail primeiro.',false);return;}
  await sb.auth.resetPasswordForEmail(em,{redirectTo:location.origin+location.pathname});
  say($('msg'),'Se o e-mail estiver autorizado, enviamos o link para criar uma nova senha.',true);
});
$('out').addEventListener('click',async function(){await sb.auth.signOut();papel=null;mostraLogin();});
$('upd').addEventListener('click',function(){mostraEnvio();});
$('cancel').addEventListener('click',function(){$('admin').style.display='none';$('frame').style.display='block';});
$('send').addEventListener('click',async function(){
  var f=$('file').files[0],am=$('amsg');
  if(!f){say(am,'Escolha o arquivo do painel.',false);return;}
  var t=await f.text();
  if(t.length<100000||t.indexOf('<html')<0){say(am,'Esse arquivo não parece ser o painel FIKARJ.',false);return;}
  var u=(await sb.auth.getUser()).data.user;
  var r=await sb.from('painel_arquivo').upsert({id:1,versao:new Date().toISOString(),html:t,atualizado_em:new Date().toISOString(),atualizado_por:u.email});
  if(r.error){say(am,'Falha ao enviar. Tente novamente.',false);return;}
  say(am,'Painel atualizado.',true);setTimeout(abre,800);
});
// Link de recuperação de senha: pede a nova senha
sb.auth.onAuthStateChange(async function(ev){
  if(ev==='PASSWORD_RECOVERY'){
    var n=prompt('Digite a nova senha (mínimo 8 caracteres):');
    if(n&&n.length>=8){var r=await sb.auth.updateUser({password:n});alert(r.error?'Não foi possível trocar a senha.':'Senha alterada.');}
  }
});
if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){});});}
abre();
})();

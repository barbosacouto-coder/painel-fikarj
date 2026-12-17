// Botão "Imprimir / PDF" na janela do histórico do atleta.
// Fica no próprio app (não no arquivo do painel), então continua funcionando
// quando uma nova versão do painel é enviada.
(function(){
'use strict';
var frame=document.getElementById('frame');
if(!frame)return;
var MARCA='Histórico em todos os eventos';
var COLS_FORA=['cadastro',''];   // colunas que não vão para o papel
var tituloOriginal=document.title;
var observador=null;
var nosso=false;   // true só quando a impressão foi pedida pelo botão

var ICONE='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2px;margin-right:5px"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>';

function txt(el){return el?(el.textContent||'').replace(/\s+/g,' ').trim():'';}
function el(tag,cls,texto){var e=document.createElement(tag);if(cls)e.className=cls;if(texto!=null)e.textContent=texto;return e;}

// A janela do histórico do atleta é a única que tem esta frase de subtítulo.
function ehHistorico(dlg){
  var n=dlg.querySelector('.dlg-h .note');
  return !!(n&&txt(n).indexOf(MARCA)>-1);
}

function poeBotao(doc){
  var dlg=doc.getElementById('dlg');
  if(!dlg||!ehHistorico(dlg))return;
  if(dlg.querySelector('[data-fk-print]'))return;
  var fechar=dlg.querySelector('.dlg-h [data-act="closedlg"]');
  var lugar=fechar?fechar.parentNode:dlg.querySelector('.dlg-h .row');
  if(!lugar)return;
  var b=doc.createElement('button');
  b.type='button';
  b.className='btn sm';
  b.setAttribute('data-fk-print','1');
  b.title='Imprimir ou salvar em PDF o histórico deste atleta';
  b.innerHTML=ICONE+'Imprimir / PDF';
  b.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();imprime(doc);});
  lugar.insertBefore(b,fechar||null);
}

function liga(){
  if(observador){observador.disconnect();observador=null;}
  var doc;
  try{doc=frame.contentDocument;}catch(e){return;}
  if(!doc||!doc.body)return;
  observador=new MutationObserver(function(){poeBotao(doc);});
  observador.observe(doc.body,{childList:true,subtree:true});
  poeBotao(doc);
}

// Lê a tabela de resultados da janela (todas as linhas, na ordem que está na tela).
function lerTabela(dlg){
  var todos=dlg.querySelector('#tb-athres [data-act="all"]');
  if(todos)todos.click();
  var t=dlg.querySelector('#tb-athres table')||dlg.querySelector('.dlg-b table');
  if(!t)return null;
  var ths=[].slice.call(t.querySelectorAll('thead th'));
  var nomes=ths.map(function(th){return txt(th).replace(/[▲▼]/g,'').trim();});
  var usar=[];
  nomes.forEach(function(n,i){if(COLS_FORA.indexOf(n.toLowerCase())<0)usar.push(i);});
  var linhas=[].slice.call(t.querySelectorAll('tbody tr')).map(function(tr){
    var tds=tr.children;
    return usar.map(function(i){return tds[i]||null;});
  }).filter(function(l){return l.some(function(c){return c&&!c.classList.contains('empty');});});
  return {cab:usar.map(function(i){return nomes[i];}),linhas:linhas};
}

// Copia uma célula como texto simples, mantendo a cor da associação e a medalha.
function celula(td,nomeCol){
  var c=el('td');
  if(!td)return c;
  var n=nomeCol.toLowerCase();
  if(td.classList.contains('num'))c.className='num';
  var time=td.querySelector('.team');
  if(time&&(n.indexOf('equipe')>-1||n.indexOf('origem')>-1||n.indexOf('associa')>-1)){
    var i=time.querySelector('i');
    if(i&&i.style.background){var q=el('span','cor');q.style.background=i.style.background;c.appendChild(q);}
    c.appendChild(document.createTextNode(txt(time)));
    return c;
  }
  if(n.indexOf('coloca')>-1){
    var v=txt(td),m=el('span','med',v),p=parseInt(v,10);
    if(p===1)m.className+=' ouro';else if(p===2)m.className+=' prata';else if(p===3)m.className+=' bronze';
    c.appendChild(m);
    return c;
  }
  c.textContent=txt(td);
  return c;
}

function montar(doc){
  var dlg=doc.getElementById('dlg');
  var nome=txt(dlg.querySelector('.dlg-h h2'));
  var out=document.getElementById('printOut');
  if(!out){out=el('div');out.id='printOut';out.setAttribute('aria-hidden','true');document.body.appendChild(out);}
  out.textContent='';

  var topo=el('div','topo');
  var logo=el('img');logo.src='icon-192.png';logo.alt='';topo.appendChild(logo);
  var tt=el('div');
  tt.appendChild(el('div','org','FIKARJ · Federação Interestilos de Karatê do Rio de Janeiro'));
  tt.appendChild(el('div','doc','Histórico de resultados do atleta'));
  topo.appendChild(tt);
  out.appendChild(topo);
  out.appendChild(el('h1',null,nome));

  var kpis=[].slice.call(dlg.querySelectorAll('.dlg-b .kpi'));
  if(kpis.length){
    var k=el('div','kpis');
    kpis.forEach(function(x){var b=el('div','kpi');b.appendChild(el('b',null,txt(x.querySelector('b'))));b.appendChild(el('span',null,txt(x.querySelector('span'))));k.appendChild(b);});
    out.appendChild(k);
  }
  var dts=[].slice.call(dlg.querySelectorAll('.dlg-b dl.kv dt'));
  if(dts.length){
    var dl=el('dl','kv');
    dts.forEach(function(dt){
      var dd=dt.nextElementSibling;
      dl.appendChild(el('dt',null,txt(dt)));
      var d=el('dd');
      var time=dd&&dd.querySelector('.team i');
      if(time&&time.style.background){var q=el('span','cor');q.style.background=time.style.background;d.appendChild(q);}
      d.appendChild(document.createTextNode(txt(dd)));
      dl.appendChild(d);
    });
    out.appendChild(dl);
  }

  var tab=lerTabela(dlg);
  out.appendChild(el('h2',null,'Resultados'));
  if(tab&&tab.linhas.length){
    var t=el('table'),th=el('thead'),tr=el('tr');
    tab.cab.forEach(function(h,i){var c=el('th',null,h);if(tab.linhas[0][i]&&tab.linhas[0][i].classList.contains('num'))c.className='num';tr.appendChild(c);});
    th.appendChild(tr);t.appendChild(th);
    var tb=el('tbody');
    tab.linhas.forEach(function(l){var r=el('tr');l.forEach(function(td,i){r.appendChild(celula(td,tab.cab[i]));});tb.appendChild(r);});
    t.appendChild(tb);
    out.appendChild(t);
    out.appendChild(el('div','qtd',tab.linhas.length+' resultado(s)'));
  }else{
    out.appendChild(el('p',null,'Nenhum resultado registrado para este atleta.'));
  }
  var agora=new Date();
  out.appendChild(el('div','rodape','Emitido em '+agora.toLocaleDateString('pt-BR')+' às '+agora.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+' · Ranking FIKARJ (Painel Integrado)'));
  return nome;
}

function imprime(doc){
  var nome=montar(doc);
  document.body.classList.add('imprimindo');
  document.title='Histórico - '+nome+' - FIKARJ';
  var img=document.querySelector('#printOut img');
  var feito=false;
  var vai=function(){if(feito)return;feito=true;setTimeout(function(){nosso=true;window.print();},50);};
  if(img&&!img.complete){img.onload=img.onerror=vai;setTimeout(vai,1500);}else{vai();}
}

// Se a pessoa imprimir a tela por outro caminho (Ctrl+P), não sai o histórico antigo.
window.addEventListener('beforeprint',function(){
  if(!nosso){document.body.classList.remove('imprimindo');}
  nosso=false;
});
window.addEventListener('afterprint',function(){
  document.body.classList.remove('imprimindo');
  document.title=tituloOriginal;
});
frame.addEventListener('load',liga);
liga();
})();

import {el, escape, fieldError} from './ui.js';
import {readCsv, parseCsv} from './csv.js';
import {summarize} from './logic.js';

el('#app').innerHTML=`<div class="grid work">
<section class="panel"><div class="row between"><h2>回答データ</h2><button id="sample">サンプル</button></div>
<label>ヘッダー付きUTF-8 CSV<input id="file" type="file" accept=".csv,text/csv"><span class="error" aria-live="polite"></span></label>
<p id="file-status" class="status muted"></p>
<div id="settings" hidden><label>集計する設問<select id="question"></select></label>
<h3>回答者の絞り込み</h3><div id="filters"></div><button id="add">条件を追加</button></div></section>
<section id="report" class="panel" aria-live="polite"><h2>回答の集計</h2><p class="muted">CSVを読み込んでください。</p></section>
</div>`;
let data, request=0;
const file=el('#file'), question=el('#question'), filters=el('#filters'), report=el('#report');
function open(csv,name) {
  data=csv;fieldError(file,'');
  el('#file-status').textContent=name+' · '+csv.rows.length+'件';
  el('#settings').hidden=false;
  const options=csv.headers.map((item,index)=>`<option value="${index}">${escape(item)}</option>`).join('');
  question.innerHTML=options;
  filters.replaceChildren();
  update();
}
file.addEventListener('change',async()=>{
  const current=++request;const selected=file.files[0];data=null;fieldError(file,'');
  el('#settings').hidden=true;el('#file-status').textContent=selected?'読み込み中…':'';
  report.innerHTML='<h2>回答の集計</h2><p>CSVを読み込んでください。</p>';
  if(!selected)return;
  try { const csv=await readCsv(selected);if(current===request)open(csv,selected.name); }
  catch(error){if(current===request){fieldError(file,error.message);el('#file-status').textContent='';}}
});
el('#sample').addEventListener('click',()=>{
  ++request;file.value='';
  open(parseCsv('新制度に賛成ですか,所属\n賛成,企画\n反対,企画\n賛成,企画\n,企画\n反対,営業'),'サンプル');
});
el('#add').addEventListener('click',()=>{
  filters.insertAdjacentHTML('beforeend',`<div class="filter"><label>属性<select data-col>${question.innerHTML}</select></label>
  <label>値<select data-val></select></label><button type="button" data-remove>削除</button></div>`);
  options(filters.lastElementChild); el('[data-col]',filters.lastElementChild).focus();update();
});
function options(item){
  const column=Number(el('[data-col]',item).value);
  const all=[...new Set(data.rows.map(row=>row.values[column].trim()))].sort((a,b)=>a.localeCompare(b,'ja'));
  const input=el('[data-val]',item);
  input.innerHTML='<option value="">すべて</option>'+all.map(value=>`<option value="${escape('v:'+value)}">${escape(value||'（空欄）')}</option>`).join('');
}
filters.addEventListener('change',event=>{if(event.target.matches('[data-col]'))options(event.target.closest('.filter'));update();});
filters.addEventListener('click',event=>{if(!event.target.matches('[data-remove]'))return;event.target.closest('.filter').remove();el('#add').focus();update();});
question.addEventListener('change',update);
function update(){
  if(!data)return;
  const selected=[...filters.children].flatMap(item=>{
    const value=el('[data-val]',item).value;
    return value===''?[]:[{column:Number(el('[data-col]',item).value),value:value.slice(2)}];
  });
  const q=Number(question.value), {total,valid,blank,responses}=summarize(data.rows,q,selected);
  report.innerHTML=`<h2>${escape(data.headers[q])}</h2>
  <dl class="metrics"><div><dt>対象</dt><dd>${total} 件</dd></div><div><dt>有効回答</dt><dd>${valid} 件</dd></div><div><dt>無回答</dt><dd>${blank} 件</dd></div></dl>`+
    (valid?`<div class="bars" aria-hidden="true">${responses.map(({label,percent})=>`<div><strong>${escape(label)}</strong><span>${percent.toFixed(1)}%</span>
      <div class="track"><div style="width:${percent}%"></div></div></div>`).join('')}</div>
    <div class="scroll"><table><thead><tr><th>回答</th><th>件数</th><th>割合</th></tr></thead><tbody>
    ${responses.map(({label,count,percent})=>`<tr><td>${escape(label)}</td><td>${count}</td><td>${percent.toFixed(1)}%</td></tr>`).join('')}
    </tbody></table></div>`:'<p class="result">有効回答は0件です。</p>');
}

export function parseCsv(source) {
  const text = source.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
  if (!text.length) throw new Error('CSVが空です。');
  const rows = [];
  let value='', fields=[], line=1, start=1, state='start';
  const fail = message => {throw new Error(start + '行目のレコード: ' + message);};
  const field = () => {fields.push(value); value=''; state='start';};
  const record = () => {field(); rows.push({line:start,values:fields}); fields=[];};
  for (const char of text){
    if (state==='quoted'){
      if (char==='"') state='closed';
      else {value+=char; if(char==='\n')line++;}
    }else if (char==='"'){
      if (state==='closed'){value+='"';state='quoted';}
      else if(state==='start') state='quoted';
      else fail('引用符の位置が正しくありません。');
    }else if (char===',') field();
    else if (char==='\n'){
      record(); line++; start=line;
    }else {
      if (state==='closed') fail('閉じた引用符の後に区切り文字がありません。');
      value+=char; state='plain';
    }
  }
  if(state==='quoted')fail('引用符が閉じていません。');
  if (state!=='start'||fields.length||!text.endsWith('\n')) record();
  const headers=rows.shift().values.map(header=>header.trim());
  if (headers.some(header=>!header)||new Set(headers).size!==headers.length)
    throw new Error('1行目: 空欄または重複する列名があります。');
  for (const row of rows) {
    if(row.values.length!==headers.length)
      throw new Error(row.line+'行目: 列数が '+row.values.length+' 列です。ヘッダーは '+headers.length+' 列です。');
  }
  return {headers,rows};
}

export async function readCsv(file) {
  const data=await file.arrayBuffer();
  let text;
  try{text = new TextDecoder('utf-8',{fatal:true}).decode(data);}
  catch{throw new Error('UTF-8で保存したCSVを選んでください。');}
  return parseCsv(text);
}

export function summarize(rows, question, filters) {
  const applicable=rows.filter(row=>filters.every(({column,value})=>row.values[column].trim()===value));
  const counts=new Map();
  let blank=0;
  for(const row of applicable) {
    const key=row.values[question].trim();
    if(!key)blank++;
    else counts.set(key,(counts.get(key)||0)+1);
  }
  const valid=applicable.length-blank;
  const responses=[...counts].map(([label,count])=>({label,count,percent:100*count/valid}))
    .sort((a,b)=>b.count-a.count||a.label.localeCompare(b.label,'ja'));
  return {total:applicable.length,valid,blank,responses};
}

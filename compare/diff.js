// Return paired runs. Empty arrays denote missing lines, [''] a real blank line.
export function runs(a,b,budget={left:2000000}){
  const out=[];
  function add(same,x,y){
    if(x.length||y.length)out.push({same,x,y});
  }
  let i=0,m=a.length,n=b.length;
  while(i<m&&i<n&&a[i]===b[i])i++;
  add(true,a.slice(0,i),b.slice(0,i));
  while(i<m&&i<n&&a[m-1]===b[n-1]){m--;n--}
  const cells=(m-i)*(n-i);
  let x=i,y=i;
  function match(u,v){
    add(false,a.slice(x,u),b.slice(y,v));
    const last=out.at(-1);
    if(last?.same){last.x.push(a[u]);last.y.push(b[v])}
    else add(true,[a[u]],[b[v]]);
    x=u+1;y=v+1;
  }
  if(cells&&cells<=budget.left){
    budget.left-=cells;
    const stride=n-i+1;
    const table=new Uint32Array((m-i+1)*stride);
    const at=(j,k)=>(j-i)*stride+k-i;
    for(let j=m-1;j>=i;j--)for(let k=n-1;k>=i;k--){
      const p=at(j,k);
      table[p]=a[j]===b[k]?1+table[p+stride+1]:Math.max(table[p+1],table[p+stride]);
    }
    for(let j=i,k=i;j<m&&k<n;){
      if(a[j]===b[k])match(j++,k++);
      else if(table[at(j+1,k)]>=table[at(j,k+1)])j++;
      else k++;
    }
  }else if(cells){
    // Bound work on large documents using ordered matching positions.
    const positions=new Map();
    for(let k=n-1;k>=i;k--){
      if(!positions.has(b[k]))positions.set(b[k],[]);
      positions.get(b[k]).push(k);
    }
    for(let j=i;j<m;j++){
      const ks=positions.get(a[j]);
      while(ks?.length&&ks.at(-1)<y)ks.pop();
      if(ks?.length)match(j,ks.pop());
    }
  }
  add(false,a.slice(x,m),b.slice(y,n));
  add(true,a.slice(m),b.slice(n));
  return out;
}

export function compare(left,right){
  const lines=s=>s===''?[]:s.split('\n');
  return runs(lines(left),lines(right)).flatMap(({same,x,y})=>
    Array.from({length:Math.max(x.length,y.length)},(_,i)=>({same,left:x[i],right:y[i],use:'right'})));
}

export function merge(rows){
  return rows.map(row=>row[row.use]).filter(s=>s!==undefined).join('\n');
}

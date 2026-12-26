// Use elapsed minutes throughout. Repeated local hours are distinct instants.
const formatters=new Map();
export function wall(minute,zone){
  if(!formatters.has(zone)){
    formatters.set(zone,new Intl.DateTimeFormat('en-GB',{
      timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',
      hourCycle:'h23',hour:'2-digit',minute:'2-digit'
    }));
  }
  const f=formatters.get(zone);
  const parts={};
  for(const {type,value} of f.formatToParts(minute*60000))parts[type]=value;
  const {year,month,day,hour,minute:mm}=parts;
  const offset=Date.UTC(+year,+month-1,+day,+hour,+mm)/60000-minute;
  return {date:year+'-'+month+'-'+day, time:hour+':'+mm, offset,
    hour:+hour, minute:+mm};
}
export function utc(offset){
  const n=Math.abs(offset);
  return 'UTC'+(offset<0?'-':'+')+String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
}
export function within(hour,{start,end}){
  return start<end ? hour>=start&&hour<end : hour>=start||hour<end;
}
export function schedule(date,cities,duration){
  const origin=Date.parse(date+'T00:00Z')/60000;
  const slots=[];
  const caches=cities.map(()=>new Map());
  function read(i,t){
    if(!caches[i].has(t))caches[i].set(t,wall(t,cities[i].zone));
    return caches[i].get(t);
  }
  // The UTC range includes all present civil offsets, including quarter-hour zones.
  for(let t=origin-14*60;t<origin+36*60;t+=15){
    const ref=read(0,t);
    if(ref.date!==date||ref.minute%30)continue;
    let conflicts=0, outside=0, cost=0;
    const rows=cities.map((city,i)=>{
      let missed=0;
      for(let j=0;j<duration;j+=15){
        const local=read(i,t+j);
        if(!within(local.hour,city)){
          missed+=15;
          const a=local.hour*60+local.minute;
          cost+=Math.min((city.start*60-a+1440)%1440,(a-city.end*60+1440)%1440+15);
        }
      }
      if(missed)conflicts++;
      outside+=missed;
      return {from:read(i,t),to:read(i,t+duration),missed};
    });
    slots.push({t,rows,conflicts,outside,cost});
  }
  return slots;
}

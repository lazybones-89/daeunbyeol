import { escape } from './ui.js';

// The geometry is always computed in hundredths of a turn or of the band.
// All text is placed outside the plots so even a very small part is readable.
const ink='#1E2238', blue='#4856B8', cream='#FFF6DC', lilac='#EEF0FF';
const edge='#313755', muted='#626B89';
let nextId=0;
const round=n=>String(Number(n.toFixed(9)));
const label=(x,y,value,size,color=ink,anchor='middle')=>
  `<text x="${x}" y="${y}" dy=".34em" font-weight="700" font-size="${size}" text-anchor="${anchor}" fill="${color}" letter-spacing="normal">${escape(value)}</text>`;
const line=(a,b,c,d,color=edge,w=1.5,attrs='')=>
  `<line ${attrs} x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${color}" stroke-width="${w}"/>`;
const box=(x,y,w,h,fill,rx=6,attrs='')=>
  `<rect ${attrs} x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;

const paints=[
  [blue, '<path d="M-1 1L1 -1M-1 9L9 -1M7 9L9 7" stroke="#C8CEFF" stroke-width="1.5"/>'],
  ['#FFE49D','<circle cx="4" cy="4" r="1.5" fill="#98591E"/>'],
  ['#AFE5DF','<path d="M0 4H8" stroke="#25796D" stroke-width="1.6"/>']
];
function patterns(id,n) {
  return '<defs>'+paints.slice(0,n).map(([bg,stripe],i)=>
    `<pattern id="${id}-p${i}" patternUnits="userSpaceOnUse" width="8" height="8">${box(0,0,8,8,bg,0)}${stripe}</pattern>`
  ).join('')+'</defs>';
}
const fill=(id,i)=>`url(#${id}-p${i})`;
const chip=(id,i,x,y)=>box(x,y-9,19,18,fill(id,i),3,`stroke="${edge}" stroke-width="1.2"`);

function polar(x,y,r,p) {
  const theta=2*Math.PI*p/100;
  return [round(x+r*Math.sin(theta)),round(y-r*Math.cos(theta))];
}

function disk(id,pct,x,y,r) {
  let start=0;
  const slices=pct.map((n,i)=>{
    const end=start+n;
    const d=['M',x,y,'L',...polar(x,y,r,start),'A',r,r,0,n>50?1:0,1,...polar(x,y,r,end),'Z'];
    start=end;
    return `<path data-slice="${i}" d="${d.join(' ')}" fill="${fill(id,i)}" stroke="${edge}" stroke-width="1.4"/>`;
  });
  // Draw the outside scale independently of the sectors. The 100th mark
  // returns to the beginning, so only marks 0 through 99 are drawn.
  let ticks='';
  for (let i=0;i<100;i++) {
    const length=i%10===0?9:i%5===0?6.5:4;
    ticks+=line(...polar(x,y,r+1.5,i),...polar(x,y,r+length,i),
      i%5===0?ink:muted,i%5===0?1.7:1,'data-tick="'+i+'"');
  }
  return slices.join('')+ticks;
}

function band(id,pct,x,y,w,h,up) {
  let start=0;
  const bar=pct.map((n,i)=>{
    const left=x+start*w/100;
    start+=n;
    return box(round(left),y,round(n*w/100),h,fill(id,i),0,
      `data-band="${i}" stroke="${edge}" stroke-width="1.4"`);
  });
  let ticks='';
  for (let i=0;i<=100;i++) {
    const at=round(x+i*w/100), base=up?y:y+h;
    const length=i%10===0?11:i%5===0?7:4;
    ticks+=line(at,base,at,base+(up?-length:length),i%5===0?ink:muted,
      i%5===0?1.4:.8,'data-tick="'+i+'"');
  }
  return bar.join('')+ticks;
}

const plot=(i,body)=>'<g data-plot="'+i+'">'+body+'</g>';
const percent=(m,i,solved)=>!solved && i===m.hide?'?':m.pct[i]+'%';

function pieOrBand(m,font,id,solved) {
  const pie=m.kind==='pie';
  const title=pie?'원그래프':'띠그래프';
  let body=patterns(id,m.labels.length);
  if (pie) {
    body+=plot(0,disk(id,m.pct,77,99,51))+label(77,15,'0',font,blue);
    body+=m.labels.map((s,i)=>{
      const y=34+48*i;
      return chip(id,i,156,y)+label(190,y,s+'  '+percent(m,i,solved),font,ink,'start');
    }).join('');
  } else {
    body+=plot(0,band(id,m.pct,28,53,250,30,true));
    for (const n of [0,20,40,60,80,100])
      body+=label(28+2.5*n,18,n===100?'100%':n,font,n%100===0?blue:ink);
    body+=m.labels.map((s,i)=>{
      const x=52+104*i;
      return chip(id,i,x-34,109)+label(x+17,109,s,font)+label(x,145,percent(m,i,solved),font,blue);
    }).join('');
  }
  return {title,body,height:165};
}

// The same patterns and the same scale are used for both groups. The first
// category is the one under comparison. The question gives each group total.
function comparing(m,font,id) {
  const pie=m.kind==='pies';
  let body=patterns(id,m.labels.length);
  if (!pie) {
    for (const n of [0,50,100]) body+=label(21+1.66*n,18,n===100?'100%':n,font,blue);
    body+=label(257,18,m.labels[0],font,blue);
  }
  m.series.forEach(({pct},i)=>{
    if (pie) {
      const x=78+i*156;
      body+=label(x,16,m.groups[i]+' '+m.labels[0]+' '+pct[0]+'%',font,blue);
      body+=plot(i,disk(id,pct,x,89,40));
    } else {
      const y=53+44*i;
      body+=plot(i,band(id,pct,21,y,166,23,!i));
      body+=label(257,y+11,m.groups[i]+' '+pct[0]+'%',font);
    }
  });
  const y=pie?164:156;
  body+=m.labels.map((name,i)=>chip(id,i,17+104*i,y)+label(69+104*i,y,name,font)).join('');
  return {title:pie?'두 원그래프':'두 띠그래프',body,height:pie?180:174};
}

function star(x,y,big) {
  const r=big?11:6.6;
  const points=Array.from({length:10},(_,i)=>polar(x,y,r*(i%2 ? .56 : 1),10*i).join(',')).join(' ');
  return `<polygon points="${points}" stroke="${big?'#905017':blue}" stroke-width="1.8" stroke-linejoin="round" fill="${big?'#FFD361':lilac}"/>`;
}

function picture(m,font,solved) {
  let body=box(6,2,300,43,lilac,12,'data-backdrop=""')+
    star(28,23,true)+label(56,23,'큰 별 '+m.big+m.unit,font,ink,'start')+
    star(179,23,false)+label(199,23,'작은 별 '+m.small+m.unit,font,ink,'start');
  m.counts.forEach((n,i)=>{
    const y=73+i*49, big=Math.floor(n/m.big), small=n%m.big/m.small;
    body+='<g data-row="'+i+'">'+label(30,y,m.labels[i],font);
    let x=62;
    for (let j=0;j<big+small;j++) {
      const width=j<big?25:17;
      body+='<g data-icon="'+(j<big?'big':'small')+'">'+star(x+width/2,y,j<big)+'</g>';
      x+=width;
    }
    if (solved) body+=label(275,y,n+m.unit,font,blue);
    body+='</g>';
  });
  return {title:'그림그래프',body,height:146};
}

function table(m,font,solved) {
  const showPct=solved && m.counts.every(n=>Number.isInteger(n*100/m.total));
  const height=showPct?148:102;
  const titles=[...m.labels,'합계'], values=[...m.counts,m.total];
  let body='';
  titles.forEach((name,i)=>{
    const x=39+78*i;
    body+=box(x-37,3,74,44,i===3?cream:lilac,9,'data-backdrop=""')+
      label(x,25,name,font,i===3?ink:blue)+label(x,72,values[i]+m.unit,font);
    if (showPct) body+=label(x,122,values[i]*100/m.total+'%',font,blue);
  });
  if (showPct) body+=line(8,97,304,97,'#B7C0DD',1.2);
  return {title:'항목별 수와 합계',body,height};
}

function cartesian(m,font,id) {
  const bars=m.kind==='bar';
  let body=patterns(id,3)+line(21,33,21,116)+line(21,116,303,116);
  const points=m.counts.map((n,i)=>[74+91*i,116-7*n]);
  if (!bars) body+=`<polyline points="${points.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${blue}" stroke-width="3" stroke-linejoin="round"/>`;
  points.forEach(([x,y],i)=>{
    body+=label(x,y-34,m.counts[i]+m.unit,font)+label(x,144,m.labels[i],font);
    body+=bars?box(x-22,y,44,116-y,fill(id,i),1,`stroke="${edge}" stroke-width="1.4"`):
      `<circle cx="${x}" cy="${y}" r="5" fill="white" stroke="${blue}" stroke-width="3"/>`;
  });
  return {title:bars?'막대그래프':'꺾은선그래프',body,height:164};
}

function checked(item) {
  const m=item.model;
  const pos=n=>Number.isSafeInteger(n) && n>0;
  const labels=(a,n)=>Array.isArray(a) && a.length===n &&
    a.every(s=>typeof s==='string' && s.length>0 && s.length<=2);
  const list=(a,n)=>Array.isArray(a) && a.length===n && a.every(pos);
  const total=a=>a.reduce((t,n)=>t+n,0);
  const parts=s=>list(s?.pct,3) && total(s.pct)===100 && pos(s.total) &&
    list(s.counts,3) && s.counts.every((n,i)=>n*100===s.total*s.pct[i]);
  if (m && typeof m.unit==='string' && m.unit.length===1 && labels(m.labels,m.kind==='picture'?2:3)) {
    switch (m.kind) {
      case 'picture':
        if (list(m.counts,2) && [10,100].includes(m.big) && m.big===10*m.small &&
            m.counts.every(n=>n%m.small===0 && n<5*m.big && n%m.big<5*m.small)) return m;
        break;
      case 'table':
        if (list(m.counts,3) && total(m.counts)===m.total) return m;
        break;
      case 'bar': case 'line':
        if (list(m.counts,3) && m.counts.every(n=>n<10)) return m;
        break;
      case 'band': case 'pie':
        if (parts(m) && (m.hide===undefined || [0,1,2].includes(m.hide))) return m;
        break;
      case 'bands': case 'pies':
        if (labels(m.groups,2) && Array.isArray(m.series) && m.series.length===2 && m.series.every(parts)) return m;
        break;
    }
  }
  throw new Error('그래프의 항목과 수량을 확인해 주세요.');
}

// Only expose information that can also be read from the visible chart.
export function graphDescription(item,solved=false) {
  const m=checked(item);
  const counts=m.counts?.map((n,i)=>m.labels[i]+' '+n+m.unit);
  if (m.kind==='picture') {
    const rows=m.counts.map((n,i)=>m.labels[i]+' 큰 별 '+Math.floor(n/m.big)+'개, 작은 별 '+
      (n%m.big/m.small)+'개'+(solved?', 합계 '+n+m.unit:''));
    return '큰 별 하나에 '+m.big+m.unit+', 작은 별 하나에 '+m.small+m.unit+'씩이에요. '+rows.join('. ')+'.';
  }
  if (m.kind==='table') {
    const show=solved && m.counts.every(n=>Number.isInteger(n*100/m.total));
    const rows=counts.map((row,i)=>row+(show?' '+(m.counts[i]*100/m.total)+'%':''));
    return rows.join(', ')+', 합계 '+m.total+m.unit+(show?' 100%':'')+'.';
  }
  if (m.kind==='bar' || m.kind==='line') {
    const shape=m.kind==='bar'?'막대 높이로 나타냈어요.':'점을 차례로 선으로 이었어요.';
    return shape+' 왼쪽부터 '+counts.join(', ')+'.';
  }
  const origin=m.kind.startsWith('pie')?'12시의 0부터 시계 방향으로':'왼쪽 0부터 오른쪽으로';
  const describe=row=>{
    let start=0;
    return row.pct.map((n,i)=>{
      const span=m.labels[i]+' '+start+'부터 '+(start+n)+'까지';
      start+=n;
      const value=percent(row,i,solved);
      return span+(value==='?'?', 물음표':', '+value);
    }).join('. ');
  };
  const data=m.series?m.series.map((s,i)=>m.groups[i]+'. '+describe(s)).join('. '):describe(m);
  return origin+' 100칸이에요. '+data+'.';
}

export function graphSVG(item,large=false,solved=false) {
  const m=checked(item), font=large?17:15, id='graph-'+(++nextId);
  const {title,body,height}=m.kind==='picture'?picture(m,font,solved):
    m.kind==='table'?table(m,font,solved):
    m.kind==='bar'||m.kind==='line'?cartesian(m,font,id):
    m.series?comparing(m,font,id):pieOrBand(m,font,id,solved);
  // An example may ask for the graph's name. Its tooltip must not give it away.
  const caption=!solved && item.choices?.includes(title)?'자료 그림':title;
  return `<svg class="graph-svg" xmlns="http://www.w3.org/2000/svg" width="312" height="${height}"
    viewBox="0 0 312 ${height}" role="img" aria-labelledby="${id}-title" aria-describedby="${id}-desc">
    <title id="${id}-title">${caption}</title><desc id="${id}-desc">${escape(graphDescription(item,solved))}</desc>
    ${body}
  </svg>`;
}

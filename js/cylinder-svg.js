import { escape } from './ui.js';

const blue='#4856B8', ink='#1E2238', pale='#DDE4FF', deep='#A3B3F5', warm='#FFF6DC', accent='#934600';
let count=0;
const paint=(fill,color=blue,w=1.8,dash=false)=>' fill="'+fill+'" stroke="'+color+'" stroke-width="'+w+'"'+(dash?' stroke-dasharray="4 4"':'');
const path=(d,...args)=>'<path d="'+d+'"'+paint(...args)+'/>';
const line=(x,y,X,Y,c=blue,w=1.8,dash=false)=>'<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'"'+paint('none',c,w,dash)+'/>';
const rect=(x,y,w,h,fill=pale,c=blue,s=1.8)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"'+paint(fill,c,s)+'/>';
const oval=(x,y,r,b,...args)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+b+'"'+paint(...args)+'/>';
const dot=(x,y,r=4)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+accent+'"/>';
const label=(x,y,value,color=ink)=>'<text x="'+x+'" y="'+(y+5)+'" fill="'+color+'" font-size="15" font-weight="700" text-anchor="middle">'+escape(String(value))+'</text>';
const group=(role,value,body)=>'<g data-'+role+'="'+value+'">'+body+'</g>';
const name={cyl:'원기둥',cone:'원뿔',ball:'구',disk:'원',box:'직사각형',tri:'삼각형',rt:'직각삼각형',half:'반원'};
const parts={upper:'윗면',lower:'아래 면',side:'옆의 굽은 부분',height:'위에서 아래로 수직으로 이은 선',tip:'뾰족한 끝',slant:'뾰족한 끝에서 아래 원의 가장자리까지 이은 선',center:'가운데 점',radius:'가운데 점과 겉면을 이은 선'};
const words={cyl:'나란한 두 원을 옆으로 감싼 모양',cone:'둥근 아래쪽에서 위로 뾰족해지는 모양',ball:'사방이 둥근 공 모양',disk:'동그라미',box:'네 귀가 직각인 네모',tri:'곧은 세 변으로 둘러싸인 모양'};
const given=q=>q.op==='radiusWidth'?'반지름 '+q.d/2+' cm':'지름 '+q.d+' cm';
const plan=q=>q.op==='netGuide'||q.op==='validNet'||(q.op==='height'&&q.back)||q.solid==='net';

// The lower, rear half of each rim is hidden. Solid edges are drawn over it.
function solid(type,x,y,r,h,mark='',cut=''){
  const ball=type==='ball',cone=type==='cone',b=Math.round(r*.28),up=y-h/2,down=y+h/2;
  const left=x-r,right=x+r;
  const rim=(yy,back)=>path('M '+left+' '+yy+' A '+r+' '+b+' 0 0 '+(back?1:0)+' '+right+' '+yy,'none',blue,1.55,back);
  let g='';
  if(ball){
    g=oval(x,y,r,r,pale)+rim(y,true)+rim(y,false);
    if(mark==='center'||mark==='radius'||mark==='equalRadius'||mark==='equal'){
      if(mark!=='center')g+=line(x,y,right,y,accent,3);
      if(mark==='equalRadius'||mark==='equal')g+=line(x,y,x,y-r,accent,3);
      g+=dot(x,y);
    } else if(mark==='diameter')g+=line(left,y,right,y,accent,3)+dot(x,y);
  } else {
    const side='M '+left+' '+down+(cone?' L '+x+' '+up:' V '+up+' H '+right)+' L '+right+' '+down+' A '+r+' '+b+' 0 0 1 '+left+' '+down+' Z';
    g=path(side,mark==='side'||mark==='wall'?warm:pale);
    const lower=['bases','lower','point'].includes(mark),upper=['bases','upper'].includes(mark);
    if(lower)g+=oval(x,down,r,b,warm,'none',0);
    g+=rim(down,true)+rim(down,false);
    if(!cone)g+=oval(x,up,r,b,upper?warm:'#f9faff',upper?accent:blue,upper?3:1.8);
    if(lower)g+=path('M '+left+' '+down+' A '+r+' '+b+' 0 0 0 '+right+' '+down,'none',accent,3);
    if(mark==='tip'||mark==='point')g+=dot(x,up,5);
    if(['slant','compare','equalSlant'].includes(mark))g+=line(x,up,right,down,accent,3.5);
    if(['height','wall','compare','equalSlant'].includes(mark)){
      g+=line(x,up,x,down,ink,3,true)+line(x,down,right,down,blue,1.5,true)+
        path('M '+x+' '+(down-9)+' h 9 v 9','none',ink,1.5)+dot(x,up,3)+dot(x,down,3);
    }
    if(mark==='diameter'||mark==='radius')g+=line(mark==='diameter'?left:x,up,right,up,accent,3)+dot(x,up,3);
    if(mark==='side'||mark==='wall')g+=line(x+9,y+2,x+16,y+11,accent,2);
  }
  if(cut){
    const Y=y+(cut==='nearTop'?-r/2:cut==='nearBottom'?r/2:0);
    const R=cone?r*.5:(Y===y?r:r*.86);
    if(cut==='upright')g+=line(x,up-7,x,down+8,accent,2.8,true);
    else g+=line(x-R-5,Y,x+R+5,Y,accent,2.8,true);
  }
  return group('solid',type,g);
}

function pieces(q) {
  const d=q.d||6,h=q.h||7,edge=q.edge??d*(q.pi||3.14);
  const k=Math.min(154/edge,134/(d*2+h)),r=d*k/2,w=edge*k,H=h*k;
  const y=78-H/2,mid=94;
  const mark=q.mark||(q.focus==='height'||q.op==='height'?'height':q.focus==='width'?'width':'');
  const disk=(cx,cy,on)=>oval(cx,cy,r,r,on?'#ffe2a8':warm,on?accent:blue,on?3:1.8);
  const g=rect(mid-w/2,y,w,H,mark==='side'?warm:pale,mark==='side'?accent:blue,mark==='side'?3:1.8)+
    disk(mid-w/4,y-r,mark==='upper')+disk(mid+w/4,q.same?y-r:y+H+r,false)+
    (mark==='height'?line(mid+w/2,y,mid+w/2,y+H,accent,3):'')+
    (mark==='width'?line(mid-w/2,y,mid+w/2,y,accent,3):'');
  const texts=q.op==='part'?['표시한 곳']:q.op==='validNet'?[given(q),'가로 '+q.edge+' cm','세로 '+h+' cm']:
    q.op==='height'?['세로 '+h+' cm']:q.focus==='width'?[given(q),'가로 18.84 cm']:
    q.focus==='height'?['세로 '+h+' cm']:['밑면 2개','옆면 1개'];
  return group('net',q.same?'same':'opposite',g)+texts.map((v,i)=>label(240,78+(i-(texts.length-1)/2)*40,v)).join('');
}

function flat(type,x,y,w,h) {
  const g=type==='box'?rect(x-w/2,y-h/2,w,h,pale):type==='disk'?oval(x,y,w/2,w/2,warm):
    path('M '+x+' '+(y-h/2)+' l '+w/2+' '+h+' h '+(-w)+' Z',pale);
  return group('profile',type,g);
}

function turn(q,x,y,h){
  const rt=q.flat==='rt',half=q.flat==='half',bottom=q.axis==='bottom';
  const w=half?h/2:Math.round(h*.64),sx=q.axis==='right'?-1:1;
  const X=x-sx*w/2,Y=y-h/2;
  const g=rt?path('M '+X+' '+Y+' v '+h+' h '+sx*w+' Z',pale)+path('M '+X+' '+(Y+h-9)+' h '+sx*9+' v 9','none',blue):
    half?path('M '+X+' '+Y+' a '+w+' '+w+' 0 0 '+(sx===1?1:0)+' 0 '+h+' Z',pale):rect(x-w/2,Y,w,h,pale);
  const axis=bottom?line(x-w/2-10,Y+h,x+w/2+10,Y+h,accent,3,true):line(X,Y-10,X,Y+h+10,accent,3,true);
  const measure=q.op==='turnSize'&&!half&&q.ask!=='height'?line(X,Y+h,X+w*sx,Y+h,ink,3):'';
  return group('axis',q.axis,g+axis+measure);
}

function row(shapes,labels,x0=0) {
  const stride=(312-x0)/shapes.length;
  return shapes.map((s,i)=>{
    const x=x0+(i+.5)*stride;
    return (['box','tri','disk'].includes(s)?flat(s,x,66,44,54):solid(s,x,66,25,76))+label(x,138,labels[i]);
  }).join('');
}
const groupNames=['cyl','cone','ball'];
function picture(q,reveal) {
  const {op,mark,solid:s,flat:f}=q;
  if(plan(q))return pieces(q);
  if(q.options?.[0].shape){
    let sample='',left=0;
    if(op==='view'||op==='cut'){
      left=90;
      sample=solid(s,43,66,28,72,'',q.cut)+label(43,138,op==='cut'?'자르기':({top:'위',front:'앞',side:'옆'})[q.dir]);
    } else if(op==='turn'){
      left=90;
      sample=turn(q,43,64,68)+label(43,138,'축');
    }
    return sample+row(q.options.map(o=>o.shape),q.options.map(o=>o.label),left);
  }
  if(op==='guide'){
    const g=solid(s,78,78,44,94,mark);
    const call=(a,b,x,y,t)=>line(a,b,x,y,ink,1.4)+label(232,y,t);
    switch(mark){
      case 'bases':return g+call(97,31,176,30,'밑면')+call(97,125,176,122,'밑면');
      case 'wall':return g+call(116,59,176,39,'옆면')+call(78,88,176,105,'높이');
      case 'point':return g+call(78,31,176,23,'꼭짓점')+call(101,86,176,73,'옆면')+call(95,125,176,128,'밑면');
      case 'compare':return g+call(99,76,176,40,'모선')+call(78,94,176,108,'높이');
      case 'radius':return g+call(78,78,176,42,'중심')+call(105,78,176,108,'반지름');
    }
  }
  if(op==='profiles')return row(s==='cone'?['disk','tri','tri']:['disk','disk','disk'],['위','앞','옆']);
  if(op==='together')return row(groupNames,groupNames.map(k=>name[k]));
  if(op==='count')return row(groupNames,q.counts.map(n=>n+'개'));
  if(op==='turn')return turn(q,70,72,84)+label(70,143,'축')+
    line(123,72,177,72)+path('M 169 64 L 177 72 L 169 80','none')+
    (q.choices&&!reveal?label(236,72,'?'):(solid(({box:'cyl',rt:'cone',half:'ball'})[f],236,64,36,84)+label(236,143,({box:'원기둥',rt:'원뿔',half:'구'})[f])));
  if(op==='turnSize')return turn(q,84,78,98)+label(226,51,'점선은 축')+
    label(226,98,(q.ask==='height'||f==='half'?'축 ':'아래 변 ')+q.n+' cm');
  if(op==='sphere')return solid('ball',82,78,53,90,q.given)+label(230,78,(q.given==='equal'?'한쪽 ':q.given==='diameter'?'지름 ':'반지름 ')+q.n+' cm');
  if(op==='part')return solid(s,86,78,48,102,mark)+label(228,78,'표시한 곳');
  if(op==='judge')return solid(s,86,78,50,102,q.fact)+label(228,78,name[s]);
  if(op==='height')return solid('cyl',84,78,46,96,'height')+label(226,78,'높이 '+q.h+' cm');
  return solid('cyl',84,78,46,96,op==='radiusWidth'?'radius':'diameter')+label(226,78,given(q));
}

export function cylinderDescription(q) {
  if(plan(q)){
    const disks=q.same?'위쪽에 나란히 두 원이 있어요.':'위아래에 원이 하나씩 있어요.';
    if(q.op==='validNet')return '직사각형의 가로는 '+q.edge+' cm, 세로는 '+q.h+' cm예요. '+disks+' 두 원의 '+given(q)+'예요.';
    if(q.op==='height')return '직사각형의 세로는 '+q.h+' cm예요. '+disks;
    if(q.op==='part')return '직사각형의 '+disks+' '+({upper:'위쪽 원',side:'가운데 네모',height:'오른쪽 변'})[q.mark]+'에 표시했어요.';
    return '직사각형의 '+disks+' '+(q.focus==='width'?given(q)+', 가로 18.84 cm예요.':q.focus==='height'?'세로 '+q.h+' cm예요.':'');
  }
  const opts=q.options?.[0].shape?q.options.map(o=>o.label+'는 '+words[o.shape]+'.').join(' '):'';
  if(q.op==='turn'||q.op==='turnSize'){
    const intro=name[q.flat]+'의 '+({left:'왼쪽',right:'오른쪽',bottom:'아래쪽'})[q.axis]+' 선에 축을 표시했어요. ';
    return intro+(q.op==='turnSize'?(q.ask==='height'||q.flat==='half'?'축':'아래 변')+'의 길이는 '+q.n+' cm예요.':opts||'축을 중심으로 한 바퀴 돌려요.');
  }
  if(q.op==='view'||q.op==='cut')return name[q.solid]+(q.op==='view'?' 그림이에요. 밑면이 있는 경우 바닥에 놓았어요. ':' 그림에 자를 위치를 점선으로 표시했어요. ')+opts;
  if(opts)return opts;
  if(q.op==='part')return name[q.solid]+' 그림에서 '+parts[q.mark]+'에 표시했어요.';
  if(q.op==='guide')return name[q.solid]+' 그림에 '+({bases:'두 밑면',wall:'옆면과 높이',point:'꼭짓점과 옆면, 밑면',compare:'모선과 높이',radius:'중심과 반지름'})[q.mark]+' 표시가 있어요.';
  if(q.op==='profiles')return name[q.solid]+'의 위, 앞, 옆 모습이에요. '+(q.solid==='cone'?'원, 삼각형, 삼각형이에요.':'모두 원이에요.');
  if(q.op==='sphere')return '구에서 '+({radius:'반지름',diameter:'지름',equal:'중심에서 한 점까지의 거리'})[q.given]+' '+q.n+' cm를 표시했어요.';
  if(q.op==='judge')return name[q.solid]+' 그림이에요. 뒤쪽 선은 점선이에요.';
  if(q.op==='together')return '왼쪽부터 원기둥, 원뿔, 구예요.';
  if(q.op==='count')return groupNames.map((s,i)=>name[s]+' '+q.counts[i]+'개').join(', ')+'.';
  if(q.op==='height')return '원기둥 높이 '+q.h+' cm를 표시했어요.';
  return '원기둥 밑면의 '+given(q)+'를 표시했어요.';
}

export function cylinderSvg(q,reveal=false) {
  const id='round-solid-'+(++count);
  return '<svg class="cylinder-svg" xmlns="http://www.w3.org/2000/svg" width="312" height="156" viewBox="0 0 312 156" role="img" aria-labelledby="'+id+'-title" aria-describedby="'+id+'-desc" stroke-linejoin="round">'+
    '<title id="'+id+'-title">입체도형 살펴보기</title><desc id="'+id+'-desc">'+escape(cylinderDescription(q))+'</desc>'+picture(q,reveal)+'</svg>';
}

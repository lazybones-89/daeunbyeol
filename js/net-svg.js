// All nets use the same ordered rim. A flap starts at the left end of
// its hinge, even for a triangle whose opposite vertex is off-centre.
const shapes = {
  A:[[0,0],[3,0],[3,4]],
  B:[[0,0],[5,0],[3.6,4.8]],
  C:[[0,0],[4,0],[4,3],[0,3]],
  D:[[0,0],[5,0],[5,3],[0,3]],
  E:[[0,0]],
  F:[[0,0],[6,0],[6,4],[0,4]],
  G:[[0,0],[4,0],[4,4],[0,4]],
  H:[[0,0],[4,0],[2,2*Math.sqrt(3)]]
};
for (let i=0;i<4;i++) {
  const [x,y] = shapes.E[i], a = i*2*Math.PI/5;
  shapes.E.push([x+3*Math.cos(a),y+3*Math.sin(a)]);
}

// The four deliberate counterexamples are C3가 and the first three rematches of p2.
const drawings = {
  C1:'A6 U1 D1', C2:'C6 U1 D3', C3가:'G6 U1 U3', C3나:'G6 U1 D3',
  C4:'B7 U3 D3', C5:'D7 U1 D3', E1:'A6 U2 D2', E2:'C5 U3 D1',
  'O-p1':'A5 U2 D1', 'O-p2':'C7 U1 D3', 'O-p3':'C5 U2 D2', 'O-p4':'A7 U1 D2', 'O-p5':'C8 U3 D2',
  'R01-p1':'C6 U1 D2', 'R01-p2':'D7 U1 U3', 'R01-p3':'A5 U1 D2', 'R01-p4':'F7 U1 D1', 'R01-p5':'A9 U2 D2',
  'R02-p1':'B7 U3 D2', 'R02-p2':'A6 U1 D1 −끝', 'R02-p3':'B5 U1 D3', 'R02-p4':'A8 U1 D1', 'R02-p5':'D7 U1 D1',
  'R03-p1':'D6 U2 D3', 'R03-p2':'C6 U1 D1 폭변경', 'R03-p3':'C8 U1 D3', 'R03-p4':'G7 U1 D3', 'R03-p5':'B8 U3 D3',
  'R04-p1':'H7 U2 D3', 'R04-p2':'E6 U2 D4', 'R04-p3':'D8 U3 D2', 'R04-p4':'C9 U1 D3', 'R04-p5':'F9 U1 D3'
};
const at = ([x,y],[u,v],r=.5) => [x+(u-x)*r, y+(v-y)*r];
const bounds = points => {
  const x = points.map(p=>p[0]), y = points.map(p=>p[1]);
  return [Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)];
};

export function netGeometry(figure) {
  const mirror = /^O-p[1-5]-[XY]$/.test(figure) ? figure.slice(-1) : '';
  const id = mirror ? figure.slice(0,-2) : /^C2-[12]$/.test(figure) ? 'C2' : figure;
  if (typeof figure !== 'string' || !Object.hasOwn(drawings,id))
    throw new RangeError('전개도 그림 자료를 확인해 주세요.');
  const code = drawings[id], [model,up,down] = code.split(' ');
  const P = shapes[model[0]], n = P.length, h = Number(model[1]);
  const m = code.endsWith('−끝') ? n-1 : n;
  const widths = P.map(([x,y],i) => {
    const [u,v] = P[(i+1)%n];
    return Math.round(Math.hypot(u-x,v-y));
  });
  if (code.endsWith('폭변경')) widths[1] = 5;
  const X = [0];
  for (let i=0; i<m; i++) X.push(X[i]+widths[i]);
  const T = X.map(x=>[x,0]), B = X.map(x=>[x,h]);
  function flap(place) {
    const i = Number(place[1])-1, top = place[0]==='U';
    const [x,y] = P[i], [u,v] = P[(i+1)%n], len = Math.hypot(u-x,v-y);
    const c = (u-x)/len, s = (v-y)/len;
    // Align the chosen side of the rim with its panel. Reflect the
    // perpendicular component for the upper flap (SVG y goes down).
    return P.map((_,k)=>{
      if (k<2) return [...(top?T:B)[i+k]];
      const [a,b] = P[(i+k)%n], depth = c*(b-y)-s*(a-x);
      return [X[i]+c*(a-x)+s*(b-y),top ? -depth : h+depth];
    });
  }
  const U = flap(up), D = flap(down);
  if (mirror) {
    const all = [...T,...B,...U,...D];
    const [x0,y0,x1,y1] = bounds(all);
    for (const pt of all) {
      if (mirror==='X') pt[0] = x0+x1-pt[0];
      else pt[1] = y0+y1-pt[1];
    }
  }
  const faces = [], edges = [];
  const edge = (id,p,q,fold=false) => edges.push({id,p,q,fold});
  for (let i=0; i<=m; i++) {
    edge('z'+i,T[i],B[i],i>0 && i<m);
    if (!i) continue;
    faces.push([T[i-1],T[i],B[i],B[i-1]]);
    for (const [tag,points] of [['t',T],['b',B]]) {
      const join = tag==='t' ? 'U'+i : 'D'+i;
      edge(tag+i,points[i-1],points[i],up===join || down===join);
    }
  }
  faces.push(U,D);
  for (let k=1; k<n; k++) {
    edge('u'+k,U[k],U[(k+1)%n]);
    edge('d'+k,D[k],D[(k+1)%n]);
  }
  return {id,code,mirror,n,m,h,T,B,U,D,faces,edges};
}

const details = {
  C1:'왼쪽 끝 세로 실선에 자른 자리, 옆면 사이 세로 점선에 접는 자리라고 적혀 있어요.',
  C2:'모눈 한 칸은 1 cm예요. 띠의 세로는 6칸이고, 가로는 왼쪽부터 4칸, 3칸, 4칸, 3칸이에요. 빗금 면은 가로 4칸, 세로 3칸이에요.',
  C3가:'셋째 칸 위에 붙은 면에 동그라미가 있어요.',
  C3나:'셋째 칸 아래로 옮긴 면에 동그라미가 있어요.',
  C4:'위 삼각형의 뾰족한 끝은 ㄱ, 둘째 칸 왼쪽 위는 ㄴ이에요. 둘째 칸 오른쪽 위에 작은 고리가 있어요.',
  C5:'띠의 왼쪽 끝은 7 cm, 첫째 칸 아랫변은 5 cm예요.',
  E1:'위 삼각형의 붙은 변 오른쪽 끝에서 뾰족한 끝까지는 물음표, 셋째 칸 윗변은 5 cm예요.',
  E2:'맨 위부터 맨 아래까지 11 cm예요. 띠 위와 아래로 각각 3 cm씩 나와 있어요.',
  'R01-p3':'ㄱ은 띠의 왼쪽 위, ㄴ은 맨 오른쪽 아래, ㄷ은 맨 왼쪽 아래, ㄹ은 맨 오른쪽 위 점이에요.',
  'R01-p4':'위 빗금 면의 맨 위 변은 물음표, 셋째 칸 윗변은 6 cm예요.',
  'R01-p5':'띠의 오른쪽 끝은 9 cm, 셋째 칸 아랫변은 5 cm예요.',
  'R02-p1':'ㄱ은 첫째 칸과 둘째 칸 사이의 세로 점선이에요.',
  'R02-p3':'ㄱ은 위쪽 삼각형의 뾰족한 끝, ㄴ은 둘째 칸 오른쪽 위, ㄷ은 띠의 맨 오른쪽 위, ㄹ은 맨 왼쪽 아래 점이에요.',
  'R02-p4':'위 삼각형의 오른쪽 세로 변은 물음표, 둘째 칸 윗변은 4 cm예요.',
  'R02-p5':'띠 양 끝 세로선에 같은 길이 표시가 있어요.',
  'R03-p1':'ㄱ은 둘째 칸 아랫변의 실선이에요.',
  'R03-p2':'위 빗금 면의 오른쪽 변은 3 cm, 둘째 칸 윗변은 5 cm예요.',
  'R03-p3':'ㄱ은 위 빗금 면 오른쪽 변, ㄴ은 셋째 칸 윗변, ㄷ은 둘째 칸 윗변, ㄹ은 넷째 칸 아랫변이에요.',
  'R03-p5':'세로 전체는 16 cm예요. 두 삼각형의 뾰족한 끝에서 붙은 변까지 수직으로 잰 길이는 각각 4 cm예요.',
  'R04-p2':'두 정오각형의 모든 변과 띠의 각 칸 윗변에 같은 길이 표시가 있어요.',
  'R04-p3':'ㄱ은 아래 빗금 면의 맨 아래 변, ㄴ은 넷째 칸 아랫변, ㄷ은 첫째 칸 윗변, ㄹ은 첫째 칸 아랫변이에요.',
  'R04-p4':'띠의 가로 전체는 14 cm, 첫째 칸 아랫변은 4 cm, 둘째 칸 윗변은 물음표예요.',
  'R04-p5':'세로 전체는 17 cm, 위 빗금 면의 오른쪽 변은 4 cm예요. 빗금 면이 붙은 두 점선에는 같은 길이 표시가 있어요.'
};

export function netDescription(figure) {
  const {id,code,n,m,mirror} = netGeometry(figure);
  const flip = mirror==='X', upside = mirror==='Y';
  const [left,right] = flip ? ['오른쪽','왼쪽'] : ['왼쪽','오른쪽'];
  const [top,bottom] = upside ? ['아랫변','윗변'] : ['윗변','아랫변'];
  const ordinal = i => ['','첫째','둘째','셋째','넷째','다섯째'][flip ? m+1-i : i];
  const places = code.split(' ').slice(1,3).map(location =>
    ordinal(Number(location[1])) + ' 칸 ' + (location[0]==='U' ? top : bottom));
  const shape = n===3 ? '삼각형' : n===5 ? '정오각형' : code[0]==='G' ? '정사각형' : '직사각형';
  const note = id==='O-p3' ?
    `ㄱ은 띠의 ${left} 끝, ㄴ은 ${ordinal(1)} 칸 ${top}, ㄷ은 ${right} 끝, ㄹ은 ${ordinal(4)} 칸 ${bottom}이에요.` :
    id==='O-p5' ? `띠의 ${left} 끝은 8 cm, ${ordinal(1)} 칸 ${top}은 4 cm예요.` : details[id];
  if (figure==='C2-1') return '모눈종이 위에 세로 6칸인 띠를 그려요. 가로로 4칸, 3칸, 4칸, 3칸씩 나눠요.';
  const band = id==='O-p4' ? '직사각형을 이은 점무늬 띠에 첫 칸, 그 오른쪽 칸, 맨 끝 칸이 있어요.' :
    `직사각형 ${['','','두','세','네','다섯'][m]} 칸을 가로로 이은 점무늬 띠예요.`;
  const flaps = `빗금 친 똑같은 ${shape} 두 장은 ${places.join('과 ')}에 붙어 있어요.`;
  const style = figure==='C2-2' ? '아직 선을 구분하기 전이에요.' :
    '칸 사이와 빗금 면이 붙은 자리는 점선이고 바깥 테두리는 실선이에요.';
  const legend = ['R02-p5','R04-p2','R04-p5'].includes(id) ? '같은 짧은 표시가 있으면 길이가 같아요.' : '';
  return [band,flaps,style,note,legend].filter(Boolean).join(' ');
}

const ink = '#1E2238', violet = '#4856B8';
const points = vertices => vertices.map(p=>p.join(',')).join(' ');
const line = ([x,y],[u,v],attrs) =>
  `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" ${attrs}/>`;
const guide = (...path) =>
  `<polyline fill="none" stroke="${violet}" stroke-width="1.2" points="${points(path)}"/>`;
const ring = ([x,y],r=3.8,fill=violet,stroke='white') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`;

function diagram(d,figure,large,answered) {
  const {id,mirror,edges,faces,m,n} = d;
  const drawBand = figure==='C2-1', drawing = drawBand || figure==='C2-2';
  const [x0,y0,x1,y1] = bounds(faces.flat());
  // Reserve two gutters for captions. The C3 flap is moved in place
  // without changing the zoom or the position of the surrounding panels.
  const unlabelled = ['O-p1','O-p2','O-p4','R01-p1','R01-p2','R02-p2',
    'R02-p5','R03-p4','R04-p1','R04-p2'].includes(id);
  const scale = id==='C2' ? 10 : id.startsWith('C3') ? 8 :
    Math.min((unlabelled?200:152)/(x1-x0),(unlabelled?124:108)/(y1-y0));
  const cx=156, cy=id==='R04-p4'?62:id==='R03-p3'?83:72;
  const xy = ([x,y]) => [cx+(x-(x0+x1)/2)*scale,cy+(y-(id.startsWith('C3') ? 3 : (y0+y1)/2))*scale];
  const [T,B,U,D] = [d.T,d.B,d.U,d.D].map(list=>list.map(xy));
  const edge = Object.fromEntries(edges.map(e=>[e.id,[xy(e.p),xy(e.q)]]));
  const left = Math.min(T[0][0],T[m][0]), right = Math.max(T[0][0],T[m][0]);
  const top = Math.min(...U.map(p=>p[1])), bottom = Math.max(...D.map(p=>p[1]));
  let markup = '', grid = '', strokes = '';
  if (id==='C2') {
    const ruled = 'stroke="#D9DEED" stroke-width="0.6"';
    for (let x=76;x<=236;x+=10) grid+=line([x,2],[x,142],ruled);
    for (let y=2;y<=142;y+=10) grid+=line([76,y],[236,y],ruled);
  }
  for (const e of edges) {
    if (drawBand && /^[ud]/.test(e.id)) continue;
    const dash = !drawing && e.fold ? ' stroke-dasharray="5 3"' : '';
    const accent = answered && (id==='E1' && ['u1','t3'].includes(e.id) || id==='E2' && e.id==='z0');
    const color = drawing ? '#79819B' : accent ? violet : ink;
    const attrs = `data-edge="${e.id}" stroke="${color}" stroke-width="${drawing?1.4:e.fold?2:2.2}"${dash}`;
    const [p,q] = edge[e.id];
    if (id==='C4' && ['u2','t2'].includes(e.id)) {
      const delay = e.id==='u2' ? '0s':'0.9s';
      strokes += line(p,q,attrs).replace('/>',`><animate attributeName="stroke" values="${ink};${violet};${violet}" dur="0.8s" begin="${delay}" fill="freeze"/></line>`);
    } else strokes += line(p,q,attrs);
  }
  function text(key,value,x,y) {
    markup += `<text data-label="${key}" x="${x}" y="${y}" fill="${ink}" dominant-baseline="central" text-anchor="middle" font-weight="700" font-size="${large?18:15}">${value}</text>`;
  }
  function mark(key,value,x,y,path,point=false) {
    text(key,value,x,y);
    const end = point ? path.at(-1) : at(...edge[key]);
    if (!point) path.push(end);
    markup += guide(...path);
    if (point) markup += ring(end);
  }
  // A tick on a shared edge appears once, at a painted interval of the dash.
  function tick(key) {
    const [a,b] = edge[key], dx=b[0]-a[0], dy=b[1]-a[1];
    const length = Math.hypot(dx,dy);
    const dashed = edges.find(e=>e.id===key).fold;
    const offset = dashed ? Math.round((length/2-2.5)/8)*8+2.5 : length/2;
    const [x,y] = at(a,b,offset/length), sx=dy*4.3/length, sy=-dx*4.3/length;
    markup += line([x-sx,y-sy],[x+sx,y+sy],`data-tick="${key}" stroke="${violet}" stroke-width="2.2"`);
  }
  function vertical(key,value,x,tx,a,b) {
    markup += guide([x,a],[x,b])+guide([x-4,a],[x+4,a])+guide([x-4,b],[x+4,b]);
    text(key,value,tx,(a+b)/2);
  }
  if (id==='C1') {
    mark('z0','자른 자리',50,72,[[98,72]]);
    mark('z2','접는 자리',262,72,[[214,72]]);
    markup += line([28,104],[72,104],`stroke="${ink}" stroke-width="2.2"`);
    markup += line([240,104],[284,104],`stroke="${ink}" stroke-width="2" stroke-dasharray="5 3"`);
  } else if (id==='C2') {
    text('side','옆면',273,72);
    markup += guide([244,72],[226,72]);
    if (!drawBand) {
      text('base','밑면',39,27);
      markup += guide([67,27],[86,27]);
    }
  } else if (id.startsWith('C3')) {
    markup+=ring(at(D[0],D[2]),5,'white',violet);
    text('base','밑면',42,32);
    text('side','옆면',270,72);
    markup += guide([71,32],[92,32])+guide([241,72],[220,72]);
  } else if (id==='C4') {
    mark('U2','ㄱ',242,18,[[223,18],U[2]],true);
    mark('T1','ㄴ',98,19,[[118,19],T[1]],true);
    markup += ring(T[2],4.8,'white',violet);
  } else if (id==='C5') {
    vertical('z0','7 cm',78,38,T[0][1],B[0][1]);
    mark('b1','5 cm',61,122,[[93,122],[at(...edge.b1)[0],122]]);
  } else if (id==='E1') {
    mark('u1','? cm',71,15,[[105,15],[118,5],[147,5]]);
    mark('t3','5 cm',246,22,[[212,22],[188,22]]);
    if (answered) {
      markup += ring(T[2],4,'white',violet);
      for (const p of [T[3],U[2]]) markup += ring(p).replace('/>','><animate attributeName="opacity" values="0;0;1" dur="0.8s"/></circle>');
    }
  } else if (['E2','R03-p5','R04-p5'].includes(id)) {
    const rect = id==='R04-p5', tri = id==='R03-p5';
    const size = id==='E2' ? '3 cm' : '4 cm';
    const whole = id==='E2' ? '11 cm' : tri ? '16 cm' : '17 cm';
    vertical('total-height',whole,238,277,top,bottom);
    // The leader to u1 passes through the upper dimension. Leave a gap
    // in the extension there so the two are never read as one line.
    if (rect) markup += guide([U[2][0]+2,top],[139,top])+guide([147,top],[238,top]);
    else markup += guide([U[2][0]+2,top],[238,top]);
    markup += guide([D[2][0]+2,bottom],[238,bottom]);
    if (rect) {
      tick('t1'); tick('b3');
      mark('u1','4 cm',40,15,[[72,15],[85,6],[143,6],[143,at(...edge.u1)[1]]]);
    } else {
      vertical('height-U',size,74,36,top,T[0][1]);
      vertical('height-D',size,74,36,B[0][1],bottom);
      markup += guide([74,top],[(tri?U[2]:U[3])[0]-2,top])+guide([74,bottom],[(tri?D[2]:D[3])[0]-2,bottom]);
      markup += guide([74,T[0][1]],[left-2,T[0][1]])+guide([74,B[0][1]],[left-2,B[0][1]]);
      if (tri) for (const flap of [U,D]) {
        const [x,y] = at(flap[0],flap[1]), sign = flap===U ? -1 : 1;
        markup += guide(flap[2],[x,y])+guide([x,y+sign*5],[x-5,y+sign*5],[x-5,y]);
      }
    }
  }
  practiceLabels();
  return {xy,grid,strokes,markup,drawBand};
  function practiceLabels() {
    const x = px => mirror==='X'?312-px:px;
    const y = py => mirror==='Y'?144-py:py;
    switch (id) {
      case 'O-p3':
        mark('z0','ㄱ',x(54),72,[[x(74),72]]);
        mark('t1','ㄴ',x(88),y(19),[[x(108),y(19)],[x(115),y(19)]]);
        mark('z4','ㄷ',x(258),72,[[x(238),72]]);
        mark('b4','ㄹ',x(230),y(123),[[x(210),y(123)],[x(201),y(123)]]);
        break;
      case 'O-p5':
        vertical('z0','8 cm',x(92),x(51),T[0][1],B[0][1]);
        mark('t1','4 cm',x(74),y(15),[[x(107),y(15)],[x(120),y(15)]]);
        break;
      case 'R01-p3':
        mark('T0','ㄱ',59,T[0][1],[[79,T[0][1]],T[0]],true);
        mark('B3','ㄴ',253,B[3][1],[[233,B[3][1]],B[3]],true);
        mark('B0','ㄷ',59,B[0][1],[[79,B[0][1]],B[0]],true);
        mark('T3','ㄹ',253,T[3][1],[[233,T[3][1]],T[3]],true);
        break;
      case 'R01-p4':
        mark('u2','? cm',39,16,[[71,16],[79,6],[106,6]]);
        mark('t3','6 cm',232,20,[[198,20],[178,20]]);
        break;
      case 'R01-p5':
        vertical('z3','9 cm',212,252,T[3][1],B[3][1]);
        mark('b3','5 cm',231,128,[[198,128],[181,128]]);
        break;
      case 'R02-p1':
        mark('z1','ㄱ',88,20,[[109,20],[119,20]]);
        break;
      case 'R02-p3':
        mark('U2','ㄱ',78,18,[[98,18],U[2]],true);
        mark('T2','ㄴ',173,18,[[173,39],T[2]],true);
        mark('T3','ㄷ',260,T[3][1],[[240,T[3][1]],T[3]],true);
        mark('B0','ㄹ',52,B[0][1],[[72,B[0][1]],B[0]],true);
        break;
      case 'R02-p4':
      case 'R03-p2': {
        const q = id==='R02-p4';
        mark('u1',q?'? cm':'3 cm',q?65:40,16,[[q?99:73,16],[q?110:78,6],[U[2][0]+10,6],[U[2][0]+10,at(...edge.u1)[1]]]);
        mark('t2',q?'4 cm':'5 cm',226,20,[[192,20],[172,20],[at(...edge.t2)[0],34]]);
        break;
      }
      case 'R02-p5':
        tick('z0'); tick('z4');
        break;
      case 'R03-p1':
        mark('b2','ㄱ',93,127,[[113,127],[144,127]]);
        break;
      case 'R03-p3':
        mark('u1','ㄱ',153,14,[[144,34]]);
        mark('t2','ㄷ',190,14,[[172,33],[151,41]]);
        mark('t3','ㄴ',246,37,[[224,37],[196,37]]);
        mark('b4','ㄹ',245,126,[[224,126],[199,126]]);
        break;
      case 'R04-p2':
        for (let i=1;i<=m;i++) tick('t'+i);
        tick('b4');
        for (let i=1;i<n;i++) {tick('u'+i); tick('d'+i);}
        break;
      case 'R04-p3':
        mark('d2','ㄱ',193,127,[[172,127],[166,137],[146,137]]);
        mark('b4','ㄴ',243,105,[[222,105],[200,105]]);
        mark('t1','ㄷ',76,18,[[97,18],[119,18]]);
        mark('b1','ㄹ',76,112,[[97,112],[119,112]]);
        break;
      case 'R04-p4':
        mark('b1','4 cm',64,101,[[97,101],[120,101]]);
        mark('t2','? cm',247,15,[[213,15],[145,15]]);
        markup += guide([left,B[0][1]+4],[left,135])+guide([right,B[m][1]+4],[right,135]);
        markup += guide([left-4,130],[right+4,130]);
        text('total-width','14 cm',256,128);
        break;
    }
  }
}

let sequence = 0;
export function netSVG(figure,large=false,answered=false) {
  const d = netGeometry(figure), uid='net-'+(++sequence);
  const {xy,grid,strokes,markup,drawBand} = diagram(d,figure,large,answered);
  const polygons = d.faces.map((face,i)=>{
    const base = i>=d.m;
    if (drawBand && base) return '';
    const key = base ? i===d.m?'U':'D' : 's'+(i+1);
    // Stroke with the base colour under the outline to keep patterns
    // three screen units clear of both sides of each crease.
    return `<polygon data-face="${key}" points="${points(face.map(xy))}" fill="url(#${uid}-${base?'h':'p'})" stroke="${base?'#EEF0FF':'#FFF6DC'}" stroke-width="6" stroke-linejoin="round" clip-path="url(#${uid}-${key})"/>`;
  });
  const clips = d.faces.map((face,i)=>{
    const key = i<d.m ? 's'+(i+1) : i===d.m?'U':'D';
    return `<clipPath id="${uid}-${key}"><polygon points="${points(face.map(xy))}"/></clipPath>`;
  });
  return `<svg class="net-svg" viewBox="0 0 312 144" width="312" height="144" role="img"
      aria-labelledby="${uid}-title" aria-describedby="${uid}-desc" xmlns="http://www.w3.org/2000/svg">
    <title id="${uid}-title">각기둥을 펼쳐 보기</title>
    <desc id="${uid}-desc">${netDescription(figure)}</desc>
    <defs>
      <pattern id="${uid}-h" width="7" height="7" patternUnits="userSpaceOnUse">
        <rect width="7" height="7" fill="#EEF0FF"/>
        <path d="M-1 1l2-2M0 7l7-7M6 8l2-2" stroke="#8996D9" stroke-width="1.6"/>
      </pattern>
      <pattern id="${uid}-p" width="8" height="8" patternUnits="userSpaceOnUse">
        <rect width="8" height="8" fill="#FFF6DC"/>
        <circle cx="4" cy="4" r="1.15" fill="#D5A94D"/>
      </pattern>
      ${clips.join('')}
    </defs>
    ${polygons.join('')}${grid}${strokes}${markup}
  </svg>`;
}


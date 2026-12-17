/* The Adaptive practice, Free-body diagrams, Free response and Study guide tabs.
   The drawing helpers, diagram tasks and study guide text come from the earlier one-page version of this site. */
(function (g) {
  'use strict'
  var UI = g.UI, h = UI.h, Engine = g.Engine
  var App = g.App = g.App || {}
  App.views = App.views || {}
  function S() { return App.S }
  const v = (m, s) => `<i>${m}</i>` + (s ? `<sub>${s}</sub>` : '')

  /* ---------- drawing helpers (SVG strings) ---------- */
function arw(x1,y1,x2,y2,c='ink',w=2){
  const a=Math.atan2(y2-y1,x2-x1),h=8,bx=x2-h*Math.cos(a),by=y2-h*Math.sin(a),px=4*Math.sin(a),py=-4*Math.cos(a);
  const f=n=>n.toFixed(1);
  return `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(bx)}" y2="${f(by)}" class="s-${c}" stroke-width="${w}"/><polygon points="${f(x2)},${f(y2)} ${f(bx+px)},${f(by+py)} ${f(bx-px)},${f(by-py)}" class="f-${c}"/>`;
}
function G(o){
  const xn=(o.xl||'').length,w=o.w||220,h=o.h||150,ml=o.ty?40:20,mr=o.refs?52:xn>2?Math.max(52,Math.round(xn*6.3+16)):28,mt=22,mb=o.tx?24:12;
  const [x0,x1]=o.xr,[y0,y1]=o.yr;
  const X=x=>ml+(x-x0)/(x1-x0)*(w-ml-mr),Y=y=>h-mb-(y-y0)/(y1-y0)*(h-mt-mb);
  const ay=(y0<0&&y1>0)?Y(0):Y(y0);
  const tv=t=>Array.isArray(t)?t:[t,String(t)];
  let s=`<svg class="fig" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${o.alt||'Graph'}">`;
  if(o.grid){
    (o.tx||[]).forEach(t=>{const x=X(tv(t)[0]);s+=`<line x1="${x}" x2="${x}" y1="${Y(y1)}" y2="${Y(y0)}" class="s-line"/>`});
    (o.ty||[]).forEach(t=>{const y=Y(tv(t)[0]);s+=`<line x1="${ml}" x2="${X(x1)}" y1="${y}" y2="${y}" class="s-line"/>`});
  }
  (o.refs||[]).forEach(r=>{s+=`<line x1="${ml}" x2="${X(x1)}" y1="${Y(r.y)}" y2="${Y(r.y)}" class="s-mute" stroke-dasharray="4 3"/><text x="${X(x1)+4}" y="${Y(r.y)+4}" class="t-mute">${r.t}</text>`});
  s+=arw(ml,h-mb,ml,mt-10,'ink',1.5)+arw(ml,ay,w-mr+8,ay,'ink',1.5);
  s+=`<text x="${ml+7}" y="${mt-9}">${o.yl||''}</text><text x="${w-mr+12}" y="${ay+4}">${o.xl||''}</text>`;
  (o.tx||[]).forEach(t=>{const [val,lab]=tv(t),x=X(val);s+=`<line x1="${x}" x2="${x}" y1="${ay-3}" y2="${ay+3}" class="s-ink"/><text x="${x}" y="${ay+15}" text-anchor="middle" class="t-sm">${lab}</text>`});
  (o.ty||[]).forEach(t=>{const [val,lab]=tv(t),y=Y(val);s+=`<line x1="${ml-3}" x2="${ml+3}" y1="${y}" y2="${y}" class="s-ink"/><text x="${ml-6}" y="${y+4}" text-anchor="end" class="t-sm">${lab}</text>`});
  (o.lines||[]).forEach(L=>{
    let p=L.p;
    if(L.f){p=[];const [a,b]=L.d;for(let i=0;i<=48;i++){const x=a+(b-a)*i/48;p.push([x,L.f(x)])}}
    s+=`<polyline fill="none" class="s-${L.c||'acc'}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${p.map(q=>X(q[0]).toFixed(1)+','+Y(q[1]).toFixed(1)).join(' ')}"/>`;
    if(L.t){const q=p[p.length-1];s+=`<text x="${X(q[0])+5}" y="${Y(q[1])+4}" font-weight="600">${L.t}</text>`}
  });
  (o.dots||[]).forEach(d=>{s+=`<circle cx="${X(d[0]).toFixed(1)}" cy="${Y(d[1]).toFixed(1)}" r="3.5" class="f-ink"/>`});
  return s+'</svg>';
}
const FORCES={
  g:{n:'Gravitational force',m:'F',s:'g'},n:{n:'Normal force',m:'F',s:'N'},t:{n:'Tension',m:'F',s:'T'},
  fs:{n:'Static friction',m:'f',s:'s'},fk:{n:'Kinetic friction',m:'f',s:'k'},sp:{n:'Spring force',m:'F',s:'s'},
  app:{n:'Applied push or pull',m:'F',s:'app'},c:{n:'Centripetal force',m:'F',s:'c'},mo:{n:'Force of motion',m:'F',s:'motion'},
  cf:{n:'Centrifugal force',m:'F',s:'cf'},air:{n:'Air resistance',m:'F',s:'air'}
};
const NO={
  c:'Centripetal force is a name for the net inward force. The real forces already on the diagram supply it, so it never gets its own arrow.',
  mo:'No force is needed to keep an object moving. Velocity is not a force.',
  cf:'No object exerts an outward centrifugal force on this object.',
  app:'Nothing is pushing or pulling on the object by hand at this instant.',
  air:'The problem says air resistance is negligible.'
};
function fLabel(f,x,y,anc){return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anc}" font-style="italic" font-size="13">${f.m}<tspan dy="3" font-size="9.5" font-style="normal">${f.s||''}</tspan></text>`}
function fArrow(c,cy0,f,cls){
  const r=f.a*Math.PI/180,cx=c+(f.dx||0),cy=cy0+(f.dy||0),ex=cx+f.l*Math.cos(r),ey=cy-f.l*Math.sin(r);
  const lx=cx+(f.l+13)*Math.cos(r),ly=cy-(f.l+13)*Math.sin(r)+4,co=Math.cos(r);
  const d=f.k?FORCES[f.k]:f;
  return arw(cx,cy,ex,ey,cls||'acc',2.5)+fLabel(d,lx,ly,co>0.3?'start':co<-0.3?'end':'middle');
}
function FBD(forces,size,alt){
  const z=size||170,c=z/2;
  let s=`<svg class="fig" viewBox="0 0 ${z} ${z}" width="${z}" height="${z}" role="img" aria-label="${alt||'Free-body diagram'}">`;
  forces.forEach(f=>{s+=fArrow(c,c,f)});
  return s+`<circle cx="${c}" cy="${c}" r="5" class="f-ink"/></svg>`;
}
/* scenes */
function incline(o={}){
  let s=`<svg class="fig" viewBox="0 0 250 150" width="250" height="150" role="img" aria-label="${o.alt||'A block on an incline that rises to the right at angle theta'}">`;
  s+=`<polygon points="20,125 190,125 190,27" class="fill-soft s-ink" stroke-width="1.5"/>`;
  s+=`<path d="M50,125 A30,30 0 0 0 46,110" class="fill-none s-ink"/><text x="56" y="120" font-style="italic">θ</text>`;
  s+=`<g transform="translate(105,76) rotate(-29.96)"><rect x="-20" y="-24" width="40" height="24" class="fill-surf s-ink" stroke-width="1.5"/><text x="0" y="-8" text-anchor="middle" font-style="italic">${o.m||''}</text></g>`;
  if(o.vel)s+=arw(98,34,124,19,'acc',2)+`<text x="128" y="18" font-style="italic">v</text>`;
  if(o.pulley){
    s+=`<line x1="116.3" y1="55.6" x2="190" y2="13" class="s-ink" stroke-width="1.2"/><circle cx="194.5" cy="20.8" r="9" class="fill-surf s-ink" stroke-width="1.5"/><line x1="190" y1="27" x2="194.5" y2="20.8" class="s-ink"/>`;
    s+=`<line x1="203.5" y1="20.8" x2="203.5" y2="72" class="s-ink" stroke-width="1.2"/><rect x="191" y="72" width="25" height="26" class="fill-surf s-ink" stroke-width="1.5"/><text x="203.5" y="90" text-anchor="middle" font-style="italic">M</text>`;
  }
  return s+'</svg>';
}
const SC={};
SC.scale=`<svg class="fig" viewBox="0 0 280 130" width="280" height="130" role="img" aria-label="A spring scale held horizontally between two strings that pass over pulleys at the ends of a table. A block of weight W hangs from each string.">
<rect x="50" y="42" width="180" height="8" class="fill-soft s-ink"/><line x1="62" y1="50" x2="62" y2="122" class="s-ink"/><line x1="218" y1="50" x2="218" y2="122" class="s-ink"/>
<circle cx="46" cy="34" r="8" class="fill-surf s-ink"/><circle cx="234" cy="34" r="8" class="fill-surf s-ink"/>
<line x1="46" y1="26" x2="108" y2="26" class="s-ink"/><line x1="172" y1="26" x2="234" y2="26" class="s-ink"/>
<rect x="108" y="17" width="64" height="18" rx="5" class="fill-surf s-ink" stroke-width="1.5"/><text x="140" y="30" text-anchor="middle" font-size="10.5">scale</text>
<line x1="38" y1="34" x2="38" y2="82" class="s-ink"/><rect x="26" y="82" width="24" height="24" class="fill-surf s-ink" stroke-width="1.5"/><text x="38" y="99" text-anchor="middle" font-style="italic">W</text>
<line x1="242" y1="34" x2="242" y2="82" class="s-ink"/><rect x="230" y="82" width="24" height="24" class="fill-surf s-ink" stroke-width="1.5"/><text x="242" y="99" text-anchor="middle" font-style="italic">W</text></svg>`;
SC.paths=`<svg class="fig" viewBox="0 0 250 200" width="250" height="200" role="img" aria-label="Top view of a ball at the top of a circle, moving clockwise. Path A goes straight outward along the radius. Path B curves outward. Path C goes straight along the tangent. Path D continues around the circle.">
<circle cx="105" cy="125" r="55" class="fill-none s-mute" stroke-dasharray="4 4"/><circle cx="105" cy="125" r="2.5" class="f-ink"/>
<line x1="105" y1="125" x2="105" y2="70" class="s-ink"/>
${arw(58,92,76,76,'mute',1.5)}<text x="14" y="84" class="t-mute">motion</text>
${arw(105,70,105,14,'acc',2)}<text x="111" y="20" font-weight="600">A</text>
<path d="M105,70 Q150,64 172,24" class="fill-none s-acc" stroke-width="2"/>${arw(170,28,174,20,'acc',2)}<text x="180" y="26" font-weight="600">B</text>
${arw(105,70,222,70,'acc',2)}<text x="228" y="74" font-weight="600">C</text>
<path d="M105,70 A55,55 0 0 1 157,108" class="fill-none s-acc" stroke-width="2"/>${arw(155,102,158.5,112,'acc',2)}<text x="166" y="116" font-weight="600">D</text>
<circle cx="105" cy="70" r="7" class="f-ink"/></svg>`;
SC.conical=`<svg class="fig" viewBox="0 0 240 150" width="240" height="150" role="img" aria-label="A ball on a string attached to the ceiling moves in a horizontal circle. The string makes angle theta with the vertical.">
<line x1="60" y1="18" x2="180" y2="18" class="s-ink" stroke-width="2"/>
<line x1="120" y1="18" x2="120" y2="122" class="s-mute" stroke-dasharray="4 3"/>
<ellipse cx="120" cy="112" rx="58" ry="13" class="fill-none s-mute" stroke-dasharray="4 4"/>
<line x1="120" y1="18" x2="178" y2="112" class="s-ink" stroke-width="1.5"/>
<path d="M120,48 A30,30 0 0 0 135.7,43.5" class="fill-none s-ink"/><text x="125" y="62" font-style="italic">θ</text>
<circle cx="178" cy="112" r="8" class="f-ink"/></svg>`;
SC.vcircle=`<svg class="fig" viewBox="0 0 240 190" width="240" height="190" role="img" aria-label="A ball on a string in a vertical circle. The string is horizontal with the ball at the right side of the circle, moving upward.">
<circle cx="105" cy="100" r="62" class="fill-none s-mute" stroke-dasharray="4 4"/><circle cx="105" cy="100" r="2.5" class="f-ink"/><text x="84" y="116" class="t-mute">center</text>
<line x1="105" y1="100" x2="167" y2="100" class="s-ink" stroke-width="1.5"/><circle cx="167" cy="100" r="8" class="f-ink"/>
${arw(186,100,186,58,'acc',2)}<text x="192" y="62" font-style="italic">v</text></svg>`;
SC.hill=`<svg class="fig" viewBox="0 0 250 140" width="250" height="140" role="img" aria-label="A cart at the top of a rounded hill, moving to the right.">
<path d="M20,125 Q125,15 230,125 Z" class="fill-soft s-ink" stroke-width="1.5"/>
<rect x="110" y="55" width="30" height="14" class="fill-surf s-ink" stroke-width="1.5"/>${arw(148,48,180,48,'acc',2)}<text x="184" y="52" font-style="italic">v</text></svg>`;
SC.bottom=`<svg class="fig" viewBox="0 0 240 170" width="240" height="170" role="img" aria-label="A ball on a string at the lowest point of a vertical circle, moving to the right.">
<circle cx="110" cy="75" r="58" class="fill-none s-mute" stroke-dasharray="4 4"/><circle cx="110" cy="75" r="2.5" class="f-ink"/>
<line x1="110" y1="75" x2="110" y2="133" class="s-ink" stroke-width="1.5"/><circle cx="110" cy="133" r="8" class="f-ink"/>${arw(124,152,156,152,'acc',2)}<text x="160" y="156" font-style="italic">v</text></svg>`;
SC.turn=`<svg class="fig" viewBox="0 0 260 130" width="260" height="130" role="img" aria-label="Side view of a turntable. A coin sits on it to the left of the axis of rotation.">
<line x1="130" y1="14" x2="130" y2="84" class="s-mute" stroke-dasharray="4 3"/><text x="136" y="22" class="t-mute">axis of rotation</text>
<rect x="30" y="84" width="200" height="10" class="fill-soft s-ink" stroke-width="1.5"/><rect x="125" y="94" width="10" height="26" class="fill-soft s-ink"/>
<rect x="50" y="77" width="20" height="7" class="f-ink"/><text x="60" y="70" text-anchor="middle">coin</text></svg>`;
SC.elev=`<svg class="fig" viewBox="0 0 240 160" width="240" height="160" role="img" aria-label="A block hangs from a spring attached to the ceiling of an elevator that is accelerating upward.">
<rect x="60" y="12" width="110" height="136" class="fill-none s-ink" stroke-width="2"/>
<polyline points="115,12 115,20 105,25 125,33 105,41 125,49 105,57 125,65 115,70 115,78" class="fill-none s-ink" stroke-width="1.5"/>
<rect x="97" y="78" width="36" height="28" class="fill-soft s-ink" stroke-width="1.5"/>
${arw(196,104,196,60,'acc',2)}<text x="203" y="66" font-style="italic">a</text></svg>`;
SC.table=`<svg class="fig" viewBox="0 0 250 150" width="250" height="150" role="img" aria-label="Block A on a rough table is connected by a string over a pulley to hanging block B. Block A accelerates to the right.">
<rect x="20" y="80" width="172" height="10" class="fill-soft s-ink" stroke-width="1.5"/><line x1="34" y1="90" x2="34" y2="142" class="s-ink"/><line x1="176" y1="90" x2="176" y2="142" class="s-ink"/>
<rect x="70" y="54" width="42" height="26" class="fill-surf s-ink" stroke-width="1.5"/><text x="91" y="72" text-anchor="middle">A</text>
<line x1="112" y1="66" x2="198" y2="66" class="s-ink"/><circle cx="198" cy="74" r="8" class="fill-surf s-ink" stroke-width="1.5"/>
<line x1="206" y1="74" x2="206" y2="104" class="s-ink"/><rect x="194" y="104" width="24" height="26" class="fill-surf s-ink" stroke-width="1.5"/><text x="206" y="122" text-anchor="middle">B</text>
${arw(76,42,108,42,'acc',2)}<text x="112" y="46" font-style="italic">a</text></svg>`;
SC.proj=`<svg class="fig" viewBox="0 0 250 150" width="250" height="150" role="img" aria-label="A ball partway up a parabolic path, moving up and to the right.">
<line x1="10" y1="132" x2="240" y2="132" class="s-ink"/><path d="M20,132 Q125,-28 230,132" class="fill-none s-mute" stroke-dasharray="4 4"/>
<circle cx="72.5" cy="72" r="7" class="f-ink"/>${arw(82,62,104,45,'acc',2)}<text x="108" y="44" font-style="italic">v</text></svg>`;
SC.stack=`<svg class="fig" viewBox="0 0 260 130" width="260" height="130" role="img" aria-label="Block A of mass m rests on block B of mass 2m, which sits on a frictionless table. A horizontal force F pulls block B to the right.">
<line x1="10" y1="110" x2="250" y2="110" class="s-ink" stroke-width="2"/>
<rect x="60" y="70" width="110" height="40" class="fill-soft s-ink" stroke-width="1.5"/><text x="115" y="95" text-anchor="middle">B (2m)</text>
<rect x="88" y="40" width="54" height="30" class="fill-surf s-ink" stroke-width="1.5"/><text x="115" y="60" text-anchor="middle">A (m)</text>
${arw(170,90,222,90,'acc',2.5)}<text x="228" y="94" font-style="italic">F</text></svg>`;
SC.orbit=`<svg class="fig" viewBox="0 0 240 170" width="240" height="170" role="img" aria-label="A satellite of mass m in a circular orbit of radius r around a planet of mass M.">
<circle cx="110" cy="85" r="68" class="fill-none s-mute" stroke-dasharray="4 4"/><circle cx="110" cy="85" r="22" class="fill-soft s-ink" stroke-width="1.5"/><text x="110" y="89" text-anchor="middle" font-style="italic">M</text>
<line x1="132" y1="85" x2="171" y2="85" class="s-mute"/><text x="148" y="80" font-style="italic">r</text><circle cx="178" cy="85" r="6" class="f-ink"/><text x="190" y="89" font-style="italic">m</text>
${arw(178,74,178,40,'acc',2)}<text x="184" y="46" font-style="italic">v</text></svg>`;

/* ---------- multiple-choice data ---------- */


  /* ---------- free-body diagram tasks ---------- */
const TASKS=[
{id:'d1',title:'Block at rest on a rough incline',scene:incline(),guide:30,
 prompt:'A block is at rest on a rough incline that rises to the right. Draw the forces on the block.',
 req:[{k:'g',a:270},{k:'n',a:120},{k:'fs',a:30}],rel:[['n','lt','g','the normal force (mg cos θ) is smaller than the gravitational force.'],['fs','lt','g','the friction force (mg sin θ) is smaller than the gravitational force.']],
 sol:[{k:'g',a:270,l:90},{k:'n',a:120,l:78},{k:'fs',a:30,l:45}],
 exp:'Gravity acts straight down. The normal force is perpendicular to the surface. The block would slide down the incline without friction, so static friction points up the incline. With zero acceleration, the three forces add to zero.'},
{id:'d2',title:'Block sliding up a rough incline',scene:incline({vel:1}),guide:30,
 prompt:'A block was pushed and released. It is now sliding up a rough incline that rises to the right. Draw the forces on the block.',
 req:[{k:'g',a:270},{k:'n',a:120},{k:'fk',a:210}],rel:[['n','lt','g','the normal force (mg cos θ) is smaller than the gravitational force.']],
 sol:[{k:'g',a:270,l:90},{k:'n',a:120,l:78},{k:'fk',a:210,l:40}],
 exp:'The hand is gone, so there is no push. Kinetic friction opposes the sliding, so it points down the incline. Both friction and the component of gravity along the incline slow the block.'},
{id:'d3',title:'Cart at the top of a hill',scene:SC.hill,guide:0,
 prompt:'A cart coasts over the top of a rounded hill and stays on the track. Friction is negligible. Draw the forces on the cart at the very top.',
 req:[{k:'g',a:270},{k:'n',a:90}],rel:[['n','lt','g','the net force must point down, toward the center of the circle, so the normal force is smaller than gravity.']],
 sol:[{k:'g',a:270,l:90},{k:'n',a:90,l:55}],
 exp:'The center of the circular path is below the cart, so the acceleration and the net force point down. Gravity must be larger than the normal force.'},
{id:'d4',title:'Ball at the bottom of a vertical circle',scene:SC.bottom,guide:0,
 prompt:'A ball on a string moves in a vertical circle. Draw the forces on the ball at the lowest point.',
 req:[{k:'t',a:90},{k:'g',a:270}],rel:[['t','gt','g','the net force must point up, toward the center, so the tension is larger than gravity.']],
 sol:[{k:'t',a:90,l:100},{k:'g',a:270,l:60}],
 exp:'The center is above the ball, so the net force points up. The tension must be larger than the gravitational force by mv²/r.'},
{id:'d5',title:'Coin on a spinning turntable',scene:SC.turn,guide:0,
 prompt:'A coin rides on a turntable without slipping. In this side view, the center of the turntable is to the right of the coin. Draw the forces on the coin.',
 req:[{k:'g',a:270},{k:'n',a:90},{k:'fs',a:0}],rel:[['n','eq','g','there is no vertical acceleration, so the normal force and gravity are equal.']],
 sol:[{k:'g',a:270,l:70},{k:'n',a:90,l:70},{k:'fs',a:0,l:50}],
 exp:'Static friction is the only horizontal force, and it points toward the center of the circle. It is the centripetal force. Nothing pushes the coin outward.'},
{id:'d6',title:'Block on a spring in an accelerating elevator',scene:SC.elev,guide:0,
 prompt:'A block hangs from a spring attached to the ceiling of an elevator that is accelerating upward. The block is at rest relative to the elevator. Draw the forces on the block.',
 req:[{k:'sp',a:90},{k:'g',a:270}],rel:[['sp','gt','g','the block accelerates upward with the elevator, so the spring force is larger than gravity.']],
 sol:[{k:'sp',a:90,l:95},{k:'g',a:270,l:65}],
 exp:'The block shares the elevator’s upward acceleration, so the net force on it points up. The spring stretches further than it would at rest.'},
{id:'d7',title:'Block pulled across a rough table',scene:SC.table,guide:0,
 prompt:'Block A slides to the right across a rough table, speeding up, pulled by a string connected to hanging block B. Draw the forces on block A.',
 req:[{k:'g',a:270},{k:'n',a:90},{k:'t',a:0},{k:'fk',a:180}],rel:[['n','eq','g','there is no vertical acceleration, so the normal force and gravity are equal.'],['t','gt','fk','block A speeds up to the right, so the tension is larger than the kinetic friction.']],
 sol:[{k:'g',a:270,l:65},{k:'n',a:90,l:65},{k:'t',a:0,l:85},{k:'fk',a:180,l:45}],
 exp:'The string pulls block A to the right. Kinetic friction opposes the sliding. The block is speeding up, so the tension is the larger of the two.',
 no:{app:'The string’s pull is tension. Block B does not touch block A, so its weight is not a force on block A.'}},
{id:'d8',title:'Ball in flight',scene:SC.proj,guide:0,
 prompt:'A ball has been thrown and is moving up and to the right. Air resistance is negligible. Draw the forces on the ball.',
 req:[{k:'g',a:270}],rel:[],
 sol:[{k:'g',a:270,l:80}],
 exp:'After the ball leaves the hand, only Earth interacts with it. Gravity is the single force for the whole flight, whichever way the ball is moving.'}
];

/* ---------- free-response data ---------- */


  /* ---------- study guide ---------- */
const STUDY=`
<section class="card guide">
<h2>How to use this page before the final</h2>
<ul>
<li><b>Start with one timed test.</b> In the Multiple choice tab, take the Full practice final in exam mode. It gives the Results tab a baseline of what you know.</li>
<li><b>Practice a little every day.</b> Open <a href="#adaptive">Adaptive practice</a> and choose “My weak topics from past results”. It keeps asking about each topic until you get three in a row, and it brings back the questions you miss.</li>
<li><b>Check yourself under time pressure every few days.</b> In the Multiple choice tab, take a Half-length exam or a Quick check. Each one draws questions you have not seen yet, and some come with new numbers every time.</li>
<li><b>Follow up on every test.</b> Start one of “Your next quizzes” in the Multiple choice tab. They aim at the topics you missed and the topics those depend on.</li>
<li><b>Get used to your class’s question formats.</b> In the Multiple choice tab, choose “Class-style test” (All, Unit 1 or Unit 2). It uses the formats of your class quizzes: three-choice questions, table choices, “select all that apply”, and “we cannot determine” choices.</li>
<li><b>Leave time for the written part.</b> Do the free-body diagrams and at least one free-response question of each type, including the class-style ones, and score them against the guides.</li>
</ul>
</section>
<section class="card guide">
<h2>What to expect on the exam</h2>
<ul>
<li>Nobody outside your teacher knows the exact questions. The list below is what AP-style tests ask again and again on these two units, so it is where to spend your time.</li>
<li>Most questions are about reasoning, not arithmetic. Expect “what happens if the mass doubles”, “which graph”, “which diagram”, “derive an expression” and “justify your answer”.</li>
<li>Free-response questions come in four types: Mathematical Routines, Translation Between Representations, Experimental Design and Analysis, and Qualitative/Quantitative Translation.</li>
</ul>
<h3>Question types that keep coming up</h3>
<ul>
<li>Read or sketch position, velocity and acceleration graphs, and convert one into another.</li>
<li>Projectile launched horizontally or at an angle: compare times, ranges and velocity components.</li>
<li>Draw a free-body diagram, then write Newton’s second law along the direction of acceleration.</li>
<li>Connected objects: two blocks and a string, a hanging block, an incline, blocks in contact.</li>
<li>Elevator and scale readings, or a spring in an elevator.</li>
<li>Static against kinetic friction, and the “just about to slip” condition.</li>
<li>Top and bottom of a vertical circle, a car on a flat curve, a ball on a string, a conical pendulum.</li>
<li>Scaling with Newton’s law of gravitation, orbital speed and period.</li>
<li>Where the center of mass is and how it moves when only internal forces act.</li>
<li>A lab: describe a procedure, choose what to graph for a straight line, and get a quantity from the slope.</li>
</ul>
</section>

<section class="card guide" id="sg-u1">
<h2>Unit 1: Kinematics</h2>
<h3>1.1 Scalars and vectors</h3>
<ul><li>Distance and speed are scalars. Displacement, velocity and acceleration are vectors. In one dimension the sign gives the direction.</li>
<li>Displacement is the change in position, Δ${v('x')} = ${v('x')} − ${v('x','0')}. It can be zero when the distance is not.</li></ul>
<h3>1.2 Displacement, velocity and acceleration</h3>
<ul><li>Average velocity is Δ${v('x')}/Δ${v('t')}. Average speed is distance/Δ${v('t')}. Average acceleration is Δ${v('v')}/Δ${v('t')}.</li>
<li>For constant acceleration: <span class="eq">v = v₀ + at</span>, <span class="eq">x = x₀ + v₀t + ½at²</span>, <span class="eq">v² = v₀² + 2a(x − x₀)</span>.</li>
<li>An object speeds up when velocity and acceleration have the same sign, and slows down when the signs are opposite.</li>
<li>In free fall the acceleration is ${v('g')} downward for the whole flight, including the top.</li>
<li>From rest, distance is proportional to ${v('t')}² and to ${v('v')}².</li></ul>
<h3>1.3 Representing motion</h3>
<ul><li>Position–time graph: slope is velocity. A curve means the velocity is changing.</li>
<li>Velocity–time graph: slope is acceleration, and the area under it is displacement. Area below the axis is negative displacement.</li>
<li>Acceleration–time graph: the area is the change in velocity.</li></ul>
<h3>1.4 Reference frames and relative motion</h3>
<ul><li>Velocities add: the velocity of A relative to C equals A relative to B plus B relative to C.</li>
<li>Observers moving at constant velocity relative to each other measure different velocities but the same acceleration.</li>
<li>Crossing a river: the time to cross depends only on the velocity component across the river.</li></ul>
<h3>1.5 Motion in two dimensions</h3>
<ul><li>Treat horizontal and vertical motion separately. They share only the time.</li>
<li>Projectile: ${v('a','x')} = 0, so ${v('v','x')} is constant. ${v('a','y')} = −${v('g')}, so ${v('v','y')} changes steadily.</li>
<li>Time in the air is set by the vertical motion. At the top, ${v('v','y')} = 0 but the projectile still has its horizontal velocity.</li>
<li>Launch angles that add to 90° give the same range on level ground.</li></ul>
<div class="trapbox"><b>Unit 1 traps.</b> Zero velocity does not mean zero acceleration. Negative acceleration does not always mean slowing down. Average speed is not the average of two speeds unless the times are equal. A dropped object and one fired horizontally from the same height land at the same time. The distance covered in the second second of a fall is 3 times the first, not 4 times.</div>
</section>

<section class="card guide" id="sg-u2">
<h2>Unit 2: Force and translational dynamics</h2>
<h3>2.1 Systems and center of mass</h3>
<ul><li><span class="eq">x<sub>cm</sub> = (m₁x₁ + m₂x₂ + …) / (m₁ + m₂ + …)</span>. It lies closer to the larger mass.</li>
<li>Only external forces change the motion of the center of mass: <span class="eq">a<sub>cm</sub> = F<sub>net,external</sub> / m<sub>total</sub></span>. Internal forces cancel in pairs.</li></ul>
<h3>2.2 Forces and free-body diagrams</h3>
<ul><li>Every force needs an object that exerts it: gravity, normal, tension, friction, spring, or a named push or pull.</li>
<li>Draw the object as a dot. Arrows start on the dot and point away. Draw whole forces, not components, and make the relative lengths sensible.</li>
<li>Never draw “centripetal force”, “force of motion”, “${v('ma')}” or velocity on a free-body diagram.</li>
<li>The normal force is perpendicular to the surface and is not always ${v('mg')}. On an incline it is ${v('mg')} cos ${v('θ')}. A pull at an angle changes it.</li></ul>
<h3>2.3 Newton’s third law</h3>
<ul><li>Forces come in pairs: A on B and B on A. They are equal in size, opposite in direction, the same type, and act on different objects.</li>
<li>They are equal even when the objects accelerate or have different masses.</li></ul>
<h3>2.4 Newton’s first law</h3>
<ul><li>Zero net force means constant velocity, which includes rest. Motion does not need a force. A change in motion does.</li></ul>
<h3>2.5 Newton’s second law</h3>
<ul><li><span class="eq">a = F<sub>net</sub> / m</span>, in the direction of the net force. Choose axes along the acceleration.</li>
<li>For connected objects, treat them as one system to find the acceleration, then isolate one object to find the tension or contact force.</li>
<li>Scale reading is the normal force. It is above ${v('mg')} when the acceleration is upward and below ${v('mg')} when it is downward, whichever way the elevator moves.</li>
<li>On an incline: ${v('mg')} sin ${v('θ')} along the surface, ${v('mg')} cos ${v('θ')} perpendicular to it.</li></ul>
<h3>2.6 Gravitational force</h3>
<ul><li><span class="eq">F<sub>g</sub> = G m₁m₂ / r²</span> and <span class="eq">g = GM / r²</span>, with ${v('r')} measured from center to center.</li>
<li>Astronauts in orbit are not beyond gravity. They are in free fall, so nothing pushes on them.</li>
<li>Inertial mass (resistance to acceleration) and gravitational mass (strength of the gravitational pull) are equal.</li></ul>
<h3>2.7 Kinetic and static friction</h3>
<ul><li>Static friction adjusts to whatever is needed, up to a maximum: <span class="eq">f<sub>s</sub> ≤ μ<sub>s</sub> F<sub>N</sub></span>. Kinetic friction is <span class="eq">f<sub>k</sub> = μ<sub>k</sub> F<sub>N</sub></span>.</li>
<li>Friction opposes sliding, or the tendency to slide, between two surfaces. It can point in the direction of motion, as it does on a walking shoe or on a crate riding on a truck.</li>
<li>Friction does not depend on contact area or sliding speed.</li>
<li>A block stays on an incline when tan ${v('θ')} ≤ ${v('μ','s')}.</li></ul>
<h3>2.8 Spring forces</h3>
<ul><li>Hooke’s law: the spring force has magnitude <span class="eq">k|Δx|</span>, measured from the relaxed length, and points back toward the relaxed position.</li>
<li>The slope of a force–stretch graph is the spring constant.</li>
<li>Springs side by side (parallel) add: <span class="eq">k<sub>eq</sub> = k₁ + k₂</span>. Springs end to end (series) are softer: <span class="eq">1/k<sub>eq</sub> = 1/k₁ + 1/k₂</span>. Half a spring has twice the spring constant.</li></ul>
<h3>2.9 Circular motion and orbits</h3>
<ul><li>Centripetal acceleration is <span class="eq">a<sub>c</sub> = v² / r</span>, toward the center. The net force toward the center is <span class="eq">mv² / r</span>, and real forces supply it.</li>
<li>Speed around a circle: <span class="eq">v = 2πr / T</span>.</li>
<li>Vertical circle, bottom: tension or normal force minus ${v('mg')} equals ${v('mv')}²/${v('r')}. Top of the inside of a loop: normal force plus ${v('mg')} equals ${v('mv')}²/${v('r')}. The minimum speed at the top is √(${v('gr')}).</li>
<li>Top of a hill: ${v('mg')} minus the normal force equals ${v('mv')}²/${v('r')}.</li>
<li>Flat curve: static friction is the centripetal force, so the top speed is √(${v('μ','s')}${v('gr')}), whatever the mass.</li>
<li>Orbits: <span class="eq">v = √(GM / r)</span> and <span class="eq">T² = 4π²r³ / (GM)</span>. Neither depends on the satellite’s mass.</li>
<li>Banked curves are part of this topic in the official course outline. They are left out here because your class has not covered them.</li></ul>
<div class="trapbox"><b>Unit 2 traps.</b> Static friction equals ${v('μ','s')}${v('F','N')} only at the point of slipping. The tension in a string is not the hanging weight when the system accelerates. A normal force and a weight are never a third-law pair. At the top of a loop at minimum speed the net force is ${v('mg')}, not zero. A height of ${v('R')} above the surface is a distance of 2${v('R')} from the center. A spring scale between two equal weights reads one weight.</div>
</section>

<section class="card guide" id="sg-frq">
<h2>Writing free-response answers</h2>
<ul>
<li><b>Derive:</b> start from a fundamental equation such as Newton’s second law, and show each step in symbols. Give the answer in the quantities the question names.</li>
<li><b>Justify or explain:</b> state the claim, name the physics principle, and connect the two. A correct claim with no reasoning earns little.</li>
<li><b>Sketch a graph:</b> get the shape, the intercepts and the key values right. Label the axes.</li>
<li><b>Experimental design:</b> say what you measure, with what tool, what you change, and that you repeat trials. Choose the graph that gives a straight line and say what the slope means.</li>
<li><b>Functional dependence:</b> when asked whether an equation makes sense, say how the result changes when one quantity increases, and why that is physically reasonable.</li>
</ul>
</section>`;

/* ---------- state ---------- */


  function hero(eyebrow, title, lede) {
    var h1 = h('h1', { text: title })
    return { el: h('header', { class: 'hero' }, h('p', { class: 'eyebrow', text: eyebrow }), h1, lede ? h('p', { class: 'lede', text: lede }) : null), h1: h1 }
  }
  function html(cls, markup) { var d = document.createElement('div'); if (cls) d.className = cls; d.innerHTML = markup; return d } // trusted markup written for this site only

  // ======================================================================
  // Adaptive practice
  // ======================================================================
  var AD_NEED = 3, LVL = ['', 'Level 1 of 3', 'Level 2 of 3', 'Level 3 of 3']
  function B() { return S().B }
  function bank() { return Object.keys(B().q).map(function (id) { return B().q[id] }) }
  function topicIds() { return B().topics.map(function (t) { return t.id }) }
  // 'all' is the final's units (Units 1 and 2); 'course' is every unit with practice questions
  function finalIds() { return topicIds().filter(function (k) { return Engine.UNITS.indexOf(B().topic[k].unit) >= 0 }) }
  function qOf(id) { return B().q[id] || null }
  /** The latest result for a question: {ok} or null when it has never been answered. */
  function hist(id) { var s = S().state.seen[id]; return s && s.n ? { ok: s.lastOk !== false } : null }
  /** Per topic: questions answered, how many right on the latest try, and the ids still wrong. */
  function mastery() {
    var st = {}, seen = S().state.seen
    Object.keys(seen).forEach(function (id) {
      var q = qOf(id), s = seen[id]
      if (!q || !s.n) return
      var r = st[q.topic] = st[q.topic] || { n: 0, ok: 0, miss: [] }
      r.n++; if (s.lastOk !== false) r.ok++; else r.miss.push(id)
    })
    return st
  }
  function adNew() { return { v: 2, scope: 'all', list: finalIds(), cur: null, perm: null, rev: false, pick: null, elim: [], checked: false, res: null, n: 0, ok: 0, tp: {}, seen: {}, review: [], free: false, note: '' } }
  function ad() {
    var st = S().state, A = st.ad
    var ok = A && typeof A === 'object' && A.tp && Array.isArray(A.list) && A.list.length && A.list.every(function (t) { return B().topic[t] })
    if (!ok) A = st.ad = adNew()
    if (A.v !== 2) { A.v = 2; A.pick = null; A.checked = false; A.res = null; A.perm = null; A.elim = [] } // carried over from the earlier version
    A.review = (A.review || []).filter(function (r) { return qOf(r.id) })
    A.elim = A.elim || []; A.seen = A.seen || {}
    if (A.cur && !qOf(A.cur)) { A.cur = null; A.checked = false }
    return A
  }
  function save() { App.saveState() }
  function adOwed(A, t) { return A.review.some(function (r) { var q = qOf(r.id), hh = hist(r.id); return q && q.topic === t && !(hh && hh.ok) }) }
  function adT(t) { var c = S().state.ad, A = c && typeof c === 'object' && c.tp ? c : ad(); return A.tp[t] || (A.tp[t] = { streak: 0, lvl: 0, n: 0, ok: 0, last: -1, done: false }) } // never resets a list that is being rebuilt
  function adList(sc) {
    var ks = topicIds()
    var um = /^u([1-8])$/.exec(sc)
    if (um) return ks.filter(function (k) { return B().topic[k].unit === +um[1] })
    if (sc === 'all') return finalIds()
    if (sc === 'course') return ks
    if (sc === 'weak') { var st = mastery(); return ks.filter(function (k) { return st[k] && st[k].miss.length }) }
    return B().topic[sc] ? [sc] : ks
  }
  function adTopic(A, prev) {
    var st = mastery(), open = A.list.filter(function (t) { return A.free || !adT(t).done })
    if (!open.length) return null
    var cand = open.length > 1 ? open.filter(function (t) { return t !== prev }) : open
    var acc = function (t) { return st[t] ? st[t].ok / st[t].n : 0.6 }
    return cand.sort(function (a, b) { return adT(a).last - adT(b).last || acc(a) - acc(b) || a.localeCompare(b) })[0]
  }
  function adQuestion(A, t) {
    var T = adT(t)
    if (!T.lvl) { var r = mastery()[t]; T.lvl = r && r.n >= 3 && r.ok / r.n >= 0.8 ? 2 : 1 }
    var held = A.review.map(function (r) { return r.id })
    var pool = bank().filter(function (q) { return q.topic === t && q.id !== A.cur && held.indexOf(q.id) < 0 })
    if (!pool.length) pool = bank().filter(function (q) { return q.topic === t && q.id !== A.cur })
    if (!pool.length) return null
    return pool.map(function (q) { var hh = hist(q.id); return [(A.seen[q.id] || 0) * 100 + Math.abs(q.difficulty - T.lvl) * 10 + (hh && hh.ok ? 4 : 0) + Math.random(), q.id] }).sort(function (a, b) { return a[0] - b[0] })[0][1]
  }
  /** Results from tests feed the repeat list: a question whose latest answer is wrong comes back here (one correct answer clears it) and reopens its topic. */
  function adSync(A) {
    A.review = A.review.filter(function (r) { var hh = hist(r.id); return qOf(r.id) && !(r.src === 't' && hh && hh.ok) })
    var k = 0, reopen = function (t) { var T = adT(t); T.streak = 0; T.done = false }
    A.review.forEach(function (r) {
      var hh = hist(r.id)
      if (r.src === 't' || r.stage < 1 || !hh || hh.ok) return
      r.src = 't'; r.due = A.n + 1 + 2 * k++; reopen(qOf(r.id).topic)
    })
    var have = A.review.map(function (r) { return r.id })
    bank().forEach(function (q) { var hh = hist(q.id); if (!hh || hh.ok || have.indexOf(q.id) >= 0) return; A.review.push({ id: q.id, due: A.n + 1 + 2 * k++, stage: 1, src: 't' }); reopen(q.topic) })
    Object.keys(A.tp).forEach(function (t) { if (A.tp[t].done && adOwed(A, t)) A.tp[t].done = false })
    if (k) A.end = false
    if (A.cur && !A.checked && qOf(A.cur)) {
      var on = A.review.some(function (r) { return r.id === A.cur })
      if (A.rev && !on) A.cur = null; else if (!A.rev && on) A.rev = true
    }
  }
  function adSetList(A) {
    var list
    A.note = ''
    if (A.scope === 'weak') {
      var now = adList('weak'), old = Array.isArray(A.wk) ? A.wk : []
      A.wk = topicIds().filter(function (t) { return now.indexOf(t) >= 0 || (old.indexOf(t) >= 0 && !adT(t).done) })
      list = A.wk
      if (!list.length) { list = finalIds(); var every = B().units.length > Engine.UNITS.length ? 'every Unit 1 and 2 topic' : 'every topic'; A.note = Object.keys(S().state.seen).length ? 'None of your latest answers is wrong, so there are no weak topics right now. This is using ' + every + ' instead.' : 'You have no results yet, so this is using ' + every + '. Take a test in the Multiple choice tab to find your weak topics.' }
    } else list = adList(A.scope)
    if (list.join() !== A.list.join()) { A.list = list; A.end = false; A.free = false }
  }
  function permFor(q) {
    var n = q.choices.length, p = []
    for (var i = 0; i < n; i++) p.push(i)
    var s = S().state.seen[q.id]
    if (s && s.n && !q.ordered) p = Engine.shuffle(p, Engine.rng((Math.random() * 4294967295) >>> 0))
    return p
  }
  function adAdvance() {
    var A = ad(), prev = A.lastT || (A.cur && qOf(A.cur) ? qOf(A.cur).topic : null), last = A.lastId || A.cur
    A.pick = null; A.elim = []; A.checked = false; A.rev = false; A.res = null; A.end = false
    var inSet = function (r) { var q = qOf(r.id); return q && A.list.indexOf(q.topic) >= 0 }
    var mine = A.review.filter(function (r) { return r.id !== A.cur && r.id !== last && inSet(r) }).sort(function (a, b) { return a.due - b.due })
    var t = adTopic(A, prev), pool = t ? mine.filter(function (r) { return r.due <= A.n }) : mine
    var rp = pool.filter(function (r) { return qOf(r.id).topic !== prev })[0]
    if (!rp && t && !adT(t).done && adT(t).streak >= AD_NEED) rp = mine.filter(function (r) { var hh = hist(r.id); return qOf(r.id).topic === t && !(hh && hh.ok) })[0]
    if (!rp && (!t || t === prev)) rp = pool[0]
    if (!rp && !t) {
      var j = -1
      A.review.forEach(function (r, i) { if (r.id === last && inSet(r)) j = i })
      if (j >= 0) { if (A.lastOk) A.review.splice(j, 1); else rp = A.review[j] }
    }
    if (rp) { A.cur = rp.id; A.rev = true }
    else { A.cur = t ? adQuestion(A, t) : null; if (!A.cur) A.end = true }
    A.perm = A.cur ? permFor(qOf(A.cur)) : null
  }
  function item(A) { var q = qOf(A.cur); return { id: q.id, topic: q.topic, unit: q.unit, set: q.set, perm: A.perm && A.perm.length === q.choices.length ? A.perm : permFor(q) } }
  /** Folds one adaptive answer into the shared record, the same way a test question counts. */
  function recordOne(q, ok) {
    var st = S().state, day = Math.floor(Date.now() / 86400000), s = st.seen[q.id] || (st.seen[q.id] = { n: 0, c: 0 })
    s.n++; if (ok) s.c++; s.last = day; s.lastOk = ok
    var ts = st.topics[q.topic] || (st.topics[q.topic] = { a: 0, c: 0, recent: [] })
    ts.a++; if (ok) ts.c++; else ts.lastMiss = day
    ts.last = day
    ts.recent.push(ok ? 1 : 0); if (ts.recent.length > 8) ts.recent.shift()
  }
  App.recordOne = recordOne
  var adAt = 0
  function adCheck() {
    var A = ad(), q = qOf(A.cur)
    if (!q || A.checked || !App.chose(A.pick)) return
    var it = item(A), ok = Engine.isRight(it, A.pick), T = adT(q.topic), ri = -1
    A.review.forEach(function (r, i) { if (r.id === q.id) ri = i })
    var rep = A.rev && ri >= 0
    T.lvl = T.lvl || 1
    A.checked = true; A.n++; T.n++; T.last = A.n; if (ok) { A.ok++; T.ok++ }
    A.seen[q.id] = (A.seen[q.id] || 0) + 1
    recordOne(q, ok)
    A.lastT = q.topic; A.lastId = q.id; A.lastOk = ok
    var cleared = false, justDone = false
    if (ok && rep) {
      if (!T.done && T.streak >= AD_NEED && !adOwed(A, q.topic)) { T.done = true; justDone = true }
      var r = A.review[ri], more = A.free || A.list.some(function (t) { return !adT(t).done }) || A.review.some(function (x) { var xq = qOf(x.id); return x !== r && xq && A.list.indexOf(xq.topic) >= 0 })
      if (r.stage >= 1 || !more) { A.review.splice(ri, 1); cleared = true } else { r.stage = 1; r.due = A.n + 8 }
    } else if (ok) { T.streak++; T.lvl = Math.min(3, T.lvl + 1); if (!T.done && T.streak >= AD_NEED && !adOwed(A, q.topic)) { T.done = true; justDone = true } }
    else {
      T.streak = 0; T.done = false; T.lvl = Math.max(1, T.lvl - 1)
      if (ri >= 0) { A.review[ri].stage = 0; A.review[ri].due = A.n + 3; delete A.review[ri].src } else A.review.push({ id: q.id, due: A.n + 3, stage: 0 })
    }
    A.res = { ok: ok, rep: rep, cleared: cleared, justDone: justDone, streak: T.streak, done: T.done }
    adAt = Date.now()
    save()
  }

  App.views.adaptive = function (el) {
    var A = ad(), pend = S().state.adScope
    if (pend) { // asked for from another tab (practice on the topic of a question someone asked)
      delete S().state.adScope
      // a checked question stays on screen; Next then moves into the topic. A topic mastered earlier opens for free practice.
      if (B().topic[pend]) { A.free = !!adT(pend).done; A.scope = pend; A.wk = null; A.end = false; if (!A.checked) A.cur = null } // adSetList below rebuilds the topic list
    }
    adSync(A); adSetList(A)
    if (!A.checked && !A.end && (!A.cur || !qOf(A.cur) || A.list.indexOf(qOf(A.cur).topic) < 0)) adAdvance()
    if (A.cur && (!A.perm || A.perm.length !== qOf(A.cur).choices.length)) A.perm = permFor(qOf(A.cur))
    save()
    var page = h('div', { class: 'page fade-in' }), hd = hero('Practice', 'Adaptive practice', null)
    page.appendChild(hd.el)
    var q = A.cur ? qOf(A.cur) : null, done = A.list.filter(function (t) { return adT(t).done }).length
    var waiting = A.review.filter(function (r) { var rq = qOf(r.id); return rq && A.list.indexOf(rq.topic) >= 0 }).length

    // topic picker and counts
    var sel = h('select', { id: 'ad-scope', onchange: function () { scope(sel.value) } })
    var manyU = B().units.length > Engine.UNITS.length
    ;[['all', (manyU ? 'Units 1 and 2, your final (' : 'Both units (') + finalIds().length + ' topics)']].concat(B().units.map(function (u) { return ['u' + u.unit, 'Unit ' + u.unit + ' only' + (manyU ? ': ' + u.name : '')] }), manyU ? [['course', 'All units (' + topicIds().length + ' topics)']] : [], [['weak', 'My weak topics from past results']]).forEach(function (o) { sel.appendChild(h('option', { value: o[0], text: o[1] })) })
    var grp = h('optgroup', { label: 'One topic' })
    B().topics.forEach(function (t) { grp.appendChild(h('option', { value: t.id, text: t.id + ' ' + t.name })) })
    sel.appendChild(grp)
    sel.value = A.scope
    page.appendChild(h('section', { class: 'card stack' },
      h('div', { class: 'row ad-top' },
        h('label', { class: 'field ad-field', for: 'ad-scope' }, h('span', { class: 'label', text: 'Topics to practice' }), sel),
        h('span', { class: 'spacer' }),
        h('div', { class: 'ad-stat' }, h('span', { class: 'fine', text: 'Topics mastered' }), h('b', { text: done + ' of ' + A.list.length })),
        h('div', { class: 'ad-stat' }, h('span', { class: 'fine', text: 'Answered here' }), h('b', { text: A.n + (A.n ? ', ' + Math.round(A.ok / A.n * 100) + '% correct' : '') }))),
      h('p', { class: 'fine', style: { margin: 0, 'max-width': '80ch' }, text: 'Each question is chosen from what you have got right and wrong so far. A topic is mastered after ' + AD_NEED + ' correct answers in a row and once you have got right every question you missed in it. The questions get harder as you get them right. A question you miss, here or in a test, comes back a few questions later. Every answer here also counts in your Results. There is no timer here.' })))
    if (A.note) page.appendChild(h('div', { class: 'note', style: { 'margin-top': '14px' }, text: A.note }))

    if (q) {
      var it = item(A), r = A.res, sheet = h('article', { class: 'sheet', style: { 'margin-top': '16px' } })
      sheet.appendChild(h('div', { class: 'row ad-chips' }, h('span', { class: 'chip', text: LVL[q.difficulty] || '' }), A.rev ? h('span', { class: 'chip chip-warn', text: 'Repeat of a question you missed' }) : null))
      var elim = {}
      A.elim.forEach(function (p) { elim[p] = 1 })
      sheet.appendChild(App.renderQuestion({ item: it, index: A.checked ? A.n - 1 : A.n, answer: A.pick === null ? undefined : A.pick, reveal: A.checked, elim: elim, showMeta: true,
        onPick: A.checked ? null : function (pos) { A.pick = App.togglePick(it, A.pick === null ? undefined : A.pick, pos); if (A.pick === undefined) A.pick = null; var k = A.elim.indexOf(pos); if (k >= 0) A.elim.splice(k, 1); save(); App.rerender(true); focusChoice(pos) },
        onElim: A.checked ? null : function (pos) { var k = A.elim.indexOf(pos); if (k >= 0) A.elim.splice(k, 1); else { A.elim.push(pos); if (A.pick !== null && (A.pick === pos || (Array.isArray(A.pick) && A.pick.indexOf(pos) >= 0))) { A.pick = App.togglePick(it, A.pick, pos); if (A.pick === undefined) A.pick = null } } save(); App.rerender(true) } }))
      if (A.checked && r) {
        var left = AD_NEED - r.streak
        var msg = !r.ok ? 'Incorrect. This topic goes back to zero in a row, and this question will come back after three more questions. Read the method below before you move on.'
          : r.rep ? (r.cleared ? 'Correct. This question is now off your repeat list.' : 'Correct. This question will come back once more later to check that the method has stuck.') + (r.justDone ? ' You already had ' + AD_NEED + ' in a row, so topic ' + q.topic + ' is now mastered.' : ' Repeats do not count toward the ' + AD_NEED + ' in a row.')
            : r.justDone ? 'Correct. That is ' + AD_NEED + ' in a row, so topic ' + q.topic + ' is now mastered.'
              : r.done ? 'Correct. Topic ' + q.topic + ' stays mastered.'
                : r.streak >= AD_NEED ? 'Correct. That is ' + r.streak + ' in a row. To master topic ' + q.topic + ', you also need to get right the question you missed in it, which comes back soon.'
                  : 'Correct. That is ' + r.streak + ' in a row on this topic, with ' + left + ' more to master it.'
        sheet.appendChild(h('div', { class: 'note ' + (r.ok ? 'note-good' : 'note-warn'), role: 'status', style: { 'margin-top': '14px' }, text: msg }))
        sheet.appendChild(App.renderExplain({ item: it, answer: A.pick }))
      }
      sheet.appendChild(h('div', { class: 'q-actions' },
        A.checked ? UI.btn('Next question', { kind: 'primary', iconEnd: 'right', onclick: next }) : UI.btn('Check answer', { kind: 'primary', icon: 'check', disabled: !App.chose(A.pick), onclick: check }),
        h('span', { class: 'kbd-hint' }, 'Keys: ', h('kbd', { text: 'A' }), '–', h('kbd', { text: 'D' }), ' choose, ', h('kbd', { text: 'Enter' }), ' check, then next')))
      page.appendChild(sheet)
    } else {
      page.appendChild(h('section', { class: 'card stack', style: { 'margin-top': '16px' } },
        h('h2', { text: A.list.length === 1 ? 'This topic is mastered' : 'Every topic in this set is mastered' }),
        h('p', { style: { margin: 0, 'max-width': '72ch' }, text: 'You answered ' + AD_NEED + ' in a row correctly on ' + (A.list.length === 1 ? 'this topic' : 'each topic') + '. That shows the method works when you have time to think. The next check is whether it holds under time pressure, so take a timed test, or choose a different set of topics above.' }),
        h('div', { class: 'row' }, h('a', { class: 'btn btn-primary', href: '#quiz', text: 'Go to the timed tests' }),
          UI.btn('Keep practising these topics', { onclick: function () { A.free = true; A.end = false; adAdvance(); save(); App.rerender() } }), h('a', { class: 'btn', href: '#results', text: 'See results' }))))
    }

    // mastery board
    page.appendChild(h('section', { class: 'section' }, h('div', { class: 'section-head' }, h('h2', { text: 'Mastery board' })),
      h('div', { class: 'card' },
        h('div', { class: 'board' }, A.list.map(function (t) {
          var T = adT(t), tp = B().topic[t]
          return h('div', { class: 'brow' + (q && q.topic === t ? ' cur' : '') }, h('span', { class: 'nm', text: t + ' ' + tp.name }),
            T.done ? h('span', { class: 'chip chip-good', text: 'Mastered' }) : h('span', { class: 'pips', role: 'img', 'aria-label': Math.min(T.streak, AD_NEED) + ' of ' + AD_NEED + ' in a row' }, [0, 1, 2].map(function (i) { return h('i', { class: i < T.streak ? 'on' : '' }) })),
            h('span', { class: 'ct fine', text: T.ok + ' of ' + T.n }))
        })),
        h('p', { class: 'fine', style: { 'margin-top': '12px' }, text: 'Filled dots are correct answers in a row. The numbers are correct answers out of questions asked here.' + (waiting ? ' ' + waiting + ' missed question' + (waiting === 1 ? '' : 's') + ' waiting to come back.' : '') }),
        h('div', { class: 'row row-end' }, UI.btn('Reset adaptive progress', { cls: 'btn-sm', onclick: function () {
          UI.confirm('Erase adaptive progress?', 'Your mastery board and repeat list start over. Your test results are kept.', 'Erase', true).then(function (yes) { if (yes) { S().state.ad = adNew(); save(); App.rerender() } })
        } })))))
    page.appendChild(App.footer())
    el.appendChild(page)

    function focusChoice(pos) { setTimeout(function () { var b = document.querySelector('.choice[data-pos="' + pos + '"]'); if (b && !b.disabled) b.focus() }, 0) }
    function check() { adCheck(); App.rerender(true); setTimeout(function () { var vd = document.querySelector('.verdict'); if (vd && vd.scrollIntoView) vd.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, 0) }
    function next() { if (!A.checked) return; adAdvance(); save(); App.rerender() }
    function scope(sc) { A.scope = sc; A.list = []; A.wk = null; adSync(A); adSetList(A); A.free = false; A.end = false; if (!A.checked) A.cur = null; save(); App.rerender(true); setTimeout(function () { var e = document.getElementById('ad-scope'); if (e) e.focus() }, 0) }
    function onKey(ev) {
      if (UI.layerOpen() || ev.metaKey || ev.ctrlKey || ev.altKey) return
      var t = ev.target, tag = t && t.tagName, k = ev.key
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (!q) return
      if (/^[a-d]$/i.test(k) && !A.checked) { var pos = 'abcd'.indexOf(k.toLowerCase()); if (pos < q.choices.length) { var b = document.querySelector('.choice[data-pos="' + pos + '"]'); if (b) b.click() } }
      else if (k === 'Enter' && ((tag !== 'BUTTON' && tag !== 'A' && tag !== 'SUMMARY') || (t.classList && t.classList.contains('choice')))) { if (A.checked) { if (Date.now() - adAt > 400) next() } else check() }
      else return
      ev.preventDefault()
    }
    document.addEventListener('keydown', onKey)
    S().cleanup = function () { document.removeEventListener('keydown', onKey) }
    App.focusHead(hd.h1)
  }

  // ======================================================================
  // Free-body diagrams
  // ======================================================================
  var active = null, dragging = false
  function fbdState() { return S().state.fbd }
  function fst(id) { var f = fbdState(); return f[id] || (f[id] = { forces: {}, res: null, shown: false }) }
  function taskIndex() { var i = S().state.prefs.fbdTask || 0; return i >= 0 && i < TASKS.length ? i : 0 }
  function checkFbd(t, forces) {
    var out = [], ok = true
    var diff = function (a, b) { var d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d }
    t.req.forEach(function (r) {
      var f = forces[r.k], nm = FORCES[r.k].n
      if (!f) { ok = false; out.push([0, 'Missing: ' + nm.toLowerCase() + '.']) }
      else if (diff(f.a, r.a) === 15) { ok = false; out.push([0, nm + ' is close, but its direction is one step off. Check the angle relative to the surface or the vertical.']) }
      else if (diff(f.a, r.a) !== 0) { ok = false; out.push([0, nm + ' is on the diagram but points the wrong way.']) }
      else out.push([1, nm + ': direction correct.'])
    })
    Object.keys(forces).forEach(function (k) {
      if (!t.req.some(function (r) { return r.k === k })) { ok = false; out.push([0, FORCES[k].n + ' does not belong. ' + ((t.no && t.no[k]) || NO[k] || 'No object in this situation exerts that force on the object.')]) }
    })
    ;(t.rel || []).forEach(function (x) {
      var fa = forces[x[0]], fb = forces[x[2]]
      if (!fa || !fb) return
      var r = fa.l / fb.l, good = x[1] === 'lt' ? r <= 0.92 : x[1] === 'gt' ? r >= 1.08 : (r >= 0.85 && r <= 1.18)
      if (!good) ok = false
      out.push([good ? 1 : 0, (good ? 'Arrow lengths correct: ' : 'Check the arrow lengths: ') + x[3]])
    })
    return { ok: ok, out: out }
  }
  App.views.diagrams = function (el) {
    var ti = taskIndex(), t = TASKS[ti], st = fst(t.id)
    var page = h('div', { class: 'page fade-in' }), hd = hero('Practice', 'Free-body diagrams', 'Build each free-body diagram yourself. Pick a force, then drag from the dot in the direction it acts. Arrow length shows the size of the force. Some forces in the list do not belong on any diagram.')
    page.appendChild(hd.el)
    var tasks = h('div', { class: 'tasks', role: 'group', 'aria-label': 'Diagram tasks' }, TASKS.map(function (k, i) {
      var r = fst(k.id).res
      return h('button', { type: 'button', class: (i === ti ? 'cur ' : '') + (r ? (r.ok ? 'ok' : 'no') : ''), 'aria-current': i === ti ? 'true' : null, text: (i + 1) + '. ' + k.title, onclick: function () { S().state.prefs.fbdTask = i; active = null; save(); App.rerender(true) } })
    }))
    page.appendChild(h('section', { class: 'card' }, tasks))
    var chips = h('div', { class: 'fchips' }), rows = h('div'), fb = h('div', { 'aria-live': 'polite' })
    var canvas = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    canvas.setAttribute('class', 'canvas'); canvas.setAttribute('viewBox', '0 0 300 300'); canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Drawing area for the free-body diagram')
    var sheet = h('article', { class: 'sheet', style: { 'margin-top': '16px' } },
      h('div', { class: 'q-head' }, h('h2', { class: 'q-num', text: 'Diagram ' + (ti + 1) + ' of ' + TASKS.length }), h('span', { class: 'chip', text: '2.2 Forces and Free-Body Diagrams' })),
      html('read q-stem', '<p>' + t.prompt + '</p>'), html('figwrap', t.scene),
      h('div', { class: 'fbd-area' }, h('div', null, canvas),
        h('div', { class: 'stack', style: { gap: '12px', 'min-width': 0 } },
          h('div', null, h('div', { class: 'fine', style: { 'margin-bottom': '6px' }, text: '1. Pick a force' }), chips),
          h('div', null, h('div', { class: 'fine', style: { 'margin-bottom': '4px' }, text: '2. Drag from the dot on the diagram, or type an angle (0° is right, 90° is up) and a length. With the keyboard, pressing a force adds it at 0°; then type its angle.' }), rows),
          h('div', { class: 'row' },
            UI.btn('Check diagram', { kind: 'primary', icon: 'check', onclick: function () { st.res = checkFbd(t, st.forces); save(); drawFb(); drawTasks() } }),
            UI.btn('Clear', { onclick: function () { st.forces = {}; st.res = null; st.shown = false; active = null; save(); drawAll() } }),
            UI.btn('Show model diagram', { kind: 'ghost', onclick: function () { st.shown = true; save(); drawFb() } })),
          fb)))
    page.appendChild(sheet)
    var nav = h('div', { class: 'row', style: { 'margin-top': '14px' } },
      UI.btn('Previous diagram', { icon: 'left', disabled: ti === 0, onclick: function () { S().state.prefs.fbdTask = ti - 1; active = null; save(); App.rerender() } }), h('span', { class: 'spacer' }),
      UI.btn('Next diagram', { kind: 'primary', iconEnd: 'right', disabled: ti === TASKS.length - 1, onclick: function () { S().state.prefs.fbdTask = ti + 1; active = null; save(); App.rerender() } }))
    page.appendChild(nav)
    page.appendChild(App.footer())
    el.appendChild(page)

    function drawTasks() { Array.prototype.forEach.call(tasks.children, function (b, i) { var r = fst(TASKS[i].id).res; b.className = (i === ti ? 'cur ' : '') + (r ? (r.ok ? 'ok' : 'no') : '') }) }
    function drawChips() {
      UI.clear(chips)
      Object.keys(FORCES).forEach(function (k) {
        chips.appendChild(h('button', { type: 'button', 'data-k': k, class: (k === active ? 'act ' : '') + (st.forces[k] ? 'placed' : ''), 'aria-pressed': k === active ? 'true' : 'false', text: FORCES[k].n, onclick: function (ev) {
          // a keyboard press (no pointer, so detail is 0) adds the force at once, so its angle and length can be typed
          if (ev && ev.detail === 0 && !st.forces[k]) { active = k; st.forces[k] = { a: 0, l: 60 }; st.res = null; save(); drawAll(); focusIn('#ang-' + k); return }
          active = active === k ? null : k; drawChips(); drawCanvas(); focusIn('.fchips button[data-k="' + k + '"]')
        } }))
      })
    }
    function drawCanvas() {
      var gd = t.guide * Math.PI / 180, dx = 135 * Math.cos(gd), dy = 135 * Math.sin(gd)
      var s = `<line x1="${150 - dx}" y1="${150 + dy}" x2="${150 + dx}" y2="${150 - dy}" class="s-line" stroke-dasharray="5 5"/>`
      if (t.guide) s += `<text x="${150 + dx - 40}" y="${150 - dy + 22}" class="t-sm">surface</text>`
      Object.keys(st.forces).forEach(function (k) { s += fArrow(150, 150, Object.assign({ k: k }, st.forces[k]), k === active ? 'acc' : 'ink') })
      canvas.innerHTML = s + '<circle cx="150" cy="150" r="6" class="f-ink"/>'
    }
    function drawRows() {
      UI.clear(rows)
      var ks = Object.keys(st.forces)
      if (!ks.length) { rows.appendChild(h('p', { class: 'fine', style: { margin: 0 }, text: 'No forces drawn yet.' })); return }
      ks.forEach(function (k) {
        var ang = h('input', { id: 'ang-' + k, type: 'number', step: 15, min: 0, max: 345, value: st.forces[k].a, onchange: function () { var a = ((Math.round(+ang.value / 15) * 15) % 360 + 360) % 360; st.forces[k].a = a; st.res = null; save(); drawCanvas(); drawFb() } })
        var len = h('input', { id: 'len-' + k, type: 'number', step: 10, min: 30, max: 120, value: st.forces[k].l, onchange: function () { st.forces[k].l = Math.max(30, Math.min(120, Math.round(+len.value / 10) * 10 || 60)); st.res = null; save(); drawCanvas(); drawFb() } })
        rows.appendChild(h('div', { class: 'frow' }, h('b', { text: FORCES[k].n }), h('label', { for: 'ang-' + k, text: 'Angle' }), ang, h('label', { for: 'len-' + k, text: 'Length' }), len,
          UI.btn('Remove', { cls: 'btn-sm', onclick: function () { delete st.forces[k]; st.res = null; if (active === k) active = null; save(); drawAll() } })))
      })
    }
    function drawFb() {
      var s = ''
      if (st.res) s += `<div class="note ${st.res.ok ? 'note-good' : 'note-warn'}" style="margin-bottom:8px">${st.res.ok ? 'Correct diagram.' : 'Not quite. Fix the items in red and check again.'}</div><ul class="fb">${st.res.out.map(function (o) { return `<li class="${o[0] ? 'y' : 'n'}">${o[1]}</li>` }).join('')}</ul>`
      if (st.shown || (st.res && st.res.ok)) s += `<div class="model" style="margin-top:12px">${FBD(t.sol, 240)}<p>${t.exp}</p></div>`
      fb.innerHTML = s
    }
    function drawAll() { drawChips(); drawCanvas(); drawRows(); drawFb(); drawTasks() }
    function focusIn(sel) { var e = sheet.querySelector(sel); if (e) e.focus() }
    function upd(e) {
      var r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 300 - 150, y = (e.clientY - r.top) / r.height * 300 - 150
      var a = Math.round(Math.atan2(-y, x) * 180 / Math.PI / 15) * 15
      a = (a + 360) % 360
      var l = Math.max(30, Math.min(120, Math.round(Math.hypot(x, y) / 10) * 10))
      st.forces[active] = { a: a, l: l }; st.res = null; drawCanvas()
    }
    canvas.addEventListener('pointerdown', function (e) {
      if (!active) { fb.innerHTML = '<div class="note note-warn">Pick a force from the list first.</div>'; return }
      dragging = true; try { canvas.setPointerCapture(e.pointerId) } catch (x) {} upd(e); e.preventDefault()
    })
    canvas.addEventListener('pointermove', function (e) { if (dragging) upd(e) })
    var end = function () { if (dragging) { dragging = false; save(); drawChips(); drawRows(); drawFb() } }
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end)
    drawAll()
    App.focusHead(hd.h1)
  }

  // ======================================================================
  // Free response
  // ======================================================================
  App.views.frq = function (el) {
    var b = B(), st = S().state, mode = App.pref('mode') || 'exam'
    var page = h('div', { class: 'page fade-in' }), hd = hero('Practice', 'Free response', 'Write each answer first, in the boxes and on the drawing pads, or on paper. Then score it against the scoring guide and model answer, the way AP readers do. Be strict: a point needs the reasoning, not just the final answer.')
    page.appendChild(hd.el)
    if (S().session && S().session.tab === 'frq') {
      var s = S().session
      page.appendChild(h('section', { class: 'card resume', 'aria-label': 'Free response in progress' },
        h('div', { class: 'grow' }, h('h3', { text: 'Pick up where you left off' }), h('p', { class: 'muted', text: s.title })),
        UI.btn('Resume', { kind: 'primary', iconEnd: 'right', onclick: function () { App.go('exam') } })))
    }
    page.appendChild(h('section', { class: 'card preset preset-main', style: { 'margin-top': '16px' } },
      h('h3', { text: 'Full written section' }),
      h('div', { class: 'meta' }, h('span', { class: 'chip', text: '4 questions' }), h('span', { class: 'chip', text: 'one of each AP type' }), h('span', { class: 'chip', text: UI.fmtMins(4 * Engine.MIN_PER_FRQ) })),
      h('p', { text: 'Mathematical Routines, Translation Between Representations, Experimental Design and Analysis, and Qualitative/Quantitative Translation, timed like the real exam. You score them afterwards.' }),
      UI.btn('Start', { kind: 'primary', iconEnd: 'right', onclick: function () { App.start({ kind: 'frq', title: 'Free-response section', tab: 'frq', ids: [], long: 4, nMcq: 0, mode: 'exam', timed: true, style: 'ap' }) } })))
    var grid = h('div', { class: 'grid grid-cards', style: { 'margin-top': '16px' } })
    b.frqList.forEach(function (f, i) {
      var seen = st.frqSeen[f.id], draft = st.frqDrafts[f.id] || (st.numDrafts && st.numDrafts[f.id]) || f.parts.some(function (p) { return (p.pads || []).some(function (pd) { var k = st.padDrafts[pd.id]; return k && k.length }) })
      grid.appendChild(h('article', { class: 'card frq-card' },
        h('p', { class: 'fine', style: { margin: 0, 'font-weight': 600 }, text: 'Question ' + (i + 1) + ' · ' + f.type }),
        h('h3', { text: f.title }),
        h('div', { class: 'meta' }, h('span', { class: 'chip', text: f.points + ' points' }), h('span', { class: 'chip', text: App.frqUnitLabel(f) }), f.style === 'class' ? h('span', { class: 'chip chip-accent', text: 'class style' }) : null,
          seen && seen.max ? h('span', { class: 'chip ' + (seen.pts / seen.max >= 0.7 ? 'chip-good' : seen.pts / seen.max >= 0.4 ? 'chip-warn' : 'chip-bad'), text: 'Last score ' + seen.pts + ' / ' + seen.max }) : seen ? h('span', { class: 'chip', text: 'Done, not scored' }) : null,
          draft ? h('span', { class: 'chip', text: 'Draft saved' }) : null),
        h('p', { class: 'fine', text: 'Topics: ' + f.topics.map(function (t) { return t + ' ' + (b.topic[t] ? b.topic[t].name : '') }).join(', ') }),
        h('div', { class: 'row' },
          UI.btn('Practice', { kind: 'plain', cls: 'btn-sm', icon: 'edit', title: 'Untimed, then score it', onclick: function () { App.start({ kind: 'frq', title: f.title, tab: 'frq', ids: [], frqIds: [f.id], nMcq: 0, mode: 'study', timed: false }) } }),
          UI.btn('Timed', { kind: 'plain', cls: 'btn-sm', icon: 'clock', title: UI.fmtMins(Engine.MIN_PER_FRQ) + ' on the clock', onclick: function () { App.start({ kind: 'frq', title: f.title, tab: 'frq', ids: [], frqIds: [f.id], nMcq: 0, mode: 'exam', timed: true }) } }))))
    })
    page.appendChild(h('section', { class: 'section' }, h('div', { class: 'section-head' }, h('h2', { text: 'One question at a time' }), h('p', { text: 'Each is scored in your Results, so you can see which parts and topics cost points.' })), grid))
    page.appendChild(App.footer())
    el.appendChild(page)
    App.focusHead(hd.h1)
  }

  // ======================================================================
  // Study guide
  // ======================================================================
  // The unit sections of the study guide come from data/guide.json ({ units: [{ unit, title, weight, overview, topics:
  // [{ id, name, points }], examTypes, traps }] }, written for every unit); the static Unit 1 and 2 sections in STUDY
  // are shown until it loads, or if it cannot.
  var guideData = null
  function loadGuide() {
    if (guideData) return Promise.resolve(guideData)
    return fetch('data/guide.json').then(function (r) { if (!r.ok) throw new Error('guide ' + r.status); return r.json() }).then(function (d) { guideData = (d && d.units) || []; return guideData })
  }
  function guideSection(gd) {
    var B = S().B, fin = gd.unit <= 2, w = gd.weight ? (/exam/.test(gd.weight) ? gd.weight : gd.weight + ' of the AP exam') : ''
    function list(items) { return h('ul', null, (items || []).map(function (x) { return h('li', { rich: x }) })) }
    return h('section', { class: 'card guide', id: 'sg-u' + gd.unit },
      h('h2', null, 'Unit ' + gd.unit + ': ' + gd.title + ' ', h('span', { class: 'chip ' + (fin ? 'chip-warn' : 'chip-accent'), text: fin ? 'On your final' : 'Learn ahead' })),
      w ? h('p', { class: 'fine', text: w }) : null,
      gd.overview ? h('div', { class: 'sg-over', rich: gd.overview }) : null,
      (gd.topics || []).map(function (t) {
        var ready = App.learnReady && App.learnReady(t.id)
        return [h('h3', { class: 'sg-topic' }, h('span', { text: t.id + ' ' + (t.name || (B.topic[t.id] && B.topic[t.id].name) || '') }),
          ready ? h('a', { class: 'btn btn-sm btn-ghost', href: '#learn-' + t.id }, UI.icon('book'), h('span', { text: 'Lesson' })) : null,
          B.notes[t.id] ? UI.btn('Review card', { cls: 'btn-sm btn-ghost', onclick: function () { App.openNote(t.id) } }) : null),
          list(t.points)]
      }),
      gd.examTypes && gd.examTypes.length ? [h('h3', { text: 'Questions that keep coming up' }), list(gd.examTypes)] : null,
      gd.traps && gd.traps.length ? h('div', { class: 'trapbox' }, h('b', { text: 'Unit ' + gd.unit + ' traps.' }), list(gd.traps)) : null)
  }
  function jump(id) { return function (e) { var t = document.getElementById(id); if (!t) return; e.preventDefault(); t.scrollIntoView({ block: 'start' }) } }

  App.views.study = function (el, arg) {
    var page = h('div', { class: 'page fade-in' }), hd = hero('Review', 'Study guide', 'How to use this site before the final, what every unit asks, and a review card for every topic with the mistakes that cost points. Units 1 and 2 are on your final; Units 3 to 8 are here to learn ahead.')
    page.appendChild(hd.el)
    var toc = h('nav', { class: 'row toc', 'aria-label': 'On this page' },
      h('a', { class: 'btn btn-sm', href: '#study', onclick: function (e) { e.preventDefault(); var t = document.getElementById('guide-top'); if (t) t.scrollIntoView({ block: 'start' }) }, text: 'How to use this site' }))
    function tocUnits(list) {
      Array.prototype.slice.call(toc.querySelectorAll('.toc-u')).forEach(function (a) { a.remove() })
      list.forEach(function (u) { toc.appendChild(h('a', { class: 'btn btn-sm toc-u', href: '#unit-' + u, onclick: jump('sg-u' + u), text: 'Unit ' + u })) })
      toc.appendChild(h('a', { class: 'btn btn-sm toc-u', href: '#study', onclick: jump('topics-head'), text: 'Review cards' }))
    }
    tocUnits([1, 2])
    page.appendChild(toc)
    var guide = html('guide-wrap', STUDY)
    guide.id = 'guide-top'
    page.appendChild(guide)
    page.appendChild(h('div', { class: 'section-head', id: 'topics-head', style: { 'margin-top': '30px' } }, h('h2', { text: 'Topics and review cards' }), h('p', { text: 'Open a topic for what you must know, the formulas, and the mistakes that cost points, then practice it or open its lesson.' })))
    var topicsBox = h('div')
    page.appendChild(topicsBox)
    App.renderTopics(topicsBox, arg)
    page.appendChild(App.footer())
    el.appendChild(page)
    if (!(arg && arg.unit)) App.focusHead(hd.h1)
    var view = S().view
    Promise.all([loadGuide().catch(function () { return [] }), App.loadLessonIndex ? App.loadLessonIndex().catch(function () { return [] }) : null]).then(function (r) {
      if (S().view !== view || !guide.isConnected) return
      var frq = guide.querySelector('#sg-frq'), shown = []
      r[0].slice().sort(function (a, b) { return a.unit - b.unit }).forEach(function (gd) {
        var sec = guideSection(gd), old = guide.querySelector('#sg-u' + gd.unit)
        if (old) guide.replaceChild(sec, old); else guide.insertBefore(sec, frq)
        shown.push(gd.unit)
      })
      ;[1, 2].forEach(function (u) { if (shown.indexOf(u) < 0) shown.push(u) })
      // the static sections (shown when data/guide.json is missing) get their lesson links too
      Array.prototype.forEach.call(guide.querySelectorAll('h3'), function (h3) {
        var m = /^(\d\.\d) /.exec(h3.textContent)
        if (m && !h3.querySelector('a') && App.learnReady && App.learnReady(m[1])) { h3.appendChild(document.createTextNode(' ')); h3.appendChild(h('a', { class: 'btn btn-sm btn-ghost', href: '#learn-' + m[1] }, UI.icon('book'), h('span', { text: 'Lesson' }))) }
      })
      tocUnits(shown.sort())
      UI.clear(topicsBox); App.renderTopics(topicsBox, null) // lesson links now known
      if (arg && arg.unit) { var t = document.getElementById('sg-u' + arg.unit) || document.getElementById('unit-sec-' + arg.unit); if (t) t.scrollIntoView({ block: 'start' }) }
    }).catch(function () {})
  }
})(window)

// Drives the look preview (page.html). The mouse or arrow keys stand in for your eyes;
// Space (hold) or Enter closes them. Old icon-set experiments are gone: tiles are type only now.
const QS=new URLSearchParams(location.search);
const SET=QS.get('set')||'pixelarticons', SHAPE=QS.get('shape')||'3x3';
const [COLS,ROWS]=SHAPE.split('x').map(Number), N=Math.max(COLS,ROWS), COUNT=COLS*ROWS;
const I=k=>{const o=(window.ICONSETS||{})[SET];if(!o||SET==='emoji')return undefined;return o[k]||o.map};
const mk=a=>a.map(([emoji,title,detail,k])=>({emoji,title,detail,svg:I(k)}));
const L9=mk([['📖','Read the summary','The first few paragraphs','read'],['🏛','History','Romans to the 1755 earthquake','history'],['🗺','Geography','Hills, river and climate','map'],['🖼','See the photos','Open the image gallery','photos'],['🔍','Search Wikipedia','Ask for another page','search'],['🇵🇹','Read in Portuguese','Same article, in Portuguese','translate'],['🔊','Read it aloud','Voice reads this section','audio'],['⬇️','Scroll down','Next part of the page','down'],['🔖','Save the page','Add to your reading list','save']]);
const L4=mk([['🏛','History','Founding to today','history'],['🎭','Culture','Fado, food and festivals','culture'],['🚋','Transport','Trams, metro and ferries','transport'],['⚽','Sports','Benfica and Sporting','sports']]);
const L2=mk([['🔊','Read it aloud','Voice reads this section','audio'],['⬇️','Keep reading','Next section: History','down']]);
const L1=mk([['📖','Keep reading','Next section: the history of Lisbon, from the Romans to the 1755 earthquake','read']]);
const LABELS={9:L9,4:L4,2:L2,1:L1}[COUNT];
const CENTER={9:4,4:3,2:1,1:0}[COUNT];
const icons=SET==='emoji'?undefined:{yes:I('yes'),no:I('no')};
const LOOK=QS.get('look'), SKIN=QS.get('skin')||'glass';
const G=(mode='actions')=>send({type:'grid',visible:true,grid:N,cols:COLS,rows:ROWS,mode,labels:mode==='confirm'?[]:LABELS,confirmText:'Save Lisbon to your reading list',accent:LOOK?'#'+LOOK:null,skin:SKIN});

// Sound: a soft rising tone while a tile fills, a tick when the highlight moves, a chime on select.
let ac=null, osc=null, gain=null;
const audioOn=()=>{if(!ac){try{ac=new AudioContext()}catch{}}; ac&&ac.resume(); const n=[...document.querySelectorAll('*')].find(e=>e.shadowRoot)?.shadowRoot.getElementById('snd'); n&&(n.textContent=HINT)};
const HINT='Arrow keys move your eyes. Enter closes them and picks (dark, then flash). The mouse and Space work too.';
const blip=(f,d=.06,v=.05,t0=0)=>{if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+t0;o.type='sine';o.frequency.value=f;o.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.start(t);o.stop(t+d+.02)};
const tone=(p)=>{if(!ac)return;if(p<=0){if(osc){gain.gain.setTargetAtTime(.0001,ac.currentTime,.03);const o=osc;setTimeout(()=>o.stop(),200);osc=null}return}
 if(!osc){osc=ac.createOscillator();gain=ac.createGain();osc.type='sine';osc.connect(gain);gain.connect(ac.destination);gain.gain.value=.0001;osc.start()}
 osc.frequency.setTargetAtTime(300+p*420,ac.currentTime,.02);gain.gain.setTargetAtTime(.035,ac.currentTime,.03)};
const click=()=>{if(!ac)return;const n=ac.createBufferSource(),b=ac.createBuffer(1,ac.sampleRate*.03,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,6);const g=ac.createGain();g.gain.value=.5;n.buffer=b;n.connect(g);g.connect(ac.destination);n.start()};
const chime=()=>{tone(0);click();blip(660,.07,.08,.01);blip(990,.1,.08,.06)};

// Try it: the mouse stands in for your eyes. Rest on a tile to dwell; hold Space to blink.
const DWELL=1300, BLINK=600, SETTLE=140;
function tryIt(){
  G(); send({type:'gaze',x:.5,y:.5,cell:-1});
  const root=[...document.querySelectorAll('*')].find(e=>e.shadowRoot)?.shadowRoot;
  let cand=-1,candAt=0,cur=-1,curAt=0,done=-1,space=false,spaceAt=0,mx=.5,my=.5;
  let kb=-1,enterAt=0; // kb: tile chosen with the arrow keys (-1 = follow the mouse). enterAt: when Enter started a blink.
  const ENTER_BLINK=600; // same as a real long blink
  const tileAt=i=>{const r=root.getElementById('grid').children[i].getBoundingClientRect();return[(r.left+r.width/2)/innerWidth,(r.top+r.height/2)/innerHeight]};
  const cellAt=(x,y)=>[...root.getElementById('grid').children].findIndex(c=>{const r=c.getBoundingClientRect();return x>=r.left&&x<r.right&&y>=r.top&&y<r.bottom});
  addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-mx,e.clientY-my)>3)kb=-1;mx=e.clientX;my=e.clientY});
  addEventListener('keydown',e=>{
    const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(d){e.preventDefault();audioOn();if(enterAt)return;const s=kb>=0?kb:cur>=0?cur:CENTER;
      kb=Math.max(0,Math.min(ROWS-1,Math.floor(s/COLS)+d[1]))*COLS+Math.max(0,Math.min(COLS-1,s%COLS+d[0]));return}
    if(e.key==='Enter'&&!e.repeat){e.preventDefault();audioOn();if(kb<0)kb=cur>=0?cur:CENTER;if(!enterAt){enterAt=performance.now();done=-1}}
  });
  addEventListener('pointerdown',audioOn);
  addEventListener('keydown',e=>{audioOn();if(e.code==='Space'&&!space){space=true;spaceAt=performance.now();e.preventDefault()}});
  addEventListener('keyup',e=>{if(e.code==='Space'){space=false}});
  const gx=()=>kb>=0?tileAt(kb)[0]:mx/innerWidth, gy=()=>kb>=0?tileAt(kb)[1]:my/innerHeight;
  (function loop(){const now=performance.now(),c=kb>=0?kb:cellAt(mx,my);
    if(c!==cand){cand=c;candAt=now}
    if(cand!==cur&&now-candAt>SETTLE){cur=cand;curAt=now;if(cur!==done)done=-1;if(cur>=0)blip(1400,.03,.025)}
    let p=0;
    const shut=space||(enterAt>0&&cur===kb);
    if(cur>=0&&cur!==done){p=enterAt&&cur===kb?Math.min(1,(now-enterAt)/ENTER_BLINK):space?Math.min(1,(now-spaceAt)/BLINK):kb>=0?0:Math.min(1,(now-curAt)/DWELL)}
    if(cur>=0&&cur!==done&&p>=1){send({type:'gaze',x:gx(),y:gy(),cell:cur,blink:1,closed:shut});done=cur;enterAt=0;send({type:'select',cell:cur,armed:false});chime();p=0}
    else tone(p);
    send({type:'gaze',x:gx(),y:gy(),cell:cur,blink:p,closed:shut&&p>0});
    requestAnimationFrame(loop)})();
  const n=document.createElement('div');n.id='snd';n.textContent='Click once to turn on sound. '+HINT;n.style.cssText='position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:2147483647;font:500 13px "Hyperlegible Sans",system-ui;background:#000;color:#fff;padding:8px 12px;border-radius:6px;pointer-events:none';root.appendChild(n);
}
window.ST={
 try:tryIt,
 fill:()=>{G();clearInterval(window._f);let t=0;window._f=setInterval(()=>{t+=1/60;const b=Math.min(1,t/1.3);send({type:'gaze',x:.5,y:.5,cell:CENTER,blink:b,closed:true});if(b>=1){if(t<1.32){send({type:'select',cell:CENTER,armed:false});chime()}if(t>2.4){t=0;G();send({type:'gaze',x:.5,y:.5,cell:CENTER,blink:0,closed:false})}}},16)},
 fillAt:(b)=>{G();send({type:'gaze',x:.5,y:.5,cell:CENTER,blink:b,closed:QS.get('closed')!=='0'})},
 look:()=>{G();send({type:'gaze',x:.2,y:.2,cell:0})},
 picked:()=>{G();send({type:'gaze',x:.2,y:.2,cell:0});send({type:'select',cell:0,armed:true})},
 confirm:()=>{G('confirm');send({type:'gaze',x:.15,y:.5,cell:COLS===3?3:0})},
};

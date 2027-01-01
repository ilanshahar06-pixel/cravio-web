// The small game kit every Arcade game runs on: a full-screen neon canvas, keyboard + touch +
// mouse input, sound, particles, score/best, and title / game-over screens. Engines (see
// engines-*.ts) only write init / update / draw. Plain browser JS, kept as a string so a game
// can be served as one self-contained HTML file and remixed in the builder.

export const RUNTIME_JS = String.raw`
var K=(function(){
var c=document.getElementById('c'),x=c.getContext('2d'),T=window.__T||{},CFG=window.__CFG||{};
var K={c:c,x:x,W:0,H:0,t:0,dt:0,hue:CFG.hue||280,cfg:CFG.opts||{},T:T,state:'title',score:0,best:0,combo:0,
 keys:{},hit:{},ptr:{x:0,y:0,down:false,taps:[],ups:[],touches:[]},parts:[],msg:''};
try{K.best=+localStorage.getItem('best:'+CFG.id)||0}catch(e){}
function fit(){var d=Math.min(2,window.devicePixelRatio||1);K.W=innerWidth;K.H=innerHeight;c.width=K.W*d;c.height=K.H*d;x.setTransform(d,0,0,d,0,0);if(K.G&&K.G.resize&&K.state!=='title')K.G.resize(K);}
addEventListener('resize',fit);fit();
function key(e){var k=e.key.length===1?e.key.toLowerCase():e.key;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].indexOf(e.key)>=0)e.preventDefault();
 if(e.type==='keydown'){if(!K.keys[k])K.hit[k]=1;K.keys[k]=1;if(K.state!=='play'&&(k===' '||k==='Enter'))start();}else delete K.keys[k];}
addEventListener('keydown',key);addEventListener('keyup',key);
function pts(e){return [].map.call(e.changedTouches||[e],function(t){return {x:t.clientX,y:t.clientY,id:t.identifier||0}})}
function allT(e){K.ptr.touches=[].map.call(e.touches||[],function(t){return {x:t.clientX,y:t.clientY,id:t.identifier}})}
c.addEventListener('pointerdown',function(e){K.ptr.down=true;K.ptr.x=e.clientX;K.ptr.y=e.clientY;K.ptr.taps.push({x:e.clientX,y:e.clientY,id:e.pointerId});if(K.state!=='play')start();audio();});
addEventListener('pointermove',function(e){K.ptr.x=e.clientX;K.ptr.y=e.clientY;});
addEventListener('pointerup',function(e){K.ptr.down=false;K.ptr.ups.push({x:e.clientX,y:e.clientY,id:e.pointerId});});
c.addEventListener('touchstart',function(e){allT(e);e.preventDefault();},{passive:false});
c.addEventListener('touchmove',function(e){allT(e);e.preventDefault();},{passive:false});
c.addEventListener('touchend',allT);
K.down=function(){for(var i=0;i<arguments.length;i++)if(K.keys[arguments[i]])return true;return false;};
K.pressed=function(){for(var i=0;i<arguments.length;i++)if(K.hit[arguments[i]])return true;return false;};
K.axisX=function(){return (K.down('ArrowRight','d')?1:0)-(K.down('ArrowLeft','a')?1:0);};
K.axisY=function(){return (K.down('ArrowDown','s')?1:0)-(K.down('ArrowUp','w')?1:0);};
K.action=function(){return K.pressed(' ','Enter','ArrowUp','w')||K.ptr.taps.length>0;};
// Sound
var A=null;function audio(){if(!A){try{A=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}}if(A&&A.state==='suspended')A.resume();}
addEventListener('keydown',audio);
K.tone=function(f,d,type,v,slide){if(!A)return;var o=A.createOscillator(),g=A.createGain(),n=A.currentTime;o.type=type||'square';o.frequency.setValueAtTime(f,n);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,slide),n+d);
 g.gain.setValueAtTime(v||0.06,n);g.gain.exponentialRampToValueAtTime(0.0001,n+d);o.connect(g);g.connect(A.destination);o.start(n);o.stop(n+d+0.02);};
K.noise=function(d,v){if(!A)return;var b=A.createBuffer(1,A.sampleRate*d,A.sampleRate),a=b.getChannelData(0);for(var i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length);
 var s=A.createBufferSource(),g=A.createGain();g.gain.value=v||0.08;s.buffer=b;s.connect(g);g.connect(A.destination);s.start();};
K.sfx=function(k){({shoot:function(){K.tone(880,0.08,'square',0.03,220)},hit:function(){K.noise(0.12,0.08)},boom:function(){K.noise(0.35,0.14);K.tone(120,0.3,'sawtooth',0.05,40)},
 coin:function(){K.tone(988,0.06,'square',0.04);setTimeout(function(){K.tone(1319,0.09,'square',0.04)},60)},blip:function(){K.tone(440,0.05,'triangle',0.06)},
 over:function(){K.tone(330,0.25,'sawtooth',0.05,80)},win:function(){[523,659,784,1047].forEach(function(f,i){setTimeout(function(){K.tone(f,0.12,'square',0.04)},i*90)})}}[k]||function(){})();};
K.drum=function(k){if(k==='kick')K.tone(150,0.18,'sine',0.25,40);else if(k==='snare')K.noise(0.15,0.12);else K.noise(0.04,0.05);};
// Helpers
K.rand=function(a,b){return a+Math.random()*(b-a)};K.ri=function(a,b){return Math.floor(K.rand(a,b+1))};
K.clamp=function(v,a,b){return v<a?a:v>b?b:v};K.dist=function(a,b,c2,d){return Math.hypot(a-c2,b-d)};
K.col=function(h,l,a){return 'hsla('+((h%360)+360)%360+',95%,'+(l||60)+'%,'+(a==null?1:a)+')'};
K.glow=function(col,b){x.shadowColor=col;x.shadowBlur=b==null?14:b;x.fillStyle=col;x.strokeStyle=col;};
K.noGlow=function(){x.shadowBlur=0;};
K.circle=function(px,py,r,col,b){K.glow(col,b);x.beginPath();x.arc(px,py,r,0,7);x.fill();K.noGlow();};
K.rect=function(px,py,w,h,col,b){K.glow(col,b);x.fillRect(px,py,w,h);K.noGlow();};
K.line=function(a,b2,c2,d,col,w){K.glow(col,10);x.lineWidth=w||2;x.beginPath();x.moveTo(a,b2);x.lineTo(c2,d);x.stroke();K.noGlow();};
K.ship=function(px,py,sz,ang,col){K.glow(col,16);x.save();x.translate(px,py);x.rotate(ang||0);x.beginPath();x.moveTo(0,-sz);x.lineTo(sz*0.8,sz*0.75);x.lineTo(0,sz*0.35);x.lineTo(-sz*0.8,sz*0.75);x.closePath();x.fill();x.restore();K.noGlow();};
K.ring=function(px,py,r,col,w,a0,a1){K.glow(col,12);x.lineWidth=w||3;x.beginPath();x.arc(px,py,r,a0||0,a1==null?7:a1);x.stroke();K.noGlow();};
K.text=function(s,px,py,size,col,align){x.font='700 '+(size||18)+'px system-ui,sans-serif';x.textAlign=align||'center';x.textBaseline='middle';K.glow(col||'#fff',8);x.fillText(s,px,py);K.noGlow();};
K.burst=function(px,py,h,n){for(var i=0;i<(n||14);i++){var a=Math.random()*7,s=K.rand(60,260);K.parts.push({x:px,y:py,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:K.rand(0.3,0.8),h:h});}};
K.add=function(n){K.combo++;K.score+=n;if(K.score>K.best&&!K.G.noScore&&K.t-(K.lp||-9)>0.4){K.lp=K.t;try{parent.postMessage({type:'cravio:score',score:K.score,live:true},'*')}catch(e){}}};
K.over=function(m){if(K.state!=='play')return;K.state='over';K.msg=m||'';K.sfx(m?'win':'over');if(K.score>K.best){K.best=K.score;try{localStorage.setItem('best:'+CFG.id,K.best)}catch(e){}}if(!K.G.noScore){try{parent.postMessage({type:'cravio:score',score:K.score},'*')}catch(e){}}};
function bg(){x.fillStyle='#07040f';x.fillRect(0,0,K.W,K.H);x.strokeStyle=K.col(K.hue,50,0.07);x.lineWidth=1;var s=40,o=(K.t*12)%s;x.beginPath();
 for(var i=-s;i<K.W+s;i+=s){x.moveTo(i,0);x.lineTo(i,K.H);}for(var j=o-s;j<K.H;j+=s){x.moveTo(0,j);x.lineTo(K.W,j);}x.stroke();}
function start(){if(K.state==='play')return;K.state='play';K.lp=-9;K.score=0;K.combo=0;K.msg='';K.parts=[];K.t0=K.t;try{parent.postMessage({type:'cravio:run-start'},'*')}catch(e){}K.G.init(K);}
K.restart=start;
function hud(){if(K.G.noScore)return;x.font='700 15px system-ui,sans-serif';x.textAlign='left';x.textBaseline='top';K.glow(K.col(K.hue+180,70),8);
 x.fillText((T.score||'Score')+' '+K.score,14,12);x.textAlign='right';x.fillText((T.best||'Best')+' '+Math.max(K.best,K.score),K.W-14,12);K.noGlow();if(K.G.hud)K.G.hud(K);}
function overlay(){x.fillStyle='rgba(5,2,12,.72)';x.fillRect(0,0,K.W,K.H);var cy=K.H/2;
 if(K.state==='title'){K.text(CFG.name||'',K.W/2,cy-70,Math.min(44,K.W/12),K.col(K.hue,65));K.text(CFG.hint||'',K.W/2,cy-10,16,'rgba(255,255,255,.75)');
  K.text('▶ '+(T.start||'Tap or press Space'),K.W/2,cy+40+Math.sin(K.t*4)*3,20,K.col(K.hue+180,70));}
 else{K.text(K.msg||(T.over||'Game over'),K.W/2,cy-60,Math.min(40,K.W/12),K.col(K.msg?150:340,65));if(!K.G.noScore){K.text((T.score||'Score')+' '+K.score,K.W/2,cy-10,22,'#fff');
  K.text((T.best||'Best')+' '+K.best,K.W/2,cy+22,16,'rgba(255,255,255,.7)');}K.text('↻ '+(T.again||'Play again'),K.W/2,cy+70+Math.sin(K.t*4)*3,20,K.col(K.hue+180,70));}}
var last=performance.now(),demo=false;
function frame(now){var dt=Math.min(0.033,(now-last)/1000);last=now;K.t+=dt;K.dt=dt;bg();
 if(K.state==='play'){K.G.update(K,dt);}else if(!demo){demo=true;K.G.init(K);}
 K.G.draw(K);
 for(var i=K.parts.length-1;i>=0;i--){var p=K.parts[i];p.l-=dt;if(p.l<=0){K.parts.splice(i,1);continue;}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=0.96;p.vy*=0.96;K.rect(p.x-2,p.y-2,4,4,K.col(p.h,65,Math.min(1,p.l*2)),8);}
 if(K.state==='play')hud();else overlay();K.hit={};K.ptr.taps=[];K.ptr.ups=[];requestAnimationFrame(frame);}
K.boot=function(G){K.G=G;requestAnimationFrame(frame);};
return K;})();
`;

export type GameStrings = { score: string; best: string; start: string; over: string; again: string; p1: string; p2: string; wins: string; level: string; win: string };

export const GAME_STRINGS: Record<string, GameStrings> = {
  he: { score: "ניקוד", best: "שיא", start: "הקישו או לחצו רווח", over: "המשחק נגמר", again: "שחקו שוב", p1: "שחקן 1", p2: "שחקן 2", wins: "ניצח!", level: "שלב", win: "ניצחון!" },
  en: { score: "Score", best: "Best", start: "Tap or press Space", over: "Game over", again: "Play again", p1: "Player 1", p2: "Player 2", wins: "wins!", level: "Level", win: "You win!" },
  ar: { score: "النقاط", best: "الأفضل", start: "انقر أو اضغط مسافة", over: "انتهت اللعبة", again: "العب مجددًا", p1: "اللاعب 1", p2: "اللاعب 2", wins: "فاز!", level: "المرحلة", win: "فزت!" },
  ru: { score: "Очки", best: "Рекорд", start: "Нажмите или пробел", over: "Игра окончена", again: "Ещё раз", p1: "Игрок 1", p2: "Игрок 2", wins: "победил!", level: "Уровень", win: "Победа!" },
  es: { score: "Puntos", best: "Récord", start: "Toca o pulsa Espacio", over: "Fin del juego", again: "Jugar otra vez", p1: "Jugador 1", p2: "Jugador 2", wins: "¡gana!", level: "Nivel", win: "¡Ganaste!" },
};

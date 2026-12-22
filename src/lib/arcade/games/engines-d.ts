// Engines for two-player (same screen) and rhythm/music games.
// Two-player controls: Player 1 = left half of the screen / W A S D, Player 2 = right half / arrows.

export const ENGINES_D: Record<string, string> = {
  // Quick-draw duel: wait for DRAW!, then fire first (P1: A or left half, P2: L or right half). Early = foul. First to 5.
  duel: String.raw`{noScore:true,
init:function(K){this.sc=[0,0];this.round(K);},
round:function(K){this.st='wait';this.go=K.rand(1.5,4);this.res=null;this.rt=0;},
update:function(K,dt){var s=this,p1=K.pressed('a','q','Shift')||K.ptr.taps.some(function(t){return t.x<K.W/2}),p2=K.pressed('l','p','Enter','ArrowRight')||K.ptr.taps.some(function(t){return t.x>=K.W/2});
 if(s.st==='wait'){s.go-=dt;if(p1||p2){var w=p1?1:0;s.sc[w]++;s.res={w:w,foul:true};s.st='res';s.rt=1.8;K.sfx('over');}else if(s.go<=0){s.st='go';s.t0=K.t;K.tone(1200,0.25,'square',0.08);}}
 else if(s.st==='go'){if(p1||p2){var w2=p1?0:1;s.sc[w2]++;s.res={w:w2,ms:Math.round((K.t-s.t0)*1000)};s.st='res';s.rt=1.8;K.sfx('boom');K.burst(w2?K.W*0.75:K.W*0.25,K.H/2,w2?20:200,40);}}
 else{s.rt-=dt;if(s.rt<=0){if(s.sc[0]>=5||s.sc[1]>=5){K.over((s.sc[0]>=5?K.T.p1:K.T.p2)+' '+K.T.wins);return;}s.round(K);}}},
draw:function(K){var s=this;if(!s.sc)return;K.rect(K.W/2-1,0,2,K.H,'rgba(255,255,255,.1)',0);
 [0,1].forEach(function(i){var X=i?K.W*0.75:K.W*0.25,c=i?K.col(20,60):K.col(200,65);K.rect(X-12,K.H*0.55-50,24,60,c);K.circle(X,K.H*0.55-62,12,c);K.text(String(s.sc[i]),X,70,40,c);K.text(i?K.T.p2+' · L / 👆':K.T.p1+' · A / 👆',X,K.H-40,14,'rgba(255,255,255,.6)');});
 if(s.st==='go')K.text('DRAW!',K.W/2,K.H*0.3,64,'#ffd84d');else if(s.st==='wait')K.text('…',K.W/2,K.H*0.3,48,'rgba(255,255,255,.5)');
 else if(s.res)K.text(s.res.foul?'✋ FOUL':(s.res.ms+' ms'),K.W/2,K.H*0.3,36,s.res.foul?'#ff3366':'#fff');}
}`,

  // 1v1 pong: P1 W/S or drag on the left half, P2 ↑/↓ or drag on the right half. First to 7.
  pong2: String.raw`{noScore:true,
init:function(K){this.p=[K.H/2,K.H/2];this.sc=[0,0];this.serve(K,Math.random()<0.5?1:-1);},
serve:function(K,d){this.b={x:K.W/2,y:K.H/2,vx:d*Math.max(260,K.W*0.35),vy:K.rand(-150,150)};},
update:function(K,dt){var s=this,b=s.b,ph=Math.max(70,K.H*0.16),sp=Math.max(420,K.H*0.9);
 s.p[0]+=((K.down('s')?1:0)-(K.down('w')?1:0))*sp*dt;s.p[1]+=((K.down('ArrowDown')?1:0)-(K.down('ArrowUp')?1:0))*sp*dt;
 K.ptr.touches.forEach(function(t){s.p[t.x<K.W/2?0:1]=t.y;});if(K.ptr.down&&!K.ptr.touches.length)s.p[K.ptr.x<K.W/2?0:1]=K.ptr.y;
 s.p=s.p.map(function(y){return K.clamp(y,ph/2,K.H-ph/2)});
 b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.y<8||b.y>K.H-8){b.vy*=-1;b.y=K.clamp(b.y,8,K.H-8);}
 [[0,30],[1,K.W-30]].forEach(function(q){var i=q[0],X=q[1];if(Math.abs(b.x-X)<12&&Math.abs(b.y-s.p[i])<ph/2+8&&(i?b.vx>0:b.vx<0)){b.vx*=-1.06;b.vy+=(b.y-s.p[i])*5;K.tone(i?440:660,0.06,'square',0.05);K.burst(X,b.y,i?20:200,6);}});
 if(b.x<-20||b.x>K.W+20){var w=b.x<0?1:0;s.sc[w]++;K.sfx('coin');if(s.sc[w]>=7){K.over((w?K.T.p2:K.T.p1)+' '+K.T.wins);return;}s.serve(K,w?-1:1);}},
draw:function(K){var s=this;if(!s.b)return;var ph=Math.max(70,K.H*0.16);for(var y=0;y<K.H;y+=30)K.rect(K.W/2-2,y,4,16,'rgba(255,255,255,.15)',0);
 K.rect(22,s.p[0]-ph/2,10,ph,K.col(200,65),18);K.rect(K.W-32,s.p[1]-ph/2,10,ph,K.col(20,60),18);K.circle(s.b.x,s.b.y,8,'#fff',20);
 K.text(String(s.sc[0]),K.W/2-60,50,44,K.col(200,65));K.text(String(s.sc[1]),K.W/2+60,50,44,K.col(20,60));}
}`,

  // Laser soccer / air hockey: each player drags their striker in their own half (P1 WASD, P2 arrows). First to 5.
  hockey: String.raw`{noScore:true,
init:function(K){this.sc=[0,0];this.reset(K);},
reset:function(K){this.m=[{x:K.W*0.2,y:K.H/2,vx:0,vy:0},{x:K.W*0.8,y:K.H/2,vx:0,vy:0}];this.b={x:K.W/2,y:K.H/2,vx:0,vy:0};},
update:function(K,dt){var s=this,b=s.b,gh=K.H*0.32,R=22,r=14,i;var tg=[null,null];
 K.ptr.touches.forEach(function(t){tg[t.x<K.W/2?0:1]={x:t.x,y:t.y};});if(K.ptr.down&&!K.ptr.touches.length)tg[K.ptr.x<K.W/2?0:1]={x:K.ptr.x,y:K.ptr.y};
 var keys=[[K.down('d')-K.down('a'),K.down('s')-K.down('w')],[K.down('ArrowRight')-K.down('ArrowLeft'),K.down('ArrowDown')-K.down('ArrowUp')]];
 for(i=0;i<2;i++){var m=s.m[i],ox=m.x,oy=m.y;if(tg[i]){m.x+=(tg[i].x-m.x)*Math.min(1,dt*18);m.y+=(tg[i].y-m.y)*Math.min(1,dt*18);}else{m.x+=keys[i][0]*420*dt;m.y+=keys[i][1]*420*dt;}
  m.x=i?K.clamp(m.x,K.W/2+R,K.W-R):K.clamp(m.x,R,K.W/2-R);m.y=K.clamp(m.y,R,K.H-R);m.vx=(m.x-ox)/dt;m.vy=(m.y-oy)/dt;
  var d=K.dist(m.x,m.y,b.x,b.y);if(d<R+r){var nx=(b.x-m.x)/d,ny=(b.y-m.y)/d;b.x=m.x+nx*(R+r);b.y=m.y+ny*(R+r);var rel=(b.vx-m.vx)*nx+(b.vy-m.vy)*ny;if(rel<0){b.vx-=1.8*rel*nx;b.vy-=1.8*rel*ny;K.tone(300,0.05,'square',0.05);}}}
 var sp=Math.hypot(b.vx,b.vy);if(sp>1400){b.vx*=1400/sp;b.vy*=1400/sp;}b.vx*=0.995;b.vy*=0.995;b.x+=b.vx*dt;b.y+=b.vy*dt;
 if(b.y<r||b.y>K.H-r){b.vy*=-1;b.y=K.clamp(b.y,r,K.H-r);}
 var inGoal=Math.abs(b.y-K.H/2)<gh/2;if(b.x<r&&!inGoal||b.x>K.W-r&&!inGoal){b.vx*=-1;b.x=K.clamp(b.x,r,K.W-r);}
 if(b.x<-r||b.x>K.W+r){var w=b.x<0?1:0;s.sc[w]++;K.sfx('win');K.burst(w?0:K.W,K.H/2,w?20:200,40);if(s.sc[w]>=5){K.over((w?K.T.p2:K.T.p1)+' '+K.T.wins);return;}s.reset(K);}},
draw:function(K){var s=this,gh=K.H*0.32;if(!s.b)return;K.x.strokeStyle=K.col(K.hue,60,0.4);K.x.lineWidth=2;K.x.strokeRect(4,4,K.W-8,K.H-8);K.line(K.W/2,0,K.W/2,K.H,K.col(K.hue,60,0.3),2);K.ring(K.W/2,K.H/2,60,K.col(K.hue,60,0.3),2);
 K.rect(0,K.H/2-gh/2,6,gh,K.col(200,65),16);K.rect(K.W-6,K.H/2-gh/2,6,gh,K.col(20,60),16);
 K.ring(s.m[0].x,s.m[0].y,22,K.col(200,65),5);K.ring(s.m[1].x,s.m[1].y,22,K.col(20,60),5);K.circle(s.b.x,s.b.y,14,'#fff',22);
 K.text(String(s.sc[0]),K.W/2-50,40,36,K.col(200,65));K.text(String(s.sc[1]),K.W/2+50,40,36,K.col(20,60));}
}`,

  // Space tanks: P1 W/S move, A/D turn, F fire; P2 ↑/↓, ←/→, Enter. On touch: each half is a stick, tap to fire. Bullets bounce twice. First to 5.
  tanks: String.raw`{noScore:true,
init:function(K){this.sc=[0,0];this.reset(K);},
reset:function(K){this.safe=1.2;this.t=[{x:K.W*0.15,y:K.H/2,a:0,cd:0},{x:K.W*0.85,y:K.H/2,a:Math.PI,cd:0}];this.b=[];this.w=[{x:K.W/2-15,y:K.H*0.2,w:30,h:K.H*0.25},{x:K.W/2-15,y:K.H*0.55,w:30,h:K.H*0.25},{x:K.W*0.3,y:K.H/2-15,w:60,h:30},{x:K.W*0.7-60,y:K.H/2-15,w:60,h:30}];},
solid:function(x,y){return x<0||y<0||x>this.W||y>this.H||this.w.some(function(w){return x>w.x&&x<w.x+w.w&&y>w.y&&y<w.y+w.h});},
update:function(K,dt){var s=this,i;s.W=K.W;s.H=K.H;s.safe-=dt;var C=[[K.down('w')-K.down('s'),K.down('d')-K.down('a'),K.pressed('f',' ')],[K.down('ArrowUp')-K.down('ArrowDown'),K.down('ArrowRight')-K.down('ArrowLeft'),K.pressed('Enter','/')]];
 K.ptr.touches.forEach(function(t){var i2=t.x<K.W/2?0:1,T=s.t[i2],a=Math.atan2(t.y-T.y,t.x-T.x),da=Math.atan2(Math.sin(a-T.a),Math.cos(a-T.a));C[i2][1]=K.clamp(da*3,-1,1);C[i2][0]=Math.abs(da)<0.6&&K.dist(t.x,t.y,T.x,T.y)>40?1:0;});
 K.ptr.taps.forEach(function(t){C[t.x<K.W/2?0:1][2]=true;});
 for(i=0;i<2;i++){var T=s.t[i];T.a+=C[i][1]*3*dt;var nx=T.x+Math.cos(T.a)*C[i][0]*170*dt,ny=T.y+Math.sin(T.a)*C[i][0]*170*dt;if(!s.solid(nx,ny)&&!s.solid(nx+14,ny)&&!s.solid(nx-14,ny)){T.x=nx;T.y=ny;}
  T.cd-=dt;if(C[i][2]&&T.cd<=0){T.cd=0.45;s.b.push({x:T.x+Math.cos(T.a)*24,y:T.y+Math.sin(T.a)*24,vx:Math.cos(T.a)*420,vy:Math.sin(T.a)*420,bn:2,o:i,l:4});K.tone(i?500:700,0.06,'square',0.04,200);}}
 for(i=s.b.length-1;i>=0;i--){var b=s.b[i];b.l-=dt;var px=b.x,py=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;if(s.solid(b.x,b.y)){if(b.bn--<=0){s.b.splice(i,1);continue;}if(s.solid(b.x,py))b.vx*=-1;else b.vy*=-1;b.x=px;b.y=py;}
  if(b.l<=0){s.b.splice(i,1);continue;}
  for(var j=0;j<2;j++){if(s.safe<=0&&K.dist(b.x,b.y,s.t[j].x,s.t[j].y)<16&&(j!==b.o||b.bn<2)){var w=1-j;s.sc[w]++;K.burst(s.t[j].x,s.t[j].y,j?20:200,50);K.sfx('boom');if(s.sc[w]>=5){K.over((w?K.T.p2:K.T.p1)+' '+K.T.wins);return;}s.reset(K);return;}}}},
draw:function(K){var s=this;if(!s.t)return;s.w.forEach(function(w){K.rect(w.x,w.y,w.w,w.h,K.col(K.hue,35,0.8),10);});
 s.t.forEach(function(T,i){var c=i?K.col(20,60):K.col(200,65);K.x.save();K.x.translate(T.x,T.y);K.x.rotate(T.a);K.glow(c,14);K.x.fillRect(-14,-11,28,22);K.x.fillRect(0,-3,22,6);K.noGlow();K.x.restore();});
 s.b.forEach(function(b){K.circle(b.x,b.y,4,b.o?K.col(20,70):K.col(200,75));});K.text(String(s.sc[0]),40,30,28,K.col(200,65));K.text(String(s.sc[1]),K.W-40,30,28,K.col(20,60));}
}`,

  // Laser tug of war: mash! P1 = A or left half taps, P2 = L or right half taps. Pull the core past your line.
  tug: String.raw`{noScore:true,
init:function(K){this.pos=0;this.sc=[0,0];this.cd=1.5;this.fl=[0,0];},
update:function(K,dt){var s=this;if(s.cd>0){s.cd-=dt;return;}var a=0,b=0;if(K.pressed('a','q','s'))a++;if(K.pressed('l','p','k','ArrowRight'))b++;K.ptr.taps.forEach(function(t){t.x<K.W/2?a++:b++;});
 if(a){s.pos-=0.035*a;s.fl[0]=0.1;K.tone(300,0.03,'square',0.03);}if(b){s.pos+=0.035*b;s.fl[1]=0.1;K.tone(450,0.03,'square',0.03);}s.fl[0]-=dt;s.fl[1]-=dt;
 if(Math.abs(s.pos)>=1){var w=s.pos<0?0:1;s.sc[w]++;K.sfx('win');K.burst(w?K.W*0.85:K.W*0.15,K.H/2,w?20:200,50);s.pos=0;s.cd=1.5;if(s.sc[w]>=3)K.over((w?K.T.p2:K.T.p1)+' '+K.T.wins);}},
draw:function(K){var s=this;if(s.sc==null)return;var cx=K.W/2+s.pos*K.W*0.35;K.line(0,K.H/2,K.W,K.H/2,K.col(K.hue,60,0.5),3);
 K.rect(K.W*0.15-2,K.H/2-80,4,160,K.col(200,65),16);K.rect(K.W*0.85-2,K.H/2-80,4,160,K.col(20,60),16);K.circle(cx,K.H/2,22+Math.abs(Math.sin(K.t*10))*4,'#fff',30);
 if(s.fl[0]>0)K.rect(0,0,K.W/2,K.H,'rgba(80,180,255,.06)',0);if(s.fl[1]>0)K.rect(K.W/2,0,K.W/2,K.H,'rgba(255,120,80,.06)',0);
 K.text(String(s.sc[0]),K.W*0.25,60,40,K.col(200,65));K.text(String(s.sc[1]),K.W*0.75,60,40,K.col(20,60));if(s.cd>0)K.text(String(Math.ceil(s.cd)),K.W/2,K.H*0.3,48,'#ffd84d');
 K.text(K.T.p1+' · A / 👆👆👆',K.W*0.25,K.H-40,14,'rgba(255,255,255,.6)');K.text(K.T.p2+' · L / 👆👆👆',K.W*0.75,K.H-40,14,'rgba(255,255,255,.6)');}
}`,

  // Falling-note rhythm: 4 lanes (D F J K or tap the lane) on a generated synthwave beat. Miss 10 = over.
  beat: String.raw`{
init:function(K){this.n=[];this.bpm=K.cfg.bpm||118;this.beat=0;this.next=0;this.miss=0;this.fx=[0,0,0,0];this.j='';this.jt=0;this.bar=0;},
update:function(K,dt){var s=this,i,spb=60/s.bpm,hit=K.H-110,spd=K.H*0.55;s.next-=dt;
 if(s.next<=0){s.next+=spb/2;s.beat++;var st=s.beat%8;if(st%2===0)K.drum('kick');if(st===4)K.drum('snare');K.drum('hat');
  if(st%2===0){var bass=[55,55,65.4,49][Math.floor(s.beat/16)%4];K.tone(bass*2,spb*0.45,'sawtooth',0.03);}
  if(Math.random()<0.55+Math.min(0.3,s.beat/400)){var ln=K.ri(0,3);s.n.push({l:ln,y:-(hit/spd)*0,t:K.t+hit/spd,f:[262,330,392,494][ln]*(Math.random()<0.3?2:1)});}}
 var keys=['d','f','j','k'],press=[0,0,0,0];keys.forEach(function(k,j){if(K.pressed(k))press[j]=1;});var lw=Math.min(K.W,480)/4,ox=(K.W-lw*4)/2;K.ptr.taps.forEach(function(t){var l=Math.floor((t.x-ox)/lw);if(l>=0&&l<4)press[l]=1;});
 for(i=s.n.length-1;i>=0;i--){var n=s.n[i];n.y=hit-(n.t-K.t)*spd;if(n.y>hit+60){s.n.splice(i,1);s.miss++;K.combo=0;s.j='MISS';s.jt=0.4;if(s.miss>=10){K.over();return;}}}
 press.forEach(function(p,l){if(!p)return;s.fx[l]=0.15;var best=null;s.n.forEach(function(n){if(n.l===l&&Math.abs(n.y-hit)<70&&(!best||Math.abs(n.y-hit)<Math.abs(best.y-hit)))best=n;});
  if(best){var e=Math.abs(best.y-hit);s.n.splice(s.n.indexOf(best),1);var pts=e<18?100:e<40?50:20;s.j=e<18?'PERFECT':e<40?'GREAT':'GOOD';s.jt=0.4;K.add(pts+K.combo*2);K.tone(best.f,0.18,'triangle',0.07);K.burst(ox+l*lw+lw/2,hit,K.hue+l*40,8);}});
 s.fx=s.fx.map(function(v){return v-dt});s.jt-=dt;},
draw:function(K){var s=this;if(!s.n)return;var lw=Math.min(K.W,480)/4,ox=(K.W-lw*4)/2,hit=K.H-110;
 for(var l=0;l<4;l++){K.x.fillStyle=s.fx[l]>0?K.col(K.hue+l*40,60,0.15):'rgba(255,255,255,.03)';K.x.fillRect(ox+l*lw+2,0,lw-4,K.H);K.ring(ox+l*lw+lw/2,hit,lw*0.32,K.col(K.hue+l*40,60,0.8),3);K.text(['D','F','J','K'][l],ox+l*lw+lw/2,hit+50,14,'rgba(255,255,255,.4)');}
 s.n.forEach(function(n){K.rect(ox+n.l*lw+lw*0.15,n.y-10,lw*0.7,20,K.col(K.hue+n.l*40,62),18);});
 if(s.jt>0)K.text(s.j+(K.combo>2?'  x'+K.combo:''),K.W/2,K.H*0.35,30,s.j==='MISS'?'#ff3366':K.col(K.hue+150,70));},
hud:function(K){K.text('✕'.repeat(this.miss),K.W/2,22,14,'#ff3366');}
}`,

  // DJ pads: a 16-step sequencer (kick, snare, hat, bass, lead) with tempo and filter. A toy, no game over.
  pads: String.raw`{noScore:true,
init:function(K){var s=this;s.rows=['kick','snare','hat','bass','lead'];s.g=s.rows.map(function(r,i){var a=[];for(var j=0;j<16;j++)a.push(i===0?j%4===0:i===1?j%8===4:i===2?j%2===0:false);return a;});s.step=0;s.acc=0;s.bpm=120;s.scale=[0,3,5,7,10];},
cell:function(K){var w=Math.min(K.W-20,720),c=w/16,h=Math.min(c*1.3,(K.H-180)/5);return {ox:(K.W-w)/2,oy:90,c:c,h:h};},
update:function(K,dt){var s=this,C=s.cell(K);if(K.pressed('ArrowUp'))s.bpm=Math.min(180,s.bpm+4);if(K.pressed('ArrowDown'))s.bpm=Math.max(70,s.bpm-4);
 K.ptr.taps.forEach(function(p){var x=Math.floor((p.x-C.ox)/C.c),y=Math.floor((p.y-C.oy)/C.h);if(x>=0&&x<16&&y>=0&&y<5){s.g[y][x]=!s.g[y][x];K.sfx('blip');}
  var by=C.oy+C.h*5+30;if(p.y>by&&p.y<by+40){if(p.x<K.W/2)s.bpm=Math.max(70,s.bpm-4);else s.bpm=Math.min(180,s.bpm+4);}});
 s.acc+=dt;var spb=60/s.bpm/4;while(s.acc>=spb){s.acc-=spb;s.step=(s.step+1)%16;var st=s.step;
  if(s.g[0][st])K.drum('kick');if(s.g[1][st])K.drum('snare');if(s.g[2][st])K.drum('hat');if(s.g[3][st])K.tone(55*Math.pow(2,s.scale[st%5]/12),spb*1.5,'sawtooth',0.05);if(s.g[4][st])K.tone(440*Math.pow(2,s.scale[(st*3)%5]/12),spb*2,'square',0.03);}},
draw:function(K){var s=this;if(!s.g)return;var C=s.cell(K);s.g.forEach(function(r,y){r.forEach(function(on,x){var X=C.ox+x*C.c,Y=C.oy+y*C.h,cur=x===s.step;K.rect(X+2,Y+2,C.c-4,C.h-4,on?K.col(K.hue+y*40,cur?75:58):cur?'rgba(255,255,255,.15)':(x%4===0?'rgba(255,255,255,.08)':'rgba(255,255,255,.04)'),on?(cur?24:10):0);});
  K.text(['🥁','👏','✨','🎸','🎹'][y],C.ox-12>8?C.ox-12:C.ox+8,C.oy+y*C.h+C.h/2,14,'#fff');});
 var by=C.oy+C.h*5+50;K.text('−   '+s.bpm+' BPM   +',K.W/2,by,20,K.col(K.hue+180,70));}
}`,

  // Neon piano: follow the glowing keys of the melody (or free play). Keys A S D F G H J K.
  piano: String.raw`{
S:[[0,0,4,4,5,5,4],[3,3,2,2,1,1,0],[4,4,3,3,2,2,1],[4,4,3,3,2,2,1],[0,0,4,4,5,5,4],[3,3,2,2,1,1,0],[0,1,2,0,0,1,2,0,2,3,4,2,3,4],[0,2,4,7,4,2,0,7,6,5,4,3,2,1,0]],
init:function(K){this.song=[].concat.apply([],this.S);this.i=0;this.lit=[];this.err=0;},
update:function(K,dt){var s=this,n=8,kw=Math.min(K.W/n,90),ox=(K.W-kw*n)/2,ky=K.H*0.45,press=-1;['a','s','d','f','g','h','j','k'].forEach(function(k,j){if(K.pressed(k))press=j;});
 K.ptr.taps.forEach(function(t){if(t.y>ky){var j=Math.floor((t.x-ox)/kw);if(j>=0&&j<n)press=j;}});s.lit=s.lit.filter(function(l){return (l.t-=dt)>0});
 if(press<0)return;var f=261.63*Math.pow(2,[0,2,4,5,7,9,11,12][press]/12);K.tone(f,0.5,'triangle',0.1);K.tone(f*2,0.3,'sine',0.03);s.lit.push({k:press,t:0.25});
 if(press===s.song[s.i]){s.i++;K.add(10+K.combo);K.burst(ox+press*kw+kw/2,ky,K.hue+press*30,6);if(s.i>=s.song.length){K.over(K.T.win);}}else{K.combo=0;s.err++;if(s.err>=5)K.over();}},
draw:function(K){var s=this;if(!s.song)return;var n=8,kw=Math.min(K.W/n,90),ox=(K.W-kw*n)/2,ky=K.H*0.45,kh=K.H*0.45;
 for(var j=0;j<n;j++){var on=s.lit.some(function(l){return l.k===j}),next=s.song[s.i]===j;K.rect(ox+j*kw+3,ky,kw-6,kh,on?K.col(K.hue+j*30,70):next?K.col(K.hue+j*30,35,0.9):'rgba(255,255,255,.08)',on?30:next?16:0);K.text('ASDFGHJK'[j],ox+j*kw+kw/2,ky+kh-24,14,'rgba(255,255,255,.6)');}
 for(var q=0;q<6;q++){var k=s.song[s.i+q];if(k==null)break;K.circle(ox+k*kw+kw/2,ky-30-q*40,10-q,K.col(K.hue+k*30,65,1-q*0.15),14);}},
hud:function(K){K.text((this.i||0)+'/'+(this.song?this.song.length:0)+'   '+'✕'.repeat(this.err||0),K.W/2,22,15,'#cfe');}
}`,

  // Beat blaster: targets pop up on the drum beat; tap (or click) them before they fade. Timing bonus on the beat.
  beatshoot: String.raw`{
init:function(K){this.tg=[];this.bpm=124;this.next=0;this.b=0;this.miss=0;this.pulse=0;},
update:function(K,dt){var s=this,i,spb=60/s.bpm;s.next-=dt;s.pulse-=dt;
 if(s.next<=0){s.next+=spb;s.b++;K.drum(s.b%2?'kick':'snare');K.drum('hat');s.pulse=0.12;var n=1+(s.b>32&&Math.random()<0.4?1:0);for(var k=0;k<n;k++)s.tg.push({x:K.rand(50,K.W-50),y:K.rand(80,K.H-60),l:spb*Math.max(1.6,3-s.b*0.01),m:spb*Math.max(1.6,3-s.b*0.01),r:K.rand(22,32)});}
 K.ptr.taps.forEach(function(p){var hit=false;for(var j=s.tg.length-1;j>=0;j--){var t=s.tg[j];if(K.dist(p.x,p.y,t.x,t.y)<t.r+8){hit=true;s.tg.splice(j,1);var onBeat=Math.min(s.next,spb-s.next)<0.09;K.add(onBeat?30:15);K.burst(t.x,t.y,K.hue+(onBeat?150:0),14);K.tone(onBeat?880:660,0.08,'square',0.05);break;}}if(!hit){K.combo=0;}});
 for(i=s.tg.length-1;i>=0;i--){s.tg[i].l-=dt;if(s.tg[i].l<=0){s.tg.splice(i,1);s.miss++;K.combo=0;K.sfx('blip');if(s.miss>=8){K.over();return;}}}},
draw:function(K){var s=this;if(!s.tg)return;if(s.pulse>0){K.x.fillStyle=K.col(K.hue,50,0.06);K.x.fillRect(0,0,K.W,K.H);}
 s.tg.forEach(function(t){var f=t.l/t.m;K.ring(t.x,t.y,t.r,K.col(K.hue+150,65,0.4+f*0.6),3);K.ring(t.x,t.y,t.r*(0.3+f*1.2),'rgba(255,255,255,.35)',1);K.circle(t.x,t.y,t.r*0.3,K.col(K.hue,65),12);});},
hud:function(K){K.text('✕'.repeat(this.miss||0),K.W/2,22,14,'#ff3366');}
}`,
};

// Engines for reflex and strategy games.

export const ENGINES_C: Record<string, string> = {
  // Helix drop: drag or ←→ to turn the tower so the ball falls through the gaps; red kills.
  helix: String.raw`{
init:function(K){this.rot=0;this.by=0;this.vy=0;this.rings=[];for(var i=0;i<60;i++)this.rings.push(this.mk(K,i));this.cam=0;this.lx=null;},
mk:function(K,i){var gap=K.rand(0,6.28);return {y:220+i*130,gap:gap,gw:0.9,red:i>1&&Math.random()<0.7?K.rand(0,6.28):null,rw:K.rand(0.4,0.8),gone:false};},
update:function(K,dt){var s=this,i;s.rot+=K.axisX()*3.2*dt;if(K.ptr.down){if(s.lx!=null)s.rot+=(K.ptr.x-s.lx)*0.012;s.lx=K.ptr.x;}else s.lx=null;
 s.vy+=1400*dt;s.by+=s.vy*dt;var A=(-Math.PI/2-s.rot)%6.28;A=(A+12.56)%6.28;
 for(i=0;i<s.rings.length;i++){var r=s.rings[i];if(r.gone)continue;if(s.by+10>r.y&&s.by-s.vy*dt+10<=r.y+2){var inGap=Math.abs(Math.atan2(Math.sin(A-r.gap),Math.cos(A-r.gap)))<r.gw/2;
  if(inGap){r.gone=true;K.add(10+K.combo*2);K.tone(500+K.combo*40,0.06,'triangle',0.05);continue;}
  if(r.red!=null&&Math.abs(Math.atan2(Math.sin(A-r.red),Math.cos(A-r.red)))<r.rw/2&&K.combo<3){K.burst(K.W/2,K.H*0.4,340,40);K.over();return;}
  if(K.combo>=3){r.gone=true;K.burst(K.W/2,K.H*0.4,K.hue,30);K.sfx('boom');K.add(30);}K.combo=0;s.by=r.y-10;s.vy=-520;K.sfx('blip');}}
 if(s.rings[s.rings.length-1].y-s.by<1200)for(i=0;i<10;i++)s.rings.push(s.mk(K,s.rings.length));
 s.cam+=(s.by-K.H*0.35-s.cam)*Math.min(1,dt*8);},
draw:function(K){var s=this,cx=K.W/2,R=Math.min(K.W*0.4,180);if(!s.rings)return;K.rect(cx-10,0,20,K.H,K.col(K.hue,40,0.3),0);
 s.rings.forEach(function(r){var y=r.y-s.cam;if(r.gone||y<-30||y>K.H+30)return;K.x.save();K.x.translate(cx,y);K.x.scale(1,0.32);
  K.glow(K.col(K.hue+180,55),12);K.x.lineWidth=26;K.x.beginPath();K.x.arc(0,0,R,r.gap+s.rot+r.gw/2,r.gap+s.rot-r.gw/2+6.28);K.x.stroke();
  if(r.red!=null){K.glow('#ff3366',16);K.x.strokeStyle='#ff3366';K.x.beginPath();K.x.arc(0,0,R,r.red+s.rot-r.rw/2,r.red+s.rot+r.rw/2);K.x.stroke();}K.noGlow();K.x.restore();});
 K.circle(cx,s.by-s.cam-14+R*0.32,12,K.col(K.hue+180,70),20);}
}`,

  // Jump jump: auto-bounce up laser trampolines; steer with ←→, tilt or drag. Don't fall.
  jumper: String.raw`{
init:function(K){var s=this;s.p={x:K.W/2,y:K.H-80,vx:0,vy:-700};s.pl=[];for(var i=0;i<12;i++)s.pl.push({x:K.rand(30,K.W-90),y:K.H-40-i*K.H/10,w:70,m:i>4&&Math.random()<0.3?K.rand(40,90):0,spring:Math.random()<0.1});s.cam=0;s.hi=0;},
update:function(K,dt){var s=this,p=s.p,i;var t=K.axisX();if(!t&&K.ptr.down)t=K.clamp((K.ptr.x-p.x)/60,-1,1);p.vx=t*360;p.x+=p.vx*dt;if(p.x<0)p.x=K.W;if(p.x>K.W)p.x=0;
 p.vy+=1300*dt;p.y+=p.vy*dt;s.pl.forEach(function(q){if(q.m)q.x+=Math.sin(K.t*2+q.y)*q.m*dt;if(p.vy>0&&p.x>q.x-6&&p.x<q.x+q.w+6&&p.y>q.y-14&&p.y<q.y+6){p.vy=q.spring?-1250:-760;K.tone(q.spring?400:600,0.08,'triangle',0.05,q.spring?1400:900);}});
 if(p.y<s.cam+K.H*0.4)s.cam=p.y-K.H*0.4;var h=Math.floor(-s.cam/10);if(h>s.hi){K.score+=h-s.hi;s.hi=h;}
 for(i=s.pl.length-1;i>=0;i--)if(s.pl[i].y>s.cam+K.H+40){s.pl.splice(i,1);var top=Math.min.apply(null,s.pl.map(function(q){return q.y}));var gap=Math.min(K.H*0.17,90+s.hi*0.05);s.pl.push({x:K.rand(20,K.W-90),y:top-K.rand(gap*0.6,gap),w:Math.max(44,70-s.hi*0.01),m:Math.random()<Math.min(0.5,s.hi/3000)?K.rand(40,120):0,spring:Math.random()<0.08});}
 if(p.y>s.cam+K.H+40)K.over();},
draw:function(K){var s=this;if(!s.p)return;s.pl.forEach(function(q){K.rect(q.x,q.y-s.cam,q.w,6,q.spring?K.col(50,60):K.col(K.hue+(q.m?60:0),60),14);if(q.spring)K.text('⇈',q.x+q.w/2,q.y-s.cam-10,14,K.col(50,60));});
 var y=s.p.y-s.cam;K.rect(s.p.x-10,y-26,20,22,K.col(K.hue+180,65),16);K.rect(s.p.x-6,y-20,4,4,'#000',0);K.rect(s.p.x+2,y-20,4,4,'#000',0);}
}`,

  // Orbit tap: a spinner sweeps the circle; tap when it is inside the target arc. Faster each hit.
  timing: String.raw`{
init:function(K){this.a=0;this.dir=1;this.spd=2.2;this.tg=this.newT(0);this.flash=0;},
newT:function(a){return {a:a+Math.PI*(0.6+Math.random()*0.8)*(Math.random()<0.5?1:-1),w:Math.max(0.22,0.55-0)};},
update:function(K,dt){var s=this;s.a+=s.dir*s.spd*dt;s.flash-=dt;s.tg.w=Math.max(0.2,0.55-K.score*0.006);
 var da=Math.atan2(Math.sin(s.a-s.tg.a),Math.cos(s.a-s.tg.a));
 if(K.action()){if(Math.abs(da)<s.tg.w/2){K.add(1);s.flash=0.15;K.tone(600+K.combo*25,0.07,'square',0.04);s.dir*=-1;s.spd=Math.min(6,s.spd+0.12);s.tg=s.newT(s.a);s.prev=null;return;}else{K.over();return;}}
 var now=da*s.dir;if(s.prev!=null&&s.prev<s.tg.w/2&&now>=s.tg.w/2&&now<1){K.combo=0;K.over();return;}s.prev=now;},
draw:function(K){var s=this,cx=K.W/2,cy=K.H/2,R=Math.min(K.W,K.H)*0.3;if(s.tg==null)return;K.ring(cx,cy,R,K.col(K.hue,60,0.3),14);K.ring(cx,cy,R,K.col(K.hue+150,65),16,s.tg.a-s.tg.w/2,s.tg.a+s.tg.w/2);
 K.circle(cx+Math.cos(s.a)*R,cy+Math.sin(s.a)*R,13,'#fff',24);K.text(String(K.score),cx,cy,R*0.5,s.flash>0?K.col(K.hue+150,70):'rgba(255,255,255,.85)');}
}`,

  // 360° base defense: tap empty space around the core to build a laser turret (costs energy);
  // turrets aim and fire on their own. Waves come from every side.
  defense: String.raw`{
init:function(K){this.tu=[];this.e=[];this.b=[];this.en=60;this.hp=10;this.w=0;this.left=0;this.sp=0;this.gap=2;},
update:function(K,dt){var s=this,cx=K.W/2,cy=K.H/2,i,j;
 K.ptr.taps.forEach(function(p){var d=K.dist(p.x,p.y,cx,cy);if(d>40&&s.en>=25&&!s.tu.some(function(t){return K.dist(t.x,t.y,p.x,p.y)<34})){s.en-=25;s.tu.push({x:p.x,y:p.y,cd:0,a:0,lv:1});K.sfx('coin');}
  else{var t=s.tu.filter(function(t){return K.dist(t.x,t.y,p.x,p.y)<20})[0];if(t&&s.en>=40&&t.lv<3){s.en-=40;t.lv++;K.sfx('win');}}});
 if(!s.left&&!s.e.length){s.gap-=dt;if(s.gap<=0){s.w++;s.left=5+s.w*3;s.gap=3;if(s.w>1){K.add(50*s.w);s.en+=20;}}}
 s.sp-=dt;if(s.left>0&&s.sp<=0){s.sp=Math.max(0.25,1-s.w*0.05);s.left--;var a=K.rand(0,6.28),R=Math.max(K.W,K.H)*0.6;s.e.push({x:cx+Math.cos(a)*R,y:cy+Math.sin(a)*R,hp:2+Math.floor(s.w/2),max:2+Math.floor(s.w/2),v:K.rand(35,55)+s.w*2});}
 s.tu.forEach(function(t){t.cd-=dt;var tg=null,bd=150+t.lv*30;s.e.forEach(function(e){var d=K.dist(e.x,e.y,t.x,t.y);if(d<bd){bd=d;tg=e;}});if(tg){t.a=Math.atan2(tg.y-t.y,tg.x-t.x);if(t.cd<=0){t.cd=0.6/t.lv;s.b.push({x:t.x,y:t.y,vx:Math.cos(t.a)*500,vy:Math.sin(t.a)*500,l:0.6,d:t.lv});K.tone(900,0.03,'square',0.012,500);}}});
 for(i=s.b.length-1;i>=0;i--){var b=s.b[i];b.x+=b.vx*dt;b.y+=b.vy*dt;b.l-=dt;if(b.l<=0){s.b.splice(i,1);continue;}for(j=0;j<s.e.length;j++){var e=s.e[j];if(K.dist(b.x,b.y,e.x,e.y)<12){s.b.splice(i,1);e.hp-=b.d;if(e.hp<=0){K.burst(e.x,e.y,K.hue+40,10);s.e.splice(j,1);K.add(10);s.en+=6;K.sfx('hit');}break;}}}
 for(i=s.e.length-1;i>=0;i--){var e2=s.e[i],d2=K.dist(e2.x,e2.y,cx,cy)||1;e2.x+=(cx-e2.x)/d2*e2.v*dt;e2.y+=(cy-e2.y)/d2*e2.v*dt;if(d2<30){s.e.splice(i,1);s.hp--;K.sfx('boom');K.burst(cx,cy,340,16);if(s.hp<=0){K.over();return;}}}
 s.en+=dt*2;},
draw:function(K){var s=this,cx=K.W/2,cy=K.H/2;if(!s.tu)return;K.circle(cx,cy,24,K.col(K.hue,55),30);K.ring(cx,cy,40,K.col(K.hue,60,0.3),1);
 s.tu.forEach(function(t){K.ring(t.x,t.y,150+t.lv*30,K.col(K.hue+180,60,0.06),1);K.rect(t.x-10,t.y-10,20,20,K.col(K.hue+180,55),12);K.line(t.x,t.y,t.x+Math.cos(t.a)*18,t.y+Math.sin(t.a)*18,'#fff',4);K.text('★'.repeat(t.lv),t.x,t.y+18,9,'#ffd84d');});
 s.b.forEach(function(b){K.circle(b.x,b.y,3,K.col(K.hue+180,75));});s.e.forEach(function(e){K.ship(e.x,e.y,11,Math.atan2(cy-e.y,cx-e.x)+Math.PI/2,K.col(K.hue+40,60));});},
hud:function(K){var s=this;K.text('⚡'+Math.floor(s.en)+'   ♥'+s.hp+'   '+(K.T.level||'Level')+' '+s.w,K.W/2,22,15,'#cfe');K.text('👆 +🗼 25⚡ · 🗼👆 ★ 40⚡',K.W/2,K.H-18,12,'rgba(255,255,255,.5)');}
}`,

  // Ant colony: [W] / left button hatches a worker (gathers food), [S] / right button a soldier (fights beetles).
  colony: String.raw`{
init:function(K){this.food=30;this.ants=[];this.f=[];this.bt=[];this.hp=20;this.t=0;for(var i=0;i<6;i++)this.f.push(this.nf(K));},
nf:function(K){return {x:K.rand(30,K.W-30),y:K.rand(60,K.H-80),n:K.ri(5,12)};},
hatch:function(K,k){var s=this,c=k==='w'?10:20;if(s.food<c)return K.sfx('blip');s.food-=c;s.ants.push({k:k,x:K.W/2,y:K.H/2,c:0,tg:null});K.tone(k==='w'?600:300,0.1,'triangle',0.05);},
update:function(K,dt){var s=this,cx=K.W/2,cy=K.H/2,i;s.t+=dt;if(K.pressed('w','1'))s.hatch(K,'w');if(K.pressed('s','2'))s.hatch(K,'s');
 K.ptr.taps.forEach(function(p){if(p.y>K.H-70)s.hatch(K,p.x<K.W/2?'w':'s');});
 if(Math.random()<dt*(0.25+s.t*0.008)){var a=K.rand(0,6.28),R=Math.max(K.W,K.H)*0.6;s.bt.push({x:cx+Math.cos(a)*R,y:cy+Math.sin(a)*R,hp:3+Math.floor(s.t/40)});}
 if(s.f.length<6&&Math.random()<dt*0.5)s.f.push(s.nf(K));
 s.ants.forEach(function(a){var tx,ty;if(a.k==='w'){if(a.c){tx=cx;ty=cy;if(K.dist(a.x,a.y,cx,cy)<16){a.c=0;s.food+=3;K.add(3);}}else{if(!a.tg||a.tg.n<=0)a.tg=s.f.reduce(function(b,f){return !b||K.dist(f.x,f.y,a.x,a.y)<K.dist(b.x,b.y,a.x,a.y)?f:b},null);if(a.tg){tx=a.tg.x;ty=a.tg.y;if(K.dist(a.x,a.y,tx,ty)<10){a.tg.n--;a.c=1;}}}}
  else{var b=s.bt.reduce(function(b2,e){return !b2||K.dist(e.x,e.y,a.x,a.y)<K.dist(b2.x,b2.y,a.x,a.y)?e:b2},null);if(b){tx=b.x;ty=b.y;if(K.dist(a.x,a.y,tx,ty)<12&&Math.random()<dt*3){b.hp--;K.tone(200,0.03,'square',0.02);}}else{tx=cx+Math.cos(s.t+a.x)*50;ty=cy+Math.sin(s.t+a.x)*50;}}
  if(tx!=null){var d=K.dist(a.x,a.y,tx,ty)||1,v=a.k==='w'?90:110;a.x+=(tx-a.x)/d*v*dt;a.y+=(ty-a.y)/d*v*dt;}});
 s.f=s.f.filter(function(f){return f.n>0});
 for(i=s.bt.length-1;i>=0;i--){var e=s.bt[i];if(e.hp<=0){s.bt.splice(i,1);K.burst(e.x,e.y,30,12);K.add(15);K.sfx('hit');continue;}var d2=K.dist(e.x,e.y,cx,cy)||1;e.x+=(cx-e.x)/d2*30*dt;e.y+=(cy-e.y)/d2*30*dt;
  var victim=s.ants.filter(function(a){return a.k==='w'&&K.dist(a.x,a.y,e.x,e.y)<10})[0];if(victim&&Math.random()<dt*2)s.ants.splice(s.ants.indexOf(victim),1);
  if(d2<26){s.bt.splice(i,1);s.hp-=2;K.sfx('boom');if(s.hp<=0){K.over();return;}}}
 s.acc=(s.acc||0)+dt;if(s.acc>1){s.acc=0;K.score+=1;}},
draw:function(K){var s=this,cx=K.W/2,cy=K.H/2;if(!s.f)return;K.circle(cx,cy,22,K.col(30,40),20);K.text('⌂',cx,cy,20,'#fff');
 s.f.forEach(function(f){K.circle(f.x,f.y,4+f.n*0.6,K.col(110,55),12);});s.bt.forEach(function(e){K.circle(e.x,e.y,9,'#ff3366',14);});
 s.ants.forEach(function(a){K.circle(a.x,a.y,a.k==='s'?5:3.5,a.k==='s'?K.col(K.hue+40,60):K.col(K.hue+180,70),8);if(a.c)K.circle(a.x,a.y-5,2,K.col(110,60),0);});
 K.rect(0,K.H-64,K.W/2-2,64,'rgba(80,200,255,.08)',0);K.rect(K.W/2+2,K.H-64,K.W/2-2,64,'rgba(255,120,80,.08)',0);K.text('🐜 W · 10',K.W/4,K.H-32,16,'#cfe');K.text('⚔ S · 20',K.W*0.75,K.H-32,16,'#fdc');},
hud:function(K){var s=this;K.text('🍃'+s.food+'   ♥'+s.hp+'   🐜'+s.ants.length,K.W/2,22,15,'#cfe');}
}`,

  // Catapult siege vs. the AI castle: drag back and release to aim, hold [space]/shield button when their shot comes.
  catapult: String.raw`{
init:function(K){this.myHp=5;this.enHp=5;this.sh=null;this.es=null;this.turn='me';this.a=-0.8;this.pow=0.6;this.drag=null;this.ecd=2;this.shield=0;this.lvl=1;},
update:function(K,dt){var s=this,gy=K.H-60,mx=70,ex=K.W-70,g=600;s.shield-=dt;
 if(K.ptr.taps.length)s.drag={x:K.ptr.x,y:K.ptr.y};if(s.drag&&K.ptr.down){var dx=s.drag.x-K.ptr.x,dy=s.drag.y-K.ptr.y;if(Math.hypot(dx,dy)>10){s.a=Math.atan2(dy,dx);s.pow=K.clamp(Math.hypot(dx,dy)/220,0.2,1);}}
 s.a+=K.axisY()*1.4*dt;s.pow=K.clamp(s.pow+K.axisX()*0.6*dt,0.2,1);
 if(s.es&&(K.pressed(' ')||K.ptr.taps.length&&K.ptr.taps[0].x<K.W*0.3))s.shield=0.5;
 if(!s.sh&&((s.drag&&K.ptr.ups.length)||K.pressed('Enter','f'))){var v=Math.sqrt(K.W)*32*s.pow;s.sh={x:mx,y:gy-40,vx:Math.cos(s.a)*v,vy:Math.sin(s.a)*v};K.tone(180,0.2,'sawtooth',0.05,60);}if(K.ptr.ups.length)s.drag=null;
 s.ecd-=dt;if(!s.es&&s.ecd<=0){var dxe=ex-mx,t=1.6+K.rand(-0.15,0.15)/s.lvl;s.es={x:ex,y:gy-40,vx:-dxe/t*(1+K.rand(-0.06,0.06)/s.lvl),vy:-(g*t/2)};s.ecd=K.rand(3,5)-s.lvl*0.2;K.tone(140,0.2,'sawtooth',0.04,50);}
 [s.sh,s.es].forEach(function(b,k){if(!b)return;b.vy+=g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;var tx=k?mx:ex;
  if(Math.abs(b.x-tx)<34&&b.y>gy-70){if(k){if(s.shield>0){K.sfx('blip');K.add(20);}else{s.myHp--;K.sfx('boom');K.burst(mx,gy-40,340,30);}}else{s.enHp--;K.add(100);K.sfx('boom');K.burst(ex,gy-40,K.hue,30);}if(k)s.es=null;else s.sh=null;}
  else if(b.y>gy||b.x<-50||b.x>K.W+50){K.burst(b.x,gy,40,6);if(k)s.es=null;else s.sh=null;}});
 if(s.enHp<=0){s.lvl++;s.enHp=5+s.lvl;K.add(300);K.sfx('win');}if(s.myHp<=0)K.over();},
castle:function(K,x,gy,hp,col){for(var i=0;i<Math.max(0,hp);i++)K.rect(x-22+(i%3)*15,gy-14-Math.floor(i/3)*15,13,13,col,8);K.rect(x-26,gy,52,4,col,8);},
draw:function(K){var s=this,gy=K.H-60;if(s.myHp==null)return;K.rect(0,gy+4,K.W,2,K.col(K.hue,50,0.5),0);s.castle(K,70,gy,s.myHp,K.col(K.hue+180,60));s.castle(K,K.W-70,gy,s.enHp,K.col(K.hue+40,55));
 if(s.shield>0)K.ring(70,gy-30,48,'#8ff',4,-2.6,-0.5);
 for(var k=1;k<10;k++){var t=k*0.07,v=Math.sqrt(K.W)*32*s.pow;K.circle(70+Math.cos(s.a)*v*t,gy-40+Math.sin(s.a)*v*t+300*t*t,2,'rgba(255,255,255,'+(1-k/10)+')',0);}
 if(s.sh)K.circle(s.sh.x,s.sh.y,7,K.col(K.hue+180,70),16);if(s.es)K.circle(s.es.x,s.es.y,7,'#ff3366',16);},
hud:function(K){K.text((K.T.level||'Level')+' '+this.lvl+(this.es?'   🛡 ␣':''),K.W/2,22,15,'#cfe');}
}`,

  // Neon tactics: turn-based squad battle on a 7×7 grid. Tap a unit, then a tile to move (2) or an
  // adjacent enemy to attack. End turn by moving every unit or with [E].
  tactics: String.raw`{
init:function(K){var s=this;s.n=7;s.u=[];[[1,5],[3,6],[5,5]].forEach(function(p,i){s.u.push({x:p[0],y:p[1],me:1,hp:3,done:0,k:i});});[[1,1],[3,0],[5,1]].forEach(function(p,i){s.u.push({x:p[0],y:p[1],me:0,hp:3,k:i});});
 s.walls=[[3,3],[2,3],[4,3]].filter(function(){return Math.random()<0.8});s.sel=null;s.turn=1;s.ai=0;s.round=1;},
at:function(x,y){return this.u.filter(function(u){return u.hp>0&&u.x===x&&u.y===y})[0];},
wall:function(x,y){return this.walls.some(function(w){return w[0]===x&&w[1]===y});},
free:function(x,y){return x>=0&&y>=0&&x<this.n&&y<this.n&&!this.at(x,y)&&!this.wall(x,y);},
cell:function(K){var S=Math.min(K.W,K.H-100)*0.9;return {c:S/7,ox:(K.W-S)/2,oy:(K.H-S)/2+10};},
hit:function(K,a,b){b.hp--;var C=this.cell(K);K.burst(C.ox+b.x*C.c+C.c/2,C.oy+b.y*C.c+C.c/2,b.me?340:K.hue+40,16);K.sfx('hit');if(!b.me)K.add(50);},
endTurn:function(K){var s=this;s.turn=0;s.ai=0.5;s.u.forEach(function(u){u.done=0;});},
update:function(K,dt){var s=this,C=s.cell(K);var mine=s.u.filter(function(u){return u.me&&u.hp>0}),theirs=s.u.filter(function(u){return !u.me&&u.hp>0});
 if(!theirs.length){K.add(300*s.round);K.sfx('win');var keep=s.u.filter(function(u){return u.me&&u.hp>0});s.init(K);s.u=keep.concat(s.u.filter(function(u){return !u.me}));s.u.forEach(function(u){if(!u.me)u.hp=3+Math.floor(K.score/1000);});return;}
 if(!mine.length){K.over();return;}
 if(s.turn){if(K.pressed('e'))return s.endTurn(K);K.ptr.taps.forEach(function(p){var x=Math.floor((p.x-C.ox)/C.c),y=Math.floor((p.y-C.oy)/C.c),t=s.at(x,y);
  if(t&&t.me&&!t.done){s.sel=t;K.sfx('blip');return;}if(!s.sel)return;var d=Math.abs(x-s.sel.x)+Math.abs(y-s.sel.y);
  if(t&&!t.me&&d===1){s.hit(K,s.sel,t);s.sel.done=1;s.sel=null;}else if(!t&&d<=2&&d>0&&s.free(x,y)){s.sel.x=x;s.sel.y=y;var adj=s.u.filter(function(e){return !e.me&&e.hp>0&&Math.abs(e.x-x)+Math.abs(e.y-y)===1})[0];if(adj)s.hit(K,s.sel,adj);s.sel.done=1;s.sel=null;K.sfx('blip');}
  if(mine.every(function(u){return u.done}))s.endTurn(K);});return;}
 s.ai-=dt;if(s.ai>0)return;var act=theirs.filter(function(u){return !u.done})[0];if(!act){s.turn=1;s.round++;return;}act.done=1;s.ai=0.35;
 var tg=mine.reduce(function(b,u){return !b||Math.abs(u.x-act.x)+Math.abs(u.y-act.y)<Math.abs(b.x-act.x)+Math.abs(b.y-act.y)?u:b},null);
 for(var st=0;st<2&&Math.abs(tg.x-act.x)+Math.abs(tg.y-act.y)>1;st++){var opts=[[1,0],[-1,0],[0,1],[0,-1]].filter(function(d){return s.free(act.x+d[0],act.y+d[1])}).sort(function(a,b){return (Math.abs(tg.x-act.x-a[0])+Math.abs(tg.y-act.y-a[1]))-(Math.abs(tg.x-act.x-b[0])+Math.abs(tg.y-act.y-b[1]))});if(!opts.length)break;act.x+=opts[0][0];act.y+=opts[0][1];}
 if(Math.abs(tg.x-act.x)+Math.abs(tg.y-act.y)===1)s.hit(K,act,tg);},
draw:function(K){var s=this;if(!s.u)return;var C=s.cell(K),c=C.c;for(var y=0;y<7;y++)for(var x=0;x<7;x++){var X=C.ox+x*c,Y=C.oy+y*c,d=s.sel?Math.abs(x-s.sel.x)+Math.abs(y-s.sel.y):9;
 K.x.fillStyle=s.wall(x,y)?K.col(K.hue,25,0.7):d<=2&&d>0&&s.free(x,y)?K.col(K.hue+150,50,0.18):'rgba(255,255,255,.03)';K.x.beginPath();for(var k=0;k<6;k++){var a=k*Math.PI/3+Math.PI/6;K.x.lineTo(X+c/2+Math.cos(a)*c*0.5,Y+c/2+Math.sin(a)*c*0.5);}K.x.fill();}
 s.u.forEach(function(u){if(u.hp<=0)return;var X=C.ox+u.x*c+c/2,Y=C.oy+u.y*c+c/2,col=u.me?K.col(K.hue+180,65):K.col(K.hue+40,55);if(u===s.sel)K.ring(X,Y,c*0.42,'#fff',2);
  u.me?K.ship(X,Y,c*0.3,0,col):K.ship(X,Y,c*0.3,Math.PI,col);K.text('♥'.repeat(u.hp),X,Y+c*0.38,10,u.done&&u.me?'rgba(255,255,255,.3)':'#ff8fb4');});},
hud:function(K){K.text((this.turn?'⚔ ':'⏳ ')+(K.T.level||'Level')+' '+this.round+'  ·  E ⏭',K.W/2,22,15,'#cfe');}
}`,

  // Planetary shield: rotate the shield (←→ / drag around) to bounce meteors away from the planet.
  shield: String.raw`{
init:function(K){this.a=0;this.m=[];this.hp=5;this.sp=1;this.t=0;this.w=1.0;},
update:function(K,dt){var s=this,cx=K.W/2,cy=K.H/2,R=Math.min(K.W,K.H)*0.2,i;s.t+=dt;s.a+=K.axisX()*4*dt;if(K.ptr.down)s.a=Math.atan2(K.ptr.y-cy,K.ptr.x-cx);
 s.sp-=dt;if(s.sp<=0){s.sp=Math.max(0.3,1.3-s.t*0.02);var a=K.rand(0,6.28),D=Math.max(K.W,K.H)*0.6,v=K.rand(70,110)+s.t*1.5;s.m.push({x:cx+Math.cos(a)*D,y:cy+Math.sin(a)*D,vx:-Math.cos(a)*v,vy:-Math.sin(a)*v,out:0});}
 for(i=s.m.length-1;i>=0;i--){var m=s.m[i];m.x+=m.vx*dt;m.y+=m.vy*dt;var d=K.dist(m.x,m.y,cx,cy);
  if(m.out){if(d>Math.max(K.W,K.H))s.m.splice(i,1);continue;}
  if(d<R+12&&d>R-10){var ma=Math.atan2(m.y-cy,m.x-cx),da=Math.atan2(Math.sin(ma-s.a),Math.cos(ma-s.a));if(Math.abs(da)<s.w/2){var nx=(m.x-cx)/d,ny=(m.y-cy)/d,dot=m.vx*nx+m.vy*ny;m.vx-=2*dot*nx;m.vy-=2*dot*ny;m.out=1;K.add(10+K.combo);K.tone(700+K.combo*20,0.06,'square',0.04);continue;}}
  if(d<R*0.55){s.m.splice(i,1);s.hp--;K.combo=0;K.burst(m.x,m.y,340,20);K.sfx('boom');if(s.hp<=0){K.over();return;}}}},
draw:function(K){var s=this,cx=K.W/2,cy=K.H/2,R=Math.min(K.W,K.H)*0.2;if(!s.m)return;K.circle(cx,cy,R*0.5,K.col(K.hue+150,40),30);K.ring(cx,cy,R*0.5,K.col(K.hue+150,60),2);
 K.ring(cx,cy,R,K.col(K.hue+180,70),8,s.a-s.w/2,s.a+s.w/2);s.m.forEach(function(m){K.circle(m.x,m.y,7,m.out?K.col(K.hue+150,60,0.5):K.col(25,60),12);});},
hud:function(K){K.text('♥'.repeat(Math.max(0,this.hp)),K.W/2,22,16,'#ff8fb4');}
}`,
};

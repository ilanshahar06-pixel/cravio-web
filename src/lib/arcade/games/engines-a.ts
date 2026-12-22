// Engines for space, racing and action games. Each is a JS object literal: init / update / draw
// (and optional hud), run by the kit in runtime.ts. K.cfg holds the game's own options.

export const ENGINES_A: Record<string, string> = {
  // Vertical shooter with waves, power-ups and a boss every level.
  shooter: String.raw`{
init:function(K){this.p={x:K.W/2,y:K.H-90};this.b=[];this.e=[];this.eb=[];this.pu=[];this.cd=0;this.sp=1;this.lives=3;this.lvl=1;this.boss=null;this.inv=0;this.gun=1;},
update:function(K,dt){var s=this,p=s.p,i,j;var ax=K.axisX(),ay=K.axisY();
 if(ax||ay){p.x+=ax*380*dt;p.y+=ay*380*dt;}else if(K.ptr.down){p.x+=(K.ptr.x-p.x)*Math.min(1,dt*12);p.y+=(K.ptr.y-70-p.y)*Math.min(1,dt*12);}
 p.x=K.clamp(p.x,20,K.W-20);p.y=K.clamp(p.y,K.H*0.35,K.H-30);s.inv-=dt;
 s.cd-=dt;if(s.cd<=0){s.cd=0.15;for(i=0;i<s.gun;i++)s.b.push({x:p.x+(i-(s.gun-1)/2)*12,y:p.y-18,vx:(i-(s.gun-1)/2)*60});K.tone(900,0.04,'square',0.015,300);}
 s.sp-=dt;if(s.sp<=0&&!s.boss){s.sp=Math.max(0.22,0.9-s.lvl*0.08);s.e.push({x:K.rand(30,K.W-30),y:-20,vy:K.rand(70,130)+s.lvl*14,hp:1+(Math.random()<s.lvl*0.08?1:0),ph:K.rand(0,6),cd:K.rand(1,3)});}
 if(!s.boss&&K.score>=s.lvl*(K.cfg.bossAt||500)){s.boss={x:K.W/2,y:-70,hp:25+s.lvl*12,max:25+s.lvl*12,cd:1.2};}
 for(i=s.b.length-1;i>=0;i--){var b=s.b[i];b.y-=640*dt;b.x+=(b.vx||0)*dt;if(b.y<-10){s.b.splice(i,1);continue;}
  for(j=s.e.length-1;j>=0;j--){var e=s.e[j];if(K.dist(b.x,b.y,e.x,e.y)<18){s.b.splice(i,1);if(--e.hp<=0){K.burst(e.x,e.y,K.hue+40);K.sfx('hit');s.e.splice(j,1);K.add(10*s.lvl);if(Math.random()<0.08)s.pu.push({x:e.x,y:e.y});}break;}}
  if(s.boss&&s.b[i]===b&&Math.abs(b.x-s.boss.x)<60&&Math.abs(b.y-s.boss.y)<34){s.b.splice(i,1);s.boss.hp--;K.burst(b.x,b.y,K.hue+180,3);}}
 for(i=s.e.length-1;i>=0;i--){var e2=s.e[i];e2.y+=e2.vy*dt;e2.x+=Math.sin(K.t*2+e2.ph)*70*dt;e2.cd-=dt;if(e2.cd<=0&&e2.y<K.H*0.6){e2.cd=K.rand(1.5,3.5)-s.lvl*0.1;s.eb.push({x:e2.x,y:e2.y,vx:(p.x-e2.x)*0.4,vy:200});}
  if(e2.y>K.H+20)s.e.splice(i,1);else if(K.dist(e2.x,e2.y,p.x,p.y)<22)s.hurt(K,i);}
 if(s.boss){var B=s.boss;B.y+=(90-B.y)*dt*1.5;B.x=K.W/2+Math.sin(K.t*0.9)*K.W*0.3;B.cd-=dt;if(B.cd<=0){B.cd=Math.max(0.5,1.3-s.lvl*0.08);for(i=-2;i<=2;i++)s.eb.push({x:B.x,y:B.y+30,vx:i*70,vy:220});K.tone(200,0.15,'sawtooth',0.03,90);}
  if(B.hp<=0){K.burst(B.x,B.y,K.hue,60);K.sfx('boom');K.add(300*s.lvl);s.boss=null;s.lvl++;s.eb=[];}}
 for(i=s.eb.length-1;i>=0;i--){var q=s.eb[i];q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.y>K.H+10)s.eb.splice(i,1);else if(K.dist(q.x,q.y,p.x,p.y)<14){s.eb.splice(i,1);s.hurt(K,-1);}}
 for(i=s.pu.length-1;i>=0;i--){var u=s.pu[i];u.y+=90*dt;if(K.dist(u.x,u.y,p.x,p.y)<24){s.pu.splice(i,1);s.gun=Math.min(5,s.gun+1);K.sfx('coin');}else if(u.y>K.H)s.pu.splice(i,1);}},
hurt:function(K,i){if(this.inv>0)return;if(i>=0)this.e.splice(i,1);this.lives--;this.inv=1.5;K.combo=0;this.gun=Math.max(1,this.gun-1);K.burst(this.p.x,this.p.y,340,24);K.sfx('boom');if(this.lives<=0)K.over();},
draw:function(K){var s=this;if(!s.p)return;s.b.forEach(function(b){K.rect(b.x-2,b.y-8,4,12,K.col(K.hue+180,70));});
 s.e.forEach(function(e){K.ship(e.x,e.y,14,Math.PI,K.col(K.hue+40,60));});s.eb.forEach(function(q){K.circle(q.x,q.y,4,'#ff3366');});
 s.pu.forEach(function(u){K.circle(u.x,u.y,8+Math.sin(K.t*8)*2,K.col(120,60));});
 if(s.boss){var B=s.boss;K.glow(K.col(K.hue+20,55),24);K.x.beginPath();K.x.ellipse(B.x,B.y,64,30,0,0,7);K.x.fill();K.noGlow();K.rect(B.x-50,B.y-44,100*B.hp/B.max,5,'#ff3366');}
 if(s.inv<=0||Math.floor(K.t*12)%2)K.ship(s.p.x,s.p.y,18,0,K.col(K.hue+180,70));},
hud:function(K){K.text('♥'.repeat(Math.max(0,this.lives)),K.W/2,22,18,'#ff4d88');K.text((K.T.level||'Level')+' '+this.lvl,K.W/2,44,13,'rgba(255,255,255,.6)');}
}`,

  // Classic marching invaders with shields.
  invaders: String.raw`{
init:function(K){var s=this;s.p=K.W/2;s.b=null;s.eb=[];s.e=[];s.dir=1;s.sp=30;s.lives=3;s.wave=0;s.next(K);},
next:function(K){var s=this,cols=Math.min(10,Math.floor((K.W-60)/48)),r,c;s.e=[];s.wave++;for(r=0;r<5;r++)for(c=0;c<cols;c++)s.e.push({x:40+c*44,y:70+r*36,r:r});s.sp=30+s.wave*8;},
update:function(K,dt){var s=this,i,j;s.p=K.clamp(s.p+K.axisX()*360*dt+(K.ptr.down?(K.ptr.x-s.p)*Math.min(1,dt*10):0),20,K.W-20);
 if(!s.b&&(K.down(' ','ArrowUp')||K.ptr.down)){s.b={x:s.p,y:K.H-60};K.sfx('shoot');}
 if(s.b){s.b.y-=700*dt;if(s.b.y<0)s.b=null;}
 var edge=false;s.e.forEach(function(e){e.x+=s.dir*s.sp*dt;if(e.x<20||e.x>K.W-20)edge=true;});
 if(edge){s.dir*=-1;s.e.forEach(function(e){e.y+=18;});}
 for(i=s.e.length-1;i>=0;i--){var e=s.e[i];if(s.b&&Math.abs(s.b.x-e.x)<16&&Math.abs(s.b.y-e.y)<14){K.burst(e.x,e.y,K.hue+e.r*30);K.sfx('hit');s.e.splice(i,1);s.b=null;K.add((5-e.r)*10);s.sp+=1.5;continue;}
  if(e.y>K.H-80){K.over();return;}}
 if(s.e.length&&Math.random()<dt*(0.8+s.wave*0.3)){var sh=s.e[K.ri(0,s.e.length-1)];s.eb.push({x:sh.x,y:sh.y});}
 for(j=s.eb.length-1;j>=0;j--){var q=s.eb[j];q.y+=(240+s.wave*20)*dt;if(q.y>K.H)s.eb.splice(j,1);else if(Math.abs(q.x-s.p)<18&&q.y>K.H-56&&q.y<K.H-30){s.eb.splice(j,1);s.lives--;K.burst(s.p,K.H-44,340,20);K.sfx('boom');K.combo=0;if(s.lives<=0)K.over();}}
 if(!s.e.length){K.sfx('win');s.next(K);}},
draw:function(K){var s=this;if(!s.e)return;s.e.forEach(function(e){var c=K.col(K.hue+e.r*30,60),w=Math.sin(K.t*6)>0?4:0;K.rect(e.x-12,e.y-8,24,14,c);K.rect(e.x-14,e.y+2+w,6,6,c);K.rect(e.x+8,e.y+2+w,6,6,c);});
 if(s.b)K.rect(s.b.x-2,s.b.y-10,4,14,'#fff');s.eb.forEach(function(q){K.rect(q.x-2,q.y,4,10,'#ff3366');});K.ship(s.p,K.H-44,16,0,K.col(K.hue+180,70));},
hud:function(K){K.text('♥'.repeat(Math.max(0,this.lives))+'  '+(K.T.level||'Level')+' '+this.wave,K.W/2,22,15,'#ff8fb4');}
}`,

  // Orbit a planet on one of three rings: tap or ↑↓ to change ring, collect cores, dodge rocks.
  orbit: String.raw`{
init:function(K){this.a=0;this.ring=1;this.r=[0.18,0.28,0.38];this.items=[];this.sp=0;this.spd=1.4;},
R:function(K,i){return Math.min(K.W,K.H)*this.r[i];},
update:function(K,dt){var s=this,cx=K.W/2,cy=K.H/2,i;s.spd+=dt*0.02;s.a+=s.spd*dt;
 if(K.pressed('ArrowUp','w')||K.ptr.taps.length&&K.ptr.taps[0].y<cy)s.ring=Math.min(2,s.ring+1);
 if(K.pressed('ArrowDown','s',' ')||K.ptr.taps.length&&K.ptr.taps[0].y>=cy)s.ring=Math.max(0,s.ring-1);
 s.sp-=dt;if(s.sp<=0){s.sp=K.rand(0.4,0.9);s.items.push({ring:K.ri(0,2),a:s.a+Math.PI*K.rand(0.6,1.4),bad:Math.random()<0.55,t:0});}
 var px=cx+Math.cos(s.a)*s.R(K,s.ring),py=cy+Math.sin(s.a)*s.R(K,s.ring);
 for(i=s.items.length-1;i>=0;i--){var it=s.items[i];it.t+=dt;it.a-=dt*0.4;if(it.t>7){s.items.splice(i,1);continue;}
  var ix=cx+Math.cos(it.a)*s.R(K,it.ring),iy=cy+Math.sin(it.a)*s.R(K,it.ring);
  if(K.dist(px,py,ix,iy)<20){s.items.splice(i,1);if(it.bad){K.burst(px,py,340,30);K.over();return;}K.add(10+K.combo);K.sfx('coin');K.burst(ix,iy,K.hue+150,8);}}},
draw:function(K){var s=this,cx=K.W/2,cy=K.H/2;if(!s.r)return;K.circle(cx,cy,Math.min(K.W,K.H)*0.08,K.col(K.hue,50),30);
 for(var i=0;i<3;i++)K.ring(cx,cy,s.R(K,i),K.col(K.hue,60,0.25),1);
 s.items.forEach(function(it){var ix=cx+Math.cos(it.a)*s.R(K,it.ring),iy=cy+Math.sin(it.a)*s.R(K,it.ring);if(it.bad){K.rect(ix-8,iy-8,16,16,'#ff3366');}else K.circle(ix,iy,7,K.col(K.hue+150,65));});
 K.ship(cx+Math.cos(s.a)*s.R(K,s.ring),cy+Math.sin(s.a)*s.R(K,s.ring),12,s.a+Math.PI,K.col(K.hue+180,70));}
}`,

  // Free movement dodger. opts: pull (black hole in the middle), sides (rain from every side).
  dodger: String.raw`{
init:function(K){this.p={x:K.W/2,y:K.H*0.75};this.h=[];this.o=[];this.sp=0;this.t=0;},
update:function(K,dt){var s=this,p=s.p,i,cx=K.W/2,cy=K.H/2;s.t+=dt;var ax=K.axisX(),ay=K.axisY();
 if(ax||ay){p.x+=ax*340*dt;p.y+=ay*340*dt;}else if(K.ptr.down){p.x+=(K.ptr.x-p.x)*Math.min(1,dt*10);p.y+=(K.ptr.y-p.y)*Math.min(1,dt*10);}
 if(K.cfg.pull){var d=K.dist(p.x,p.y,cx,cy)||1,f=(60+s.t*4)*dt;p.x+=(cx-p.x)/d*f;p.y+=(cy-p.y)/d*f;if(d<Math.min(K.W,K.H)*0.07){K.burst(p.x,p.y,K.hue,40);K.over();return;}}
 p.x=K.clamp(p.x,12,K.W-12);p.y=K.clamp(p.y,12,K.H-12);
 s.sp-=dt;var rate=Math.max(0.08,0.5-s.t*0.012);if(s.sp<=0){s.sp=rate;var side=K.cfg.sides?K.ri(0,3):0,v=K.rand(160,240)+s.t*5,o;
  if(side===0)o={x:K.rand(0,K.W),y:-10,vx:K.rand(-30,30),vy:v};else if(side===1)o={x:K.W+10,y:K.rand(0,K.H),vx:-v,vy:K.rand(-30,30)};else if(side===2)o={x:K.rand(0,K.W),y:K.H+10,vx:K.rand(-30,30),vy:-v};else o={x:-10,y:K.rand(0,K.H),vx:v,vy:K.rand(-30,30)};
  o.good=Math.random()<0.18;s.h.push(o);}
 for(i=s.h.length-1;i>=0;i--){var o2=s.h[i];o2.x+=o2.vx*dt;o2.y+=o2.vy*dt;if(K.cfg.pull){o2.x+=(cx-o2.x)*dt*0.3;o2.y+=(cy-o2.y)*dt*0.3;}
  if(o2.x<-30||o2.x>K.W+30||o2.y<-30||o2.y>K.H+30){s.h.splice(i,1);continue;}
  if(K.dist(o2.x,o2.y,p.x,p.y)<(o2.good?18:13)){s.h.splice(i,1);if(o2.good){K.add(25);K.sfx('coin');}else{K.burst(p.x,p.y,340,30);K.sfx('boom');K.over();return;}}}
s.acc=(s.acc||0)+dt;if(s.acc>0.25){s.acc=0;K.score+=1;}},
draw:function(K){var s=this;if(!s.p)return;if(K.cfg.pull){var r=Math.min(K.W,K.H)*0.07;for(var k=4;k>0;k--)K.ring(K.W/2,K.H/2,r*k*0.9+Math.sin(K.t*3+k)*4,K.col(K.hue+k*15,55,0.5/k),2);K.circle(K.W/2,K.H/2,r,'#000',40);}
 s.h.forEach(function(o){if(o.good)K.circle(o.x,o.y,7,K.col(K.hue+150,65));else K.line(o.x,o.y,o.x-o.vx*0.06,o.y-o.vy*0.06,K.col(200,70),3);});
 K.circle(s.p.x,s.p.y,10,K.col(K.hue+180,70),20);}
}`,

  // Ride the sound wave: the wave carries you; hold (or ↑) to jump over spikes, grab notes.
  surf: String.raw`{
init:function(K){this.y=0;this.vy=0;this.air=false;this.o=[];this.sp=1;this.spd=220;this.d=0;},
wave:function(K,x){return K.H*0.62+Math.sin((x+this.d)*0.012)*K.H*0.12+Math.sin((x+this.d)*0.031)*K.H*0.04;},
update:function(K,dt){var s=this,i,px=K.W*0.25;s.spd+=dt*6;s.d+=s.spd*dt;var g=s.wave(K,px);
 if(!s.air){s.y=g;if(K.down(' ','ArrowUp','w')||K.ptr.down||K.ptr.taps.length){s.air=true;s.vy=-520;K.tone(520,0.08,'triangle',0.05,880);}}
 else{s.vy+=1300*dt;s.y+=s.vy*dt;if(s.y>=g){s.air=false;s.y=g;}}
 s.sp-=dt;if(s.sp<=0){s.sp=K.rand(0.6,1.3)*240/s.spd;s.o.push({x:K.W+20,note:Math.random()<0.4,h:K.rand(60,120)});}
 for(i=s.o.length-1;i>=0;i--){var o=s.o[i];o.x-=s.spd*dt;if(o.x<-20){s.o.splice(i,1);if(!o.note)K.add(5);continue;}
  var oy=s.wave(K,o.x)-(o.note?o.h:0);if(Math.abs(o.x-px)<16&&Math.abs(oy-s.y)<22){s.o.splice(i,1);if(o.note){K.add(20);K.tone(660+K.combo*40,0.1,'triangle',0.06);}else{K.burst(px,s.y,340,30);K.over();return;}}}},
draw:function(K){var s=this;if(s.d==null)return;K.glow(K.col(K.hue,60),16);K.x.lineWidth=3;K.x.beginPath();for(var x2=0;x2<=K.W;x2+=8){var y2=s.wave(K,x2);x2?K.x.lineTo(x2,y2):K.x.moveTo(x2,y2);}K.x.stroke();K.noGlow();
 s.o.forEach(function(o){var oy=s.wave(K,o.x);if(o.note)K.text('♪',o.x,oy-o.h,24,K.col(K.hue+150,70));else{K.glow('#ff3366',12);K.x.beginPath();K.x.moveTo(o.x-12,oy);K.x.lineTo(o.x,oy-26);K.x.lineTo(o.x+12,oy);K.x.fill();K.noGlow();}});
 K.circle(K.W*0.25,(s.y||s.wave(K,K.W*0.25))-10,10,K.col(K.hue+180,70),20);}
}`,

  // Top-down road. opts: lanes (snap lane change), drift (smooth slide + boost), kart (coins + boost pads).
  racer: String.raw`{
init:function(K){this.x=0.5;this.vx=0;this.cars=[];this.items=[];this.spd=300;this.sp=1;this.off=0;this.lane=1;this.boost=0;},
road:function(K){var w=Math.min(K.W*0.9,520);return {l:(K.W-w)/2,w:w};},
update:function(K,dt){var s=this,R=s.road(K),i,n=K.cfg.lanes||3,px;s.spd+=dt*(K.cfg.kart?6:10);var v=s.spd*(s.boost>0?1.6:1);s.boost-=dt;s.off=(s.off+v*dt)%80;
 if(K.cfg.lanes){if(K.pressed('ArrowLeft','a')||K.ptr.taps.length&&K.ptr.taps[0].x<K.W/2)s.lane=Math.max(0,s.lane-1);if(K.pressed('ArrowRight','d')||K.ptr.taps.length&&K.ptr.taps[0].x>=K.W/2)s.lane=Math.min(n-1,s.lane+1);s.x+=((s.lane+0.5)/n-s.x)*Math.min(1,dt*14);}
 else{var t=K.axisX();if(!t&&K.ptr.down)t=K.clamp((K.ptr.x-(R.l+s.x*R.w))/60,-1,1);s.vx+=t*(K.cfg.drift?2.2:4)*dt;s.vx*=K.cfg.drift?0.985:0.85;s.x+=s.vx*dt*(K.cfg.drift?1.4:1)+t*(K.cfg.drift?0:1.6)*dt;
  if(K.cfg.drift&&Math.abs(s.vx)>0.5)s.dr=(s.dr||0)+dt;else if(s.dr>0.6){K.add(Math.floor(s.dr*20));K.sfx('coin');s.dr=0;}else s.dr=0;}
 if(s.x<0.04||s.x>0.96){s.x=K.clamp(s.x,0.04,0.96);s.vx*=-0.4;s.spd*=0.97;}
 px=R.l+s.x*R.w;s.sp-=dt;if(s.sp<=0){s.sp=K.rand(0.35,0.8)*320/s.spd*1.6;var ln=K.ri(0,n-1);s.cars.push({x:(ln+0.5)/n,y:-60,v:K.rand(0.3,0.6),h:K.ri(0,360)});
  if(K.cfg.kart&&Math.random()<0.6)s.items.push({x:K.rand(0.1,0.9),y:-40,b:Math.random()<0.3});}
 for(i=s.cars.length-1;i>=0;i--){var c=s.cars[i];c.y+=v*(1-c.v)*dt;if(c.y>K.H+60){s.cars.splice(i,1);K.add(10);continue;}
  if(Math.abs(R.l+c.x*R.w-px)<30&&Math.abs(c.y-(K.H-110))<52){if(s.boost>0){s.cars.splice(i,1);K.burst(R.l+c.x*R.w,c.y,c.h,20);K.add(30);K.sfx('hit');}else{K.burst(px,K.H-110,340,40);K.sfx('boom');K.over();return;}}}
 for(i=s.items.length-1;i>=0;i--){var it=s.items[i];it.y+=v*dt;if(it.y>K.H+20){s.items.splice(i,1);continue;}if(Math.abs(R.l+it.x*R.w-px)<28&&Math.abs(it.y-(K.H-110))<40){s.items.splice(i,1);if(it.b){s.boost=2;K.tone(300,0.4,'sawtooth',0.04,900);}else{K.add(15);K.sfx('coin');}}}
 if(K.cfg.drift&&(K.pressed(' ')||K.ptr.taps.length>1)&&!(s.bc>0)){s.boost=1.2;s.bc=5;}s.bc=(s.bc||0)-dt;},
car:function(K,x,y,col){K.glow(col,16);K.x.fillRect(x-17,y-30,34,60);K.noGlow();K.x.fillStyle='rgba(0,0,0,.55)';K.x.fillRect(x-12,y-14,24,14);K.rect(x-15,y+24,8,4,'#ff3366');K.rect(x+7,y+24,8,4,'#ff3366');},
draw:function(K){var s=this,R=s.road(K),n=K.cfg.lanes||3;if(s.x==null)return;K.x.fillStyle='rgba(20,10,40,.8)';K.x.fillRect(R.l,0,R.w,K.H);K.rect(R.l-4,0,4,K.H,K.col(K.hue,60),14);K.rect(R.l+R.w,0,4,K.H,K.col(K.hue,60),14);
 for(var l=1;l<n;l++)for(var y=-80+s.off;y<K.H;y+=80)K.rect(R.l+R.w*l/n-2,y,4,40,'rgba(255,255,255,.35)',0);
 s.items.forEach(function(it){var ix=R.l+it.x*R.w;if(it.b)K.text('⚡',ix,it.y,26,'#ffd84d');else K.circle(ix,it.y,8,K.col(50,60));});
 s.cars.forEach(function(c){s.car(K,R.l+c.x*R.w,c.y,K.col(c.h,55));});
 var px=R.l+s.x*R.w;if(s.boost>0)for(var k=0;k<3;k++)K.rect(px-10+k*8,K.H-76+Math.random()*10,4,20,K.col(30,60),12);
 K.x.save();K.x.translate(px,K.H-110);K.x.rotate((s.vx||0)*0.25);s.car(K,0,0,K.col(K.hue+180,65));K.x.restore();}
}`,

  // Side-scrolling stunt runner: jump (tap/space) over gaps and barriers, flip in the air for points.
  runner: String.raw`{
init:function(K){this.y=0;this.vy=0;this.g=true;this.rot=0;this.o=[];this.spd=280;this.sp=1;this.d=0;},
update:function(K,dt){var s=this,i,gy=K.H*0.72,px=K.W*0.22;s.spd+=dt*8;s.d+=s.spd*dt;
 if(s.g&&(K.pressed(' ','ArrowUp','w')||K.ptr.taps.length)){s.g=false;s.vy=-640;K.tone(300,0.12,'sawtooth',0.04,700);}
 if(!s.g){s.vy+=1500*dt;s.y+=s.vy*dt;s.rot+=(K.down(' ','ArrowUp','w')||K.ptr.down?9:4)*dt;if(s.y>=0){s.y=0;s.g=true;var f=Math.round(s.rot/(Math.PI*2));if(f>0){K.add(50*f);K.sfx('coin');}s.rot=0;}}
 s.sp-=dt;if(s.sp<=0){s.sp=K.rand(0.8,1.6)*280/s.spd;s.o.push({x:K.W+30,w:K.rand(24,46),h:K.rand(26,56),ramp:Math.random()<0.25});}
 for(i=s.o.length-1;i>=0;i--){var o=s.o[i];o.x-=s.spd*dt;if(o.x<-60){s.o.splice(i,1);K.add(10);continue;}
  if(!o.ramp&&px+16>o.x&&px-16<o.x+o.w&&gy+s.y>gy-o.h){K.burst(px,gy+s.y,340,30);K.sfx('boom');K.over();return;}
  if(o.ramp&&s.g&&Math.abs(px-o.x-o.w/2)<12){s.g=false;s.vy=-900;K.tone(500,0.2,'square',0.03,1200);}}},
draw:function(K){var s=this,gy=K.H*0.72,px=K.W*0.22;if(s.d==null)return;K.rect(0,gy,K.W,3,K.col(K.hue,60),16);
 for(var x2=-(s.d%60);x2<K.W;x2+=60)K.rect(x2,gy+12,30,2,K.col(K.hue,60,0.3),0);
 s.o.forEach(function(o){if(o.ramp){K.glow(K.col(150,60),14);K.x.beginPath();K.x.moveTo(o.x,gy);K.x.lineTo(o.x+o.w,gy-30);K.x.lineTo(o.x+o.w,gy);K.x.fill();K.noGlow();}else K.rect(o.x,gy-o.h,o.w,o.h,'#ff3366',14);});
 K.x.save();K.x.translate(px,gy+s.y-16);K.x.rotate(s.rot);K.glow(K.col(K.hue+180,65),16);K.x.lineWidth=3;K.x.beginPath();K.x.arc(-14,10,8,0,7);K.x.moveTo(22,10);K.x.arc(14,10,8,0,7);K.x.moveTo(-14,10);K.x.lineTo(0,-6);K.x.lineTo(14,10);K.x.stroke();K.circle(0,-12,6,K.col(K.hue+180,65));K.x.restore();}
}`,

  // Flying through a warp tunnel: steer around the ring to avoid walls (3D perspective).
  tunnel: String.raw`{
init:function(K){this.a=0;this.o=[];this.sp=0;this.spd=1;this.z=0;},
update:function(K,dt){var s=this,i;s.spd+=dt*0.03;s.z+=dt*s.spd;var t=K.axisX();if(!t&&K.ptr.down)t=K.ptr.x<K.W/2?-1:1;s.a+=t*3.2*dt;
 s.sp-=dt;if(s.sp<=0){s.sp=Math.max(0.25,0.8-s.spd*0.1);s.o.push({a:K.rand(0,6.28),w:K.rand(0.6,1.4),d:1,good:Math.random()<0.2});}
 for(i=s.o.length-1;i>=0;i--){var o=s.o[i];o.d-=dt*0.5*s.spd;if(o.d<=0.05){var da=Math.atan2(Math.sin(o.a-s.a),Math.cos(o.a-s.a));s.o.splice(i,1);
  if(Math.abs(da)<o.w/2){if(o.good){K.add(30);K.sfx('coin');}else{K.burst(K.W/2,K.H*0.8,340,40);K.sfx('boom');K.over();return;}}else if(!o.good)K.add(10);}}},
draw:function(K){var s=this,cx=K.W/2,cy=K.H/2,R=Math.max(K.W,K.H)*0.6;if(s.o==null)return;
 for(var k=0;k<12;k++){var d=((k/12)-(s.z*2%1)/12+1)%1;K.ring(cx,cy,R*(1-d)*0.95+6,K.col(K.hue+k*8,55,0.15+0.4*(1-d)),2);}
 s.o.forEach(function(o){var r=R*(1-o.d)+8,a0=o.a-s.a+Math.PI/2-o.w/2;K.glow(o.good?K.col(K.hue+150,65):'#ff3366',16);K.x.lineWidth=Math.max(2,26*(1-o.d));K.x.beginPath();K.x.arc(cx,cy,r,a0,a0+o.w);K.x.stroke();K.noGlow();});
 K.ship(cx,cy+R*0.95-30>K.H-60?K.H-70:cy+R*0.6,18,0,K.col(K.hue+180,70));}
}`,

  // Ninja slasher: enemies come from both sides; ← / → (or tap a side) to slash. Combos slow time.
  slasher: String.raw`{
init:function(K){this.e=[];this.sp=1;this.hp=3;this.sl=0;this.side=1;this.slow=0;this.t=0;},
update:function(K,dt){var s=this,i,cx=K.W/2;s.t+=dt;var sd=dt*(s.slow>0?0.35:1);s.slow-=dt;s.sl-=dt;
 var hit=0;if(K.pressed('ArrowLeft','a')||K.ptr.taps.length&&K.ptr.taps[0].x<cx)hit=-1;if(K.pressed('ArrowRight','d')||K.ptr.taps.length&&K.ptr.taps[0].x>=cx)hit=1;
 if(hit){s.side=hit;s.sl=0.15;K.tone(1200,0.07,'sawtooth',0.03,200);var best=-1,bd=1e9;s.e.forEach(function(e,j){var dx=(e.x-cx)*hit;if(dx>0&&dx<150&&dx<bd){bd=dx;best=j;}});
  if(best>=0){var e=s.e[best];if(--e.hp<=0){K.burst(e.x,K.H*0.65,K.hue+40,18);s.e.splice(best,1);K.add(10+K.combo*2);K.sfx('hit');if(K.combo%10===0)s.slow=1.5;}else e.x+=hit*60;}else K.combo=0;}
 s.sp-=dt;if(s.sp<=0){s.sp=Math.max(0.35,1.2-s.t*0.02);var L=Math.random()<0.5;s.e.push({x:L?-20:K.W+20,v:(L?1:-1)*K.rand(90,150+s.t*2),hp:Math.random()<0.2?2:1});}
 for(i=s.e.length-1;i>=0;i--){var e2=s.e[i];e2.x+=e2.v*sd;if(Math.abs(e2.x-cx)<24){s.e.splice(i,1);s.hp--;K.combo=0;K.burst(cx,K.H*0.65,340,20);K.sfx('boom');if(s.hp<=0){K.over();return;}}}},
draw:function(K){var s=this,cx=K.W/2,gy=K.H*0.65;if(!s.e)return;if(s.slow>0){K.x.fillStyle='rgba(80,180,255,.06)';K.x.fillRect(0,0,K.W,K.H);}K.rect(0,gy+26,K.W,2,K.col(K.hue,60,0.6),10);
 s.e.forEach(function(e){var c=e.hp>1?K.col(20,60):K.col(K.hue+40,60);K.rect(e.x-10,gy-20,20,44,c);K.rect(e.x-6,gy-32,12,12,c);});
 K.rect(cx-9,gy-22,18,46,K.col(K.hue+180,70));K.circle(cx,gy-30,8,K.col(K.hue+180,70));
 if(s.sl>0){K.glow('#fff',24);K.x.lineWidth=4;K.x.beginPath();K.x.arc(cx,gy,110,s.side>0?-0.9:Math.PI-0.9+0.9*0,s.side>0?0.9:Math.PI+0.9);K.x.stroke();K.noGlow();}},
hud:function(K){K.text('♥'.repeat(Math.max(0,this.hp))+(K.combo>2?'  x'+K.combo:''),K.W/2,22,16,'#ff8fb4');}
}`,

  // Arena survival: move (WASD/arrows or drag), auto-aim fire at the nearest foe. opts: mech (big tanks), zombie (swarms), dungeon (rooms + boss).
  arena: String.raw`{
init:function(K){this.p={x:K.W/2,y:K.H/2,hp:5};this.e=[];this.b=[];this.cd=0;this.sp=0;this.w=0;this.left=0;this.inv=0;this.wave(K);},
wave:function(K){var s=this;s.w++;var n=K.cfg.zombie?8+s.w*4:K.cfg.mech?2+s.w:4+s.w*2;s.left=n;s.boss=K.cfg.dungeon&&s.w%3===0;},
spawn:function(K){var s=this,a=K.rand(0,6.28),r=Math.max(K.W,K.H)*0.6,big=K.cfg.mech||s.boss&&s.left===1;
 s.e.push({x:K.W/2+Math.cos(a)*r,y:K.H/2+Math.sin(a)*r,hp:big?12+s.w*2:K.cfg.zombie?1:2,r:big?26:12,v:big?45:K.cfg.zombie?K.rand(40,70):K.rand(60,95),max:big?12+s.w*2:2});},
update:function(K,dt){var s=this,p=s.p,i,j;var ax=K.axisX(),ay=K.axisY();if(!ax&&!ay&&K.ptr.down){var d=K.dist(K.ptr.x,K.ptr.y,p.x,p.y);if(d>8){ax=(K.ptr.x-p.x)/d;ay=(K.ptr.y-p.y)/d;}}
 p.x=K.clamp(p.x+ax*230*dt,14,K.W-14);p.y=K.clamp(p.y+ay*230*dt,14,K.H-14);s.inv-=dt;
 s.sp-=dt;if(s.sp<=0&&s.left>0){s.sp=K.cfg.zombie?0.25:0.7;s.left--;s.spawn(K);}
 if(!s.left&&!s.e.length){K.add(100*s.w);K.sfx('win');s.wave(K);}
 var tg=null,td=1e9;s.e.forEach(function(e){var d2=K.dist(e.x,e.y,p.x,p.y);if(d2<td){td=d2;tg=e;}});
 s.cd-=dt;if(tg&&s.cd<=0&&td<Math.max(K.W,K.H)*0.6){s.cd=K.cfg.dungeon?0.3:0.18;var a=Math.atan2(tg.y-p.y,tg.x-p.x);s.b.push({x:p.x,y:p.y,vx:Math.cos(a)*620,vy:Math.sin(a)*620,l:0.8});K.tone(700,0.04,'square',0.015,300);}
 for(i=s.b.length-1;i>=0;i--){var b=s.b[i];b.x+=b.vx*dt;b.y+=b.vy*dt;b.l-=dt;if(b.l<=0){s.b.splice(i,1);continue;}
  for(j=0;j<s.e.length;j++){var e=s.e[j];if(K.dist(b.x,b.y,e.x,e.y)<e.r+3){s.b.splice(i,1);e.hp--;e.x+=b.vx*0.02;e.y+=b.vy*0.02;if(e.hp<=0){K.burst(e.x,e.y,K.hue+40,e.r>20?40:12);K.sfx(e.r>20?'boom':'hit');s.e.splice(j,1);K.add(e.r>20?50:10);}break;}}}
 for(i=0;i<s.e.length;i++){var e3=s.e[i],d3=K.dist(e3.x,e3.y,p.x,p.y)||1;e3.x+=(p.x-e3.x)/d3*e3.v*dt;e3.y+=(p.y-e3.y)/d3*e3.v*dt;
  if(d3<e3.r+10&&s.inv<=0){p.hp--;s.inv=1;K.combo=0;K.burst(p.x,p.y,340,16);K.sfx('boom');if(p.hp<=0){K.over();return;}}}},
draw:function(K){var s=this;if(!s.p)return;if(K.cfg.dungeon){K.x.strokeStyle=K.col(K.hue,50,0.35);K.x.lineWidth=6;K.x.strokeRect(8,8,K.W-16,K.H-16);}
 s.b.forEach(function(b){K.circle(b.x,b.y,3,K.col(K.hue+180,75));});
 s.e.forEach(function(e){var c=K.cfg.zombie?K.col(100,50):K.col(K.hue+40,55);if(e.r>20){K.rect(e.x-e.r,e.y-e.r,e.r*2,e.r*2,c);K.rect(e.x-e.r,e.y-e.r-8,e.r*2*e.hp/e.max,4,'#ff3366');}else K.circle(e.x,e.y,e.r,c);});
 if(s.inv<=0||Math.floor(K.t*12)%2){K.circle(s.p.x,s.p.y,12,K.col(K.hue+180,70),20);}},
hud:function(K){K.text('♥'.repeat(Math.max(0,this.p.hp))+'  '+(K.T.level||'Level')+' '+this.w,K.W/2,22,15,'#ff8fb4');}
}`,

  // Laser archer: drag back and release (or ←→ aim + space) to shoot; arrows bounce off walls once.
  archer: String.raw`{
init:function(K){this.a=-0.6;this.pow=0.7;this.ar=[];this.tg=[];this.shots=0;this.drag=null;this.lvl=0;this.next(K);},
next:function(K){var s=this;s.lvl++;s.tg=[];for(var i=0;i<2+Math.min(4,s.lvl);i++)s.tg.push({x:K.rand(K.W*0.45,K.W-40),y:K.rand(80,K.H*0.75),r:K.rand(12,20),vy:s.lvl>2?K.rand(-60,60):0});s.shots=s.tg.length+3;},
update:function(K,dt){var s=this,i,ox=60,oy=K.H-80;
 if(K.ptr.taps.length)s.drag={x:K.ptr.x,y:K.ptr.y};if(s.drag&&K.ptr.down){var dx=s.drag.x-K.ptr.x,dy=s.drag.y-K.ptr.y;if(Math.hypot(dx,dy)>10){s.a=Math.atan2(dy,dx);s.pow=K.clamp(Math.hypot(dx,dy)/200,0.2,1);}}
 s.a+=K.axisY()*1.5*dt;s.pow=K.clamp(s.pow+K.axisX()*0.6*dt,0.2,1);
 var fire=(s.drag&&K.ptr.ups.length)||K.pressed(' ');if(K.ptr.ups.length)s.drag=null;
 if(fire&&s.shots>0){s.shots--;s.ar.push({x:ox,y:oy,vx:Math.cos(s.a)*900*s.pow,vy:Math.sin(s.a)*900*s.pow,b:1});K.tone(400,0.15,'triangle',0.06,1200);}
 s.tg.forEach(function(t){t.y+=t.vy*dt;if(t.y<60||t.y>K.H-60)t.vy*=-1;});
 for(i=s.ar.length-1;i>=0;i--){var a=s.ar[i];a.vy+=600*dt;a.x+=a.vx*dt;a.y+=a.vy*dt;if((a.x>K.W||a.y<0)&&a.b){a.b=0;if(a.x>K.W)a.vx*=-1;else a.vy*=-1;}
  if(a.y>K.H+20||a.x<-20||a.x>K.W+40){s.ar.splice(i,1);continue;}
  for(var j=s.tg.length-1;j>=0;j--){var t=s.tg[j];if(K.dist(a.x,a.y,t.x,t.y)<t.r+4){s.tg.splice(j,1);K.burst(t.x,t.y,K.hue+60,20);K.add(a.b?20:50);K.sfx('coin');}}}
 if(!s.tg.length){K.add(s.shots*30);K.sfx('win');s.next(K);}else if(!s.shots&&!s.ar.length)K.over();},
draw:function(K){var s=this,ox=60,oy=K.H-80;if(!s.tg)return;
 for(var k=1;k<14;k++){var t=k*0.06,px=ox+Math.cos(s.a)*900*s.pow*t,py=oy+Math.sin(s.a)*900*s.pow*t+300*t*t;K.circle(px,py,2,K.col(K.hue+180,70,1-k/14),0);}
 s.tg.forEach(function(t){K.ring(t.x,t.y,t.r,K.col(K.hue+60,60),3);K.circle(t.x,t.y,t.r*0.35,K.col(K.hue+60,60));});
 s.ar.forEach(function(a){K.line(a.x,a.y,a.x-a.vx*0.03,a.y-a.vy*0.03,K.col(K.hue+180,75),3);});
 K.ring(ox,oy,26,K.col(K.hue,60),3,s.a-1.2,s.a+1.2);},
hud:function(K){K.text('➶ '+this.shots+'   '+(K.T.level||'Level')+' '+this.lvl,K.W/2,22,15,'#cfe');}
}`,
};

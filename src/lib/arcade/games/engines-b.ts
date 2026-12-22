// Engines for classic arcade and puzzle games.

export const ENGINES_B: Record<string, string> = {
  // Snake with speed gates and energy orbs; swipe or arrows.
  snake: String.raw`{
init:function(K){var s=this;s.n=Math.max(14,Math.min(26,Math.floor(Math.min(K.W,K.H)/24)));s.c=Math.floor(Math.min(K.W,K.H-60)/s.n);s.ox=(K.W-s.c*s.n)/2;s.oy=(K.H-s.c*s.n)/2+16;
 s.b=[{x:5,y:5},{x:4,y:5},{x:3,y:5}];s.d={x:1,y:0};s.nd=s.d;s.acc=0;s.step=0.13;s.food();s.sw=null;},
food:function(){var s=this;do{s.f={x:Math.floor(Math.random()*s.n),y:Math.floor(Math.random()*s.n),gate:Math.random()<0.2};}while(s.b.some(function(p){return p.x===s.f.x&&p.y===s.f.y}));},
update:function(K,dt){var s=this;var D=function(x,y){if(x!==-s.d.x||y!==-s.d.y)s.nd={x:x,y:y};};
 if(K.pressed('ArrowUp','w'))D(0,-1);if(K.pressed('ArrowDown','s'))D(0,1);if(K.pressed('ArrowLeft','a'))D(-1,0);if(K.pressed('ArrowRight','d'))D(1,0);
 if(K.ptr.taps.length)s.sw={x:K.ptr.taps[0].x,y:K.ptr.taps[0].y};if(s.sw&&K.ptr.down){var dx=K.ptr.x-s.sw.x,dy=K.ptr.y-s.sw.y;if(Math.hypot(dx,dy)>24){Math.abs(dx)>Math.abs(dy)?D(Math.sign(dx),0):D(0,Math.sign(dy));s.sw={x:K.ptr.x,y:K.ptr.y};}}
 s.acc+=dt;if(s.acc<s.step)return;s.acc=0;s.d=s.nd;var h={x:(s.b[0].x+s.d.x+s.n)%s.n,y:(s.b[0].y+s.d.y+s.n)%s.n};
 if(s.b.some(function(p){return p.x===h.x&&p.y===h.y})){K.burst(s.ox+h.x*s.c,s.oy+h.y*s.c,340,40);K.over();return;}
 s.b.unshift(h);if(h.x===s.f.x&&h.y===s.f.y){K.add(s.f.gate?30:10);K.sfx('coin');K.burst(s.ox+h.x*s.c+s.c/2,s.oy+h.y*s.c+s.c/2,K.hue+150,10);if(s.f.gate)s.step=Math.max(0.05,s.step-0.01);s.food();}else s.b.pop();},
draw:function(K){var s=this;if(!s.b)return;K.x.strokeStyle=K.col(K.hue,60,0.4);K.x.lineWidth=2;K.x.strokeRect(s.ox,s.oy,s.c*s.n,s.c*s.n);
 if(s.f.gate)K.ring(s.ox+s.f.x*s.c+s.c/2,s.oy+s.f.y*s.c+s.c/2,s.c*0.45,K.col(50,60),3);else K.circle(s.ox+s.f.x*s.c+s.c/2,s.oy+s.f.y*s.c+s.c/2,s.c*0.35,K.col(K.hue+150,65));
 s.b.forEach(function(p,i){K.rect(s.ox+p.x*s.c+1,s.oy+p.y*s.c+1,s.c-2,s.c-2,K.col(K.hue+180-i*3,65-i*0.4),i?6:16);});}
}`,

  // Flap through gaps. opts: flip (tap flips gravity instead of flapping, for Gravity Shift).
  flap: String.raw`{
init:function(K){this.y=K.H/2;this.v=0;this.g=1;this.p=[];this.sp=0;this.spd=190;},
update:function(K,dt){var s=this,i,px=K.W*0.28;s.spd+=dt*3;
 if(K.action()){if(K.cfg.flip){s.g*=-1;K.tone(s.g>0?300:600,0.08,'triangle',0.06);}else{s.v=-380;K.tone(620,0.06,'triangle',0.05,900);}}
 s.v+=(K.cfg.flip?1600*s.g:1100)*dt;if(K.cfg.flip)s.v=K.clamp(s.v,-420,420);s.y+=s.v*dt;
 if(K.cfg.flip){if(s.y<24){s.y=24;s.v=0;}if(s.y>K.H-24){s.y=K.H-24;s.v=0;}}else if(s.y<0||s.y>K.H){K.over();return;}
 s.sp-=dt;if(s.sp<=0){s.sp=K.cfg.flip?K.rand(0.55,1.0):1.5;var gap=K.cfg.flip?0:Math.max(130,190-K.score*1.5);
  if(K.cfg.flip)s.p.push({x:K.W+30,top:Math.random()<0.5,h:K.rand(K.H*0.25,K.H*0.55),w:30});else s.p.push({x:K.W+30,gy:K.rand(80,K.H-80-gap),gap:gap,w:56});}
 for(i=s.p.length-1;i>=0;i--){var o=s.p[i];o.x-=s.spd*dt;if(o.x<-80){s.p.splice(i,1);continue;}
  if(!o.done&&o.x+o.w<px){o.done=1;K.add(1);K.sfx('blip');}
  if(px+12>o.x&&px-12<o.x+o.w){var hit=K.cfg.flip?(o.top?s.y-12<o.h:s.y+12>K.H-o.h):(s.y-12<o.gy||s.y+12>o.gy+o.gap);if(hit){K.burst(px,s.y,340,30);K.sfx('boom');K.over();return;}}}},
draw:function(K){var s=this,px=K.W*0.28;if(!s.p)return;s.p.forEach(function(o){var c=K.col(K.hue+60,55);if(K.cfg.flip){o.top?K.rect(o.x,0,o.w,o.h,c):K.rect(o.x,K.H-o.h,o.w,o.h,c);}else{K.rect(o.x,0,o.w,o.gy,c);K.rect(o.x,o.gy+o.gap,o.w,K.H,c);}});
 if(!K.cfg.flip&&Math.random()<0.05)K.line(K.rand(0,K.W),0,K.rand(0,K.W),K.H*0.4,'rgba(180,200,255,.5)',2);
 K.x.save();K.x.translate(px,s.y);K.x.rotate(K.cfg.flip?(s.g<0?Math.PI:0):K.clamp(s.v/600,-0.6,1.2));K.circle(0,0,12,K.col(K.hue+180,70),20);
 K.glow('#fff',6);K.x.fillRect(4,-5,4,4);K.noGlow();K.x.restore();}
}`,

  // Brick breaker with multiball and laser paddle power-ups.
  breaker: String.raw`{
init:function(K){var s=this;s.pw=Math.min(140,K.W*0.22);s.px=K.W/2;s.balls=[];s.pu=[];s.lz=0;s.lives=3;s.lvl=0;s.next(K);},
next:function(K){var s=this,r,c,cols=Math.min(12,Math.floor(K.W/64));s.lvl++;s.br=[];var bw=(K.W-40)/cols;for(r=0;r<4+Math.min(4,s.lvl);r++)for(c=0;c<cols;c++)if(Math.random()<0.92)s.br.push({x:20+c*bw,y:60+r*24,w:bw-4,h:18,hp:r<s.lvl-1?2:1,r:r});s.serve(K);},
serve:function(K){this.balls=[{x:this.px,y:K.H-60,vx:K.rand(-160,160),vy:-(300+this.lvl*20),stuck:true}];},
update:function(K,dt){var s=this,i,j;var t=K.axisX();if(t)s.px+=t*520*dt;else if(K.ptr.down)s.px=K.ptr.x;s.px=K.clamp(s.px,s.pw/2,K.W-s.pw/2);s.lz-=dt;
 if(K.action())s.balls.forEach(function(b){b.stuck=false;});
 if(s.lz>0&&(s.lzc=(s.lzc||0)-dt)<=0){s.lzc=0.25;s.pu.push({x:s.px-s.pw/2+6,y:K.H-50,laser:1},{x:s.px+s.pw/2-6,y:K.H-50,laser:1});}
 for(i=s.balls.length-1;i>=0;i--){var b=s.balls[i];if(b.stuck){b.x=s.px;b.y=K.H-52;continue;}b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(b.x<8||b.x>K.W-8){b.vx*=-1;b.x=K.clamp(b.x,8,K.W-8);}if(b.y<8){b.vy=Math.abs(b.vy);}
  if(b.vy>0&&b.y>K.H-50&&b.y<K.H-34&&Math.abs(b.x-s.px)<s.pw/2+8){var o=(b.x-s.px)/(s.pw/2),sp=Math.hypot(b.vx,b.vy)*1.01;b.vx=o*sp*0.75;b.vy=-Math.sqrt(Math.max(1,sp*sp-b.vx*b.vx));K.sfx('blip');}
  if(b.y>K.H+10){s.balls.splice(i,1);continue;}
  for(j=s.br.length-1;j>=0;j--){var r=s.br[j];if(b.x>r.x-6&&b.x<r.x+r.w+6&&b.y>r.y-6&&b.y<r.y+r.h+6){var ox=Math.min(b.x-r.x,r.x+r.w-b.x),oy=Math.min(b.y-r.y,r.y+r.h-b.y);ox<oy?b.vx*=-1:b.vy*=-1;s.hitB(K,j);break;}}}
 for(i=s.pu.length-1;i>=0;i--){var u=s.pu[i];if(u.laser){u.y-=600*dt;if(u.y<0){s.pu.splice(i,1);continue;}for(j=s.br.length-1;j>=0;j--){var r2=s.br[j];if(u.x>r2.x&&u.x<r2.x+r2.w&&u.y<r2.y+r2.h&&u.y>r2.y){s.pu.splice(i,1);s.hitB(K,j);break;}}continue;}
  u.y+=140*dt;if(u.y>K.H){s.pu.splice(i,1);continue;}if(u.y>K.H-50&&Math.abs(u.x-s.px)<s.pw/2){s.pu.splice(i,1);K.sfx('coin');if(u.k==='m'){var nb=[];s.balls.forEach(function(b){nb.push({x:b.x,y:b.y,vx:-b.vx||120,vy:b.vy},{x:b.x,y:b.y,vx:b.vx+80,vy:b.vy});});s.balls=s.balls.concat(nb).slice(0,12);}else s.lz=6;}}
 if(!s.balls.length){s.lives--;K.combo=0;K.sfx('over');if(s.lives<=0){K.over();return;}s.serve(K);}
 if(!s.br.length){K.sfx('win');K.add(200);s.next(K);}},
hitB:function(K,j){var r=this.br[j];if(--r.hp>0)return;this.br.splice(j,1);K.burst(r.x+r.w/2,r.y+r.h/2,K.hue+r.r*25,10);K.add(10);K.tone(400+r.r*80,0.05,'square',0.03);if(Math.random()<0.12)this.pu.push({x:r.x+r.w/2,y:r.y,k:Math.random()<0.5?'m':'l'});},
draw:function(K){var s=this;if(!s.br)return;s.br.forEach(function(r){K.rect(r.x,r.y,r.w,r.h,K.col(K.hue+r.r*25,r.hp>1?40:58),10);});
 s.pu.forEach(function(u){if(u.laser)K.rect(u.x-1,u.y-8,3,12,'#ff3366',8);else K.text(u.k==='m'?'●●':'⚡',u.x,u.y,16,K.col(u.k==='m'?150:50,65));});
 s.balls.forEach(function(b){K.circle(b.x,b.y,7,'#fff',18);});K.rect(s.px-s.pw/2,K.H-44,s.pw,10,s.lz>0?'#ff3366':K.col(K.hue+180,65),18);},
hud:function(K){K.text('♥'.repeat(Math.max(0,this.lives))+'  '+(K.T.level||'Level')+' '+this.lvl,K.W/2,22,15,'#ff8fb4');}
}`,

  // 360° pong: guard the ring with a rotating paddle; the ball comes from the centre.
  pong360: String.raw`{
init:function(K){this.a=0;this.b=null;this.w=0.7;this.R=Math.min(K.W,K.H)*0.38;this.serve(K);},
serve:function(K){var a=K.rand(0,6.28);this.b={x:K.W/2,y:K.H/2,vx:Math.cos(a)*200,vy:Math.sin(a)*200};},
update:function(K,dt){var s=this,cx=K.W/2,cy=K.H/2,b=s.b;s.R=Math.min(K.W,K.H)*0.38;var t=K.axisX();if(t)s.a+=t*4*dt;else if(K.ptr.down)s.a=Math.atan2(K.ptr.y-cy,K.ptr.x-cx);
 b.x+=b.vx*dt;b.y+=b.vy*dt;var d=K.dist(b.x,b.y,cx,cy);
 if(d>s.R-10&&d<s.R+6){var ba=Math.atan2(b.y-cy,b.x-cx),da=Math.atan2(Math.sin(ba-s.a),Math.cos(ba-s.a));var out=(b.vx*(b.x-cx)+b.vy*(b.y-cy))>0;
  if(out&&Math.abs(da)<s.w/2){var nx=(b.x-cx)/d,ny=(b.y-cy)/d,dot=b.vx*nx+b.vy*ny;b.vx-=2*dot*nx;b.vy-=2*dot*ny;var sp=Math.hypot(b.vx,b.vy)*1.05,ang=Math.atan2(b.vy,b.vx)+da*0.8;b.vx=Math.cos(ang)*sp;b.vy=Math.sin(ang)*sp;K.add(1);K.tone(500+K.score*10,0.06,'square',0.04);s.w=Math.max(0.35,0.7-K.score*0.01);}}
 if(d>s.R+30){K.burst(b.x,b.y,340,30);K.over();}},
draw:function(K){var s=this,cx=K.W/2,cy=K.H/2;if(!s.b)return;K.ring(cx,cy,s.R,K.col(K.hue,60,0.25),1);K.ring(cx,cy,s.R,K.col(K.hue+180,65),10,s.a-s.w/2,s.a+s.w/2);K.circle(s.b.x,s.b.y,8,'#fff',18);K.circle(cx,cy,4,K.col(K.hue,60,0.5));}
}`,

  // Neon maze: collect data chips, avoid glitch ghosts, grab power cores to hunt them.
  maze: String.raw`{
M:['###############','#......#......#','#o##.#.#.#.##o#','#.............#','#.##.#####.##.#','#....#...#....#','####.#.#.#.####','#......#......#','#.##.#####.##.#','#o.#.......#.o#','##.#.#####.#.##','#.....#.#.....#','#.###.#.#.###.#','#.............#','###############'],
init:function(K){var s=this;s.g=s.M.map(function(r){return r.split('')});s.rows=s.g.length;s.cols=s.g[0].length;s.c=Math.floor(Math.min(K.W/s.cols,(K.H-50)/s.rows));s.ox=(K.W-s.c*s.cols)/2;s.oy=(K.H-s.c*s.rows)/2+14;
 s.p={x:7,y:7,fx:7,fy:7,d:{x:0,y:0},nd:{x:0,y:0}};s.gh=[{x:1,y:1},{x:13,y:1},{x:1,y:13},{x:13,y:13}].map(function(q,i){return {x:q.x,y:q.y,fx:q.x,fy:q.y,d:{x:0,y:0},h:i*80};});s.pow=0;s.sw=null;s.lives=3;},
open:function(x,y){return this.g[y]&&this.g[y][x]&&this.g[y][x]!=='#';},
move:function(o,sp,dt){var s=this;var dx=o.x-o.fx,dy=o.y-o.fy;if(Math.abs(dx)+Math.abs(dy)<0.01){o.fx=o.x;o.fy=o.y;return true;}var st=Math.min(sp*dt,Math.abs(dx)+Math.abs(dy));o.fx+=Math.sign(dx)*st;o.fy+=Math.sign(dy)*st;return false;},
update:function(K,dt){var s=this,p=s.p,i;if(K.pressed('ArrowUp','w'))p.nd={x:0,y:-1};if(K.pressed('ArrowDown','s'))p.nd={x:0,y:1};if(K.pressed('ArrowLeft','a'))p.nd={x:-1,y:0};if(K.pressed('ArrowRight','d'))p.nd={x:1,y:0};
 if(K.ptr.taps.length)s.sw={x:K.ptr.x,y:K.ptr.y};if(s.sw&&K.ptr.down){var dx=K.ptr.x-s.sw.x,dy=K.ptr.y-s.sw.y;if(Math.hypot(dx,dy)>20){p.nd=Math.abs(dx)>Math.abs(dy)?{x:Math.sign(dx),y:0}:{x:0,y:Math.sign(dy)};s.sw={x:K.ptr.x,y:K.ptr.y};}}
 s.pow-=dt;if(s.move(p,6,dt)){if(s.open(p.x+p.nd.x,p.y+p.nd.y))p.d=p.nd;if(s.open(p.x+p.d.x,p.y+p.d.y)){p.x+=p.d.x;p.y+=p.d.y;}
  var t=s.g[p.y][p.x];if(t==='.'){s.g[p.y][p.x]=' ';K.add(10);K.tone(700,0.03,'square',0.02);}else if(t==='o'){s.g[p.y][p.x]=' ';s.pow=7;K.add(50);K.sfx('coin');}
  if(!s.g.some(function(r){return r.indexOf('.')>=0||r.indexOf('o')>=0})){K.add(500);K.over(K.T.win);return;}}
 s.gh.forEach(function(gh){if(s.move(gh,s.pow>0?3:4.2,dt)){var opts=[[1,0],[-1,0],[0,1],[0,-1]].filter(function(v){return s.open(gh.x+v[0],gh.y+v[1])&&!(v[0]===-gh.d.x&&v[1]===-gh.d.y)});if(!opts.length)opts=[[-gh.d.x,-gh.d.y]];
  opts.sort(function(a,b){var da=K.dist(gh.x+a[0],gh.y+a[1],p.x,p.y),db=K.dist(gh.x+b[0],gh.y+b[1],p.x,p.y);return (s.pow>0?-1:1)*(da-db)+K.rand(-1.5,1.5);});gh.d={x:opts[0][0],y:opts[0][1]};gh.x+=gh.d.x;gh.y+=gh.d.y;}
  if(K.dist(gh.fx,gh.fy,p.fx,p.fy)<0.6){if(s.pow>0){K.add(200);K.burst(s.ox+gh.fx*s.c,s.oy+gh.fy*s.c,gh.h,20);gh.x=gh.fx=7;gh.y=gh.fy=5;gh.d={x:0,y:0};K.sfx('coin');}
   else{s.lives--;K.sfx('boom');K.burst(s.ox+p.fx*s.c,s.oy+p.fy*s.c,340,30);p.x=p.fx=7;p.y=p.fy=7;if(s.lives<=0)K.over();}}});},
draw:function(K){var s=this,c=s.c;if(!s.g)return;for(var y=0;y<s.rows;y++)for(var x2=0;x2<s.cols;x2++){var t=s.g[y][x2],X=s.ox+x2*c,Y=s.oy+y*c;
 if(t==='#'){K.x.strokeStyle=K.col(K.hue,55,0.8);K.x.lineWidth=2;K.x.strokeRect(X+3,Y+3,c-6,c-6);}else if(t==='.')K.rect(X+c/2-2,Y+c/2-2,4,4,K.col(K.hue+150,70),6);else if(t==='o')K.circle(X+c/2,Y+c/2,c*0.22,K.col(50,60),14);}
 s.gh.forEach(function(gh){K.circle(s.ox+gh.fx*c+c/2,s.oy+gh.fy*c+c/2,c*0.36,s.pow>0?'#6af':K.col(gh.h,60),14);});
 var p=s.p,m=Math.abs(Math.sin(K.t*12))*0.7;K.glow(K.col(K.hue+180,70),16);K.x.beginPath();var ang=Math.atan2(p.d.y,p.d.x);K.x.moveTo(s.ox+p.fx*c+c/2,s.oy+p.fy*c+c/2);K.x.arc(s.ox+p.fx*c+c/2,s.oy+p.fy*c+c/2,c*0.4,ang+m*0.5,ang+6.28-m*0.5);K.x.fill();K.noGlow();},
hud:function(K){K.text('♥'.repeat(Math.max(0,this.lives)),K.W/2,22,16,'#ff8fb4');}
}`,

  // 2048 with glowing tiles and combo merges.
  g2048: String.raw`{
init:function(K){var s=this;s.g=[];for(var i=0;i<16;i++)s.g.push(0);s.add();s.add();s.sw=null;},
add:function(){var e=[];this.g.forEach(function(v,i){if(!v)e.push(i)});if(e.length)this.g[e[Math.floor(Math.random()*e.length)]]=Math.random()<0.9?2:4;},
slide:function(K,dir){var s=this,moved=false,gain=0;for(var a=0;a<4;a++){var idx=[];for(var b=0;b<4;b++){var r=dir==='l'||dir==='r'?a:b,c=dir==='l'||dir==='r'?b:a;idx.push(r*4+c);}if(dir==='r'||dir==='d')idx.reverse();
 var vals=idx.map(function(i){return s.g[i]}).filter(Boolean),out=[];for(var k=0;k<vals.length;k++){if(vals[k]===vals[k+1]){out.push(vals[k]*2);gain+=vals[k]*2;k++;}else out.push(vals[k]);}
 while(out.length<4)out.push(0);idx.forEach(function(i,j){if(s.g[i]!==out[j])moved=true;s.g[i]=out[j];});}
 if(moved){s.add();if(gain){K.add(gain);K.tone(300+Math.log2(gain)*60,0.08,'triangle',0.06);}else K.sfx('blip');}
 if(!s.g.some(function(v){return !v})&&!s.g.some(function(v,i){return (i%4<3&&v===s.g[i+1])||(i<12&&v===s.g[i+4])}))K.over();
 if(s.g.indexOf(2048)>=0&&!s.won){s.won=1;K.sfx('win');}},
update:function(K){var s=this;if(K.pressed('ArrowLeft','a'))s.slide(K,'l');if(K.pressed('ArrowRight','d'))s.slide(K,'r');if(K.pressed('ArrowUp','w'))s.slide(K,'u');if(K.pressed('ArrowDown','s'))s.slide(K,'d');
 if(K.ptr.taps.length)s.sw={x:K.ptr.x,y:K.ptr.y};if(s.sw&&K.ptr.ups.length){var dx=K.ptr.ups[0].x-s.sw.x,dy=K.ptr.ups[0].y-s.sw.y;if(Math.hypot(dx,dy)>30)s.slide(K,Math.abs(dx)>Math.abs(dy)?(dx>0?'r':'l'):(dy>0?'d':'u'));s.sw=null;}},
draw:function(K){var s=this;if(!s.g)return;var S=Math.min(K.W,K.H-80)*0.9,c=S/4,ox=(K.W-S)/2,oy=(K.H-S)/2+16;
 for(var i=0;i<16;i++){var v=s.g[i],X=ox+(i%4)*c,Y=oy+Math.floor(i/4)*c;K.x.fillStyle='rgba(255,255,255,.04)';K.x.fillRect(X+4,Y+4,c-8,c-8);
  if(v){var l=Math.log2(v);K.rect(X+4,Y+4,c-8,c-8,K.col(K.hue+l*22,30+Math.min(30,l*3)),l*3);K.text(String(v),X+c/2,Y+c/2,c*(v>999?0.24:0.32),'#fff');}}}
}`,

  // Laser circuit: tap tiles to rotate them until the laser runs from the source to the core.
  circuit: String.raw`{
init:function(K){this.lv=0;this.next(K);},
next:function(K){var s=this,n=Math.min(7,4+Math.floor(s.lv/2));s.lv++;s.n=n;s.t=[];var x=0,y=0,path=[[0,0]],seen={'0,0':1};
 while(!(x===n-1&&y===n-1)){var opts=[[1,0],[0,1],[-1,0],[0,-1]].filter(function(d){var nx=x+d[0],ny=y+d[1];return nx>=0&&ny>=0&&nx<n&&ny<n&&!seen[nx+','+ny]&&(d[0]>=0||Math.random()<0.4)&&(d[1]>=0||Math.random()<0.4);});
  if(!opts.length){x=0;y=0;path=[[0,0]];seen={'0,0':1};continue;}var d=opts[Math.random()<0.6?0:Math.floor(Math.random()*opts.length)];x+=d[0];y+=d[1];seen[x+','+y]=1;path.push([x,y]);}
 for(var i=0;i<n*n;i++)s.t.push({m:Math.random()<0.5?5:3,r:0,on:0});
 var B={'1,0':2,'-1,0':8,'0,1':4,'0,-1':1};
 path.forEach(function(p,i){var m=0;if(i===0)m|=8;else{var a=path[i-1];m|=B[(a[0]-p[0])+','+(a[1]-p[1])];}if(i===path.length-1)m|=2;else{var b=path[i+1];m|=B[(b[0]-p[0])+','+(b[1]-p[1])];}s.t[p[1]*n+p[0]].m=m;});
 s.t.forEach(function(t){t.r=Math.floor(Math.random()*4);});s.flow();},
mask:function(t){var m=t.m;for(var i=0;i<t.r;i++)m=((m<<1)|(m>>3))&15;return m;},
flow:function(){var s=this,n=s.n;s.t.forEach(function(t){t.on=0;});var q=[[0,0,8]],done=false;var D=[[0,-1,1,4],[1,0,2,8],[0,1,4,1],[-1,0,8,2]];
 while(q.length){var c=q.shift(),t=s.t[c[1]*n+c[0]];if(!t||t.on)continue;var m=s.mask(t);if(!(m&c[2]))continue;t.on=1;if(c[0]===n-1&&c[1]===n-1&&(m&2))done=true;
  D.forEach(function(d){if(m&d[2]){var nx=c[0]+d[0],ny=c[1]+d[1];if(nx>=0&&ny>=0&&nx<n&&ny<n)q.push([nx,ny,d[3]]);}});}return done;},
update:function(K){var s=this;var S=Math.min(K.W,K.H-80)*0.86,c=S/s.n,ox=(K.W-S)/2,oy=(K.H-S)/2+16;
 K.ptr.taps.forEach(function(p){var cx=Math.floor((p.x-ox)/c),cy=Math.floor((p.y-oy)/c);if(cx>=0&&cy>=0&&cx<s.n&&cy<s.n){s.t[cy*s.n+cx].r=(s.t[cy*s.n+cx].r+1)%4;K.sfx('blip');if(s.flow()){K.add(100*s.lv);K.sfx('win');s.next(K);}}});},
draw:function(K){var s=this;if(!s.t)return;var S=Math.min(K.W,K.H-80)*0.86,c=S/s.n,ox=(K.W-S)/2,oy=(K.H-S)/2+16;
 K.text('◉',ox-14,oy+c/2,18,'#ff3366');K.text('◎',ox+S+14,oy+S-c/2,22,K.col(K.hue+150,65));
 s.t.forEach(function(t,i){var X=ox+(i%s.n)*c+c/2,Y=oy+Math.floor(i/s.n)*c+c/2,m=s.mask(t),col=t.on?K.col(K.hue+150,65):'rgba(255,255,255,.25)';K.x.strokeStyle='rgba(255,255,255,.06)';K.x.strokeRect(X-c/2,Y-c/2,c,c);
  [[1,0,-1],[2,1,0],[4,0,1],[8,-1,0]].forEach(function(d){if(m&d[0])K.line(X,Y,X+d[1]*c/2,Y+d[2]*c/2,col,t.on?5:3);});K.circle(X,Y,4,col,t.on?12:0);});},
hud:function(K){K.text((K.T.level||'Level')+' '+this.lv,K.W/2,22,15,'#cfe');}
}`,

  // Box pushing on pressure pads, five hand-made levels. Undo with Z/U.
  sokoban: String.raw`{
L:[['#######','#.....#','#.$@$.#','#.*.*.#','#.....#','#######'],
   ['#######','#.....#','#.$.$.#','#..@..#','#*...*#','#######'],
   ['########','#*.....#','#..$...#','#..@.$.#','#......#','#.....*#','########'],
   ['#########','#.......#','#.$.$.$.#','#...@...#','#.*.*.*.#','#########'],
   ['#########','#*.....*#','#..$.$..#','#...@...#','#..$.$..#','#*.....*#','#########']],
init:function(K){this.li=0;this.load();},
load:function(){var s=this,m=s.L[s.li%s.L.length];s.g=m.map(function(r){return r.split('')});s.hist=[];for(var y=0;y<s.g.length;y++)for(var x=0;x<s.g[y].length;x++){if(s.g[y][x]==='@'){s.p={x:x,y:y};s.g[y][x]='.';}}},
at:function(x,y){return (this.g[y]||[])[x]||'#';},
mv:function(K,dx,dy){var s=this,nx=s.p.x+dx,ny=s.p.y+dy,t=s.at(nx,ny);if(t==='#')return;var box=t==='$'||t==='&';
 if(box){var bx=nx+dx,by=ny+dy,b=s.at(bx,by);if(b==='#'||b==='$'||b==='&')return;s.hist.push(JSON.stringify([s.g,s.p]));s.g[by][bx]=b==='*'?'&':'$';s.g[ny][nx]=t==='&'?'*':'.';K.tone(220,0.06,'square',0.04);}
 else s.hist.push(JSON.stringify([s.g,s.p]));s.p={x:nx,y:ny};
 if(!s.g.some(function(r){return r.indexOf('$')>=0})){K.add(200+Math.max(0,300-s.hist.length*5));K.sfx('win');s.li++;if(s.li>=s.L.length){K.over(K.T.win);return;}s.load();}},
update:function(K){var s=this;if(K.pressed('ArrowUp','w'))s.mv(K,0,-1);if(K.pressed('ArrowDown','s'))s.mv(K,0,1);if(K.pressed('ArrowLeft','a'))s.mv(K,-1,0);if(K.pressed('ArrowRight','d'))s.mv(K,1,0);
 if(K.pressed('z','u')&&s.hist.length){var h=JSON.parse(s.hist.pop());s.g=h[0];s.p=h[1];}if(K.pressed('r'))s.load();
 K.ptr.taps.forEach(function(t){var c=s.cell(K),px=c.ox+s.p.x*c.c+c.c/2,py=c.oy+s.p.y*c.c+c.c/2,dx=t.x-px,dy=t.y-py;if(Math.abs(dx)>Math.abs(dy))s.mv(K,Math.sign(dx),0);else s.mv(K,0,Math.sign(dy));});},
cell:function(K){var w=this.g[0].length,h=this.g.length,c=Math.floor(Math.min(K.W*0.9/w,(K.H-90)/h));return {c:c,ox:(K.W-c*w)/2,oy:(K.H-c*h)/2+16};},
draw:function(K){var s=this;if(!s.g)return;var C=s.cell(K),c=C.c;s.g.forEach(function(r,y){r.forEach(function(t,x){var X=C.ox+x*c,Y=C.oy+y*c;if(t==='#'){K.x.fillStyle=K.col(K.hue,25,0.6);K.x.fillRect(X+1,Y+1,c-2,c-2);}
 if(t==='*'||t==='&')K.ring(X+c/2,Y+c/2,c*0.3,K.col(K.hue+150,60),3);if(t==='$'||t==='&')K.rect(X+c*0.15,Y+c*0.15,c*0.7,c*0.7,t==='&'?K.col(K.hue+150,60):K.col(K.hue+40,55),14);});});
 K.circle(C.ox+s.p.x*c+c/2,C.oy+s.p.y*c+c/2,c*0.3,K.col(K.hue+180,70),16);},
hud:function(K){K.text((K.T.level||'Level')+' '+(this.li+1)+'/'+this.L.length+'  ·  Z ↶  R ↻',K.W/2,22,14,'#cfe');}
}`,

  // Match-3: swap neighbours (tap one then a neighbour, or drag) to line up 3+; chains explode.
  match3: String.raw`{
init:function(K){var s=this;s.n=8;s.g=[];for(var i=0;i<64;i++)s.g.push(K.ri(0,5));while(s.find().length)s.find().forEach(function(i){s.g[i]=K.ri(0,5);});s.sel=-1;s.moves=30;s.anim=0;},
find:function(){var s=this,m={},n=s.n;for(var y=0;y<n;y++)for(var x=0;x<n;x++){var v=s.g[y*n+x];if(v<0)continue;if(x<n-2&&s.g[y*n+x+1]===v&&s.g[y*n+x+2]===v){m[y*n+x]=m[y*n+x+1]=m[y*n+x+2]=1;}if(y<n-2&&s.g[(y+1)*n+x]===v&&s.g[(y+2)*n+x]===v){m[y*n+x]=m[(y+1)*n+x]=m[(y+2)*n+x]=1;}}return Object.keys(m).map(Number);},
cell:function(K){var S=Math.min(K.W,K.H-90)*0.92;return {S:S,c:S/8,ox:(K.W-S)/2,oy:(K.H-S)/2+20};},
resolve:function(K){var s=this,chain=0,f;while((f=s.find()).length){chain++;var C=s.cell(K);f.forEach(function(i){K.burst(C.ox+(i%8)*C.c+C.c/2,C.oy+Math.floor(i/8)*C.c+C.c/2,K.hue+s.g[i]*50,5);s.g[i]=-1;});K.add(f.length*10*chain);K.tone(400+chain*120,0.1,'triangle',0.06);
 for(var x=0;x<8;x++){var col=[];for(var y=7;y>=0;y--)if(s.g[y*8+x]>=0)col.push(s.g[y*8+x]);for(y=7;y>=0;y--)s.g[y*8+x]=col.length?col.shift():Math.floor(Math.random()*6);}}return chain;},
swap:function(K,a,b){var s=this,t=s.g[a];s.g[a]=s.g[b];s.g[b]=t;if(!s.find().length){t=s.g[a];s.g[a]=s.g[b];s.g[b]=t;K.sfx('blip');return;}s.moves--;s.resolve(K);if(s.moves<=0)K.over();},
update:function(K){var s=this,C=s.cell(K);var idx=function(p){var x=Math.floor((p.x-C.ox)/C.c),y=Math.floor((p.y-C.oy)/C.c);return x>=0&&y>=0&&x<8&&y<8?y*8+x:-1;};
 K.ptr.taps.forEach(function(p){var i=idx(p);if(i<0)return;if(s.sel>=0&&Math.abs(i%8-s.sel%8)+Math.abs(Math.floor(i/8)-Math.floor(s.sel/8))===1){s.swap(K,s.sel,i);s.sel=-1;}else{s.sel=i;s.drag=p;}});
 if(s.sel>=0&&K.ptr.down&&s.drag){var dx=K.ptr.x-s.drag.x,dy=K.ptr.y-s.drag.y;if(Math.hypot(dx,dy)>C.c*0.5){var j=Math.abs(dx)>Math.abs(dy)?s.sel+Math.sign(dx):s.sel+Math.sign(dy)*8;if(j>=0&&j<64&&(Math.abs(dx)<=Math.abs(dy)||Math.floor(j/8)===Math.floor(s.sel/8)))s.swap(K,s.sel,j);s.sel=-1;s.drag=null;}}},
draw:function(K){var s=this;if(!s.g)return;var C=s.cell(K),sh=['●','◆','▲','■','★','⬢'];s.g.forEach(function(v,i){var X=C.ox+(i%8)*C.c+C.c/2,Y=C.oy+Math.floor(i/8)*C.c+C.c/2;if(i===s.sel)K.ring(X,Y,C.c*0.46,'#fff',2);if(v>=0)K.text(sh[v],X,Y,C.c*0.62,K.col(K.hue+v*55,62));});},
hud:function(K){K.text('⟳ '+this.moves,K.W/2,22,16,'#cfe');}
}`,

  // Memory matrix: watch the cells light up, then tap them back in order. Each round adds one.
  memory: String.raw`{
init:function(K){this.seq=[];this.i=0;this.show=0;this.lit=-1;this.wait=1;this.more(K);},
more:function(K){this.seq.push(Math.floor(Math.random()*9));this.i=0;this.show=0;this.wait=0.8;},
cell:function(K){var S=Math.min(K.W,K.H-90)*0.8;return {S:S,c:S/3,ox:(K.W-S)/2,oy:(K.H-S)/2+16};},
update:function(K,dt){var s=this,C=s.cell(K);s.wait-=dt;
 if(s.show<s.seq.length){if(s.wait<=0){s.lit=s.seq[s.show];K.tone(330+s.lit*60,0.3,'triangle',0.06);s.show++;s.wait=Math.max(0.3,0.65-s.seq.length*0.02);setTimeout(function(){s.lit=-1;},Math.max(200,450-s.seq.length*15));}return;}
 var pick=-1;K.ptr.taps.forEach(function(p){var x=Math.floor((p.x-C.ox)/C.c),y=Math.floor((p.y-C.oy)/C.c);if(x>=0&&y>=0&&x<3&&y<3)pick=y*3+x;});for(var k=1;k<=9;k++)if(K.pressed(String(k)))pick=k-1;
 if(pick<0)return;s.lit=pick;setTimeout(function(){if(s.lit===pick)s.lit=-1;},180);
 if(pick===s.seq[s.i]){K.tone(330+pick*60,0.15,'triangle',0.06);s.i++;if(s.i===s.seq.length){K.add(s.seq.length*10);s.more(K);}}else{K.burst(K.W/2,K.H/2,340,40);K.over();}},
draw:function(K){var s=this;if(!s.seq)return;var C=s.cell(K);for(var i=0;i<9;i++){var X=C.ox+(i%3)*C.c,Y=C.oy+Math.floor(i/3)*C.c,on=s.lit===i;K.rect(X+6,Y+6,C.c-12,C.c-12,on?K.col(K.hue+i*35,65):'rgba(255,255,255,.06)',on?30:0);if(!on){K.x.strokeStyle=K.col(K.hue+i*35,60,0.4);K.x.strokeRect(X+6,Y+6,C.c-12,C.c-12);}}},
hud:function(K){var s=this;K.text(s.show<s.seq.length?'👁 '+s.seq.length:'👆 '+(s.i)+'/'+s.seq.length,K.W/2,22,16,'#cfe');}
}`,
};

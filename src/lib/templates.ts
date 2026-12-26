const wrap = (title: string, css: string, body: string, js = "") =>
  `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;min-height:100vh}${css}</style></head><body>${body}<script>${js}</script></body></html>`;

export const TEMPLATES: { id: string; label: string; emoji: string; code: string }[] = [
  {
    id: "game", label: "משחק", emoji: "🎮",
    code: wrap("Catch Game", "body{background:linear-gradient(#0f172a,#312e81);color:#fff;display:flex;flex-direction:column;align-items:center}canvas{background:#1e1b4b;border-radius:16px;max-width:95vw;touch-action:none}h1{margin:12px}",
      `<h1>⭐ Catch: <span id="s">0</span></h1><canvas id="c" width="360" height="480"></canvas>`,
      `const c=document.getElementById('c'),x=c.getContext('2d');let p=150,st=[],sc=0;function add(){st.push({x:Math.random()*340,y:-20,v:2+Math.random()*3})}setInterval(add,700);c.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect();p=(e.clientX-r.left)*c.width/r.width-30});document.onkeydown=e=>{if(e.key=='ArrowLeft')p-=25;if(e.key=='ArrowRight')p+=25};function loop(){x.clearRect(0,0,360,480);x.fillStyle='#22d3ee';x.fillRect(p,450,60,14);x.font='24px serif';st=st.filter(s=>{s.y+=s.v;x.fillText('⭐',s.x,s.y);if(s.y>440&&s.y<465&&s.x>p-15&&s.x<p+60){sc++;document.getElementById('s').textContent=sc;return false}return s.y<500});requestAnimationFrame(loop)}loop();`),
  },
  {
    id: "shop", label: "חנות", emoji: "🛍️",
    code: wrap("Shop", "body{background:#fff7ed;color:#1c1917}header{display:flex;justify-content:space-between;padding:16px 24px;background:#ea580c;color:#fff}.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:16px;padding:24px}.i{background:#fff;border-radius:16px;padding:16px;text-align:center;box-shadow:0 4px 14px #0001}.e{font-size:56px}button{background:#ea580c;color:#fff;border:0;border-radius:999px;padding:8px 16px;cursor:pointer}",
      `<header><b>🛍️ My Shop</b><span>🛒 <span id="n">0</span></span></header><div class="g" id="g"></div>`,
      `const P=[['👟','Sneakers',89],['🎧','Headphones',59],['⌚','Watch',129],['🎒','Backpack',45],['🕶️','Sunglasses',35],['📱','Phone',499]];let n=0;g.innerHTML=P.map(p=>'<div class="i"><div class="e">'+p[0]+'</div><h3>'+p[1]+'</h3><p>$'+p[2]+'</p><button onclick="n++;document.getElementById(\\'n\\').textContent=n">Add</button></div>').join('');`),
  },
  {
    id: "dashboard", label: "דשבורד", emoji: "📊",
    code: wrap("Dashboard", "body{background:#0b1120;color:#e2e8f0;padding:24px}.k{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:16px}.c{background:#1e293b;border-radius:16px;padding:20px}.v{font-size:28px;font-weight:700;color:#38bdf8}.b{display:flex;align-items:flex-end;gap:8px;height:180px;margin-top:20px}.b div{flex:1;background:linear-gradient(#38bdf8,#6366f1);border-radius:6px 6px 0 0}",
      `<h1>📊 Dashboard</h1><div class="k"><div class="c">Users<div class="v">12,480</div></div><div class="c">Revenue<div class="v">$48.2k</div></div><div class="c">Orders<div class="v">1,932</div></div><div class="c">Growth<div class="v">+18%</div></div></div><div class="c" style="margin-top:16px">Weekly sales<div class="b" id="b"></div></div>`,
      `b.innerHTML=[40,65,50,80,72,95,60].map(h=>'<div style="height:'+h+'%"></div>').join('');`),
  },
  {
    id: "calc", label: "מחשבון", emoji: "🧮",
    code: wrap("Calculator", "body{background:#18181b;display:grid;place-items:center}.w{width:300px;background:#27272a;padding:16px;border-radius:24px}#d{background:#09090b;color:#a3e635;font-size:36px;text-align:right;padding:16px;border-radius:12px;margin-bottom:12px;min-height:72px;overflow:auto}.g{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}button{font-size:22px;padding:16px;border:0;border-radius:12px;background:#3f3f46;color:#fff;cursor:pointer}.o{background:#84cc16;color:#000}",
      `<div class="w"><div id="d">0</div><div class="g" id="g"></div></div>`,
      `let v='';const K=['C','(',')','/','7','8','9','*','4','5','6','-','1','2','3','+','0','.','⌫','='];g.innerHTML=K.map(k=>'<button class="'+('/*-+='.includes(k)?'o':'')+'">'+k+'</button>').join('');g.onclick=e=>{const k=e.target.textContent;if(e.target.tagName!='BUTTON')return;if(k=='C')v='';else if(k=='⌫')v=v.slice(0,-1);else if(k=='='){try{v=String(Function('return '+v)())}catch{v='Error'}}else v+=k;d.textContent=v||'0'};`),
  },
  {
    id: "todo", label: "משימות", emoji: "✅",
    code: wrap("Tasks", "body{background:linear-gradient(135deg,#a7f3d0,#bfdbfe);display:flex;justify-content:center;padding:40px 16px}.w{width:100%;max-width:420px;background:#fff;border-radius:20px;padding:24px;box-shadow:0 10px 30px #0002}form{display:flex;gap:8px}input{flex:1;padding:12px;border:2px solid #ddd;border-radius:12px}button{border:0;background:#10b981;color:#fff;border-radius:12px;padding:0 16px;cursor:pointer}li{display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #eee;cursor:pointer}.d{text-decoration:line-through;opacity:.5}ul{list-style:none;padding:0}",
      `<div class="w"><h1>✅ Tasks</h1><form id="f"><input id="i" placeholder="New task..."><button>+</button></form><ul id="l"></ul></div>`,
      `const S=window.cravioStorage||{getItem:()=>null,setItem:()=>{}};let T=[];try{T=JSON.parse(S.getItem('t')||'[]')}catch(e){}function r(){S.setItem('t',JSON.stringify(T));l.innerHTML=T.map((t,n)=>'<li class="'+(t.d?'d':'')+'" data-n="'+n+'"><span>'+t.x.replace(/</g,'&lt;')+'</span><b data-x="'+n+'">✕</b></li>').join('')}f.onsubmit=e=>{e.preventDefault();if(i.value.trim())T.push({x:i.value,d:false});i.value='';r()};l.onclick=e=>{const x=e.target.dataset.x;if(x!=null)T.splice(x,1);else{const li=e.target.closest('li');if(li)T[li.dataset.n].d=!T[li.dataset.n].d}r()};r();`),
  },
];

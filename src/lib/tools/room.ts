/** Instant 2-player rooms: two phones open the same link and the game talks through Cravio. */
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function roomCode(rand: () => number = Math.random): string {
  let s = "";
  for (let i = 0; i < 5; i++) s += ALPHABET[Math.floor(rand() * ALPHABET.length)];
  return s;
}

export const isRoomCode = (s: unknown): s is string =>
  typeof s === "string" && /^[A-Z2-9]{5}$/.test(s);

export const roomUrl = (origin: string, slug: string, code: string) =>
  `${origin}/p/${encodeURIComponent(slug)}?room=${code}`;

export const roomChannel = (slug: string, code: string) => `room:${slug}:${code}`;

/**
 * ES5 helper for the game: CravioRoom.send(data), CravioRoom.on(fn), CravioRoom.onPlayers(fn),
 * CravioRoom.player (1 or 2), CravioRoom.code. Messages travel through the page that hosts the game.
 */
export function roomHelperScript(): string {
  return `(function(){var PO="";try{PO=new URL(document.referrer).origin}catch(e){}
var subs=[],psubs=[];var R={code:null,player:1,players:1,connected:false,
send:function(d){try{parent.postMessage({__cravioRoom:"send",data:d},"*");}catch(e){}},
on:function(f){subs.push(f);},onPlayers:function(f){psubs.push(f);}};
window.addEventListener("message",function(e){var m=e.data;if(!m||!m.__cravioRoom||e.source!==parent||e.origin!==PO)return;
if(m.__cravioRoom==="msg"){for(var i=0;i<subs.length;i++)try{subs[i](m.data,m.from);}catch(x){}}
if(m.__cravioRoom==="state"){R.code=m.code;R.player=m.player;R.players=m.players;R.connected=true;for(var j=0;j<psubs.length;j++)try{psubs[j](m.players,m.player);}catch(x){}}});
try{parent.postMessage({__cravioRoom:"hello"},"*");}catch(e){}
window.CravioRoom=R;})();`;
}

export function roomWirePrompt(): string {
  return `Make this a live 2-player game for two phones. The page has window.CravioRoom: CravioRoom.player is 1 or 2, CravioRoom.onPlayers(fn(count, me)) fires when the second player joins, CravioRoom.send(obj) sends a small JSON message to the other phone and CravioRoom.on(fn(obj)) receives them. Player 1 is the host and owns the shared game state; send inputs and positions several times a second, show "waiting for player 2" until both are in. Keep the <script id="cravio-room"> block exactly as it is.`;
}

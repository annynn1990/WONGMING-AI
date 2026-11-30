const ROUNDS=250000;
const AUTH_CODES=[
  {salt:"Lt+a9Rqc3f7lZ0mrycON4g==",digest:"yJUGM5ardCy0waawwxOo/KZ5nNiGnmwJsbrM/GQuEFU="},
  {salt:"33fYSsbfJ0EBkAF5lZiXDQ==",digest:"+fH1BqR64sMo0rSJ7THE3Y2OsNdH8r18LoW5yRLY+GU="}
];
async function verifyCode(input,index){
  if(typeof input!=="string"||input.length!==4)return false;
  const item=AUTH_CODES[index];
  const salt=Uint8Array.from(atob(item.salt),c=>c.charCodeAt(0));
  const expected=Uint8Array.from(atob(item.digest),c=>c.charCodeAt(0));
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(input),"PBKDF2",false,["deriveBits"]);
  const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt,iterations:ROUNDS,hash:"SHA-256"},key,256);
  const actual=new Uint8Array(bits);let diff=0;
  for(let i=0;i<actual.length;i++)diff|=actual[i]^expected[i];
  return diff===0;
}
export default { async fetch(request, env) {
 const url=new URL(request.url),origin=request.headers.get("Origin")||"",allowed=["https://annynn1990.github.io","https://wongmingempire.com","https://www.wongmingempire.com","https://bbs.wongmingempire.com"],h={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"};
 if(origin&&!allowed.includes(origin))return new Response('{"message":"來源未獲授權"}',{status:403,headers:h});if(origin)h["Access-Control-Allow-Origin"]=origin;h["Access-Control-Allow-Methods"]="GET, POST, PUT, OPTIONS";h["Access-Control-Allow-Headers"]="Content-Type, Authorization";h.Vary="Origin";if(request.method==="OPTIONS")return new Response(null,{status:204,headers:h});
 const out=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:h}),ip=request.headers.get("CF-Connecting-IP")||"unknown";
 const limited=async()=>{const n=Date.now();await env.DB.prepare("DELETE FROM auth_attempts WHERE ts < ?").bind(n-900000).run();const x=await env.DB.prepare("SELECT COUNT(*) n FROM auth_attempts WHERE ip=? AND ts>?").bind(ip,n-900000).first();return(x?.n||0)>=8},bad=()=>env.DB.prepare("INSERT INTO auth_attempts(ip,ts) VALUES(?,?)").bind(ip,Date.now()).run();
 if(url.pathname==="/api/lamps"&&request.method==="GET"){const x=await env.DB.prepare("SELECT payload FROM shrine_state WHERE id=1").first();return x?out(JSON.parse(x.payload)):out({message:"資料未初始化"},500)}
 if(url.pathname==="/api/auth/step1"&&request.method==="POST"){if(await limited())return out({message:"嘗試次數過多，請 15 分鐘後再試"},429);const b=await request.json().catch(()=>({}));if(!(await verifyCode(b.code,0))){await bad();return out({message:"第一組驗證碼錯誤"},403)}const c=crypto.randomUUID();await env.DB.prepare("INSERT INTO shrine_sessions(token,expires_at,stage,ip) VALUES(?,?,'challenge',?)").bind(c,Date.now()+180000,ip).run();return out({challenge:c})}
 if(url.pathname==="/api/auth/step2"&&request.method==="POST"){if(await limited())return out({message:"嘗試次數過多，請 15 分鐘後再試"},429);const b=await request.json().catch(()=>({})),c=await env.DB.prepare("SELECT * FROM shrine_sessions WHERE token=? AND stage='challenge'").bind(String(b.challenge||"")).first();if(!c||c.expires_at<Date.now()||c.ip!==ip||!(await verifyCode(b.code,1))){await bad();return out({message:"第二組驗證碼錯誤或驗證已逾時"},403)}await env.DB.prepare("DELETE FROM shrine_sessions WHERE token=?").bind(c.token).run();const t=crypto.randomUUID();await env.DB.prepare("INSERT INTO shrine_sessions(token,expires_at,stage,ip) VALUES(?,?,'admin',?)").bind(t,Date.now()+1800000,ip).run();return out({token:t,expiresIn:1800})}
 if(url.pathname==="/api/lamps"&&request.method==="PUT"){const t=(request.headers.get("Authorization")||"").replace(/^Bearer\s+/i,""),s=await env.DB.prepare("SELECT token FROM shrine_sessions WHERE token=? AND stage='admin' AND expires_at>?").bind(t,Date.now()).first();if(!s)return out({message:"管理授權已失效，請重新登入"},401);const d=await request.json().catch(()=>null);if(!Array.isArray(d)||d.length!==80||d.some(x=>x!==null&&(typeof x!=="object"||typeof x.name!=="string"||typeof x.wish!=="string"||!Number.isFinite(x.ts)||x.name.length>80||x.wish.length>500)))return out({message:"燈位資料格式錯誤"},400);await env.DB.prepare("UPDATE shrine_state SET payload=?,updated_at=? WHERE id=1").bind(JSON.stringify(d),new Date().toISOString()).run();return out({ok:true})}
 return out({message:"找不到服務"},404);
}};
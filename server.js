const http=require('node:http'),fs=require('node:fs')
const host='127.0.0.1:8765',url='http://'+host
http.createServer(async(req,res)=>{
function reply(x,status=200){res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(x))}
if(req.headers.host!==host)return reply('Host',403)
if(req.url==='/'&&req.method==='GET'){
res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; worker-src blob:; style-src 'unsafe-inline'; frame-ancestors 'none'"})
return res.end(fs.readFileSync(__dirname+'/index.html'))}
if(req.url!='/decision'||req.method!='POST'||req.headers.origin!==url||req.headers['content-type']!='application/json')return reply('Forbidden',403)
try{
let s='';req.setEncoding('utf8');for await(const c of req){s+=c;if(s.length>50000)throw Error()}
let {endpoint,key,model,prompt,state}=JSON.parse(s),u=new URL(endpoint)
if(u.protocol!='https:'&&!(u.protocol=='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))return reply('请使用 HTTPS 或本机地址',400)
let r=await fetch(u,{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},body:JSON.stringify({model,messages:[{role:'system',content:prompt},{role:'user',content:JSON.stringify(state)}]})})
if(!r.ok)return reply('HTTP '+r.status,400)
let a=JSON.parse((await r.json()).choices[0].message.content.match(/\{[^{}]*\}/)[0])
if(!Number.isInteger(a.target)||!['attack','evade','hold','loot','flank','left','right','cover','dodge','press','orbit','relocate','peek','pursue','weave','thread','counter'].includes(a.action))throw Error()
reply({action:a.action,target:a.target,pressure:Number.isFinite(a.pressure)?Math.max(0,Math.min(1,a.pressure)):undefined})
}catch(e){reply(e.name==='TimeoutError'?'超时':'连接或返回格式异常',400)}
}).listen(8765,'127.0.0.1',()=>{console.log(url);if(!process.argv.includes('--test'))require('child_process').execFile('rundll32.exe',['url.dll,FileProtocolHandler',url])})

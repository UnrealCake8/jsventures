import {redis,keyFor,event,save,confirmPayment} from '../scripts/store.mjs';

async function ziina(id,body){
  const r=await fetch('https://api-v2.ziina.com/api/payment_intent'+(id?'/'+encodeURIComponent(id):''),{
    method:id?'GET':'POST',
    headers:{Authorization:'Bearer '+process.env.ZIINA_API_KEY,'Content-Type':'application/json'},
    body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(8000)
  });
  if(!r.ok)throw Error('Payment provider unavailable');
  return r.json();
}

export default async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store');
  const fail=status=>res.status(status).json({error:'Order request could not be completed'});
  if(req.method!=='POST')return fail(405);
  if(req.headers['content-type']?.split(';')[0]!=='application/json')return fail(415);
  const {code,decision='',version}=req.body||{};
  if(typeof code!=='string'||!/^[\w-]{43}$/.test(code)||!['','approve','revise','test'].includes(decision))return fail(400);
  try{
    const key=keyFor(code), original=await redis('GET',key);
    if(!original)return fail(404);
    const o=JSON.parse(original);
    const sandbox=!!(o.sandbox && process.env.JSV_SANDBOX==='1' && process.env.ZIINA_API_KEY && process.env.VERCEL_ENV!=='production');
    if(o.sandbox&&!sandbox)return fail(409);
    const stage=o.status==='Awaiting deposit'?'deposit':o.status==='Approved'?'balance':null;
    if(decision && version!==o.history.length)return fail(409);
    if(decision==='approve'||decision==='revise'){
      if(o.status!=='Ready for review')return fail(409);
      event(o,decision==='approve'?'Approved':'Changes requested');
    }else if(sandbox && stage){
      const amount=o.total*(stage==='deposit'?25:75);
      if(o.intent){
        const p=await ziina(o.intent.id);
        if(p.id!==o.intent.id||p.currency_code!=='AED'||p.amount!==amount||p.test===false)return fail(409);
        if(p.status==='completed')confirmPayment(o,stage);
        if(['failed','canceled','cancelled','expired'].includes(p.status))delete o.intent;
      }else if(decision==='test'){
        const back=new URL('/portal.html',process.env.JSV_SITE_URL);
        if(back.protocol!=='https:')return fail(503);
        const p=await ziina(null,{amount,currency_code:'AED',test:true,message:'JS Ventures test '+stage,success_url:back.href,cancel_url:back.href,failure_url:back.href});
        const redirect=new URL(p.redirect_url);
        if(!p.id||redirect.protocol!=='https:'||!/(^|\.)ziina\.com$/.test(redirect.hostname))return fail(503);
        o.intent={id:p.id,url:redirect.href};
      }
    }else if(decision)return fail(409);
    if(JSON.stringify(o)!==original)await save(key,original,o);
    const {intent,...view}=o;
    return res.status(200).json({...view,version:o.history.length,testStage:sandbox&&stage&&o.status===(stage==='deposit'?'Awaiting deposit':'Approved')?stage:null,testLink:intent?.url});
  }catch{return fail(503)}
}

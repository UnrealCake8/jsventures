import {createHash,randomBytes} from 'node:crypto';
export const newCode=()=>randomBytes(32).toString('base64url');
export const keyFor=code=>'jsv:order:'+createHash('sha256').update(code).digest('hex');
export async function redis(...args){
  const url=process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token=process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if(!token || !url?.startsWith('https://')) throw Error('Missing private Redis settings');
  const response=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(6000)});
  if(!response.ok)throw Error('Order store unavailable');
  const data=await response.json();
  if(data.error)throw Error('Storage request failed');
  return data.result;
}
export async function save(key,original,order){
  const script="if redis.call('get',KEYS[1]) == ARGV[1] then redis.call('set',KEYS[1],ARGV[2]); return 1 else return 0 end";
  if(!await redis('EVAL',script,1,key,original,JSON.stringify(order)))throw Error('Order changed. Reload and retry.');
}
export function event(order,status){
  order.status=status;
  order.history.push(new Date().toISOString().slice(0,10)+' · '+status);
}
export function confirmPayment(order,stage){
  if(stage==='deposit' && order.status==='Awaiting deposit'){
    order.paid=order.total/4;
    event(order,'Deposit received · AED '+order.paid.toFixed(2));
  }else if(stage==='balance' && order.status==='Approved'){
    const amount=order.total-order.paid;
    order.paid=order.total;
    event(order,'Balance received · AED '+amount.toFixed(2));
  }else throw Error('Unexpected payment stage');
  delete order.intent;
}

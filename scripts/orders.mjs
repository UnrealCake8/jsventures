import {redis,save,event,newCode,keyFor,confirmPayment} from './store.mjs';
const [op,id,value]=process.argv.slice(2);
if(op==='new'){
  if(!id || !Number.isSafeInteger(+value) || +value<1 || +value>1000000)throw Error('Expected service name and whole AED total');
  const code=newCode(), key=keyFor(code);
  const order={name:id,total:+value,paid:0,history:[],url:'',sandbox:process.env.JSV_SANDBOX==='1'};
  event(order,'Awaiting deposit');
  if(await redis('SET',key,JSON.stringify(order),'NX')!=='OK')throw Error('Creation failed');
  console.log('Operator reference:',key.slice(10),'Private code:',code);
}else{
  if(!/^[0-9a-f]{64}$/.test(id))throw Error('Invalid reference');
  const key='jsv:order:'+id;
  const original=await redis('GET',key);
  if(!original)throw Error('Unknown order');
  const order=JSON.parse(original);
  if(op==='show')console.log(order);
  else{
    if(op==='paid' && !order.sandbox)confirmPayment(order,value);
    else if(['draft','deliver'].includes(op) && new URL(value).protocol==='https:'){
      if(op==='draft' && (order.status.startsWith('Deposit received')||order.status==='Changes requested'))event(order,'Ready for review');
      else if(op==='deliver' && order.paid===order.total)event(order,'Delivered');
      else throw Error('Check payment and approval first');
      order.url=value;
    }else throw Error('Unknown command or invalid payment mode');
    await save(key,original,order);
    console.log(order.status);
  }
}

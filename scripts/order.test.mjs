import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/order.js';
import {newCode,keyFor} from './store.mjs';

test('sandbox order lifecycle with mocked Redis REST and Ziina', async t=>{
  Object.assign(process.env,{KV_REST_API_URL:'https://example.invalid',KV_REST_API_TOKEN:'mock',VERCEL_ENV:'preview',JSV_SANDBOX:'1',ZIINA_API_KEY:'mock',JSV_SITE_URL:'https://example.org'});
  const code=newCode();
  let order={sandbox:true,total:349,paid:0,status:'Awaiting deposit',history:['Created']};
  let charge, wrong=false;
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    const data=opts.body&&JSON.parse(opts.body);
    if(url==='https://example.invalid'){
      if(data[0]==='GET')return Response.json({result:data[1]===keyFor(code)?JSON.stringify(order):null});
      assert.equal(data[0],'EVAL');
      assert.equal(data[4],JSON.stringify(order));
      order=JSON.parse(data[5]);
      return Response.json({result:1});
    }
    assert.ok(url.startsWith('https://api-v2.ziina.com/api/payment_intent'));
    if(data){
      assert.equal(data.test,true);
      charge={...data,id:'example',redirect_url:'https://pay.ziina.com/test'};
      return Response.json(charge);
    }
    return Response.json({...charge,amount:wrong?1:charge.amount,status:'completed'});
  });
  async function call(decision='',version=order.history.length,privateCode=code){
    const res={setHeader(){},status(s){this.s=s;return this},json(data){return {s:this.s,...data}}};
    return handler({method:'POST',headers:{'content-type':'application/json'},body:{code:privateCode,decision,version}},res);
  }
  assert.equal((await call('',1,newCode())).s,404);
  assert.equal((await call('approve')).s,409);
  assert.ok((await call('test')).testLink);
  assert.equal(charge.amount,8725);
  wrong=true;
  assert.equal((await call()).s,409);
  assert.equal(order.paid,0);
  wrong=false;
  assert.equal((await call()).paid,87.25);
  assert.equal((await call()).paid,87.25);
  order.status='Ready for review';
  assert.equal((await call('revise')).status,'Changes requested');
  order.status='Ready for review';
  assert.equal((await call('approve',1)).s,409);
  assert.equal((await call('approve')).status,'Approved');
  await call('test');
  assert.equal(charge.amount,26175);
  assert.equal((await call()).paid,349);
  process.env.VERCEL_ENV='production';
  assert.equal((await call('test')).s,409);
});

'use strict';
const $ = s => document.querySelector(s);
const menu = $('nav button');
menu.onclick = () => menu.setAttribute('aria-expanded', $('nav').classList.toggle('open'));
const esc = v => String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const money = v => 'AED ' + Number(v).toFixed(2).replace(/\.00$/,'');
const row = (name,value) => '<div class="row"><span>'+esc(name)+'</span><b>'+esc(value)+'</b></div>';
const send = msg => '<div class="actions"><a class="btn hot" href="https://wa.me/971585235595?text='+encodeURIComponent(msg)+'">Discuss on WhatsApp ↗</a><a href="mailto:support@jsventures.me?subject=JS%20Ventures%20enquiry&body='+encodeURIComponent(msg)+'">Email instead</a></div>';
const plan = $('#plan');
if (plan) {
  const amount=$('#amount'), range=$('#range'), goal=$('[name=goal]');
  function calculate() {
    if (!amount.value || !amount.validity.valid) {
      plan.textContent='Enter a whole AED amount from 0 to 1,000,000.';
      return;
    }
    const budget=Number(amount.value), g=Number(goal.value);
    const choices=[
      budget>=offers.maps[1]+offers.meta[1]+50 ? ['maps','meta'] : budget>=offers.meta[1]+50 ? ['meta'] : ['maps','chat'],
      ['launch'],['online'],['google'],['optimise']
    ][g];
    let left=budget;
    const selected=[];
    for(const id of choices) {
      if(left>=offers[id][1] && (id!=='google'||left>=offers.google[1]+50)) {
        selected.push(id);
        left-=offers[id][1];
      }
    }
    if(!selected.length) {
      const alt=[['chat','web'],['maps','chat','web'],['web','chat'],['seo','web'],['seo','web']][g].find(id=>offers[id][1]<=budget);
      if(alt){selected.push(alt);left-=offers[alt][1];}
    }
    const ads=selected.some(id=>['meta','google'].includes(id));
    const lines=selected.map(id=>[offers[id][0],money(offers[id][1])]);
    lines.push([ads?'Available for ads':'Unallocated',money(left)]);
    const brief='My budget is '+money(budget)+' to '+goal.selectedOptions[0].text.toLowerCase()+'. '+lines.map(l=>l.join(' — ')).join(', ');
    plan.innerHTML=(selected.length?'':'<a href="review.html">Start with a free marketing review ↗</a>')+
      lines.map(l=>row(...l)).join('')+'<div class="sum">'+row('Total budget',money(budget))+'</div>'+
      '<p class="note">Suggested allocation. '+(ads?'Pay ad spend directly to the platform.':'Keep unused funds for later.')+'</p>'+send(brief);
  }
  range.oninput=()=>{amount.value=range.value;calculate()};
  amount.oninput=()=>{range.value=amount.value;calculate()};
  goal.onchange=calculate;
  calculate();
}
const form=$('form'), result=$('#result');
const bill=$('#invoice');
if(bill){
  const field=form.querySelector('select');
  const key=new URLSearchParams(location.search).get('item');
  if(key==='five') field.value='web';
  else if(Object.hasOwn(offers,key)) field.value=key;
  field.onchange=()=>{
    const [name,price,,detail]=offers[field.value];
    bill.innerHTML='<small>'+(field.value==='web'?'Fixed website fee':'Estimated service fee')+'</small><h3>'+name+'</h3><p>'+detail+'</p>'+row('Total',money(price))+row('25% deposit',money(price/4))+row('75% after approval',money(price*.75))+'<p class="note">Advertising spend is separate. No money is collected here. We confirm your brief and arrange a Ziina payment link separately.</p>';
  };
  field.onchange();
}
function show(html) {
  result.innerHTML='<article>'+html+'</article>';
  if(innerWidth<700) result.scrollIntoView({block:'nearest'});
}
if(form) {
  form.oninput=()=>{result.innerHTML=''};
  form.onsubmit=async event=>{
    event.preventDefault();
    const d=Object.fromEntries(new FormData(form));
    if(Object.values(d).some(v=>v && !v.trim()))return show('Please remove blank spaces or enter a value.');
    if(form.id==='track')return lookup(d.code);
    if(form.id==='finder'){
      const local=d.mode!=='1', web=d.stage==='2', active=d.stage==='3';
      const key=[active?'manage':local&&d.stage==='0'?'maps':'meta',local?'launch':'web',web?'seo':local?'online':'web',web?'google':'web',active?'manage':web?'seo':'advice'][d.goal];
      const [name,price,why,detail]=offers[key];
      return show('<small>Suggested first step</small><h2>'+name+'</h2><p>'+why+'. '+detail+'</p><a class="btn hot" href="'+key+'.html">'+(key==='web'?'Flat fee · ':'From ')+money(price)+(key==='manage'?'/month':'')+' ↗</a><p class="note">Ad budgets are separate.</p>');
    }
    if(form.id==='studio'){
      const action=form.querySelector('select');
      const c=d.colour, rgb=c.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
      const ink=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722>.179?'black':'white';
      const line=d.offer+' in '+d.place+(d.audience?' for '+d.audience:'')+'.';
      const copy=(d.timing?d.timing+' · ':'')+action.selectedOptions[0].text;
      return show('<small>Illustrative social post</small><div class="art" style="background:'+c+';color:'+ink+'"><small>'+esc(d.business)+'</small><strong>'+esc(line)+'</strong><b>'+esc(copy)+' ↗</b></div><small>Search ad preview</small><h3>'+esc(d.offer+' | '+d.business)+'</h3><p>'+esc(line+' '+copy+'.')+'</p><p>Track '+['confirmed WhatsApp orders','attended appointments','accepted quotes','visits that lead to enquiries'][d.action]+'.</p>'+send('Campaign idea for '+d.business+': '+line+' '+copy+' • '+c));
    }
    const titles={review:'Free review request',quote:'Custom quote',checkout:'Guest order request'};
    const lines=Object.entries(d).map(([k,v])=>k==='item'?offers[v][0]+(v==='web'?' — flat fee ':' — estimated ')+money(offers[v][1])+' (deposit '+money(offers[v][1]/4)+')':v);
    const msg=[titles[form.id],...lines].filter(Boolean).join('\n');
    show('<h3>Ready to send</h3><p style="white-space:pre-line">'+esc(msg)+'</p><p>Nothing has been submitted yet. Send this request using one of the options below.</p>'+send(msg));
  };
}
async function lookup(code,decision='',version){
  show('Checking order…');
  try{
    const r=await fetch('/api/order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,decision,version}),cache:'no-store'});
    if(r.status===404&&r.headers.get('content-type')?.includes('json'))return show('Code not found. Check the code in your order confirmation.');
    if(r.status===409)return show('Order changed or test mode unavailable. Reopen your order for the latest status.');
    if(r.status===400)return show('Please check the private code in your confirmation.');
    if(!r.ok)throw Error();
    const data=await r.json();
    if(form.elements.code.value!==code)return;
    show((data.sandbox?'<small>Test order · No real payments</small>':'<small>Confirmed order</small>')+'<h3>'+esc(data.name)+'</h3><p>'+esc(data.status)+'</p>'+row('Agreed fee',money(data.total))+row('Payments received',money(data.paid))+
      row('Outstanding',money(data.total-data.paid))+'<h3>History</h3>'+data.history.map(e=>'<p>'+esc(e)+'</p>').join('')+
      (data.testStage?'<p>Test mode only. Keep your code to reopen this order after returning from Ziina.</p>'+(data.testLink?'<a class="btn hot" href="'+esc(data.testLink)+'">Continue to Ziina test ↗</a>':'<button id="testpay">Test '+esc(data.testStage)+' with Ziina</button>'):'')+
      (data.url?'<a target="_blank" rel="noopener noreferrer" href="'+esc(data.url)+'">Open deliverable ↗</a>':'')+
      (data.status==='Ready for review'?'<div class="actions"><button id="approve">Approve work</button><button id="revise">Request changes</button></div>':'')+send('Question about my '+data.name+' project.'));
    if($('#testpay'))$('#testpay').onclick=()=>lookup(code,'test',data.version);
    if($('#approve')){
      $('#approve').onclick=()=>{if(confirm('Approve this draft for final delivery?'))lookup(code,'approve',data.version)};
      $('#revise').onclick=()=>lookup(code,'revise',data.version);
    }
  }catch{show('Tracking is unavailable on this preview. <a href="contact.html">Contact us for an update.</a>')}
}

for (const example of document.querySelectorAll('.sample')) {
  const choice=example.querySelector('select');
  const message=example.querySelector('output');
  const preview=()=>{message.textContent=message.dataset.message.replace('{choice}',choice.value)};
  choice.addEventListener('change',preview);
  preview();
}

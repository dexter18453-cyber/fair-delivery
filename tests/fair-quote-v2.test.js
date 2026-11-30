'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {verifyQuote}=require('../checkout-reliability');
const lines=[{productId:'p',unitPrice:5,qty:2,lineTotal:10}];
const quote=()=>({version:2,deliveryCents:100,serviceCents:230,totalCents:1330,items:[{productId:'p',unitCents:500,qty:2}]});
test('complete quote accepts exactly the confirmed price',()=>assert.doesNotThrow(()=>verifyQuote({quote:quote()},lines,1)));
test('service fee, total, delivery, unit price and quantity changes are rejected',()=>{
 for(const change of [q=>q.serviceCents++,q=>q.totalCents++,q=>q.deliveryCents++,q=>q.items[0].unitCents++,q=>q.items[0].qty++,q=>delete q.totalCents,q=>q.version=3]){
  const q=quote();change(q);assert.throws(()=>verifyQuote({quote:q},lines,1),{statusCode:409});
 }
});
test('legacy pilot quote remains compatible',()=>assert.doesNotThrow(()=>verifyQuote({quote:{deliveryCents:100,items:[{productId:'p',unitCents:500}]}},lines,1)));

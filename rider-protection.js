'use strict';
const {randomUUID}=require('node:crypto');
function fail(statusCode,message){throw Object.assign(new Error(message),{statusCode});}
function paused(s){return s?.deliverySafety?.paused===true;}
function safetyChange(old,b,at){
 if(typeof b.paused!=='boolean'||b.confirmed!==true)fail(400,'Απαιτείται ανθρώπινη επιβεβαίωση.');
 if(b.paused&&!['official_restriction','dangerous_weather','other_safety'].includes(b.reason))fail(400,'Επίλεξε λόγο ασφαλείας.');
 if(!b.paused&&b.conditionsCleared!==true)fail(400,'Επιβεβαίωσε τη λήξη του κινδύνου και τυχόν απαγόρευσης.');
 const e={paused:b.paused,reason:b.paused?b.reason:'cleared',updatedAt:at};
 return {...e,history:[...(old?.history||[]),e].slice(-100)};
}
function eligibility(r){return r?.eligibility?.status||'pending';}
function canAssign(r,required){return !!r&&r.active!==false&&(!required||eligibility(r)==='approved');}
function reviewRider(r,b,at){
 if(!['approved','pending','not_approved'].includes(b.status)||b.confirmed!==true)fail(400,'Απαιτείται ανθρώπινος έλεγχος.');
 if(b.status==='approved'&&(b.individualAccountConfirmed!==true||b.legalRequirementsConfirmed!==true))fail(400,'Επιβεβαίωσε ατομικό λογαριασμό και νόμιμες προϋποθέσεις.');
 const e={status:b.status,reason:b.status==='approved'?'documents_verified':b.status==='pending'?'documents_pending':'eligibility_not_confirmed',reviewedAt:at};
 return {...e,history:[...(r.eligibility?.history||[]),e].slice(-100)};
}
function lockRates(o,s,at){
 if(o.riderRateSnapshot)return;
 const keys=['riderBaseAmount','riderPerKm','badWeatherBonus'];
 if(!keys.every(k=>Number.isFinite(s?.[k])&&s[k]>=0))return;
 o.riderRateSnapshot={...Object.fromEntries(keys.map(k=>[k,s[k]])),lockedAt:at,pilot:true};
}
function calculate(o,s){const r=o.riderRateSnapshot||s;return Math.round((r.riderBaseAmount+o.estimatedKm*r.riderPerKm+(o.badWeather?r.badWeatherBonus:0)+Number.EPSILON)*100)/100;}
function waiting(o){const a=Date.parse(o.riderArrivalAt),b=Date.parse(o.riderPickupAt);return Number.isFinite(a)&&Number.isFinite(b)&&b>=a?Math.round((b-a)/6000)/10:null;}
function issue(list,riderId,category,at){
 if(!['pay','waiting','assignment','safety','account_review','other'].includes(category))fail(400,'Μη έγκυρη κατηγορία.');
 const old=list.find(x=>x.riderId===riderId&&x.category===category&&x.status==='open');
 if(old)return {record:old,created:false};
 if(list.length>=2000)fail(409,'Το μητρώο αιτημάτων χρειάζεται επεξεργασία.');
 return {record:{id:randomUUID(),riderId,category,status:'open',createdAt:at},created:true};
}
function reviewIssue(i,b,at){
 if(i.status!=='open')fail(409,'Το αίτημα έχει ήδη εξεταστεί.');
 if(!['reviewed','correction_required','not_upheld'].includes(b.decision)||b.confirmed!==true)fail(400,'Επιβεβαίωσε την ανθρώπινη απόφαση.');
 return {...i,status:'reviewed',decision:b.decision,reviewedAt:at};
}
module.exports={paused,safetyChange,eligibility,canAssign,reviewRider,lockRates,calculate,waiting,issue,reviewIssue};

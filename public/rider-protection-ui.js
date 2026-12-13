'use strict';
(()=>{
 const el=id=>document.getElementById(id),list=el('riderProtectionList');if(!list)return;
 const note=t=>el('riderProtectionMsg').textContent=t;
 const cats={pay:'Αμοιβή',waiting:'Αναμονή',assignment:'Ανάθεση',safety:'Ασφάλεια',account_review:'Λογαριασμός',other:'Άλλο'};
 const states={pending:'Εκκρεμεί',approved:'Εγκρίθηκε',not_approved:'Δεν εγκρίθηκε'};
 const decisions={reviewed:'Εξετάστηκε',correction_required:'Απαιτείται διόρθωση',not_upheld:'Δεν έγινε δεκτό'};
 const admin=!!el('safetyPause');
 function row(t){const d=document.createElement('div');d.className='order';const p=document.createElement('p');p.textContent=t;d.append(p);list.append(d);return d;}
 function button(d,title,fn){const b=document.createElement('button');b.type='button';b.textContent=title;b.onclick=async()=>{b.disabled=true;try{await fn();await refresh();}catch(e){note(e.message);}finally{b.disabled=false;}};d.append(b);}
 const patch=(p,b)=>FD.api(p,{method:'PATCH',body:JSON.stringify(b)});
 async function refresh(){try{
  const s=await FD.api('/api/delivery-safety'),d=await FD.api(admin?'/api/admin/rider-protection':'/api/rider/issues');
  list.replaceChildren();note(s.paused?'ΠΑΥΣΗ ΔΙΑΝΟΜΩΝ — Μην ξεκινήσεις διαδρομή.':'Δεν έχει καταχωριστεί παύση.');
  if(admin){
   row(d.reviewRequired?'Ο έλεγχος πριν από ανάθεση είναι ενεργός.':'Ο έλεγχος πριν από ανάθεση δεν είναι ενεργός ακόμη.');
   for(const r of d.riders){const n=row(r.name+' · '+states[r.eligibility]);button(n,'Έγκριση',async()=>{if(confirm('Έλεγξες τα νόμιμα δικαιολογητικά και τον ατομικό λογαριασμό;'))await patch('/api/admin/rider-protection/'+r.id,{status:'approved',confirmed:true,individualAccountConfirmed:true,legalRequirementsConfirmed:true});});button(n,'Εκκρεμεί έλεγχος',async()=>{if(confirm('Καταχώριση εκκρεμότητας;'))await patch('/api/admin/rider-protection/'+r.id,{status:'pending',confirmed:true});});}
  }
  for(const i of d.issues){const n=row((admin?i.riderId.slice(0,8)+' · ':'')+cats[i.category]+' · '+(i.status==='open'?'Εκκρεμεί':decisions[i.decision]));
   if(admin&&i.status==='open')for(const [k,v] of Object.entries(decisions))button(n,v,async()=>{if(confirm('Επιβεβαίωση ανθρώπινης απόφασης;'))await patch('/api/admin/rider-issues/'+i.id,{decision:k,confirmed:true});});
  }
 }catch(e){note(e.message);}}
 el('riderProtectionRefresh').onclick=refresh;
 if(admin){
  el('safetyPause').onclick=async()=>{try{if(confirm('Παύση όλων των νέων διανομών;'))await patch('/api/admin/delivery-safety',{paused:true,reason:el('safetyReason').value,confirmed:true});await refresh();}catch(e){note(e.message);}};
  el('safetyResume').onclick=async()=>{try{if(confirm('Έχει λήξει ο κίνδυνος ΚΑΙ κάθε επίσημη απαγόρευση;'))await patch('/api/admin/delivery-safety',{paused:false,confirmed:true,conditionsCleared:true});await refresh();}catch(e){note(e.message);}};
 }else el('riderIssueSend').onclick=async()=>{try{await FD.api('/api/rider/issues',{method:'POST',body:JSON.stringify({category:el('riderIssueCategory').value})});await refresh();}catch(e){note(e.message);}};
})();

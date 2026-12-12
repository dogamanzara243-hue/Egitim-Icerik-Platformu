(function(){
'use strict';
var rows=[];
function E(id){return document.getElementById(id)}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function count(data,key){return (data.modules||[]).reduce(function(n,m){return n+((m[key]||[]).length)},0)}
function add(){
 var nav=document.querySelector('nav'),main=document.querySelector('main');
 if(!nav||!main||E('approvedImport'))return;
 var b=document.createElement('button');b.dataset.page='approvedImport';b.innerHTML='📥 <span>Onaylı İçerik Aktarımı</span>';
 b.onclick=function(){window.go('approvedImport',b);load()};
 nav.appendChild(b);
 main.insertAdjacentHTML('beforeend','<section class="panel" id="approvedImport"><div class="card"><span class="tag">Yalnızca yönetici</span><h2 style="margin-top:10px">Onaylanan içerikleri sisteme aktar</h2><p class="hint">Onaylı JSON kayıtları kurs, modül, ders, kaynak ve soru tablolarına taslak olarak aktarılır. Yayımlama yapılmaz. Aynı kayıt tekrar çalıştırılırsa kaynak anahtarları sayesinde mevcut içerikler güncellenir; kopya oluşturulmaz.</p><button class="btn primary full" id="imRefresh">Onaylı kayıtları yenile</button><div id="imList" class="item">Kayıtlar yükleniyor...</div></div><div class="card" id="imDetail" style="display:none"><h3 id="imTitle">İçerik</h3><div id="imInfo"></div><button class="btn primary full" id="imRun">İçeriği aktar</button><p id="imStatus" class="hint" aria-live="polite"></p></div></section>');
 E('imRefresh').onclick=load;
}
function load(){
 var p=window.platformProfile,db=window.platformDB,list=E('imList');
 if(!p||p.role!=='admin'){list.innerHTML='<p class="notice">Bu bölüm yalnızca yönetici hesabına açıktır.</p>';return}
 if(!db){list.textContent='Supabase bağlantısı bulunamadı.';return}
 list.textContent='Onaylı kayıtlar yükleniyor...';
 db.from('content_batches').select('id,course_id,provider,status,created_at,raw_output,imported_at,imported_course_id,import_report').eq('status','approved').order('created_at',{ascending:false}).then(function(r){
  if(r.error){list.innerHTML='<p class="notice">Kayıtlar alınamadı: '+esc(r.error.message)+'</p>';return}
  rows=r.data||[];
  if(!rows.length){list.innerHTML='<p class="hint">Aktarılmaya hazır onaylı içerik bulunmuyor.</p>';return}
  list.innerHTML=rows.map(function(x){var d=x.raw_output||{},c=d.course||{};return '<div class="item"><b>'+esc(c.title||'Başlıksız eğitim')+'</b><div class="hint">'+esc(x.provider||'Sağlayıcı belirtilmemiş')+' · '+new Date(x.created_at).toLocaleString('tr-TR')+'</div><div class="hint">'+count(d,'lessons')+' ders · '+count(d,'resources')+' kaynak · '+count(d,'questions')+' soru</div><div class="hint">'+(x.imported_at?'Son aktarım: '+new Date(x.imported_at).toLocaleString('tr-TR'):'Henüz aktarılmadı')+'</div><button class="btn soft" data-import-id="'+esc(x.id)+'">Ayrıntı / aktarım</button></div>'}).join('');
  list.querySelectorAll('[data-import-id]').forEach(function(btn){btn.onclick=function(){open(btn.dataset.importId)}});
 });
}
function open(id){
 var x=rows.find(function(r){return r.id===id});if(!x)return;
 E('imDetail').style.display='block';E('imTitle').textContent=(x.raw_output.course||{}).title||'Başlıksız eğitim';
 E('imInfo').innerHTML='<p><b>Durum:</b> Onaylandı</p><p><b>Modül:</b> '+((x.raw_output.modules||[]).length)+'</p><p><b>Ders / Kaynak / Soru:</b> '+count(x.raw_output,'lessons')+' / '+count(x.raw_output,'resources')+' / '+count(x.raw_output,'questions')+'</p><p><b>Aktarım:</b> '+(x.imported_at?'Daha önce aktarılmış; tekrar çalıştırmak mevcut kayıtları günceller.':'İlk aktarım')+'</p>';
 E('imStatus').textContent='';E('imRun').disabled=false;E('imRun').onclick=function(){run(x)};
 E('imDetail').scrollIntoView({behavior:'smooth',block:'start'});
}
function fail(message){throw new Error(message)}
async function run(batch){
 var db=window.platformDB,user=window.platformUser,p=window.platformProfile;
 if(!db||!user||!p||p.role!=='admin')return;
 if(batch.status!=='approved'){E('imStatus').textContent='Yalnızca onaylı içerikler aktarılabilir.';return}
 var data=batch.raw_output||{},course=data.course||{},mods=data.modules||[];
 if(!course.title||!Array.isArray(mods)||!mods.length){E('imStatus').textContent='JSON kurs başlığı ve en az bir modül içermelidir.';return}
 if(!confirm('Bu onaylı içeriği kurs/ders/kaynak/soru tablolarına taslak olarak aktarmak istiyor musunuz?'))return;
 E('imRun').disabled=true;E('imStatus').textContent='Aktarım başladı...';
 var totals={modules:0,lessons:0,resources:0,questions:0};
 try{
  var courseId=batch.imported_course_id||batch.course_id||null;
  if(courseId){
   var found=await db.from('courses').select('id').eq('id',courseId).maybeSingle();
   if(found.error)fail(found.error.message);
   if(!found.data)courseId=null;
  }
  if(!courseId){
   var cr=await db.from('courses').insert({title:String(course.title),description:String(course.description||''),audience:String(course.audience||''),level:String(course.level||''),purpose:String(course.purpose||''),total_duration:String(course.total_duration||''),scope_notes:String(course.scope_notes||''),created_by:user.id,status:'draft'}).select('id').single();
   if(cr.error)fail('Kurs oluşturulamadı: '+cr.error.message);
   courseId=cr.data.id;
   var savedCourse=await db.from('content_batches').update({imported_course_id:courseId}).eq('id',batch.id);
   if(savedCourse.error)fail('Kurs oluştu ancak batch bağlantısı kaydedilemedi: '+savedCourse.error.message);
   batch.imported_course_id=courseId;
  }else{
   var cu=await db.from('courses').update({title:String(course.title),description:String(course.description||''),audience:String(course.audience||''),level:String(course.level||''),purpose:String(course.purpose||''),total_duration:String(course.total_duration||''),scope_notes:String(course.scope_notes||'')}).eq('id',courseId);
   if(cu.error)fail('Eğitim bilgileri güncellenemedi: '+cu.error.message);
  }
  for(var mi=0;mi<mods.length;mi++){
   var m=mods[mi]||{},no=Number(m.module_no||mi+1);
   if(!String(m.title||'').trim())fail('Modül '+(mi+1)+' başlığı boş.');
   var mr=await db.from('modules').upsert({course_id:courseId,module_no:no,title:String(m.title),duration:String(m.duration||''),learning_goals:Array.isArray(m.learning_goals)?m.learning_goals.join('\n'):String(m.learning_goals||''),sort_order:no,status:'draft'},{onConflict:'course_id,module_no'}).select('id').single();
   if(mr.error)fail('Modül '+no+' kaydedilemedi: '+mr.error.message);
   var moduleId=mr.data.id;totals.modules++;
   for(var li=0;li<(m.lessons||[]).length;li++){
    var l=m.lessons[li]||{},ln=Number(l.lesson_no||li+1);
    var lr=await db.from('lessons').upsert({module_id:moduleId,lesson_no:ln,title:String(l.title||('Ders '+ln)),duration:String(l.duration||''),content:String(l.content||''),video_url:String(l.video_url||''),sort_order:ln,status:'draft'},{onConflict:'module_id,lesson_no'});
    if(lr.error)fail('Modül '+no+', ders '+ln+' kaydedilemedi: '+lr.error.message);
    totals.lessons++;
   }
   for(var ri=0;ri<(m.resources||[]).length;ri++){
    var r=m.resources[ri]||{},resourceKey='m'+no+'-r'+(ri+1);
    var rr=await db.from('resources').upsert({course_id:courseId,module_id:moduleId,title:String(r.title||'Başlıksız kaynak'),publisher:String(r.publisher||''),published_on:/^\d{4}-\d{2}-\d{2}$/.test(String(r.published_on||''))?String(r.published_on):null,resource_type:String(r.resource_type||'other'),url:String(r.url||''),verification_status:String(r.verification_status||'unverified'),notes:String(r.notes||''),created_by:user.id,source_batch_id:batch.id,source_item_key:resourceKey},{onConflict:'source_batch_id,source_item_key'});
    if(rr.error)fail('Modül '+no+', kaynak '+(ri+1)+' kaydedilemedi: '+rr.error.message);
    totals.resources++;
   }
   for(var qi=0;qi<(m.questions||[]).length;qi++){
    var q=m.questions[qi]||{},questionKey='m'+no+'-q'+(qi+1);
    var qr=await db.from('questions').upsert({course_id:courseId,module_id:moduleId,question_text:String(q.question_text||''),options:Array.isArray(q.options)?q.options:[],correct_answer:q.correct_answer==null?null:String(q.correct_answer),explanation:String(q.explanation||''),difficulty:String(q.difficulty||'medium'),status:'draft',created_by:user.id,source_batch_id:batch.id,source_item_key:questionKey},{onConflict:'source_batch_id,source_item_key'});
    if(qr.error)fail('Modül '+no+', soru '+(qi+1)+' kaydedilemedi: '+qr.error.message);
    totals.questions++;
   }
  }
  var report={...totals,course_id:courseId,completed_at:new Date().toISOString(),version:1};
  var done=await db.from('content_batches').update({imported_course_id:courseId,imported_at:new Date().toISOString(),import_report:report}).eq('id',batch.id);
  if(done.error)fail('İçerikler aktarıldı ancak aktarım özeti kaydedilemedi: '+done.error.message);
  batch.imported_at=new Date().toISOString();batch.import_report=report;
  E('imStatus').innerHTML='<span class="success">Aktarım tamamlandı. '+totals.modules+' modül, '+totals.lessons+' ders, '+totals.resources+' kaynak ve '+totals.questions+' soru kaydedildi. Kurs taslak durumunda; yayımlanmadı.</span>';
  load();
 }catch(e){E('imStatus').textContent='Aktarım durdu: '+e.message+'. Kısmi kayıtlar korunur; aynı aktarımı tekrar çalıştırmak mükerrer kayıt oluşturmaz.'}
 finally{E('imRun').disabled=false}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',add);else add();
})();
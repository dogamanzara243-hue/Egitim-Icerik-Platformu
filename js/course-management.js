(function(){
'use strict';
var courses=[],selected=null,detail=null;
function E(id){return document.getElementById(id)}
function db(){return window.platformDB}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function statusLabel(s){return ({draft:'Taslak',review:'İncelemede',approved:'Onaylandı',published:'Yayımlandı',archived:'Arşivlendi'})[s]||s||'—'}
function add(){
 var nav=document.querySelector('nav'),main=document.querySelector('main');
 if(!nav||!main||E('courseManagement'))return;
 var b=document.createElement('button');b.dataset.page='courseManagement';b.innerHTML='🎓 <span>Kurs Yönetimi</span>';
 b.onclick=function(){window.go('courseManagement',b);load()};
 nav.appendChild(b);
 main.insertAdjacentHTML('beforeend',
 '<section class="panel" id="courseManagement">'+
 '<div class="card"><span class="tag">Yönetici alanı</span><h2 style="margin-top:10px">Kurs Yönetimi</h2><p class="hint">Aktarılan kursları görüntüle, temel bilgileri ve modül/ders içeriklerini düzenle. Yayımlama işlemi yalnızca yönetici tarafından yapılır.</p><div class="grid"><div><label>Kurslarda ara</label><input id="cmSearch" placeholder="Kurs adı..."></div><div><label>Durum filtresi</label><select id="cmFilter"><option value="">Tüm durumlar</option><option value="draft">Taslak</option><option value="review">İncelemede</option><option value="approved">Onaylandı</option><option value="published">Yayımlandı</option><option value="archived">Arşivlendi</option></select></div></div><button class="btn primary full" id="cmRefresh">Kursları yenile</button><div id="cmList" class="item">Kurslar yükleniyor...</div></div>'+
 '<div class="card" id="cmDetail" style="display:none"><h2 id="cmTitle">Kurs ayrıntısı</h2><div id="cmCourseForm"></div><div class="rowbtn" id="cmActions"></div><p id="cmStatus" class="hint" aria-live="polite"></p><div class="divider"></div><h3>Modüller ve dersler</h3><div id="cmModules"></div><h3>Kaynaklar</h3><div id="cmResources"></div><h3>Sınav soruları</h3><div id="cmQuestions"></div></div>'+
 '</section>');
 E('cmRefresh').onclick=load;E('cmSearch').oninput=renderList;E('cmFilter').onchange=renderList;
}
function load(){
 var p=window.platformProfile,d=db();
 if(!p||p.role!=='admin'){E('cmList').innerHTML='<p class="notice">Bu bölüm yalnızca yönetici hesabına açıktır.</p>';return}
 if(!d){E('cmList').textContent='Supabase bağlantısı bulunamadı.';return}
 E('cmList').textContent='Kurslar yükleniyor...';
 d.from('courses').select('id,title,description,audience,level,purpose,total_duration,scope_notes,status,created_at,updated_at').order('created_at',{ascending:false}).then(function(r){
  if(r.error){E('cmList').innerHTML='<p class="notice">Kurslar alınamadı: '+esc(r.error.message)+'</p>';return}
  courses=r.data||[];renderList();
  if(selected){var exists=courses.find(function(x){return x.id===selected});if(exists)open(selected);else{selected=null;E('cmDetail').style.display='none'}}
 });
}
function renderList(){
 var q=(E('cmSearch').value||'').toLocaleLowerCase('tr-TR'),f=E('cmFilter').value;
 var list=courses.filter(function(c){return (!f||c.status===f)&&(!q||String(c.title||'').toLocaleLowerCase('tr-TR').includes(q))});
 if(!list.length){E('cmList').innerHTML='<p class="hint">Bu filtrede kurs bulunamadı.</p>';return}
 E('cmList').innerHTML=list.map(function(c){return '<div class="item"><b>'+esc(c.title)+'</b><div class="hint">'+esc(c.audience||'Hedef kitle belirtilmemiş')+' · '+esc(c.level||'Seviye belirtilmemiş')+'</div><div class="hint">Durum: '+esc(statusLabel(c.status))+' · '+new Date(c.created_at).toLocaleDateString('tr-TR')+'</div><button class="btn soft" data-course="'+esc(c.id)+'">Kursu yönet</button></div>'}).join('');
 E('cmList').querySelectorAll('[data-course]').forEach(function(b){b.onclick=function(){open(b.dataset.course)}});
}
async function open(id){
 var d=db();selected=id;E('cmDetail').style.display='block';E('cmStatus').textContent='Kurs ayrıntıları yükleniyor...';
 var c=courses.find(function(x){return x.id===id});if(!c)return;
 var results=await Promise.all([
  d.from('modules').select('*').eq('course_id',id).order('module_no'),
  d.from('resources').select('*').eq('course_id',id).order('created_at',{ascending:false}),
  d.from('questions').select('*').eq('course_id',id).order('created_at',{ascending:false})
 ]);
 var err=results.find(function(x){return x.error});if(err){E('cmStatus').textContent='Ayrıntılar yüklenemedi: '+err.error.message;return}
 var mods=results[0].data||[],resources=results[1].data||[],questions=results[2].data||[];
 var lessonResults=await Promise.all(mods.map(function(m){return d.from('lessons').select('*').eq('module_id',m.id).order('lesson_no')}));
 for(var i=0;i<mods.length;i++){if(lessonResults[i].error){E('cmStatus').textContent='Dersler yüklenemedi: '+lessonResults[i].error.message;return}mods[i].lessons=lessonResults[i].data||[]}
 detail={course:c,modules:mods,resources:resources,questions:questions};
 renderDetail();
}
function renderDetail(){
 var c=detail.course;
 E('cmTitle').textContent=c.title||'Kurs ayrıntısı';
 E('cmCourseForm').innerHTML='<div class="grid"><div><label>Kurs adı</label><input id="cmEditTitle" value="'+esc(c.title)+'"></div><div><label>Hedef kitle</label><input id="cmEditAudience" value="'+esc(c.audience)+'"></div><div><label>Seviye</label><input id="cmEditLevel" value="'+esc(c.level)+'"></div><div><label>Toplam süre</label><input id="cmEditDuration" value="'+esc(c.total_duration)+'"></div></div><label>Açıklama</label><textarea id="cmEditDescription">'+esc(c.description)+'</textarea><label>Eğitim amacı</label><textarea id="cmEditPurpose">'+esc(c.purpose)+'</textarea><label>Kapsam notları</label><textarea id="cmEditScope">'+esc(c.scope_notes)+'</textarea><button class="btn primary full" id="cmSaveCourse">Kurs bilgilerini kaydet</button>';
 E('cmSaveCourse').onclick=saveCourse;
 var actions='<button class="btn soft" data-status="draft">Taslağa al</button><button class="btn soft" data-status="review">İncelemeye gönder</button><button class="btn primary" data-status="published">Yayımla</button><button class="btn danger" id="cmDelete">Kursu sil</button>';
 E('cmActions').innerHTML=actions;
 E('cmActions').querySelectorAll('[data-status]').forEach(function(b){b.onclick=function(){changeStatus(b.dataset.status)}});
 E('cmDelete').onclick=deleteCourse;
 E('cmModules').innerHTML=detail.modules.length?detail.modules.map(function(m,i){return '<div class="item"><b>'+m.module_no+'. '+esc(m.title)+'</b><div class="hint">'+m.lessons.length+' ders · '+esc(statusLabel(m.status))+'</div><label>Modül başlığı</label><input id="cmModTitle'+i+'" value="'+esc(m.title)+'"><div class="grid"><div><label>Süre</label><input id="cmModDuration'+i+'" value="'+esc(m.duration)+'"></div><div><label>Öğrenme kazanımları</label><textarea id="cmModGoals'+i+'">'+esc(m.learning_goals)+'</textarea></div></div><button class="btn soft" data-save-module="'+i+'">Modülü kaydet</button>'+ (m.lessons.length?m.lessons.map(function(l,j){return '<div class="item" style="margin-left:12px"><b>Ders '+l.lesson_no+'</b><label>Ders başlığı</label><input id="cmLessonTitle'+i+'_'+j+'" value="'+esc(l.title)+'"><label>Ders metni</label><textarea id="cmLessonContent'+i+'_'+j+'">'+esc(l.content)+'</textarea><label>Video bağlantısı</label><input id="cmLessonVideo'+i+'_'+j+'" value="'+esc(l.video_url)+'"><button class="btn soft" data-save-lesson="'+i+'_'+j+'">Dersi kaydet</button></div>'}).join(''):'<p class="hint">Bu modülde ders bulunmuyor.</p>')+'</div>'}).join(''):'<p class="hint">Bu kursta modül bulunmuyor.</p>';
 E('cmModules').querySelectorAll('[data-save-module]').forEach(function(b){b.onclick=function(){saveModule(Number(b.dataset.saveModule))}});
 E('cmModules').querySelectorAll('[data-save-lesson]').forEach(function(b){b.onclick=function(){var a=b.dataset.saveLesson.split('_');saveLesson(Number(a[0]),Number(a[1]))}});
 E('cmResources').innerHTML=detail.resources.length?detail.resources.map(function(r){return '<div class="item"><b>'+esc(r.title)+'</b><div class="hint">'+esc(r.publisher)+' · '+esc(r.resource_type)+' · Doğrulama: '+esc(r.verification_status)+'</div>'+(r.url?'<a href="'+esc(r.url)+'" target="_blank" rel="noopener">Kaynağı aç</a>':'')+(r.notes?'<p>'+esc(r.notes)+'</p>':'')+'</div>'}).join(''):'<p class="hint">Kaynak bulunmuyor.</p>';
 E('cmQuestions').innerHTML=detail.questions.length?detail.questions.map(function(q,i){var opts=Array.isArray(q.options)?q.options:[];return '<div class="item"><b>Soru '+(i+1)+': '+esc(q.question_text)+'</b><div class="hint">Zorluk: '+esc(q.difficulty)+' · Durum: '+esc(statusLabel(q.status))+'</div><ul>'+opts.map(function(o){return '<li>'+esc(typeof o==='object'?(o.key?o.key+'. ':'')+(o.text||''):o)+'</li>'}).join('')+'</ul><p><b>Doğru cevap:</b> '+esc(q.correct_answer)+'<br><b>Açıklama:</b> '+esc(q.explanation)+'</p></div>'}).join(''):'<p class="hint">Soru bulunmuyor.</p>';
 E('cmStatus').textContent='Modül: '+detail.modules.length+' · Ders: '+detail.modules.reduce(function(n,m){return n+m.lessons.length},0)+' · Kaynak: '+detail.resources.length+' · Soru: '+detail.questions.length;
}
async function saveCourse(){
 var d=db(),c=detail.course,payload={title:E('cmEditTitle').value.trim(),audience:E('cmEditAudience').value.trim(),level:E('cmEditLevel').value.trim(),total_duration:E('cmEditDuration').value.trim(),description:E('cmEditDescription').value,purpose:E('cmEditPurpose').value,scope_notes:E('cmEditScope').value};
 if(!payload.title){E('cmStatus').textContent='Kurs adı boş bırakılamaz.';return}
 var r=await d.from('courses').update(payload).eq('id',c.id);if(r.error){E('cmStatus').textContent='Kaydedilemedi: '+r.error.message;return}
 Object.assign(c,payload);E('cmStatus').textContent='Kurs bilgileri kaydedildi.';E('cmTitle').textContent=c.title;load();
}
async function saveModule(i){
 var m=detail.modules[i],payload={title:E('cmModTitle'+i).value.trim(),duration:E('cmModDuration'+i).value.trim(),learning_goals:E('cmModGoals'+i).value};
 if(!payload.title){E('cmStatus').textContent='Modül başlığı boş bırakılamaz.';return}
 var r=await db().from('modules').update(payload).eq('id',m.id);if(r.error){E('cmStatus').textContent='Modül kaydedilemedi: '+r.error.message;return}
 Object.assign(m,payload);E('cmStatus').textContent='Modül güncellendi.';renderDetail();
}
async function saveLesson(i,j){
 var l=detail.modules[i].lessons[j],payload={title:E('cmLessonTitle'+i+'_'+j).value.trim(),content:E('cmLessonContent'+i+'_'+j).value,video_url:E('cmLessonVideo'+i+'_'+j).value.trim()};
 if(!payload.title){E('cmStatus').textContent='Ders başlığı boş bırakılamaz.';return}
 var r=await db().from('lessons').update(payload).eq('id',l.id);if(r.error){E('cmStatus').textContent='Ders kaydedilemedi: '+r.error.message;return}
 Object.assign(l,payload);E('cmStatus').textContent='Ders güncellendi.';renderDetail();
}
async function changeStatus(next){
 var c=detail.course;if(next===c.status){E('cmStatus').textContent='Kurs zaten bu durumda.';return}
 var prompts={draft:'Kurs ve bağlı modül, ders ve soru kayıtları taslağa alınsın mı?',review:'Kurs inceleme durumuna alınsın mı?',published:'Kurs ve bağlı modül, ders ve soru kayıtları yayımlansın mı?'};
 if(!confirm(prompts[next]||'Durum değiştirilsin mi?'))return;
 var d=db(),r=await d.from('courses').update({status:next}).eq('id',c.id);if(r.error){E('cmStatus').textContent='Kurs durumu değiştirilemedi: '+r.error.message;return}
 if(next==='draft'||next==='published'){
  var mids=detail.modules.map(function(m){return m.id});
  if(mids.length){
   var mr=await d.from('modules').update({status:next}).in('id',mids);if(mr.error){E('cmStatus').textContent='Kurs durumu değişti ancak modüller güncellenemedi: '+mr.error.message;return}
   var lessonIds=[];detail.modules.forEach(function(m){m.lessons.forEach(function(l){lessonIds.push(l.id)})});
   if(lessonIds.length){var lr=await d.from('lessons').update({status:next}).in('id',lessonIds);if(lr.error){E('cmStatus').textContent='Kurs/modüller güncellendi ancak dersler güncellenemedi: '+lr.error.message;return}}
   var qr=await d.from('questions').update({status:next}).eq('course_id',c.id);if(qr.error){E('cmStatus').textContent='Kurs/modül/ders güncellendi ancak sorular güncellenemedi: '+qr.error.message;return}
  }
 }
 c.status=next;E('cmStatus').textContent='Kurs durumu: '+statusLabel(next)+'.';load();
}
async function deleteCourse(){
 if(!confirm('Bu kurs ve bağlı modül, ders, kaynak ve sorular kalıcı olarak silinecek. Devam edilsin mi?'))return;
 var r=await db().from('courses').delete().eq('id',detail.course.id);if(r.error){E('cmStatus').textContent='Kurs silinemedi: '+r.error.message;return}
 selected=null;detail=null;E('cmDetail').style.display='none';E('cmStatus').textContent='Kurs silindi.';load();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',add);else add();
})();
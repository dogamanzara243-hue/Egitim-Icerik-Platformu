(function(){
'use strict';
var step=1,course=null,modules=[],lastBatch=null;
function E(id){return document.getElementById(id)}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function db(){return window.platformDB}
function user(){return window.platformUser}
function openPage(id){var b=document.querySelector('nav [data-page="'+id+'"]');if(b)b.click();else if(window.go)window.go(id)}
function profile(){return window.platformProfile}
function add(){
 var nav=document.querySelector('nav'),main=document.querySelector('main');
 if(!nav||!main||E('educationWizard'))return;
 var b=nav.querySelector('[data-page="educationWizard"]');
 if(!b){b=document.createElement('button');b.dataset.page='educationWizard';b.innerHTML='✨ <span>Yeni Eğitim Oluştur</span>';b.onclick=function(){window.go('educationWizard',b);render()};nav.appendChild(b)}
 main.insertAdjacentHTML('beforeend','<section class="panel" id="educationWizard"><div id="wizardRoot"></div></section>');
 render();
 window.refreshEducationWizardRole=applyDashboardRole;window.refreshEducationWizardCourses=loadMyCourses;applyDashboardRole();loadMyCourses();
}
function applyDashboardRole(){var p=profile(),actions=document.querySelectorAll('.dashboard-action');for(var i=1;i<actions.length;i++)actions[i].style.display=(!p||p.role!=='admin')?'none':''}
function loadMyCourses(){
 var d=db(),u=user(),root=E('wizardRoot');if(!d||!u||!root)return;
 d.from('courses').select('id,title,status,created_at').eq('created_by',u.id).order('created_at',{ascending:false}).limit(10).then(function(r){
  if(r.error||!r.data||!r.data.length)return;
  var html='<div class="wizard-card"><h2>Devam eden eğitimlerim</h2><p class="hint">Kaydettiğin taslaklardan birine devam edebilirsin.</p>'+r.data.map(function(c){return '<div class="wizard-module"><b>'+esc(c.title)+'</b><span class="muted">Durum: '+esc(c.status==='draft'?'Taslak':c.status==='review'?'İncelemede':c.status==='approved'?'Onaylandı':c.status==='published'?'Yayımlandı':c.status)+'</span><button class="btn soft full" data-resume-course="'+esc(c.id)+'">Devam et</button></div>'}).join('')+'</div>';
  root.insertAdjacentHTML('afterbegin',html);
  root.querySelectorAll('[data-resume-course]').forEach(function(b){b.onclick=function(){resumeCourse(b.dataset.resumeCourse)}});
 });
}
async function resumeCourse(id){
 var d=db(),u=user();if(!d||!u)return;
 var cr=await d.from('courses').select('*').eq('id',id).eq('created_by',u.id).single();if(cr.error){alert('Eğitim alınamadı: '+cr.error.message);return}
 var mr=await d.from('modules').select('*').eq('course_id',id).order('module_no');if(mr.error){alert('Modüller alınamadı: '+mr.error.message);return}
 course=cr.data;modules=mr.data||[];window.setActivePlatformCourse(course.id);window.updateEducationWizardContext(course,modules);
 var batch=await d.from('content_batches').select('id,status').eq('course_id',id).eq('created_by',u.id).order('created_at',{ascending:false}).limit(1);
 step=batch.data&&batch.data.length?(batch.data[0].status==='draft'?4:5):(modules.length?3:2);render();
}
function render(){
 var root=E('wizardRoot');if(!root)return;
 var names=['Bilgiler','Modüller','İçerik','İnceleme','Yayın'];
 root.innerHTML='<div class="wizard-card"><span class="tag">5 adımlı eğitim sihirbazı</span><h2 style="margin-top:9px">Yeni eğitim oluştur</h2><p class="hint">Her adımı tamamladığında sonraki adıma geç. Çalışman taslak olarak saklanır.</p><div class="wizard-steps">'+names.map(function(n,i){var no=i+1;return '<div class="wizard-step '+(no===step?'current':no<step?'done':'')+'"><strong>'+(no<step?'✓':no)+'</strong>'+n+'</div>'}).join('')+'</div></div>'+stepContent();
 bind();
}
function stepContent(){
 if(step===1)return '<div class="wizard-card"><h2>1. Eğitim bilgileri</h2><p class="hint">Başlamak için yalnızca temel bilgileri gir. Diğer ayrıntıları daha sonra düzenleyebilirsin.</p><label>Eğitim adı *</label><input id="wTitle" placeholder="Örn. Afet ve Acil Durum Yönetimi" value="'+esc(course&&course.title||'')+'"><label>Hedef kitle</label><input id="wAudience" placeholder="Örn. Kurum personeli" value="'+esc(course&&course.audience||'')+'"><div class="grid"><div><label>Seviye</label><select id="wLevel"><option>Temel</option><option>Orta</option><option>İleri</option><option>Uzman</option></select></div><div><label>Toplam süre</label><input id="wDuration" placeholder="Örn. 24 saat" value="'+esc(course&&course.total_duration||'')+'"></div></div><label>Eğitim amacı</label><textarea id="wPurpose" placeholder="Bu eğitim sonunda katılımcılar ne kazanacak?">'+esc(course&&course.purpose||'')+'</textarea><label>Özel kapsam / mevzuat notu (isteğe bağlı)</label><textarea id="wScope" placeholder="Örn. Güncel Türkiye mevzuatı ve resmî kaynaklar esas alınsın.">'+esc(course&&course.scope_notes||'')+'</textarea><div class="wizard-nav"><button class="btn primary" id="wSaveCourse">Eğitimi kaydet ve devam et</button></div><p id="wStatus" class="hint"></p></div>';
 if(step===2)return '<div class="wizard-card"><h2>2. Modül planı (isteğe bağlı)</h2><p class="hint">İstersen modülleri burada kendin tanımla. Boş bırakırsan yapay zekâ eğitim başlığına göre bütün modül planını tek seferde oluşturur.</p><label>Modül başlığı *</label><input id="wModTitle" placeholder="Örn. Afet yönetimine giriş"><div class="grid"><div><label>Modül süresi</label><input id="wModDuration" placeholder="Örn. 2 saat"></div><div><label>Öğrenme kazanımları</label><textarea id="wModGoals" placeholder="Katılımcı ne öğrenecek?"></textarea></div></div><button class="btn soft full" id="wAddModule">＋ Modülü ekle</button><h3>Eklenen modüller</h3><div id="wModuleList">'+moduleList()+'</div><div class="wizard-nav"><button class="btn soft" id="wBack">Geri</button><button class="btn primary" id="wNext">Modül planını tamamla / yapay zekâya bırak</button></div><p id="wStatus" class="hint"></p></div>';
 if(step===3)return '<div class="wizard-card"><h2>3. Tek cevapla bütün eğitimi oluştur</h2><p>Platform, yalnızca eğitim başlığını ve varsa verdiğin bilgileri kullanarak tüm eğitimi kapsayan tek bir JSON promptu hazırlar.</p><ol><li>Promptu oluşturup kopyala.</li><li>ChatGPT veya Gemini’ye gönder.</li><li>Yapay zekânın tek JSON cevabını portala yapıştır.</li><li>Portalın oluşturduğu modül, ders, kaynak ve soru önizlemesini kontrol edip taslak olarak kaydet.</li></ol><div class="notice">Gizli, kişisel veya kurumsal hassas bilgileri harici yapay zekâya göndermeyin. Teknik içerikler yetkili uzman tarafından doğrulanmalıdır.</div><button class="btn primary full" id="wOpenAI">İçerik hazırlamaya geç</button><div class="wizard-nav"><button class="btn soft" id="wBack">Geri</button><button class="btn primary" id="wNext">İçerik taslağını kaydettim</button></div><p class="hint">Yapay zekâ bağlantısı API üzerinden otomatik değildir; güvenli manuel kopyala-yapıştır akışı kullanılır. Tek JSON cevabı portal alanlarına eşlenir.</p></div>';
 if(step===4)return '<div class="wizard-card"><h2>4. Yönetici incelemesi</h2><p>İçerik taslağını kaydettikten sonra incelemeye gönder. Yönetici kaynakları, doğruluğu ve eğitim hedeflerine uygunluğu kontrol eder.</p><div class="notice">Yapısal JSON kontrolü, içeriğin bilimsel veya teknik olarak doğru olduğunu tek başına kanıtlamaz.</div><button class="btn primary full" id="wSubmitReview">Taslağı incelemeye gönder</button><p id="wStatus" class="hint"></p><div class="wizard-nav"><button class="btn soft" id="wBack">Geri</button><button class="btn primary" id="wNext">Sonraki adım</button></div></div>';
 return '<div class="wizard-card"><h2>5. Onay ve yayın</h2>'+(profile()&&profile().role==='admin'?'<p>Yönetici olarak inceleme kuyruğundan içeriği onayla, ardından onaylı içeriği kursa aktar ve kurs yönetiminden yayımla.</p><button class="btn primary full" id="wReviewQueue">İçerik inceleme kuyruğunu aç</button><button class="btn soft full" id="wImport">Onaylı içerikleri kursa aktar</button><button class="btn soft full" id="wManage">Kurs yönetimini aç</button>':'<p>İçeriğin yönetici tarafından incelenmesini bekle. Onaylandığında yönetici kursa aktaracak ve yayımlayacaktır.</p><div class="notice">Eğitimin yayımlanması yalnızca yönetici yetkisindedir.</div>')+'<button class="btn soft full" id="wHome">Ana ekrana dön</button></div>';
}
function moduleList(){if(!modules.length)return '<p class="hint">Henüz modül eklenmedi.</p>';return modules.map(function(m){return '<div class="wizard-module"><b>'+m.module_no+'. '+esc(m.title)+'</b><span class="muted">'+esc(m.duration||'Süre belirtilmedi')+' · '+esc(m.learning_goals||'Kazanım belirtilmedi')+'</span></div>'}).join('')}
function bind(){
 if(step===1){E('wSaveCourse').onclick=saveCourse; if(course)E('wLevel').value=course.level||'Temel';}
 if(step===2){E('wAddModule').onclick=addModule;E('wBack').onclick=function(){step=1;render()};E('wNext').onclick=function(){step=3;render()}}
 if(step===3){E('wBack').onclick=function(){step=2;render()};E('wNext').onclick=function(){step=4;render()};E('wOpenAI').onclick=openAI}
 if(step===4){E('wBack').onclick=function(){step=3;render()};E('wNext').onclick=function(){step=5;render()};E('wSubmitReview').onclick=submitReview}
 if(step===5){if(E('wReviewQueue'))E('wReviewQueue').onclick=function(){openPage('adminContentReview')};if(E('wImport'))E('wImport').onclick=function(){openPage('approvedImport')};if(E('wManage'))E('wManage').onclick=function(){openPage('courseManagement')};E('wHome').onclick=function(){openPage('home')}}
}
async function saveCourse(){
 var d=db(),u=user(),p=profile(),title=E('wTitle').value.trim();
 if(!d||!u||!p||p.status!=='approved'){E('wStatus').textContent='Önce onaylı hesabınızla giriş yapın.';return}
 if(!title){E('wStatus').textContent='Eğitim adı zorunludur.';return}
 var payload={title:title,audience:E('wAudience').value.trim(),level:E('wLevel').value,purpose:E('wPurpose').value.trim(),total_duration:E('wDuration').value.trim(),scope_notes:E('wScope').value.trim(),created_by:u.id,status:'draft'};
 E('wSaveCourse').disabled=true;E('wStatus').textContent='Eğitim kaydediliyor...';
 var r=await d.from('courses').insert(payload).select('*').single();
 E('wSaveCourse').disabled=false;
 if(r.error){E('wStatus').textContent='Kaydedilemedi: '+r.error.message;return}
 course=r.data;modules=[];window.setActivePlatformCourse(course.id);window.updateEducationWizardContext(course,modules);step=2;render();
}
async function addModule(){
 var d=db(),title=E('wModTitle').value.trim(),u=user();
 if(!course||!d||!u){E('wStatus').textContent='Önce eğitim bilgilerini kaydet.';return}
 if(!title){E('wStatus').textContent='Modül başlığı zorunludur.';return}
 var no=modules.length+1,payload={course_id:course.id,module_no:no,title:title,duration:E('wModDuration').value.trim(),learning_goals:E('wModGoals').value.trim(),sort_order:no,status:'draft'};
 E('wAddModule').disabled=true;
 var r=await d.from('modules').upsert(payload,{onConflict:'course_id,module_no'}).select('*').single();
 E('wAddModule').disabled=false;
 if(r.error){E('wStatus').textContent='Modül kaydedilemedi: '+r.error.message;return}
 modules.push(r.data);window.updateEducationWizardContext(course,modules);render();
}
function openAI(){
 window.updateEducationWizardContext(course,modules);
 window.go('aiWorkflow');
 var tryBuild=function(){var b=E('aiBuildPrompt');if(b){if(E('aiScope'))E('aiScope').value='complete';if(E('aiExtra'))E('aiExtra').value='Her modülde ölçülebilir kazanımlar, kapsamlı ders metinleri, doğrulanabilir kaynaklar ve dört seçenekli açıklamalı ölçme soruları üret. Önceden modül tanımlanmadıysa bütün modül planını sen oluştur. Portalın JSON şemasına eksiksiz uy.';b.click()}};
 tryBuild();
}
async function submitReview(){
 var d=db(),u=user();if(!course||!d||!u){E('wStatus').textContent='Eğitim kaydı bulunamadı.';return}
 E('wSubmitReview').disabled=true;E('wStatus').textContent='Taslak aranıyor...';
 var q=await d.from('content_batches').select('id,status').eq('course_id',course.id).eq('created_by',u.id).order('created_at',{ascending:false}).limit(1);
 if(q.error||!q.data||!q.data.length){E('wSubmitReview').disabled=false;E('wStatus').textContent='Önce 3. adımda JSON çıktısını doğrulayıp taslak olarak kaydetmelisin.';return}
 lastBatch=q.data[0];
 var r=await d.from('content_batches').update({status:'review'}).eq('id',lastBatch.id).select('id,status').single();
 E('wSubmitReview').disabled=false;
 if(r.error){E('wStatus').textContent='İncelemeye gönderilemedi: '+r.error.message;return}
 E('wStatus').textContent='İçerik yönetici incelemesine gönderildi.';step=5;render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',add);else add();
})();
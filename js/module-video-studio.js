(function(){
'use strict';
var courses=[],modules=[],selectedCourse=null,selectedModule=null,record=null;
function E(id){return document.getElementById(id)}
function db(){return window.platformDB}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function statusName(s){return ({not_started:'Henüz başlanmadı',package_ready:'Kaynak paketi hazır',video_added:'Video bağlantısı eklendi',expert_review:'Uzman incelemesinde',approved:'Uzman kontrolü tamamlandı'})[s]||s||'Henüz başlanmadı'}
function add(){
 var nav=document.querySelector('nav'),main=document.querySelector('main');
 if(!nav||!main||E('moduleVideoStudio'))return;
 var b=document.createElement('button');b.dataset.page='moduleVideoStudio';b.innerHTML='🎬 <span>Modül Video Üretimi</span>';
 b.onclick=function(){window.go('moduleVideoStudio',b);loadCourses()};nav.appendChild(b);
 main.insertAdjacentHTML('beforeend',
 '<section class="panel" id="moduleVideoStudio">'+
 '<div class="card"><span class="tag">NotebookLM · Modül bazlı iş akışı</span><h2 style="margin-top:10px">Modül Video Üretim Merkezi</h2>'+
 '<p class="hint">Her modülün ders metinleri ve kayıtlı kaynaklarından ayrı bir kaynak paketi oluştur. Paketi NotebookLM’ye kendin yükle, videoyu üret, ardından bağlantıyı kaydet ve uzman kontrolüne gönder.</p>'+
 '<div class="notice">NotebookLM üretimi bu platformdan otomatik başlatılmaz. Yalnızca paylaşılmasına izin verilen, hassas olmayan materyalleri dış servise yükle. Askerî, kişisel veya operasyonel açıdan hassas bilgileri yükleme. Teknik/kurtarma içerikleri yayımdan önce yetkili uzman tarafından doğrulanmalıdır.</div>'+
 '<label>Eğitim</label><select id="mvCourse"><option value="">Eğitim seçin</option></select>'+
 '<div id="mvModuleList" class="item">Önce bir eğitim seçin.</div></div>'+
 '<div class="card" id="mvDetail" style="display:none"><h2 id="mvTitle">Modül</h2><div id="mvMeta" class="hint"></div>'+
 '<div class="rowbtn"><button class="btn primary" id="mvGenerate">NotebookLM kaynak paketini oluştur</button><button class="btn soft" id="mvOpenNotebook">NotebookLM’yi aç</button></div>'+
 '<div id="mvPackageArea" style="display:none"><label>Kaynak paketi ön izlemesi</label><textarea id="mvPackage" class="output" readonly></textarea><label>NotebookLM video talimatı</label><textarea id="mvPrompt" class="output" readonly></textarea><div class="rowbtn"><button class="btn soft" id="mvCopyPrompt">Talimatı kopyala</button><button class="btn soft" id="mvDownload">Kaynak paketini indir (.txt)</button></div></div>'+
 '<h3>Video ve inceleme kaydı</h3><label>NotebookLM not defteri bağlantısı (isteğe bağlı)</label><input id="mvNotebookUrl" placeholder="https://notebooklm.google.com/...">'+
 '<label>Üretilen video bağlantısı</label><input id="mvVideoUrl" placeholder="YouTube / kurum içi video / erişilebilir MP4 bağlantısı">'+
 '<label>İnceleme durumu</label><select id="mvStatus"><option value="not_started">Henüz başlanmadı</option><option value="package_ready">Kaynak paketi hazır</option><option value="video_added">Video bağlantısı eklendi</option><option value="expert_review">Uzman incelemesinde</option><option value="approved">Uzman kontrolü tamamlandı</option></select>'+
 '<label>Uzman inceleme notu</label><textarea id="mvNotes" placeholder="Kaynak doğruluğu, anlatım, görseller ve teknik uygunluk notları..."></textarea>'+
 '<button class="btn primary full" id="mvSave">Video kaydını ve inceleme durumunu kaydet</button><p id="mvStatusText" class="hint" aria-live="polite"></p></div></section>');
 E('mvCourse').onchange=function(){selectedCourse=E('mvCourse').value||null;loadModules()};
 E('mvGenerate').onclick=generatePackage;E('mvOpenNotebook').onclick=function(){window.open('https://notebooklm.google.com/','_blank','noopener')};
 E('mvCopyPrompt').onclick=copyPrompt;E('mvDownload').onclick=downloadPackage;E('mvSave').onclick=saveRecord;
}
function loadCourses(){
 var d=db(),p=window.platformProfile;
 if(!p||!window.platformUser){E('mvModuleList').innerHTML='<p class="notice">Önce onaylı hesabınızla giriş yapın.</p>';return}
 if(!d){E('mvModuleList').textContent='Supabase bağlantısı bulunamadı.';return}
 E('mvModuleList').textContent='Eğitimler yükleniyor...';
 d.from('courses').select('id,title,status').order('created_at',{ascending:false}).then(function(r){
  if(r.error){E('mvModuleList').textContent='Eğitimler alınamadı: '+r.error.message;return}
  courses=r.data||[];E('mvCourse').innerHTML='<option value="">Eğitim seçin</option>'+courses.map(function(c){return '<option value="'+esc(c.id)+'">'+esc(c.title)+' · '+esc(c.status)+'</option>'}).join('');
  if(selectedCourse&&courses.some(function(c){return c.id===selectedCourse})){E('mvCourse').value=selectedCourse;loadModules()}
  else E('mvModuleList').textContent=courses.length?'Modülleri görmek için eğitim seçin.':'Erişilebilir eğitim bulunamadı.';
 });
}
async function loadModules(){
 var d=db();if(!selectedCourse)return;
 E('mvModuleList').textContent='Modüller yükleniyor...';E('mvDetail').style.display='none';
 var r=await d.from('modules').select('id,module_no,title,duration,learning_goals,status').eq('course_id',selectedCourse).order('module_no');
 if(r.error){E('mvModuleList').textContent='Modüller alınamadı: '+r.error.message;return}
 modules=r.data||[];
 if(!modules.length){E('mvModuleList').innerHTML='<p class="hint">Bu eğitimde modül bulunamadı.</p>';return}
 var v=await d.from('module_videos').select('module_id,review_status,video_url,package_generated_at').in('module_id',modules.map(function(m){return m.id}));
 var records={};(v.data||[]).forEach(function(x){records[x.module_id]=x});
 E('mvModuleList').innerHTML=modules.map(function(m){var x=records[m.id]||{};return '<div class="item"><b>'+m.module_no+'. '+esc(m.title)+'</b><div class="hint">'+esc(m.duration||'Süre belirtilmemiş')+' · '+esc(statusName(x.review_status||'not_started'))+(x.video_url?' · Video bağlantısı var':'')+'</div><button class="btn soft" data-mv-module="'+esc(m.id)+'">Bu modülü hazırla</button></div>'}).join('');
 E('mvModuleList').querySelectorAll('[data-mv-module]').forEach(function(b){b.onclick=function(){openModule(b.dataset.mvModule)}});
}
async function openModule(id){
 var d=db();selectedModule=modules.find(function(m){return m.id===id});if(!selectedModule)return;
 E('mvDetail').style.display='block';E('mvTitle').textContent=selectedModule.module_no+'. '+selectedModule.title;E('mvMeta').textContent=(selectedModule.duration||'Süre belirtilmemiş')+' · '+(selectedModule.learning_goals||'Öğrenme kazanımları belirtilmemiş');
 E('mvStatusText').textContent='Modül ve video kaydı yükleniyor...';E('mvPackageArea').style.display='none';record=null;
 var r=await d.from('module_videos').select('*').eq('module_id',id).maybeSingle();
 if(r.error){E('mvStatusText').textContent='Video kaydı alınamadı. Migration SQL uygulanmış mı? '+r.error.message;return}
 record=r.data||null;
 E('mvNotebookUrl').value=record?record.notebook_url||'':'';E('mvVideoUrl').value=record?record.video_url||'':'';
 E('mvStatus').value=record?record.review_status||'not_started':'not_started';E('mvNotes').value=record?record.review_notes||'':'';
 if(record&&record.source_package){E('mvPackage').value=record.source_package;E('mvPrompt').value=record.notebook_prompt||'';E('mvPackageArea').style.display='block'}
 E('mvStatusText').textContent=record?'Kayıt yüklendi. Son güncelleme: '+new Date(record.updated_at).toLocaleString('tr-TR'):'Henüz video kaydı yok.';
 E('mvDetail').scrollIntoView({behavior:'smooth',block:'start'});
}
function safeName(s){return String(s||'egitim').toLocaleLowerCase('tr-TR').replace(/[^a-z0-9ğüşöçıİĞÜŞÖÇ]+/gi,'-').replace(/^-|-$/g,'')}
async function buildMaterial(){
 var d=db(),m=selectedModule,c=courses.find(function(x){return x.id===selectedCourse});
 var lr=await d.from('lessons').select('lesson_no,title,duration,content').eq('module_id',m.id).order('lesson_no');
 if(lr.error)throw new Error('Dersler alınamadı: '+lr.error.message);
 var rr=await d.from('resources').select('title,publisher,published_on,url,resource_type,verification_status,notes').eq('module_id',m.id).order('created_at');
 if(rr.error)throw new Error('Kaynaklar alınamadı: '+rr.error.message);
 var lessons=lr.data||[],resources=rr.data||[];
 var parts=['EĞİTİM: '+c.title,'MODÜL: '+m.module_no+'. '+m.title,'SÜRE: '+(m.duration||'Belirtilmedi'),'HEDEF KİTLE: '+(c.audience||'Belirtilmedi'),'SEVİYE: '+(c.level||'Belirtilmedi'),'ÖĞRENME KAZANIMLARI: '+(m.learning_goals||'Belirtilmedi'),'','DERSLER'];
 lessons.forEach(function(l){parts.push('\n## Ders '+l.lesson_no+': '+l.title+' ('+(l.duration||'süre belirtilmedi')+')','\n'+(l.content||'Bu ders için metin girilmemiş.'))});
 parts.push('\nKAYNAKLAR');
 resources.forEach(function(x,i){parts.push((i+1)+'. '+x.title+' | '+(x.publisher||'Yayıncı belirtilmemiş')+' | '+(x.published_on||'Tarih belirtilmemiş')+' | '+(x.verification_status||'Doğrulama durumu belirtilmemiş')+'\nURL: '+(x.url||'Yok')+'\nNot: '+(x.notes||''))});
 parts.push('\nKAYNAK KULLANIM NOTU','Yalnızca bu pakette verilen bilgileri kullan. Kaynakların doğrulanma durumunu koru; doğrulanmamış kaynakları doğrulanmış gibi sunma. Kaynakta olmayan olguları ekleme.');
 return {text:parts.join('\n'),prompt:'Türkçe, '+(m.duration||'uygun uzunlukta')+' bir eğitim videosu için Video Overview oluştur. Bu video yalnızca “'+c.title+' / '+m.title+'” modülünü kapsasın. Önce öğrenme kazanımlarını karşılayan tutarlı bir anlatı kur. Dersleri mantıklı sırayla birleştir; önemli kavramları sade ve doğru açıkla. Kaynakların başlık ve kurumlarını görünür biçimde belirt; doğrulanmamış kaynakları açıkça işaretle. Kaynak paketinde bulunmayan bilgi, mevzuat, sayı, olay veya prosedür uydurma. Gereksiz dramatizasyon ve yanıltıcı görsel kullanma. Görsel anlatım ile seslendirme birbiriyle tutarlı olsun. Son bölümde öğrenme kazanımlarını özetle ve 3 kısa tekrar sorusu sor. Teknik/askerî/kurtarma içeriğinde operasyonel uygulama talimatı verme; uzman gözetimi ve kurum prosedürü gerektiren noktaları açıkça belirt.\n\nÇıktıyı hedef kitleye uygun, anlaşılır Türkçe ile hazırla.'};
}
async function generatePackage(){
 if(!selectedModule)return;
 E('mvStatusText').textContent='Dersler ve kaynaklar bir araya getiriliyor...';E('mvGenerate').disabled=true;
 try{var p=await buildMaterial();E('mvPackage').value=p.text;E('mvPrompt').value=p.prompt;E('mvPackageArea').style.display='block';E('mvStatus').value='package_ready';E('mvStatusText').textContent='Kaynak paketi hazır. İndirin, NotebookLM’ye yükleyin ve Video Overview oluşturun.';await saveRecord(true)}
 catch(e){E('mvStatusText').textContent=e.message}
 finally{E('mvGenerate').disabled=false}
}
function copyPrompt(){var t=E('mvPrompt').value;if(!t)return; if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(function(){E('mvStatusText').textContent='NotebookLM talimatı kopyalandı.'}).catch(function(){E('mvPrompt').select()});else{E('mvPrompt').select();document.execCommand('copy')}}
function downloadPackage(){var t=E('mvPackage').value;if(!t)return;var all=t+'\n\nNOTEBOOKLM VİDEO ÜRETİM TALİMATI\n'+E('mvPrompt').value;var blob=new Blob(['\ufeff',all],{type:'text/plain;charset=utf-8'}),a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=safeName(selectedModule.title)+'-notebooklm-kaynak-paketi.txt';a.click();URL.revokeObjectURL(u)}
async function saveRecord(fromGenerate){
 var d=db(),user=window.platformUser,m=selectedModule;if(!d||!user||!m)return;
 var payload={course_id:selectedCourse,module_id:m.id,created_by:user.id,notebook_url:E('mvNotebookUrl').value.trim(),video_url:E('mvVideoUrl').value.trim(),review_status:E('mvStatus').value,review_notes:E('mvNotes').value.trim(),updated_at:new Date().toISOString()};
 if(E('mvPackage').value){payload.source_package=E('mvPackage').value;payload.notebook_prompt=E('mvPrompt').value;payload.package_generated_at=new Date().toISOString()}
 var r=await d.from('module_videos').upsert(payload,{onConflict:'module_id'}).select('*').single();
 if(r.error){E('mvStatusText').textContent='Kaydedilemedi: '+r.error.message;return}
 record=r.data;E('mvStatusText').textContent=fromGenerate?'Kaynak paketi kaydedildi. NotebookLM işlemi manuel devam eder.':'Video bağlantısı ve inceleme durumu kaydedildi.';
 loadModules();
}
function init(){add()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
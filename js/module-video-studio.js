(function(){
'use strict';
var courses=[],modules=[],selectedCourse=null,selectedModule=null,record=null;
function E(id){return document.getElementById(id)}
function db(){return window.platformDB}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function statusName(s){return ({not_started:'Henüz hazırlanmadı',package_ready:'Kaynak paketi hazır',video_added:'Video eklendi',expert_review:'Uzman kontrolünde',approved:'Uzman kontrolü tamamlandı'})[s]||s||'Henüz hazırlanmadı'}
function safeName(s){return String(s||'egitim').toLocaleLowerCase('tr-TR').replace(/[^a-z0-9ğüşöçıİĞÜŞÖÇ]+/gi,'-').replace(/^-|-$/g,'')}
function add(){
 var nav=document.querySelector('nav'),main=document.querySelector('main');
 if(!nav||!main||E('moduleVideoStudio'))return;
 var b=document.createElement('button');b.dataset.page='moduleVideoStudio';b.innerHTML='🎬 <span>Modül Video ve Dosya Üretimi</span>';
 b.onclick=function(){window.go('moduleVideoStudio',b);loadCourses()};nav.appendChild(b);
 main.insertAdjacentHTML('beforeend',
 '<section class="panel" id="moduleVideoStudio">'+
 '<div class="card"><span class="tag">İçerik üretim çalışma alanı</span><h2 style="margin-top:10px">Modül Video ve Dosya Üretim Merkezi</h2>'+
 '<p class="hint">Her modül için ders metnini, Word belgesini, PDF çıktısını ve NotebookLM video kaynak paketini hazırla. Eğitim tamamlandığında bütün modülleri tek bir belge olarak da dışa aktarabilirsin.</p>'+
 '<div class="notice">Bu ekran eğitim yayımlamaz ve öğrenciye sunmaz. NotebookLM videosu manuel üretilir. Yalnızca paylaşılmasına izin verilen, hassas olmayan materyalleri dış servislere aktar. Askerî, kişisel veya operasyonel açıdan hassas bilgileri yükleme. Teknik/kurtarma içerikleri yetkili uzman tarafından doğrulanmalıdır.</div>'+
 '<label>Üretim çalışması / eğitim</label><select id="mvCourse"><option value="">Eğitim seçin</option></select>'+
 '<div id="mvModuleList" class="item">Önce bir eğitim seçin.</div>'+
 '<div class="rowbtn"><button class="btn soft" id="mvCourseWord">Tüm eğitimi Word olarak indir</button><button class="btn soft" id="mvCoursePdf">Tüm eğitimi PDF olarak kaydet</button></div></div>'+
 '<div class="card" id="mvDetail" style="display:none"><h2 id="mvTitle">Modül</h2><div id="mvMeta" class="hint"></div>'+
 '<h3>Modül ders dosyaları</h3><div class="rowbtn"><button class="btn soft" id="mvModuleWord">Modül Word belgesi</button><button class="btn soft" id="mvModulePdf">Modül PDF olarak kaydet</button></div>'+
 '<div class="rowbtn"><button class="btn soft" id="mvModuleTxt">Ders metnini TXT indir</button><button class="btn primary" id="mvGenerate">NotebookLM kaynak paketini oluştur</button></div>'+
 '<div class="rowbtn"><button class="btn soft" id="mvOpenNotebook">NotebookLM’yi aç</button></div>'+
 '<div id="mvPackageArea" style="display:none"><label>Kaynak paketi ön izlemesi</label><textarea id="mvPackage" class="output" readonly></textarea><label>NotebookLM video talimatı</label><textarea id="mvPrompt" class="output" readonly></textarea><div class="rowbtn"><button class="btn soft" id="mvCopyPrompt">Talimatı kopyala</button><button class="btn soft" id="mvDownload">Kaynak paketini indir (.txt)</button></div></div>'+
 '<h3>Video kaydı ve kalite kontrolü</h3><label>NotebookLM not defteri bağlantısı (isteğe bağlı)</label><input id="mvNotebookUrl" placeholder="https://notebooklm.google.com/...">'+
 '<label>Üretilen video bağlantısı</label><input id="mvVideoUrl" placeholder="Kurum içi video bağlantısı veya erişilebilir dosya bağlantısı">'+
 '<label>İçerik hazırlık durumu</label><select id="mvStatus"><option value="not_started">Henüz hazırlanmadı</option><option value="package_ready">Kaynak paketi hazır</option><option value="video_added">Video eklendi</option><option value="expert_review">Uzman kontrolünde</option><option value="approved">Uzman kontrolü tamamlandı</option></select>'+
 '<label>Uzman kontrol notu</label><textarea id="mvNotes" placeholder="Kaynak doğruluğu, anlatım, görseller ve teknik uygunluk notları..."></textarea>'+
 '<button class="btn primary full" id="mvSave">Video ve kontrol kaydını kaydet</button><p id="mvStatusText" class="hint" aria-live="polite"></p></div></section>');
 E('mvCourse').onchange=function(){selectedCourse=E('mvCourse').value||null;loadModules()};
 E('mvGenerate').onclick=generatePackage;E('mvOpenNotebook').onclick=function(){window.open('https://notebooklm.google.com/','_blank','noopener')};
 E('mvCopyPrompt').onclick=copyPrompt;E('mvDownload').onclick=downloadPackage;E('mvSave').onclick=function(){saveRecord(false)};
 E('mvModuleWord').onclick=function(){exportModule('word')};E('mvModulePdf').onclick=function(){exportModule('pdf')};E('mvModuleTxt').onclick=function(){exportModule('txt')};
 E('mvCourseWord').onclick=function(){exportCourse('word')};E('mvCoursePdf').onclick=function(){exportCourse('pdf')};
}
function loadCourses(){
 var d=db(),p=window.platformProfile;
 if(!p||!window.platformUser){E('mvModuleList').innerHTML='<p class="notice">Önce onaylı hesabınızla giriş yapın.</p>';return}
 if(!d){E('mvModuleList').textContent='Supabase bağlantısı bulunamadı.';return}
 E('mvModuleList').textContent='Eğitimler yükleniyor...';
 d.from('courses').select('id,title,status,audience,level,total_duration,description,purpose').order('created_at',{ascending:false}).then(function(r){
  if(r.error){E('mvModuleList').textContent='Eğitimler alınamadı: '+r.error.message;return}
  courses=r.data||[];E('mvCourse').innerHTML='<option value="">Eğitim seçin</option>'+courses.map(function(c){return '<option value="'+esc(c.id)+'">'+esc(c.title)+'</option>'}).join('');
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
 E('mvModuleList').innerHTML=modules.map(function(m){var x=records[m.id]||{};return '<div class="item"><b>'+m.module_no+'. '+esc(m.title)+'</b><div class="hint">'+esc(m.duration||'Süre belirtilmemiş')+' · '+esc(statusName(x.review_status||'not_started'))+(x.video_url?' · Video bağlantısı kayıtlı':'')+'</div><button class="btn soft" data-mv-module="'+esc(m.id)+'">Modül dosyalarını hazırla</button></div>'}).join('');
 E('mvModuleList').querySelectorAll('[data-mv-module]').forEach(function(b){b.onclick=function(){openModule(b.dataset.mvModule)}});
}
async function openModule(id){
 var d=db();selectedModule=modules.find(function(m){return m.id===id});if(!selectedModule)return;
 E('mvDetail').style.display='block';E('mvTitle').textContent=selectedModule.module_no+'. '+selectedModule.title;E('mvMeta').textContent=(selectedModule.duration||'Süre belirtilmemiş')+' · '+(selectedModule.learning_goals||'Öğrenme kazanımları belirtilmemiş');
 E('mvStatusText').textContent='Modül kaydı yükleniyor...';E('mvPackageArea').style.display='none';record=null;
 var r=await d.from('module_videos').select('*').eq('module_id',id).maybeSingle();
 if(r.error){E('mvStatusText').textContent='Video kaydı alınamadı. Migration SQL uygulanmış mı? '+r.error.message;return}
 record=r.data||null;
 E('mvNotebookUrl').value=record?record.notebook_url||'':'';E('mvVideoUrl').value=record?record.video_url||'':'';
 E('mvStatus').value=record?record.review_status||'not_started':'not_started';E('mvNotes').value=record?record.review_notes||'':'';
 if(record&&record.source_package){E('mvPackage').value=record.source_package;E('mvPrompt').value=record.notebook_prompt||'';E('mvPackageArea').style.display='block'}
 E('mvStatusText').textContent=record?'Kayıt yüklendi. Son güncelleme: '+new Date(record.updated_at).toLocaleString('tr-TR'):'Henüz video kaydı yok.';
 E('mvDetail').scrollIntoView({behavior:'smooth',block:'start'});
}
async function buildModuleMaterial(m,c){
 var d=db();
 var lr=await d.from('lessons').select('lesson_no,title,duration,content').eq('module_id',m.id).order('lesson_no');
 if(lr.error)throw new Error('Dersler alınamadı: '+lr.error.message);
 var rr=await d.from('resources').select('title,publisher,published_on,url,resource_type,verification_status,notes').eq('module_id',m.id).order('created_at');
 if(rr.error)throw new Error('Kaynaklar alınamadı: '+rr.error.message);
 var lessons=lr.data||[],resources=rr.data||[];
 var parts=['EĞİTİM: '+c.title,'HEDEF KİTLE: '+(c.audience||'Belirtilmedi'),'SEVİYE: '+(c.level||'Belirtilmedi'),'TOPLAM SÜRE: '+(c.total_duration||'Belirtilmedi'),'MODÜL: '+m.module_no+'. '+m.title,'MODÜL SÜRESİ: '+(m.duration||'Belirtilmedi'),'ÖĞRENME KAZANIMLARI: '+(m.learning_goals||'Belirtilmedi'),'','DERS İÇERİKLERİ'];
 lessons.forEach(function(l){parts.push('\n## Ders '+l.lesson_no+': '+l.title+' ('+(l.duration||'süre belirtilmedi')+')','\n'+(l.content||'Bu ders için metin girilmemiş.'))});
 parts.push('\nKAYNAKLAR');
 resources.forEach(function(x,i){parts.push((i+1)+'. '+x.title+' | '+(x.publisher||'Yayıncı belirtilmemiş')+' | '+(x.published_on||'Tarih belirtilmemiş')+' | '+(x.verification_status||'Doğrulama durumu belirtilmemiş')+'\nURL: '+(x.url||'Yok')+'\nNot: '+(x.notes||''))});
 parts.push('\nKAYNAK KULLANIM NOTU','Bu dosya mevcut çalışma alanı kayıtlarından derlenmiştir. Kaynakların doğrulanma durumunu koru; doğrulanmamış kaynakları doğrulanmış gibi sunma. Kaynakta olmayan olguları ekleme. Teknik ve uygulamalı bilgiler yetkili uzman tarafından kontrol edilmelidir.');
 return {text:parts.join('\n'),lessons:lessons,prompt:'Türkçe, '+(m.duration||'uygun uzunlukta')+' bir eğitim videosu için NotebookLM Video Overview oluştur. Video yalnızca “'+c.title+' / '+m.title+'” modülünü kapsasın. Öğrenme kazanımlarını karşılayan tutarlı bir anlatı kur; dersleri mantıklı sırayla birleştir. Kaynakların başlık ve kurumlarını görünür biçimde belirt; doğrulanmamış kaynakları açıkça işaretle. Kaynak paketinde bulunmayan bilgi, mevzuat, sayı veya prosedür uydurma. Görsel anlatım ile seslendirme tutarlı olsun. Son bölümde kazanımları özetle ve 3 kısa tekrar sorusu sor. Teknik/askerî/kurtarma konularında operasyonel uygulama talimatı verme; uzman gözetimi ve kurum prosedürü gerektiren noktaları belirt. Anlaşılır, öğretici ve hedef kitleye uygun Türkçe kullan.'};
}
async function buildCourseMaterial(){
 var c=courses.find(function(x){return x.id===selectedCourse});if(!c)throw new Error('Önce eğitim seçin.');
 var all=['EĞİTİM DOSYASI',c.title,'HEDEF KİTLE: '+(c.audience||'Belirtilmedi'),'SEVİYE: '+(c.level||'Belirtilmedi'),'TOPLAM SÜRE: '+(c.total_duration||'Belirtilmedi'),'AMAÇ: '+(c.purpose||'Belirtilmedi'),'AÇIKLAMA: '+(c.description||''),''];
 for(var i=0;i<modules.length;i++){var item=await buildModuleMaterial(modules[i],c);all.push('\n\n'+ '='.repeat(65)+'\n',item.text)}
 return {title:c.title,text:all.join('\n')};
}
function htmlDoc(title,text){
 return '<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>'+esc(title)+'</title><style>body{font-family:Arial,sans-serif;color:#172536;line-height:1.55;margin:2.2cm}h1{color:#163d5a;border-bottom:2px solid #b9cad7;padding-bottom:12px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:11pt/1.55 Arial,sans-serif} .foot{margin-top:28px;color:#657585;font-size:9pt}</style></head><body><h1>'+esc(title)+'</h1><pre>'+esc(text)+'</pre><p class="foot">Eğitim içerik üretim çalışma alanında hazırlanmıştır. MSB Akademi’ye yüklemeden önce yetkili kontrolü yapınız.</p></body></html>';
}
function downloadBlob(name,blob){var a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;a.click();setTimeout(function(){URL.revokeObjectURL(u)},1000)}
function exportWordData(title,text,name){var html=htmlDoc(title,text);downloadBlob(name,new Blob(['\ufeff',html],{type:'application/msword;charset=utf-8'}))}
function exportPdfData(title,text){var w=window.open('','_blank');if(!w){alert('PDF hazırlamak için açılır pencereye izin verin.');return}w.document.open();w.document.write(htmlDoc(title,text)+'<script>window.onload=function(){window.print()}<\/script>');w.document.close()}
async function exportModule(kind){
 if(!selectedModule)return;
 try{var c=courses.find(function(x){return x.id===selectedCourse}),m=await buildModuleMaterial(selectedModule,c),name=safeName(c.title)+'-'+safeName(selectedModule.title);
 if(kind==='word')exportWordData(c.title+' - '+selectedModule.title,m.text,name+'.doc');
 else if(kind==='pdf')exportPdfData(c.title+' - '+selectedModule.title,m.text);
 else downloadBlob(name+'.txt',new Blob(['\ufeff',m.text],{type:'text/plain;charset=utf-8'}));
 }catch(e){E('mvStatusText').textContent=e.message}
}
async function exportCourse(kind){
 if(!selectedCourse){alert('Önce eğitim seçin.');return}
 try{var c=await buildCourseMaterial(),name=safeName(c.title);
 if(kind==='word')exportWordData(c.title+' - Eğitim Dosyası',c.text,name+'-tum-egitim.doc');
 else exportPdfData(c.title+' - Eğitim Dosyası',c.text);
 }catch(e){E('mvModuleList').textContent=e.message}
}
async function generatePackage(){
 if(!selectedModule)return;
 E('mvStatusText').textContent='Dersler ve kaynaklar bir araya getiriliyor...';E('mvGenerate').disabled=true;
 try{var c=courses.find(function(x){return x.id===selectedCourse}),p=await buildModuleMaterial(selectedModule,c);E('mvPackage').value=p.text;E('mvPrompt').value=p.prompt;E('mvPackageArea').style.display='block';E('mvStatus').value='package_ready';E('mvStatusText').textContent='Kaynak paketi hazır. İndirin ve NotebookLM’ye manuel yükleyin.';await saveRecord(true)}
 catch(e){E('mvStatusText').textContent=e.message}
 finally{E('mvGenerate').disabled=false}
}
function copyPrompt(){var t=E('mvPrompt').value;if(!t)return;if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(function(){E('mvStatusText').textContent='NotebookLM talimatı kopyalandı.'}).catch(function(){E('mvPrompt').select()});else{E('mvPrompt').select();document.execCommand('copy')}}
function downloadPackage(){var t=E('mvPackage').value;if(!t)return;var all=t+'\n\nNOTEBOOKLM VİDEO ÜRETİM TALİMATI\n'+E('mvPrompt').value;downloadBlob(safeName(selectedModule.title)+'-notebooklm-kaynak-paketi.txt',new Blob(['\ufeff',all],{type:'text/plain;charset=utf-8'}))}
async function saveRecord(fromGenerate){
 var d=db(),user=window.platformUser,m=selectedModule;if(!d||!user||!m)return;
 var payload={course_id:selectedCourse,module_id:m.id,created_by:user.id,notebook_url:E('mvNotebookUrl').value.trim(),video_url:E('mvVideoUrl').value.trim(),review_status:E('mvStatus').value,review_notes:E('mvNotes').value.trim(),updated_at:new Date().toISOString()};
 if(E('mvPackage').value){payload.source_package=E('mvPackage').value;payload.notebook_prompt=E('mvPrompt').value;payload.package_generated_at=new Date().toISOString()}
 var r=await d.from('module_videos').upsert(payload,{onConflict:'module_id'}).select('*').single();
 if(r.error){E('mvStatusText').textContent='Kaydedilemedi: '+r.error.message;return}
 record=r.data;E('mvStatusText').textContent=fromGenerate?'Kaynak paketi kaydedildi. NotebookLM işlemi manuel devam eder.':'Video ve kontrol kaydı kaydedildi.';
 loadModules();
}
function init(){add()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
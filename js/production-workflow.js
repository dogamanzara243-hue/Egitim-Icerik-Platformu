(function(){
'use strict';
var activeCourse=null, activeModule=null, parsed=null, savedModules=[];
function el(id){return document.getElementById(id)}
function db(){return window.platformDB}
function user(){return window.platformUser}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function slug(v){return String(v||'egitim').toLocaleLowerCase('tr-TR').replace(/[^a-z0-9ğüşöçıİĞÜŞÖÇ]+/gi,'-').replace(/^-|-$/g,'')}
function say(id,msg){if(el(id))el(id).textContent=msg}
function download(name,text,type){var a=document.createElement('a'),u=URL.createObjectURL(new Blob(['\ufeff',text],{type:type||'text/plain;charset=utf-8'}));a.href=u;a.download=name;a.click();setTimeout(function(){URL.revokeObjectURL(u)},1500)}
function copy(text,msgId){if(!text)return;var done=function(){say(msgId||'pwNotice','Panoya kopyalandı.')};if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(done).catch(function(){fallback(text,msgId)});else fallback(text,msgId)}
function fallback(text,msgId){var x=document.createElement('textarea');x.value=text;document.body.appendChild(x);x.select();try{document.execCommand('copy');say(msgId||'pwNotice','Panoya kopyalandı.')}catch(e){say(msgId||'pwNotice','Metni seçip elle kopyalayın.')}x.remove()}
function add(){
 var nav=document.querySelector('nav'),main=document.querySelector('main');if(!nav||!main||el('productionWorkflow'))return;
 nav.innerHTML='<div class="sidebar-top"><span class="sidebar-brand">İÇERİK ÜRETİM AKIŞI</span></div>'+
 '<button class="active" data-pw="1">① <span>Eğitim başlığı ve prompt</span></button>'+
 '<button data-pw="2">② <span>JSON dosyasını yükle</span></button>'+
 '<button data-pw="3">③ <span>Modüller ve dersler</span></button>'+
 '<button data-pw="4">④ <span>NotebookLM ve videolar</span></button>'+
 '<button data-pw="5">⑤ <span>MSB Akademi aktarımı</span></button>';
 main.innerHTML='<section class="panel active" id="productionWorkflow">'+
 '<div class="card"><span class="tag">Adım 1 / 5</span><h2 style="margin-top:9px">Eğitim başlığını gir, yapay zekâ promptunu oluştur</h2><p class="hint">Eğitim adını yaz. Platform; araştırma, müfredat, kaynakça, ders metinleri, ölçme soruları ve aktarılabilir JSON üretmesi için hazır talimat oluşturur. Promptu ChatGPT veya Gemini’ye kendin gönderirsin.</p>'+
 '<label>Eğitim başlığı *</label><input id="pwTitle" placeholder="Örn. Ağır Seviye Arama Kurtarma Eğitimi">'+
 '<div class="grid"><div><label>Hedef kitle (isteğe bağlı)</label><input id="pwAudience" placeholder="Yapay zekâ analiz etsin"></div><div><label>Özel kapsam / süre / seviye notu</label><input id="pwNotes" placeholder="İsteğe bağlı"></div></div>'+
 '<button class="btn primary full" id="pwMakePrompt">Eğitim araştırma ve JSON promptunu oluştur</button><label>Yapay zekâya gönderilecek prompt</label><textarea id="pwPrompt" class="output" placeholder="Prompt burada oluşacak..." readonly></textarea><div class="rowbtn"><button class="btn soft" id="pwCopyPrompt">Promptu kopyala</button><button class="btn soft" id="pwDownloadPrompt">TXT indir</button></div><p class="hint" id="pwPromptStatus"></p></div>'+
 '<div class="card"><span class="tag">Adım 2 / 5</span><h2>Yapay zekânın verdiği JSON dosyasını yükle</h2><p class="hint">ChatGPT/Gemini yanıtını yalnızca geçerli .json dosyası olarak kaydet ve buraya yükle. Dosyanın içinde course ve modules alanları bulunmalı.</p><label>JSON dosyası</label><input id="pwJsonFile" type="file" accept=".json,application/json"><p id="pwFileName" class="hint">Henüz dosya seçilmedi.</p><div class="rowbtn"><button class="btn primary" id="pwCheckJson">JSON dosyasını kontrol et</button><button class="btn soft" id="pwResetJson">Temizle</button></div><div id="pwJsonPreview"></div><button class="btn primary full" id="pwSaveJson" disabled>Eğitimi, modülleri ve dersleri kaydet</button><p id="pwJsonStatus" class="hint" aria-live="polite"></p></div>'+
 '<div class="card"><span class="tag">Adım 3 / 5</span><h2>Modüller ve dersler</h2><p class="hint">JSON dosyası kaydedildikten sonra her modül ve ders burada ayrı ayrı listelenir. Bir modül seçerek NotebookLM kaynak dosyasını hazırlayabilirsin.</p><label>Kayıtlı eğitimlerden devam et</label><div class="rowbtn"><select id="pwExistingCourse"><option value="">Eğitim seçin</option></select><button class="btn soft" id="pwFetchCourses">Eğitimleri getir</button><button class="btn primary" id="pwLoadExisting">Seçili eğitimi yükle</button></div><div id="pwExistingStatus" class="hint"></div><div id="pwModuleList" class="item">Önce JSON dosyasını kaydet veya kayıtlı bir eğitim seç.</div></div>'+
 '<div class="card"><span class="tag">Adım 4 / 5</span><h2>NotebookLM kaynak metni, PDF ve video</h2><p class="hint">Seçilen modülün ders metinleri ve kaynakları tek pakette birleştirilir. TXT indirilebilir; PDF tarayıcı yazdırma penceresinden kaydedilir. NotebookLM’de manuel kullanılır.</p><div id="pwModuleDetail"><p class="hint">Önce 3. adımda bir modül seç.</p></div></div>'+
 '<div class="card"><span class="tag">Adım 5 / 5</span><h2>MSB Akademi’ye manuel aktarım hazırlığı</h2><p class="hint">Bu bölüm eğitim ekle / ders ekle ekranlarına kopyalanacak alanları düzenler ve toplu aktarım kontrol listesi oluşturur. MSB Akademi’ye otomatik giriş veya otomatik yükleme yapmaz.</p><div id="pwPortalPanel"><p class="hint">Önce JSON dosyasını kaydet.</p></div></div>'+
 '<div class="notice">Güvenlik: Gizli, kişisel, sınıflandırılmış veya operasyonel hassas bilgileri harici yapay zekâ/NotebookLM hizmetlerine yükleme. Teknik ve uygulamalı eğitimler yetkili uzman tarafından doğrulanmalıdır.</div></section>';
 nav.querySelectorAll('[data-pw]').forEach(function(b){b.onclick=function(){showStep(b.dataset.pw,b)}});
 el('pwMakePrompt').onclick=makePrompt;el('pwCopyPrompt').onclick=function(){copy(el('pwPrompt').value,'pwPromptStatus')};el('pwDownloadPrompt').onclick=function(){if(el('pwPrompt').value)download(slug(el('pwTitle').value)+'-egitim-uretım-promptu.txt',el('pwPrompt').value)};
 el('pwJsonFile').onchange=function(){var f=this.files&&this.files[0];say('pwFileName',f?f.name+' · '+Math.ceil(f.size/1024)+' KB':'Henüz dosya seçilmedi.');parsed=null;el('pwSaveJson').disabled=true;el('pwJsonPreview').innerHTML=''};
 el('pwCheckJson').onclick=checkJson;el('pwResetJson').onclick=resetJson;el('pwSaveJson').onclick=saveJson;el('pwFetchCourses').onclick=loadExistingCourses;el('pwLoadExisting').onclick=function(){loadExistingCourse(el('pwExistingCourse').value)};
}
function showStep(n,b){document.querySelectorAll('[data-pw]').forEach(function(x){x.classList.toggle('active',x===b)});var target={1:'pwTitle',2:'pwJsonFile',3:'pwModuleList',4:'pwModuleDetail',5:'pwPortalPanel'}[n];if(target&&el(target))el(target).scrollIntoView({behavior:'smooth',block:'start'})}
function makePrompt(){
 var title=el('pwTitle').value.trim();if(!title){say('pwPromptStatus','Eğitim başlığı zorunludur.');return}
 var audience=el('pwAudience').value.trim()||'Hedef kitleyi konuya göre analiz et ve gerekçelendir.';
 var notes=el('pwNotes').value.trim()||'Ek kapsam notu yok; süre ve seviyeyi sen öner.';
 var schema={schema_version:1,course:{title:title,description:'Eğitimin tanımı',audience:'Hedef kitle',level:'Temel/Orta/İleri/Uzman',purpose:'Eğitim amacı',total_duration:'Toplam süre',scope_notes:'Kapsam notları'},modules:[{module_no:1,title:'Modül başlığı',duration:'Modül süresi',learning_goals:['Ölçülebilir öğrenme kazanımı'],lessons:[{lesson_no:1,title:'Ders başlığı',duration:'Ders süresi',content:'Ayrıntılı ders metni',video_url:''}],resources:[{title:'Kaynak adı',publisher:'Yayıncı',published_on:'YYYY-MM-DD veya boş',resource_type:'official|standard|academic|guide|other',url:'https://...',verification_status:'verified|unverified|outdated',notes:'Kaynak kontrol notu'}],questions:[{question_text:'Soru',options:[{key:'A',text:'A'},{key:'B',text:'B'},{key:'C',text:'C'},{key:'D',text:'D'}],correct_answer:'A',explanation:'Açıklama',difficulty:'easy|medium|hard'}]}]};
 var p='EĞİTİM ARAŞTIRMA, MÜFREDAT VE İÇERİK ÜRETİM GÖREVİ\n\nEĞİTİM BAŞLIĞI: '+title+'\nHEDEF KİTLE: '+audience+'\nÖZEL KAPSAM: '+notes+'\n\nROLÜN: Eğitim tasarımcısı, alan araştırmacısı, kaynak doğrulama uzmanı ve öğretim materyali yazarı olarak çalış. Önce güncel web araştırması yap; sonra eğitim planını oluştur.\n\n1) EĞİTİM ANALİZİ: Amaç, hedef kitle, ön koşullar, seviye, toplam süre ve ölçülebilir kazanımları belirle. Seviye ve süre kararını gerekçelendir.\n2) MÜFREDAT: Konuyu mantıklı öğrenme sırasına göre modüllere ayır. Her modülde numara, başlık, süre, kazanımlar, dersler ve ders süreleri olsun.\n3) DERS METİNLERİ: Her ders için kapsamlı ve öğretici metin; kavramlar, açıklamalar, örnekler, özet ve eğitmen notları üret.\n4) KAYNAKÇA: Öncelik resmî kurumlar, birincil kaynaklar, mevzuat, standart kuruluşları, üniversiteler ve uluslararası kuruluşlar. Her kaynak için başlık, yayıncı, tarih, doğrudan URL, hangi modülü desteklediği ve doğrulama durumunu ver. Erişmediğin kaynağı doğrulanmış gösterme; uydurma URL üretme.\n5) ÖLÇME: Her modüle çoktan seçmeli sorular, seçenekler, doğru cevap ve açıklama ekle.\n6) KALİTE: Bilgi boşluklarını, çelişkileri, güncellik risklerini ve uzman onayı gerektiren konuları ayrıca işaretle.\n7) ÇIKTI: Yalnızca aşağıdaki şemaya uygun tek ve geçerli JSON nesnesi döndür. Markdown kod çiti veya JSON dışı açıklama ekleme. course ve modules zorunludur. Her modülde lessons, resources ve questions dizileri bulunmalıdır.\n8) Güvenlik: Gizli/kişisel/operasyonel hassas bilgi üretme veya isteme. Yüksek riskli teknik, askerî, kurtarma veya tıbbi konularda yetkisiz uygulama talimatı verme; yalnızca güvenli eğitim çerçevesi ve uzman doğrulaması gerektiren başlıkları belirt.\n9) Kaynakta bulunmayan olguları uydurma. Bilinmeyen alanlarda açıkça belirsiz yaz veya boş değer kullan.\n\nJSON ŞEMASI ÖRNEĞİ (alan adlarını ve veri türlerini aynen koru):\n'+JSON.stringify(schema,null,2)+'\n\nÖnce araştırma ve müfredatı tasarla, ardından bütün modüllerin derslerini, kaynaklarını ve sorularını JSON içinde üret. Yanıt sınırına takılmamak için gereksiz tekrar yapma; fakat ders metinlerini yüzeysel bırakma.';
 el('pwPrompt').value=p;say('pwPromptStatus','Prompt hazır. Kopyalayıp ChatGPT veya Gemini’ye gönder.');el('pwPrompt').scrollIntoView({behavior:'smooth',block:'center'});
}
function checkJson(){
 var f=el('pwJsonFile').files&&el('pwJsonFile').files[0];if(!f){say('pwJsonStatus','Önce JSON dosyası seç.');return}
 var reader=new FileReader();reader.onload=function(){try{var d=JSON.parse(reader.result);if(!d.course||!String(d.course.title||'').trim()||!Array.isArray(d.modules)||!d.modules.length)throw new Error('course.title ve en az bir modül içeren modules dizisi gerekli.');d.modules.forEach(function(m,i){if(!m.title)throw new Error((i+1)+'. modülün başlığı eksik.');if(m.lessons!=null&&!Array.isArray(m.lessons))throw new Error((i+1)+'. modül lessons alanı dizi olmalı.');if(m.resources!=null&&!Array.isArray(m.resources))throw new Error((i+1)+'. modül resources alanı dizi olmalı.');if(m.questions!=null&&!Array.isArray(m.questions))throw new Error((i+1)+'. modül questions alanı dizi olmalı.');});parsed=d;var lessonCount=d.modules.reduce(function(n,m){return n+(m.lessons||[]).length},0),resourceCount=d.modules.reduce(function(n,m){return n+(m.resources||[]).length},0);el('pwJsonPreview').innerHTML='<div class="success"><b>'+esc(d.course.title)+'</b><br>'+d.modules.length+' modül · '+lessonCount+' ders · '+resourceCount+' kaynak<br>Dosya yapısı geçerli. İçeriğin bilimsel/teknik doğruluğu ayrıca uzman kontrolü gerektirir.</div>';el('pwSaveJson').disabled=false;say('pwJsonStatus','JSON kontrolü başarılı. Kaydetmeye hazır.')}catch(e){parsed=null;el('pwSaveJson').disabled=true;el('pwJsonPreview').innerHTML='<div class="notice">'+esc(e.message||'JSON okunamadı.')+'</div>';say('pwJsonStatus','JSON dosyası kontrol edilemedi.')}};reader.readAsText(f,'utf-8');
}
function resetJson(){el('pwJsonFile').value='';el('pwJsonPreview').innerHTML='';el('pwSaveJson').disabled=true;parsed=null;say('pwFileName','Henüz dosya seçilmedi.');say('pwJsonStatus','')}
async function saveJson(){
 var d=db(),u=user();if(!parsed||!d||!u){say('pwJsonStatus','JSON kontrolü yapılmalı ve onaylı hesabınla giriş yapmalısın.');return}
 el('pwSaveJson').disabled=true;say('pwJsonStatus','Eğitim ve alt kayıtlar kaydediliyor...');
 try{
  var c=parsed.course;var cr=await d.from('courses').insert({title:String(c.title),description:String(c.description||''),audience:String(c.audience||''),level:String(c.level||''),purpose:String(c.purpose||''),total_duration:String(c.total_duration||''),scope_notes:String(c.scope_notes||''),created_by:u.id,status:'draft'}).select('*').single();if(cr.error)throw new Error('Eğitim kaydedilemedi: '+cr.error.message);activeCourse=cr.data;
  savedModules=[];
  for(var i=0;i<parsed.modules.length;i++){var m=parsed.modules[i],no=Number(m.module_no||i+1);var mr=await d.from('modules').insert({course_id:activeCourse.id,module_no:no,title:String(m.title),duration:String(m.duration||''),learning_goals:Array.isArray(m.learning_goals)?m.learning_goals.join('\n'):String(m.learning_goals||''),sort_order:no,status:'draft'}).select('*').single();if(mr.error)throw new Error('Modül '+no+' kaydedilemedi: '+mr.error.message);var mod=mr.data;mod.lessons=[];mod.resources=[];mod.questions=[];
   for(var j=0;j<(m.lessons||[]).length;j++){var l=m.lessons[j];var lr=await d.from('lessons').insert({module_id:mod.id,lesson_no:Number(l.lesson_no||j+1),title:String(l.title||('Ders '+(j+1))),duration:String(l.duration||''),content:String(l.content||''),video_url:String(l.video_url||''),sort_order:Number(l.lesson_no||j+1),status:'draft'}).select('*').single();if(lr.error)throw new Error('Ders kaydedilemedi ('+m.title+'): '+lr.error.message);mod.lessons.push(lr.data)}
   for(var k=0;k<(m.resources||[]).length;k++){var r=m.resources[k];var rr=await d.from('resources').insert({course_id:activeCourse.id,module_id:mod.id,title:String(r.title||'Başlıksız kaynak'),publisher:String(r.publisher||''),published_on:/^\d{4}-\d{2}-\d{2}$/.test(String(r.published_on||''))?r.published_on:null,url:String(r.url||''),resource_type:String(r.resource_type||'other'),verification_status:String(r.verification_status||'unverified'),notes:String(r.notes||''),created_by:u.id}).select('*').single();if(rr.error)throw new Error('Kaynak kaydedilemedi: '+rr.error.message);mod.resources.push(rr.data)}
   for(var q=0;q<(m.questions||[]).length;q++){var z=m.questions[q];var qr=await d.from('questions').insert({course_id:activeCourse.id,module_id:mod.id,question_text:String(z.question_text||''),options:Array.isArray(z.options)?z.options:[],correct_answer:z.correct_answer==null?null:String(z.correct_answer),explanation:String(z.explanation||''),difficulty:String(z.difficulty||'medium'),status:'draft',created_by:u.id}).select('*').single();if(qr.error)throw new Error('Soru kaydedilemedi: '+qr.error.message);mod.questions.push(qr.data)}
   savedModules.push(mod);
  }
  say('pwJsonStatus','Eğitim, '+savedModules.length+' modül ve alt içerikler kaydedildi. 3. adıma geçebilirsin.');renderModules();renderPortal();showStep('3',document.querySelector('[data-pw="3"]'));
 }catch(e){say('pwJsonStatus',e.message);el('pwSaveJson').disabled=false}
}
function renderModules(){
 var box=el('pwModuleList');if(!box)return;if(!savedModules.length){box.innerHTML='<p class="hint">Henüz kaydedilmiş modül yok.</p>';return}
 box.innerHTML='<div class="success">Eğitim: <b>'+esc(activeCourse&&activeCourse.title)+'</b> · '+savedModules.length+' modül</div>'+savedModules.map(function(m,i){return '<div class="item"><b>'+m.module_no+'. '+esc(m.title)+'</b><div class="hint">'+esc(m.duration||'Süre belirtilmedi')+' · '+m.lessons.length+' ders · '+m.resources.length+' kaynak · '+m.questions.length+' soru</div><button class="btn soft" data-pw-module="'+i+'">Bu modülün NotebookLM dosyasını hazırla</button></div>'}).join('');
 box.querySelectorAll('[data-pw-module]').forEach(function(b){b.onclick=function(){selectModule(Number(b.dataset.pwModule));showStep('4',document.querySelector('[data-pw="4"]'))}});
}
function selectModule(i){
 activeModule=savedModules[i];if(!activeModule)return;
 var lessonText=activeModule.lessons.map(function(l){return '\nDERS '+l.lesson_no+': '+l.title+' ('+(l.duration||'süre belirtilmedi')+')\n'+(l.content||'Ders metni henüz girilmemiş.')}).join('\n');
 var sourceText=activeModule.resources.map(function(r,i){return (i+1)+'. '+r.title+' | '+(r.publisher||'Yayıncı belirtilmemiş')+' | '+(r.published_on||'Tarih belirtilmemiş')+' | '+(r.verification_status||'unverified')+'\nURL: '+(r.url||'Yok')+'\nNot: '+(r.notes||'')}).join('\n\n');
 var pkg='EĞİTİM: '+(activeCourse&&activeCourse.title)+'\nMODÜL: '+activeModule.module_no+'. '+activeModule.title+'\nSÜRE: '+(activeModule.duration||'Belirtilmedi')+'\nÖĞRENME KAZANIMLARI:\n'+(activeModule.learning_goals||'Belirtilmedi')+'\n\nDERS METİNLERİ\n'+lessonText+'\n\nKAYNAKLAR\n'+(sourceText||'Kaynak kaydı bulunmuyor.')+'\n\nKAYNAK NOTU: Bu paket kayıtlı eğitim içeriğinden derlenmiştir. Kaynak doğrulama durumlarını koru; doğrulanmamış kaynakları doğrulanmış gibi sunma.';
 var prompt='NotebookLM Video Overview oluştur. Yalnızca '+(activeCourse&&activeCourse.title)+' eğitiminin '+activeModule.title+' modülünü kapsa. Verilen kaynak paketine bağlı kal; kaynakta olmayan bilgi, mevzuat, sayı veya prosedür uydurma. Dersleri öğrenme kazanımlarına göre sırala. Kaynakların kurum ve başlıklarını belirt; doğrulanmamış kaynakları açıkça işaretle. Türkçe, anlaşılır ve hedef kitleye uygun anlatım kullan. Sonunda kısa özet ve 3 tekrar sorusu ver. Teknik/uygulamalı konularda operasyonel talimat üretme; uzman gözetimi gerektiren noktaları işaretle.';
 el('pwModuleDetail').innerHTML='<div class="success"><b>'+activeModule.module_no+'. '+esc(activeModule.title)+'</b> · '+activeModule.lessons.length+' ders · '+activeModule.resources.length+' kaynak</div><label>NotebookLM kaynak metni</label><textarea id="pwPackage" class="output">'+esc(pkg)+'</textarea><div class="rowbtn"><button class="btn primary" id="pwPackageTxt">Kaynak metnini TXT indir</button><button class="btn soft" id="pwPackagePdf">Kaynak metnini PDF kaydet</button></div><label>NotebookLM video talimatı</label><textarea id="pwVideoPrompt" class="output">'+esc(prompt)+'</textarea><div class="rowbtn"><button class="btn soft" id="pwCopyVideoPrompt">Talimatı kopyala</button><button class="btn soft" id="pwOpenNotebook">NotebookLM’yi aç</button></div><h3>Modül videosu</h3><label>Üretilen video bağlantısı (isteğe bağlı)</label><input id="pwVideoUrl" placeholder="Kurum içi video bağlantısı"><button class="btn primary full" id="pwSaveVideo">Video bağlantısını modülün ilk dersine kaydet</button><p id="pwVideoStatus" class="hint"></p>';
 el('pwPackageTxt').onclick=function(){download(slug(activeCourse.title)+'-'+slug(activeModule.title)+'-notebooklm.txt',el('pwPackage').value)};
 el('pwPackagePdf').onclick=function(){printPdf(activeCourse.title+' - '+activeModule.title,el('pwPackage').value)};
 el('pwCopyVideoPrompt').onclick=function(){copy(el('pwVideoPrompt').value,'pwVideoStatus')};
 el('pwOpenNotebook').onclick=function(){window.open('https://notebooklm.google.com/','_blank','noopener')};
 el('pwVideoUrl').value=activeModule.lessons[0]&&activeModule.lessons[0].video_url||'';el('pwVideoLesson').onchange=function(){var l=activeModule.lessons[Number(this.value)];el('pwVideoUrl').value=l&&l.video_url||''};
 el('pwSaveVideo').onclick=saveVideo;
}
function printPdf(title,text){var w=window.open('','_blank');if(!w){alert('PDF oluşturmak için açılır pencereye izin ver.');return}var safeTitle=esc(title),safeText=esc(text);w.document.write('<!doctype html><html lang="tr"><meta charset="utf-8"><title>'+safeTitle+'</title><style>body{font:12pt/1.6 Arial;margin:22mm;color:#172536}h1{font-size:20pt}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:11pt/1.6 Arial}</style><h1>'+safeTitle+'</h1><pre>'+safeText+'</pre><script>window.onload=function(){window.print()}<\/script></html>');w.document.close()}
async function saveVideo(){
 var d=db(),url=el('pwVideoUrl').value.trim();if(!d||!activeModule||!activeModule.lessons.length){say('pwVideoStatus','Modülde en az bir ders olmalı.');return}
 var index=Number(el('pwVideoLesson').value||0),lesson=activeModule.lessons[index];if(!lesson){say('pwVideoStatus','Önce ders seç.');return}var r=await d.from('lessons').update({video_url:url}).eq('id',lesson.id);if(r.error){say('pwVideoStatus','Video bağlantısı kaydedilemedi: '+r.error.message);return}lesson.video_url=url;say('pwVideoStatus','Video bağlantısı '+lesson.title+' dersine kaydedildi.')}
function renderPortal(){
 var box=el('pwPortalPanel');if(!box)return;if(!savedModules.length){box.innerHTML='<p class="hint">JSON kaydından sonra burada MSB Akademi alan eşleştirmesi oluşur.</p>';return}
 box.innerHTML='<div class="success">MSB Akademi’ye manuel aktarım için '+savedModules.length+' modül hazır.</div><label>Eğitim ekle · Eğitim başlığı</label><input id="pwPortalTitle" readonly value="'+esc(activeCourse.title)+'"><label>Eğitim açıklaması</label><textarea id="pwPortalDescription" readonly>'+esc(activeCourse.description||'')+'</textarea><label>Hedef kitle</label><input readonly value="'+esc(activeCourse.audience||'')+'"><label>Seviye / toplam süre</label><input readonly value="'+esc((activeCourse.level||'')+' / '+(activeCourse.total_duration||''))+'"><h3>Ders ekle alanları</h3><label>Modül seç</label><select id="pwPortalModule">'+savedModules.map(function(m,i){return '<option value="'+i+'">'+m.module_no+'. '+esc(m.title)+'</option>'}).join('')+'</select><div id="pwPortalLessonFields"></div><div class="rowbtn"><button class="btn soft" id="pwPortalExport">Eğitim aktarım JSON indir</button><button class="btn soft" id="pwPortalChecklist">Aktarım kontrol listesi TXT indir</button></div><p class="notice">MSB Akademi ekranının gerçek alan adları/sırası kuruma göre değişebilir. Bu ekran kopyalama ve hazırlık sağlar; otomatik oturum açmaz veya kayıt yapmaz.</p>';
 el('pwPortalModule').onchange=renderPortalLesson;el('pwPortalExport').onclick=function(){download(slug(activeCourse.title)+'-msb-akademi-hazirlik.json',JSON.stringify({course:activeCourse,modules:savedModules},null,2),'application/json')};
 el('pwPortalChecklist').onclick=function(){var lines=['MSB AKADEMİ MANUEL AKTARIM KONTROL LİSTESİ','Eğitim: '+activeCourse.title,'','EĞİTİM EKLE','Başlık: '+activeCourse.title,'Açıklama: '+(activeCourse.description||''),'Hedef kitle: '+(activeCourse.audience||''),'Seviye: '+(activeCourse.level||''),'Süre: '+(activeCourse.total_duration||'')];savedModules.forEach(function(m){lines.push('','MODÜL '+m.module_no+': '+m.title);m.lessons.forEach(function(l){lines.push('  DERS '+l.lesson_no+': '+l.title,'  Video: '+(l.video_url||''),'  Metin: '+(l.content||''))})});download(slug(activeCourse.title)+'-msb-aktarim-kontrol-listesi.txt',lines.join('\n'))};
 renderPortalLesson();
}
function renderPortalLesson(){
 var i=Number(el('pwPortalModule').value||0),m=savedModules[i],box=el('pwPortalLessonFields');if(!m)return;
 box.innerHTML='<label>Ders seç</label><select id="pwPortalLesson">'+m.lessons.map(function(l,i){return '<option value="'+i+'">'+l.lesson_no+'. '+esc(l.title)+'</option>'}).join('')+'</select><div id="pwPortalLessonDetail"></div>';
 el('pwPortalLesson').onchange=renderPortalLessonDetail;renderPortalLessonDetail();
}
function renderPortalLessonDetail(){
 var mi=Number(el('pwPortalModule').value||0),li=Number(el('pwPortalLesson').value||0),l=savedModules[mi].lessons[li],box=el('pwPortalLessonDetail');if(!l)return;
 box.innerHTML='<label>Ders başlığı</label><input id="pwFieldLessonTitle" readonly value="'+esc(l.title)+'"><label>Ders açıklama / metin alanı</label><textarea id="pwFieldLessonText" class="output" readonly>'+esc(l.content||'')+'</textarea><label>Video bağlantısı</label><input id="pwFieldLessonVideo" readonly value="'+esc(l.video_url||'')+'"><div class="rowbtn"><button class="btn soft" id="pwCopyLessonTitle">Başlığı kopyala</button><button class="btn soft" id="pwCopyLessonText">Ders metnini kopyala</button><button class="btn soft" id="pwCopyLessonVideo">Video bağlantısını kopyala</button></div>';
 el('pwCopyLessonTitle').onclick=function(){copy(l.title,'pwPortalPanel')};el('pwCopyLessonText').onclick=function(){copy(l.content,'pwPortalPanel')};el('pwCopyLessonVideo').onclick=function(){copy(l.video_url,'pwPortalPanel')};
}


async function loadExistingCourses(){
 var d=db(),u=user();if(!d||!u){say('pwExistingStatus','Önce onaylı hesabınla giriş yap.');return}
 say('pwExistingStatus','Eğitimler yükleniyor...');
 var r=await d.from('courses').select('*').order('created_at',{ascending:false});
 if(r.error){say('pwExistingStatus','Eğitimler alınamadı: '+r.error.message);return}
 el('pwExistingCourse').innerHTML='<option value="">Eğitim seçin</option>'+(r.data||[]).map(function(c){return '<option value="'+esc(c.id)+'">'+esc(c.title)+'</option>'}).join('');
 say('pwExistingStatus',(r.data||[]).length+' eğitim bulundu. Devam edeceğin eğitimi seç.');

}
async function loadExistingCourse(id){
 if(!id){say('pwExistingStatus','Bir eğitim seç.');return}
 var d=db();say('pwExistingStatus','Eğitim ve modüller yükleniyor...');
 var cr=await d.from('courses').select('*').eq('id',id).single();if(cr.error){say('pwExistingStatus','Eğitim alınamadı: '+cr.error.message);return}
 var mr=await d.from('modules').select('*').eq('course_id',id).order('module_no');if(mr.error){say('pwExistingStatus','Modüller alınamadı: '+mr.error.message);return}
 activeCourse=cr.data;savedModules=[];
 for(var i=0;i<(mr.data||[]).length;i++){
  var m=mr.data[i];var results=await Promise.all([
   d.from('lessons').select('*').eq('module_id',m.id).order('lesson_no'),
   d.from('resources').select('*').eq('module_id',m.id).order('created_at'),
   d.from('questions').select('*').eq('module_id',m.id).order('created_at')
  ]);
  for(var j=0;j<results.length;j++){if(results[j].error){say('pwExistingStatus','Modül alt içerikleri alınamadı: '+results[j].error.message);return}}
  m.lessons=results[0].data||[];m.resources=results[1].data||[];m.questions=results[2].data||[];savedModules.push(m);
 }
 renderModules();renderPortal();say('pwExistingStatus','Eğitim yüklendi. '+savedModules.length+' modül hazır.');
}

function init(){add()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
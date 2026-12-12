(function(){
'use strict';
var activeBatch=null,validation=null;
function el(id){return document.getElementById(id)}
function safe(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function addUI(){
 var nav=document.querySelector('nav'),main=document.querySelector('main');
 if(!nav||!main||el('aiWorkflow'))return;
 var b=document.createElement('button');b.dataset.page='aiWorkflow';b.innerHTML='🤖 <span>Yapay Zekâ İçerik Aktarımı</span>';
 b.onclick=function(){window.go('aiWorkflow',b)};
 nav.appendChild(b);
 main.insertAdjacentHTML('beforeend',
 '<section class="panel" id="aiWorkflow">'+
 '<div class="card"><span class="tag">Tek cevapla tam eğitim oluşturma</span><h2 style="margin-top:10px">1 · Eğitim üretim promptu</h2>'+
 '<p class="hint">Eğitim başlığını ve varsa ek bilgileri kullanarak tüm eğitimi tek JSON çıktısında oluşturacak talimatı hazırlayın. Promptu ChatGPT veya Gemini’de çalıştırın.</p>'+
 '<div class="grid"><div><label>Yapay zekâ sağlayıcısı</label><select id="aiProvider"><option>ChatGPT</option><option>Gemini</option><option>Diğer</option></select></div><div><label>İçerik kapsamı</label><select id="aiScope"><option value="complete">Tam eğitim paketi</option></select></div></div>'+
 '<label>Ek talimat (isteğe bağlı)</label><textarea id="aiExtra" placeholder="Örn. Resmî kaynakları önceliklendir; her ders için 45 dakika ayır."></textarea>'+
 '<button class="btn primary full" id="aiBuildPrompt">Tek parça eğitim promptunu oluştur</button><label>Hazır prompt</label><textarea id="aiPrompt" class="output" readonly placeholder="Prompt burada oluşturulacak..."></textarea>'+
 '<div class="rowbtn"><button class="btn primary" id="aiCopyPrompt">Promptu kopyala</button><button class="btn soft" id="aiDownloadPrompt">TXT indir</button></div><p class="notice">Güvenlik: Gizli, kişisel veya kurumsal hassas bilgileri harici yapay zekâ sistemlerine göndermeyin. Teknik ve askerî/arama-kurtarma içerikleri yetkili uzman tarafından doğrulanmadan kullanılmamalıdır.</p></div>'+
 '<div class="card"><h2>2 · JSON dosyasını yükle</h2><p class="hint">ChatGPT veya Gemini’den aldığın eğitim sonucunu .json dosyası olarak seç. Uzun metni buraya yapıştırmana gerek yok.</p>'+
 '<label>Hazırlanan eğitim dosyası (.json)</label><input id="aiJsonFile" type="file" accept=".json,application/json" style="display:block;width:100%;margin:10px 0">'+
 '<p id="aiFileName" class="hint">Henüz dosya seçilmedi.</p><div class="rowbtn"><button class="btn primary" id="aiValidate">Dosyayı kontrol et ve önizle</button><button class="btn soft" id="aiClearFile">Dosyayı temizle</button></div><div id="aiValidation" aria-live="polite"></div></div>'+
 '<div class="card" id="aiPreviewCard" style="display:none"><h2>3 · Otomatik alan eşleştirme önizlemesi</h2><div id="aiPreview"></div><div class="rowbtn"><button class="btn primary" id="aiSaveDraft">Bütün eğitimi taslak olarak kaydet</button><button class="btn soft" id="aiReset">Temizle</button></div><p class="hint">Kayıt önce ham JSON olarak saklanır. Yönetici onayından sonra eğitim, modül, ders, kaynak ve sorular ilgili tablolara aktarılır. Kendiliğinden yayın yapılmaz.</p><p id="aiSaveStatus" class="hint"></p></div>'+
 '</section>');
 el('aiBuildPrompt').onclick=buildPrompt;el('aiCopyPrompt').onclick=function(){copy('aiPrompt')};el('aiDownloadPrompt').onclick=downloadPrompt;
 el('aiValidate').onclick=validateInput;el('aiSaveDraft').onclick=saveDraft;
 el('aiJsonFile').onchange=readJsonFile;
 el('aiClearFile').onclick=function(){el('aiJsonFile').value='';window.aiJsonFileText='';el('aiFileName').textContent='Henüz dosya seçilmedi.';activeBatch=null;validation=null;el('aiPreviewCard').style.display='none';el('aiValidation').textContent='';el('aiSaveStatus').textContent=''};
 el('aiReset').onclick=function(){activeBatch=null;validation=null;window.aiJsonFileText='';el('aiJsonFile').value='';el('aiFileName').textContent='Henüz dosya seçilmedi.';el('aiPreviewCard').style.display='none';el('aiValidation').textContent='';el('aiSaveStatus').textContent=''};
}
function buildPrompt(){
 var s=(typeof state!=='undefined'&&state.setup)||{};
 var course=s.course||el('masterCourse')&&el('masterCourse').value.trim()||'Eğitim adı belirtilmedi';
 var mods=(typeof state!=='undefined'&&state.modules)||[];
 var moduleText=mods.map(function(m){return m.no+'. '+m.title+' ('+(m.duration||'süreyi belirle')+') — '+(m.goals||'kazanımları belirle')}).join('\n')||'Önceden modül belirlenmedi. Modül sayısını, sırasını, başlıklarını ve sürelerini eğitim ihtiyacına göre sen tasarla.';
 var extra=el('aiExtra').value.trim()||'Ek talimat yok.';
 var schema={schema_version:1,course:{title:'Eğitim başlığı',description:'Eğitimin kısa tanımı',audience:'Hedef kitle',level:'Temel/Orta/İleri/Uzman',purpose:'Eğitim amacı',total_duration:'Toplam süre',scope_notes:'Kapsam ve özel notlar'},modules:[{module_no:1,title:'Modül başlığı',duration:'Modül süresi',learning_goals:['Ölçülebilir öğrenme kazanımı'],lessons:[{lesson_no:1,title:'Ders başlığı',duration:'Ders süresi',content:'Tam ve öğretici ders metni',video_url:''}],resources:[{title:'Kaynak başlığı',publisher:'Kurum/yayıncı',published_on:'YYYY-MM-DD veya boş',resource_type:'official|standard|academic|guide|other',url:'https://...',verification_status:'unverified|verified|outdated',notes:'Kaynağın hangi konuyu desteklediği ve kontrol notu'}],questions:[{question_text:'Soru metni',options:[{key:'A',text:'Seçenek A'},{key:'B',text:'Seçenek B'},{key:'C',text:'Seçenek C'},{key:'D',text:'Seçenek D'}],correct_answer:'A',explanation:'Doğru cevabın gerekçesi',difficulty:'easy|medium|hard'}]}]};
 var p='TEK PARÇA TAM EĞİTİM İÇERİĞİ ÜRETİM GÖREVİ\n\nEĞİTİM BAŞLIĞI: '+course+'\nHEDEF KİTLE: '+(s.audience||'Konuya göre analiz et ve öner')+'\nSEVİYE: '+(s.level||'Konuya göre belirle ve gerekçelendir')+'\nAMAÇ: '+(s.purpose||'Konuya göre belirle')+'\nTOPLAM SÜRE: '+(s.totalDuration||'Eğitim kapsamına göre öner')+'\nKAPSAM NOTLARI: '+(s.scope||'Ek not yok')+'\nÖNCEDEN BELİRLENEN MODÜLLER:\n'+moduleText+'\nEK TALİMAT: '+extra+'\n\nGÖREV\nEğitimin tamamını tek bir JSON nesnesi olarak üret. Eğitim bilgilerini, modülleri, her modülün derslerini, kaynaklarını ve ölçme sorularını eksiksiz oluştur. Önceden modül verilmediyse müfredatı kendin tasarla. Önceden modül verilmişse bunları koru ve eksiklerini tamamla.\n\nKALİTE VE DOĞRULUK KURALLARI\n1. Eğitim tasarımcısı, alan araştırmacısı ve öğretim materyali yazarı gibi çalış.\n2. Önce konu kapsamını ve hedef kitleyi analiz et. Seviye, modül sayısı ve süreyi gerekçeli biçimde belirle.\n3. Kaynaklarda resmî kurumları, yürürlükteki mevzuatı, standart kuruluşlarını, üniversiteleri ve birincil kaynakları önceliklendir. Kaynak adı, yayıncı, mümkünse yayın tarihi ve doğrudan URL ver.\n4. Erişmediğin veya doğrulamadığın kaynağı doğrulanmış gibi gösterme. Emin olmadığın kaynaklarda verification_status değerini unverified yap ve notes alanında kontrol ihtiyacını belirt.\n5. Her modülde ölçülebilir öğrenme kazanımları, mantıklı sırada dersler ve uygun süreler bulunmalı.\n6. Ders içerikleri yüzeysel özet olmamalı; kavramları, açıklamaları, örnekleri, sınırları ve ders sonu özetini içeren öğretici metinler olmalı.\n7. Her modüle konuyla ilgili kaynaklar ve dört seçenekli sorular ekle. Her sorunun tek doğru cevabı ve açıklaması olmalı.\n8. correct_answer yalnızca A, B, C veya D olmalı ve gerçekten doğru olan seçenekle eşleşmeli.\n9. Bilinmeyen alanlarda tahmin uydurma. Boş metin, boş dizi veya açık doğrulama notu kullan.\n10. Yüksek riskli teknik, askerî, arama-kurtarma, tıbbi veya güvenlik konularında yetkisiz uygulanabilecek operasyonel talimat üretme. Yetkili kaynak ve uzman doğrulaması gerektiren noktaları açıkça işaretle.\n11. Gizli, kişisel, operasyonel hassas veya kurum içi korunan bilgi üretme ya da isteme.\n12. İçerik tek yanıta sığmayacaksa JSON bütünlüğünü bozma; içeriği gereksiz yere kısaltmak yerine daha yönetilebilir bir kapsam ve modül sayısı seç.\n\nÇIKTI KURALLARI\n- ÇIKTIYI SADECE GEÇERLİ JSON OLARAK VER. Markdown kod çiti, giriş açıklaması veya JSON dışı metin ekleme.\n- Aşağıdaki anahtar adlarını ve veri türlerini aynen koru.\n- course ve modules alanları zorunludur. modules en az bir eleman içermelidir.\n- Her modülde lessons, resources ve questions dizileri bulunmalıdır; ilgili içerik yoksa boş dizi kullan.\n- Dizi içindeki sıra numaraları pozitif tam sayı olmalıdır.\n- JSON içinde yorum satırı veya sondaki fazladan virgül kullanma.\n\nPORTALIN KULLANDIĞI JSON ŞEMASI\n'+JSON.stringify(schema,null,2)+'\n\nSON KONTROL\nJSON sözdizimini, bütün zorunlu alanları, A/B/C/D seçeneklerini ve doğru cevap eşleşmelerini kontrol et. Yalnızca tek JSON nesnesini döndür.';
 el('aiPrompt').value=p;
}
function copy(id){var t=el(id).value;if(!t)return;if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(function(){alert('Kopyalandı.')}).catch(function(){el(id).select();document.execCommand('copy')});else{el(id).select();document.execCommand('copy')}}
function downloadPrompt(){var t=el('aiPrompt').value;if(!t)return alert('Önce prompt oluşturun.');var a=document.createElement('a'),u=URL.createObjectURL(new Blob([t],{type:'text/plain;charset=utf-8'}));a.href=u;a.download='tam-egitim-json-promptu.txt';a.click();URL.revokeObjectURL(u)}
function readJsonFile(){var file=el('aiJsonFile').files&&el('aiJsonFile').files[0];window.aiJsonFileText='';activeBatch=null;validation=null;el('aiPreviewCard').style.display='none';el('aiValidation').textContent='';if(!file){el('aiFileName').textContent='Henüz dosya seçilmedi.';return}if(!/\.json$/i.test(file.name)&&file.type!=='application/json'){el('aiFileName').textContent='Hata: Lütfen .json uzantılı dosya seç.';return}el('aiFileName').textContent='Okunuyor: '+file.name;var reader=new FileReader();reader.onload=function(){window.aiJsonFileText=String(reader.result||'').replace(/^\uFEFF/,'');el('aiFileName').textContent='Seçilen dosya: '+file.name+' ('+Math.round(file.size/1024)+' KB)'};reader.onerror=function(){window.aiJsonFileText='';el('aiFileName').textContent='Dosya okunamadı. Başka bir JSON dosyası dene.'};reader.readAsText(file,'UTF-8')}
function validateData(d){
 var errors=[],warnings=[];
 if(!d||typeof d!=='object'||Array.isArray(d))return {errors:['En üst seviye JSON nesnesi olmalı.'],warnings:[]};
 if(d.schema_version!==1)errors.push('schema_version değeri 1 olmalı.');
 if(!d.course||typeof d.course!=='object'||Array.isArray(d.course)||!String(d.course.title||'').trim())errors.push('course.title zorunludur.');
 if(!Array.isArray(d.modules)||!d.modules.length)errors.push('modules en az bir modül içeren dizi olmalı.');
 (Array.isArray(d.modules)?d.modules:[]).forEach(function(m,i){
  var n=i+1;
  if(!m||typeof m!=='object'||Array.isArray(m)){errors.push('Modül '+n+': nesne olmalı.');return}
  if(!String(m.title||'').trim())errors.push('Modül '+n+': title zorunlu.');
  if(!Number.isInteger(Number(m.module_no))||Number(m.module_no)<1)errors.push('Modül '+n+': module_no pozitif tam sayı olmalı.');
  ['learning_goals','lessons','resources','questions'].forEach(function(k){if(!Array.isArray(m[k]))errors.push('Modül '+n+': '+k+' dizi olmalı.')});
  (Array.isArray(m.lessons)?m.lessons:[]).forEach(function(l,j){
   if(!l||typeof l!=='object'||Array.isArray(l)){errors.push('Modül '+n+', ders '+(j+1)+': nesne olmalı.');return}
   if(!String(l.title||'').trim())errors.push('Modül '+n+', ders '+(j+1)+': title zorunlu.');
   if(!String(l.content||'').trim())warnings.push('Modül '+n+', ders '+(j+1)+': ders metni boş.');
   if(l.lesson_no!==undefined&&(!Number.isInteger(Number(l.lesson_no))||Number(l.lesson_no)<1))errors.push('Modül '+n+', ders '+(j+1)+': lesson_no pozitif tam sayı olmalı.');
  });
  (Array.isArray(m.resources)?m.resources:[]).forEach(function(r,j){
   if(!r||typeof r!=='object'||Array.isArray(r)){errors.push('Modül '+n+', kaynak '+(j+1)+': nesne olmalı.');return}
   if(!String(r.title||'').trim())errors.push('Modül '+n+', kaynak '+(j+1)+': title zorunlu.');
   if(r.url&&!/^https?:\/\//i.test(r.url))warnings.push('Modül '+n+', kaynak '+(j+1)+': URL http/https ile başlamıyor.');
  });
  (Array.isArray(m.questions)?m.questions:[]).forEach(function(q,j){
   var label='Modül '+n+', soru '+(j+1);
   if(!q||typeof q!=='object'||Array.isArray(q)){errors.push(label+': nesne olmalı.');return}
   if(!String(q.question_text||'').trim())errors.push(label+': question_text zorunlu.');
   if(!Array.isArray(q.options)||q.options.length!==4)errors.push(label+': tam dört seçenek gerekli.');
   else{
    var keys=q.options.map(function(o){return o&&typeof o==='object'?String(o.key||'').toUpperCase():''});
    if(['A','B','C','D'].some(function(k){return keys.indexOf(k)<0}))errors.push(label+': A, B, C ve D seçenek anahtarları gerekli.');
    if(q.options.some(function(o){return !o||!String(o.text||'').trim()}))errors.push(label+': seçenek metinleri boş olamaz.');
    if(keys.indexOf(String(q.correct_answer||'').toUpperCase())<0)errors.push(label+': correct_answer A/B/C/D olmalı.');
   }
   if(!String(q.explanation||'').trim())warnings.push(label+': cevap açıklaması boş.');
  });
 });
 return {errors:errors,warnings:warnings};
}
function parseOutput(raw){var text=String(raw||'').trim(),fence=String.fromCharCode(96,96,96);if(text.indexOf(fence)===0){text=text.slice(fence.length).replace(/^json\s*/i,'');var end=text.lastIndexOf(fence);if(end>=0)text=text.slice(0,end)}return JSON.parse(text.trim())}
function validateInput(){
 activeBatch=null;validation=null;el('aiSaveStatus').textContent='';
 var d;try{if(!window.aiJsonFileText)throw new Error('Önce bir .json dosyası seç.');d=parseOutput(window.aiJsonFileText)}catch(e){el('aiPreviewCard').style.display='none';el('aiValidation').innerHTML='<div class="notice">Dosya okunamadı: '+safe(e.message)+'</div>';return}
 validation=validateData(d);activeBatch=d;
 var html=validation.errors.length?'<div class="notice"><b>Kontrol başarısız ('+validation.errors.length+')</b><ul>'+validation.errors.map(function(x){return '<li>'+safe(x)+'</li>'}).join('')+'</ul></div>':'<div class="success"><b>Yapısal kontrol başarılı.</b> İçerik hâlâ uzman incelemesi gerektirir.</div>';
 if(validation.warnings.length)html+='<div class="notice"><b>Uyarılar</b><ul>'+validation.warnings.map(function(x){return '<li>'+safe(x)+'</li>'}).join('')+'</ul></div>';
 el('aiValidation').innerHTML=html;el('aiPreviewCard').style.display='block';
 if(validation.errors.length){el('aiPreview').innerHTML='<p class="notice">Önizleme için önce yukarıdaki yapısal hataları düzeltin.</p>';el('aiSaveDraft').disabled=true;return}
 var mods=d.modules||[],lessons=mods.reduce(function(a,m){return a+(m.lessons||[]).length},0),resources=mods.reduce(function(a,m){return a+(m.resources||[]).length},0),questions=mods.reduce(function(a,m){return a+(m.questions||[]).length},0);
 el('aiPreview').innerHTML='<h3>'+safe(d.course.title)+'</h3><p class="hint">'+safe(d.course.audience||'Hedef kitle belirtilmedi')+' · '+safe(d.course.level||'Seviye belirtilmedi')+' · '+safe(d.course.total_duration||'Süre belirtilmedi')+'</p><p>'+safe(d.course.description||d.course.purpose||'Eğitim açıklaması belirtilmedi')+'</p><div class="grid"><div class="stat"><strong>'+mods.length+'</strong><span class="muted">Modül</span></div><div class="stat"><strong>'+lessons+'</strong><span class="muted">Ders</span></div><div class="stat"><strong>'+resources+'</strong><span class="muted">Kaynak</span></div><div class="stat"><strong>'+questions+'</strong><span class="muted">Soru</span></div></div>'+mods.map(function(m){return '<div class="item"><b>'+safe(m.module_no)+'. '+safe(m.title)+'</b><div class="hint">'+(m.lessons||[]).length+' ders · '+(m.resources||[]).length+' kaynak · '+(m.questions||[]).length+' soru</div>'+((m.lessons||[]).map(function(l){return '<div class="hint">• '+safe(l.title)+'</div>'}).join(''))+'</div>'}).join('');
 el('aiSaveDraft').disabled=validation.errors.length>0;
}
function saveDraft(){
 if(!activeBatch||!validation||validation.errors.length)return;
 var db=window.platformDB,u=window.platformUser;
 if(!db||!u){el('aiSaveStatus').textContent='Supabase oturumu bulunamadı.';return}
 var payload={course_id:window.platformCourseId||null,module_id:null,source_type:'ai_manual',provider:el('aiProvider').value,prompt:el('aiPrompt').value||'',raw_output:activeBatch,validation_report:{valid:validation.errors.length===0,errors:validation.errors,warnings:validation.warnings,checked_at:new Date().toISOString()},status:'draft',created_by:u.id};
 el('aiSaveDraft').disabled=true;el('aiSaveStatus').textContent='Tam eğitim taslağı kaydediliyor...';
 db.from('content_batches').insert(payload).select('id').single().then(function(r){el('aiSaveDraft').disabled=false;el('aiSaveStatus').textContent=r.error?'Kayıt hatası: '+r.error.message:'Tam eğitim taslağı kaydedildi. Kayıt no: '+r.data.id+'. Şimdi 4. adıma geçerek incelemeye gönderebilirsiniz.';if(!r.error)window.lastEducationBatchId=r.data.id;});
}
function init(){addUI()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
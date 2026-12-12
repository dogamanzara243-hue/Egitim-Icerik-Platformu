(function(){
'use strict';
var activeBatch=null,validation=null;
function el(id){return document.getElementById(id)}
function safe(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function addUI(){
 var nav=document.querySelector('nav'),main=document.querySelector('main');
 if(!nav||!main||el('aiWorkflow'))return;
 var b=document.createElement('button');b.dataset.page='aiWorkflow';b.innerHTML='🤖 <span>Yapay Zekâ İçerik Aktarımı</span>';
 b.onclick=function(){window.go('aiWorkflow',b)};nav.appendChild(b);
 main.insertAdjacentHTML('beforeend',
 '<section class="panel" id="aiWorkflow">'+
 '<div class="card"><span class="tag">Yeni iş akışı · Taslak güvenli aktarım</span><h2 style="margin-top:10px">1 · Yapay zekâ üretim talimatı</h2>'+
 '<p class="hint">Eğitim ve modül bilgilerini kullanarak ChatGPT veya Gemini’ye gönderebileceğiniz, belirlenmiş JSON biçiminde çıktı isteyen bir talimat oluşturun.</p>'+
 '<div class="grid"><div><label>Yapay zekâ sağlayıcısı</label><select id="aiProvider"><option>ChatGPT</option><option>Gemini</option><option>Diğer</option></select></div><div><label>İçerik kapsamı</label><select id="aiScope"><option value="complete">Tam paket (ders, kaynak, sınav)</option><option value="lessons">Yalnızca dersler</option><option value="quiz">Ders ve sınav soruları</option></select></div></div>'+
 '<label>Ek talimat (isteğe bağlı)</label><textarea id="aiExtra" placeholder="Örn. Her ders için 45 dakika, kaynaklarda resmî kurumları önceliklendir."></textarea>'+
 '<button class="btn primary full" id="aiBuildPrompt">Üretim talimatını oluştur</button><label>Hazır prompt</label><textarea id="aiPrompt" class="output" readonly placeholder="Prompt burada oluşturulacak..."></textarea>'+
 '<div class="rowbtn"><button class="btn primary" id="aiCopyPrompt">Promptu kopyala</button><button class="btn soft" id="aiDownloadPrompt">TXT indir</button></div><p class="notice">Güvenlik: Gizli/kişisel/kurumsal hassas bilgileri harici yapay zekâ sistemlerine göndermeyin. Teknik ve askerî/arama-kurtarma içerikleri yetkili uzman tarafından doğrulanmadan kullanılmamalıdır.</p></div>'+
 '<div class="card"><h2>2 · Yapay zekâ çıktısını içe aktar</h2><p class="hint">Yapay zekânın yalnızca JSON çıktısını buraya yapıştırın. Önce biçim ve zorunlu alan kontrolleri yapılır; içerik doğrudan yayımlanmaz.</p>'+
 '<label>JSON çıktısı</label><textarea id="aiJsonInput" class="output" style="min-height:300px" placeholder="{ ... }"></textarea>'+
 '<div class="rowbtn"><button class="btn primary" id="aiValidate">JSON kontrolü ve önizleme</button><button class="btn soft" id="aiExample">Örnek JSON yükle</button></div><div id="aiValidation" aria-live="polite"></div></div>'+
 '<div class="card" id="aiPreviewCard" style="display:none"><h2>3 · İçerik önizlemesi</h2><div id="aiPreview"></div><div class="rowbtn"><button class="btn primary" id="aiSaveDraft">Supabase’e taslak olarak kaydet</button><button class="btn soft" id="aiReset">Temizle</button></div><p class="hint">Bu aşamada kayıt, content_batches tablosuna ham JSON ve doğrulama raporu olarak eklenir. Ders/soru tablolarına otomatik dağıtım ve yayımlama bu sürümde yapılmaz.</p><p id="aiSaveStatus" class="hint"></p></div>'+
 '</section>');
 el('aiBuildPrompt').onclick=buildPrompt;el('aiCopyPrompt').onclick=function(){copy('aiPrompt')};el('aiDownloadPrompt').onclick=downloadPrompt;
 el('aiValidate').onclick=validateInput;el('aiExample').onclick=example;el('aiSaveDraft').onclick=saveDraft;el('aiReset').onclick=function(){activeBatch=null;validation=null;el('aiJsonInput').value='';el('aiPreviewCard').style.display='none';el('aiValidation').textContent='';el('aiSaveStatus').textContent=''};
}
function buildPrompt(){
 var s=(typeof state!=='undefined'&&state.setup)||{},course=s.course||el('masterCourse')&&el('masterCourse').value.trim()||'Eğitim adı belirtilmedi';
 var mods=(typeof state!=='undefined'&&state.modules)||[],moduleText=mods.map(function(m){return m.no+'. '+m.title+' ('+(m.duration||'süre belirtilmedi')+') — '+(m.goals||'kazanımları belirle')}).join('\n')||'Modül yapısını konuya göre öner.';
 var scope=el('aiScope').value,extra=el('aiExtra').value.trim()||'Ek talimat yok.';
 var includeLessons=scope!=='quiz',includeQuestions=scope!=='lessons',includeResources=scope==='complete';
 var schema={schema_version:1,course:{title:'Eğitim adı',audience:'Hedef kitle',level:'Temel/Orta/İleri/Uzman',purpose:'Eğitim amacı'},modules:[{module_no:1,title:'Modül başlığı',duration:'2 saat',learning_goals:['Ölçülebilir kazanım'],lessons:includeLessons?[{lesson_no:1,title:'Ders başlığı',duration:'45 dakika',content:'Tam ders metni',video_url:''}]:[],resources:includeResources?[{title:'Kaynak başlığı',publisher:'Kurum/yayıncı',resource_type:'official|standard|academic|guide|other',url:'https://...',verification_status:'unverified|verified|outdated',notes:''}]:[],questions:includeQuestions?[{question_text:'Soru metni',options:[{key:'A',text:'Seçenek A'},{key:'B',text:'Seçenek B'},{key:'C',text:'Seçenek C'},{key:'D',text:'Seçenek D'}],correct_answer:'A',explanation:'Açıklama',difficulty:'easy|medium|hard'}]:[]}]};
 var p='EĞİTİM İÇERİĞİ ÜRETİM GÖREVİ\n\nEĞİTİM: '+course+'\nHEDEF KİTLE: '+(s.audience||'Konuya göre öner ve gerekçelendir')+'\nSEVİYE: '+(s.level||'Konuya göre belirle')+'\nAMAÇ: '+(s.purpose||'Konuya göre belirle')+'\nKAPSAM: '+scope+'\nMEVCUT MODÜLLER:\n'+moduleText+'\nEK TALİMAT: '+extra+'\n\nGÖREV VE KALİTE KURALLARI\n1. Yalnızca doğrulanabilir, konuya uygun bilgi üret. Kaynakta bulunmayan bilgiyi uydurma.\n2. Güncel mevzuat/standart gerekiyorsa yayınlayan kurum, başlık, tarih ve doğrudan URL belirt; erişemediğin kaynağı doğrulanmış gibi gösterme.\n3. Öğrenme kazanımlarını ölçülebilir fiillerle yaz. Dersleri mantıklı sıraya koy ve tekrarları azalt.\n4. Ders metinleri öğretici, kapsamlı ve anlaşılır olsun; terimleri açıkla, örnek ve uygulama etkinliği ekle.\n5. Sınav sorularında dört seçenek, tek doğru cevap ve gerekçe bulunmalı. Doğru cevap seçeneklerden biriyle birebir eşleşmeli.\n6. Belirsizlikleri, kaynak çelişkilerini ve uzman doğrulaması gereken noktaları açıkça işaretle.\n7. Kişisel veri, gizli bilgi, operasyonel hassasiyet veya yetkisiz uygulanabilecek tehlikeli talimat üretme.\n8. ÇIKTIYI SADECE GEÇERLİ JSON OLARAK VER. Markdown kod çiti, açıklama veya JSON dışı metin ekleme.\n9. Aşağıdaki alan adlarını ve veri türlerini koru. Bilinmeyen alanları boş metin veya boş dizi yap; şemayı değiştirme.\n\nZORUNLU JSON ŞEMASI / ÖRNEK YAPI\n'+JSON.stringify(schema,null,2)+'\n\nŞema notu: '+(includeLessons?'Her modülde lessons dizisini doldur. ':'')+(includeResources?'Kaynakları resources dizisine ekle. ':'')+(includeQuestions?'Soruları questions dizisine ekle. ':'')+'JSON sözdizimini son kez kontrol et.';
 el('aiPrompt').value=p;
}
function copy(id){var t=el(id).value;if(!t)return; if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(function(){alert('Kopyalandı.')}).catch(function(){el(id).select();document.execCommand('copy')});else{el(id).select();document.execCommand('copy')}}
function downloadPrompt(){var t=el('aiPrompt').value;if(!t)return alert('Önce prompt oluşturun.');var a=document.createElement('a'),u=URL.createObjectURL(new Blob([t],{type:'text/plain;charset=utf-8'}));a.href=u;a.download='egitim-ai-uretim-promptu.txt';a.click();URL.revokeObjectURL(u)}
function example(){var x={schema_version:1,course:{title:'Örnek Eğitim',audience:'Yetişkin öğrenenler',level:'Temel',purpose:'Bilgi ve beceri kazandırma'},modules:[{module_no:1,title:'Giriş',duration:'2 saat',learning_goals:['Temel kavramları açıklar'],lessons:[{lesson_no:1,title:'Temel kavramlar',duration:'45 dakika',content:'Örnek ders metni.',video_url:''}],resources:[{title:'Örnek kaynak',publisher:'Örnek kurum',resource_type:'official',url:'https://example.org',verification_status:'unverified',notes:'Kontrol edilecek'}],questions:[{question_text:'Örnek soru?',options:[{key:'A',text:'Birinci'},{key:'B',text:'İkinci'},{key:'C',text:'Üçüncü'},{key:'D',text:'Dördüncü'}],correct_answer:'A',explanation:'Örnek açıklama',difficulty:'easy'}]}]};el('aiJsonInput').value=JSON.stringify(x,null,2)}
function validateData(d){
 var errors=[],warnings=[];
 if(!d||typeof d!=='object'||Array.isArray(d))return {errors:['En üst seviye JSON nesnesi olmalı.'],warnings:[]};
 if(d.schema_version!==1)errors.push('schema_version değeri 1 olmalı.');
 if(!d.course||typeof d.course!=='object'||!String(d.course.title||'').trim())errors.push('course.title zorunludur.');
 if(!Array.isArray(d.modules)||!d.modules.length)errors.push('modules en az bir modül içeren dizi olmalı.');
 (Array.isArray(d.modules)?d.modules:[]).forEach(function(m,i){
 var n=i+1;if(!String(m.title||'').trim())errors.push('Modül '+n+': title zorunlu.');
 if(!Number.isInteger(Number(m.module_no))||Number(m.module_no)<1)errors.push('Modül '+n+': module_no pozitif tam sayı olmalı.');
 ['learning_goals','lessons','resources','questions'].forEach(function(k){if(m[k]!==undefined&&!Array.isArray(m[k]))errors.push('Modül '+n+': '+k+' dizi olmalı.')});
 (m.lessons||[]).forEach(function(l,j){if(!String(l.title||'').trim())errors.push('Modül '+n+', ders '+(j+1)+': title zorunlu.');if(!String(l.content||'').trim())warnings.push('Modül '+n+', ders '+(j+1)+': ders metni boş.')});
 (m.resources||[]).forEach(function(r,j){if(!String(r.title||'').trim())errors.push('Modül '+n+', kaynak '+(j+1)+': title zorunlu.');if(r.url&&!/^https?:\/\//i.test(r.url))warnings.push('Modül '+n+', kaynak '+(j+1)+': URL http/https ile başlamıyor.')});
 (m.questions||[]).forEach(function(q,j){var label='Modül '+n+', soru '+(j+1);if(!String(q.question_text||'').trim())errors.push(label+': question_text zorunlu.');if(!Array.isArray(q.options)||q.options.length!==4)errors.push(label+': tam dört seçenek gerekli.');else{var keys=q.options.map(function(o){return String(o.key||'').toUpperCase()});if(['A','B','C','D'].some(function(k){return keys.indexOf(k)<0}))errors.push(label+': A, B, C ve D seçenek anahtarları gerekli.');if(q.options.some(function(o){return !String(o.text||'').trim()}))errors.push(label+': seçenek metinleri boş olamaz.');if(keys.indexOf(String(q.correct_answer||'').toUpperCase())<0)errors.push(label+': correct_answer A/B/C/D olmalı.')}});
 });
 return {errors:errors,warnings:warnings};
}
function validateInput(){
 activeBatch=null;validation=null;el('aiSaveStatus').textContent='';
 var d;try{d=JSON.parse(el('aiJsonInput').value)}catch(e){el('aiPreviewCard').style.display='none';el('aiValidation').innerHTML='<div class="notice">JSON okunamadı: '+safe(e.message)+'</div>';return}
 validation=validateData(d);activeBatch=d;
 var html=validation.errors.length?'<div class="notice"><b>Kontrol başarısız ('+validation.errors.length+')</b><ul>'+validation.errors.map(function(x){return '<li>'+safe(x)+'</li>'}).join('')+'</ul></div>':'<div class="success"><b>Yapısal kontrol başarılı.</b> İçerik hâlâ uzman incelemesi gerektirir.</div>';
 if(validation.warnings.length)html+='<div class="notice"><b>Uyarılar</b><ul>'+validation.warnings.map(function(x){return '<li>'+safe(x)+'</li>'}).join('')+'</ul></div>';
 el('aiValidation').innerHTML=html;el('aiPreviewCard').style.display='block';
 var mods=d.modules||[],lessons=mods.reduce(function(a,m){return a+(m.lessons||[]).length},0),resources=mods.reduce(function(a,m){return a+(m.resources||[]).length},0),questions=mods.reduce(function(a,m){return a+(m.questions||[]).length},0);
 el('aiPreview').innerHTML='<div class="grid"><div class="stat"><strong>'+mods.length+'</strong><span class="muted">Modül</span></div><div class="stat"><strong>'+lessons+'</strong><span class="muted">Ders</span></div><div class="stat"><strong>'+resources+'</strong><span class="muted">Kaynak</span></div><div class="stat"><strong>'+questions+'</strong><span class="muted">Soru</span></div></div><h3>'+safe(d.course&&d.course.title)+'</h3>'+mods.map(function(m){return '<div class="item"><b>'+safe(m.module_no)+'. '+safe(m.title)+'</b><div class="hint">'+(m.lessons||[]).length+' ders · '+(m.resources||[]).length+' kaynak · '+(m.questions||[]).length+' soru</div></div>'}).join('');
 el('aiSaveDraft').disabled=validation.errors.length>0;
}
function saveDraft(){
 if(!activeBatch||!validation||validation.errors.length)return;
 var db=window.platformDB,u=window.platformUser;
 if(!db||!u){el('aiSaveStatus').textContent='Supabase oturumu bulunamadı.';return}
 var payload={course_id:window.platformCourseId||null,module_id:null,source_type:'ai_manual',provider:el('aiProvider').value,prompt:el('aiPrompt').value||'',raw_output:activeBatch,validation_report:{valid:validation.errors.length===0,errors:validation.errors,warnings:validation.warnings,checked_at:new Date().toISOString()},status:'draft',created_by:u.id};
 el('aiSaveDraft').disabled=true;el('aiSaveStatus').textContent='Taslak kaydediliyor...';
 db.from('content_batches').insert(payload).select('id').single().then(function(r){el('aiSaveDraft').disabled=false;el('aiSaveStatus').textContent=r.error?'Kayıt hatası: '+r.error.message:'Taslak başarıyla kaydedildi. Kayıt no: '+r.data.id;});
}
function init(){addUI()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
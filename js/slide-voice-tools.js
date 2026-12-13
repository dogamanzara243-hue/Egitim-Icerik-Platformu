(function(){
'use strict';
function el(id){return document.getElementById(id)}
function db(){return window.platformDB}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function slug(v){return String(v||'egitim').toLocaleLowerCase('tr-TR').replace(/[^a-z0-9ğüşöçıİĞÜŞÖÇ]+/gi,'-').replace(/^-|-$/g,'')}
function say(id,msg){if(el(id))el(id).textContent=msg}
function download(name,text){var a=document.createElement('a'),u=URL.createObjectURL(new Blob(['\ufeff',text],{type:'text/plain;charset=utf-8'}));a.href=u;a.download=name;a.click();setTimeout(function(){URL.revokeObjectURL(u)},1200)}
function copy(text,id){if(!text)return;var done=function(){say(id,'Metin panoya kopyalandı.')};if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(done).catch(function(){fallback(text,id)});else fallback(text,id)}
function fallback(text,id){var t=document.createElement('textarea');t.value=text;document.body.appendChild(t);t.select();try{document.execCommand('copy');say(id,'Metin panoya kopyalandı.')}catch(e){say(id,'Metni seçerek kopyalayabilirsiniz.')}t.remove()}
var data={courses:[],modules:[],lessons:[],course:null,module:null,lesson:null};
function init(){
 var nav=document.querySelector('.layout > nav'),main=document.querySelector('.layout > main');
 if(!nav||!main||!el('productionWorkflow')||el('slideVoiceTools'))return;
 var mediaNav=el('mediaProductionNav');if(mediaNav){mediaNav.insertAdjacentHTML('beforeend','<button type="button" data-slide-page="slides">📊 <span>Slayt Sunumu Hazırlama</span></button><button type="button" data-slide-page="voice">🎧 <span>Slayt bazlı seslendirme</span></button>')}else{nav.insertAdjacentHTML('beforeend','<div class="nav-group"><details id="mediaProductionNav" open><summary>04 · Slayt, konuşma ve görsel üretimi</summary><button type="button" data-slide-page="slides">📊 <span>Ders slaytlarını hazırla</span></button><button type="button" data-slide-page="voice">🎧 <span>Slayt bazlı seslendirme</span></button></details></div>')}
 main.insertAdjacentHTML('beforeend',
 '<section class="panel" id="slideVoiceTools">'+
 '<div class="card"><span class="tag">Üretim aşaması · 1</span><h2>Ders slaytlarını hazırla</h2><p class="hint">Seçtiğin eğitim, modül ve dersin kayıtlı içeriğini temel alarak slayt sunumu hazırlatmak için ayrıntılı bir üretim promptu oluştur. Prompt, her slayt için ekranda görünecek kısa metni ve görsel yönergesini ayrı ister.</p>'+
 '<div class="grid"><div><label>Mevcut eğitim</label><select id="svCourse"><option value="">Eğitim seçin</option></select></div><div><label>Modül</label><select id="svModule"><option value="">Önce eğitim seçin</option></select></div></div>'+
 '<label>Ders</label><select id="svLesson"><option value="">Önce modül seçin</option></select>'+
 '<div class="grid"><div><label>Slayt sayısı</label><input id="svCount" type="number" min="3" max="60" value="12"><p class="hint">Her ders için önerilen başlangıç: 8–15 slayt.</p></div><div><label>Sunum tasarımı</label><select id="svStyle"><option>Modern, sade ve akademik</option><option>Kurumsal ve resmî</option><option>Teknik eğitim ve infografik ağırlıklı</option><option>Görsel anlatım ve az metin</option></select></div><div><label>Slayt oranı</label><select id="svRatio"><option>16:9 geniş ekran</option><option>4:3 klasik sunum</option></select></div></div>'+
 '<label>Özel tasarım / içerik talimatı</label><textarea id="svNotes" placeholder="Örn. Şemalara ağırlık ver, her slaytta en fazla 5 madde kullan."></textarea>'+
 '<button class="btn primary full" id="svBuildSlides">Slayt üretim promptunu hazırla</button><label>Hazır slayt promptu</label><textarea id="svSlideOutput" class="output" readonly placeholder="Slayt üretim promptu burada hazırlanır..."></textarea><div class="rowbtn"><button class="btn soft" id="svCopySlides">Promptu kopyala</button><button class="btn soft" id="svDownloadSlides">TXT indir</button></div><p class="hint" id="svSlideStatus" aria-live="polite"></p></div>'+
 '<div class="card"><span class="tag">Üretim aşaması · 2</span><h2>Slaytları konuşma metnine dönüştür</h2><p class="hint">Slayt üretim aracından aldığın gerçek slayt içeriğini aşağıya yapıştır. Sistem, her slaytla birebir eşleşen, doğal ve seslendirmeye hazır konuşma metni üretmek için prompt hazırlar.</p>'+
 '<label>Oluşturulan slayt içeriği</label><textarea id="svSlideSource" class="large" placeholder="Slayt 1 başlığı ve içeriği...&#10;Slayt 2 başlığı ve içeriği...&#10;Her slaytın metnini, varsa görsel açıklamasını ve sırasını buraya yapıştır."></textarea>'+
 '<div class="grid"><div><label>Hedef seslendirme süresi (dakika)</label><input id="svVoiceMinutes" type="number" min="1" max="240" value="10"></div><div><label>Anlatım hızı</label><select id="svVoiceRate"><option value="110">Yavaş · 110 kelime/dakika</option><option value="125" selected>Normal · 125 kelime/dakika</option><option value="140">Akıcı · 140 kelime/dakika</option><option value="155">Hızlı · 155 kelime/dakika</option></select></div><div><label>Anlatım tarzı</label><select id="svVoiceStyle"><option>Doğal eğitmen anlatımı</option><option>Akademik ve ciddi</option><option>Sade ve anlaşılır</option><option>Belgesel anlatımı</option></select></div></div>'+
 '<label>Seslendirme için ek talimat</label><textarea id="svVoiceNotes" placeholder="Örn. Teknik terimleri açıkla, slaytlar arasında akıcı geçişler kur."></textarea>'+
 '<button class="btn primary full" id="svBuildVoice">Slayt bazlı konuşma metni promptunu hazırla</button><label>Hazır seslendirme promptu</label><textarea id="svVoiceOutput" class="output" readonly placeholder="Seslendirme promptu burada hazırlanır..."></textarea><div class="rowbtn"><button class="btn soft" id="svCopyVoice">Promptu kopyala</button><button class="btn soft" id="svDownloadVoice">TXT indir</button></div><p class="hint" id="svVoiceStatus" aria-live="polite"></p></div>'+
 '<div class="notice">Bu ilk sürüm, slayt ve seslendirme metinlerini üretmek için yapay zekâ araçlarına verilecek promptları hazırlar. Henüz doğrudan PPTX dosyası, MP3/WAV ses dosyası veya MP4 video üretmez. Üretilen slayt içeriği ikinci aşamaya yapıştırılır; böylece konuşma metni gerçekten slayt sırasını takip eder. Teknik, askerî, arama-kurtarma ve tıbbi içerikler uzman kontrolünden geçirilmelidir.</div></section>');
 nav.querySelectorAll('[data-slide-page]').forEach(function(b){b.addEventListener('click',function(){show(b)})});
 nav.querySelectorAll('[data-pw],[data-media-page]').forEach(function(b){b.addEventListener('click',function(){document.querySelectorAll('.layout > main .panel').forEach(function(p){p.classList.remove('active')});var p=el('productionWorkflow');if(p)p.classList.add('active');nav.querySelectorAll('[data-pw],[data-media-page],[data-slide-page]').forEach(function(x){x.classList.toggle('active',x===b)})})});
 el('svCourse').addEventListener('change',function(){loadModules(this.value)});
 el('svModule').addEventListener('change',function(){loadLessons(this.value)});
 el('svBuildSlides').onclick=buildSlides;el('svBuildVoice').onclick=buildVoice;
 el('svCopySlides').onclick=function(){copy(el('svSlideOutput').value,'svSlideStatus')};
 el('svCopyVoice').onclick=function(){copy(el('svVoiceOutput').value,'svVoiceStatus')};
 el('svDownloadSlides').onclick=function(){if(el('svSlideOutput').value)download(slug(data.course&&data.course.title)+'-slayt-uretimi-promptu.txt',el('svSlideOutput').value)};
 el('svDownloadVoice').onclick=function(){if(el('svVoiceOutput').value)download(slug(data.course&&data.course.title)+'-slayt-seslendirme-promptu.txt',el('svVoiceOutput').value)};
}
function show(button){
 var nav=document.querySelector('.layout > nav');document.querySelectorAll('.layout > main .panel').forEach(function(p){p.classList.remove('active')});
 el('slideVoiceTools').classList.add('active');
 if(nav)nav.querySelectorAll('[data-pw],[data-media-page],[data-slide-page]').forEach(function(b){b.classList.toggle('active',b===button)});
 if(!data.courses.length)loadCourses();
}
async function loadCourses(){
 var d=db();if(!d){say('svSlideStatus','Eğitim kayıtları için Supabase bağlantısı ve kullanıcı oturumu gerekli.');return}
 var r=await d.from('courses').select('*').order('created_at',{ascending:false});
 if(r.error){say('svSlideStatus','Eğitimler alınamadı: '+r.error.message);return}
 data.courses=r.data||[];el('svCourse').innerHTML='<option value="">Eğitim seçin</option>'+data.courses.map(function(c){return '<option value="'+esc(c.id)+'">'+esc(c.title)+'</option>'}).join('');
}
async function loadModules(id){
 data.course=data.courses.find(function(c){return String(c.id)===String(id)})||null;data.module=null;data.lesson=null;data.modules=[];data.lessons=[];
 el('svModule').innerHTML='<option value="">Modül seçin</option>';el('svLesson').innerHTML='<option value="">Ders seçin</option>';
 if(!id)return;var r=await db().from('modules').select('*').eq('course_id',id).order('module_no');
 if(r.error){say('svSlideStatus','Modüller alınamadı: '+r.error.message);return}
 data.modules=r.data||[];el('svModule').innerHTML='<option value="">Modül seçin</option>'+data.modules.map(function(m){return '<option value="'+esc(m.id)+'">'+esc(m.module_no+'. '+m.title)+'</option>'}).join('');
}
async function loadLessons(id){
 data.module=data.modules.find(function(m){return String(m.id)===String(id)})||null;data.lesson=null;data.lessons=[];el('svLesson').innerHTML='<option value="">Ders seçin</option>';
 if(!id)return;var r=await db().from('lessons').select('*').eq('module_id',id).order('lesson_no');
 if(r.error){say('svSlideStatus','Dersler alınamadı: '+r.error.message);return}
 data.lessons=r.data||[];el('svLesson').innerHTML='<option value="">Ders seçin</option>'+data.lessons.map(function(l){return '<option value="'+esc(l.id)+'">'+esc(l.lesson_no+'. '+l.title)+'</option>'}).join('');
}
function selected(){data.lesson=data.lessons.find(function(l){return String(l.id)===String(el('svLesson').value)})||null;return {course:data.course,module:data.module,lesson:data.lesson}}
function buildSlides(){
 var x=selected();if(!x.course||!x.module||!x.lesson){say('svSlideStatus','Eğitim, modül ve ders seçmelisiniz.');return}
 var count=Math.max(3,Math.min(60,Number(el('svCount').value)||12));
 var context={course:{title:x.course.title,audience:x.course.audience,purpose:x.course.purpose,level:x.course.level},module:{number:x.module.module_no,title:x.module.title,learning_goals:x.module.learning_goals},lesson:{number:x.lesson.lesson_no,title:x.lesson.title,level:x.lesson.level,technical_depth:x.lesson.technical_depth,summary:x.lesson.summary,learning_objectives:x.lesson.learning_objectives,content:x.lesson.content,key_terms:x.lesson.key_terms,storyboard:x.lesson.storyboard,existing_questions:x.lesson.assessment_questions}};
 var prompt='GÖREV: Aşağıdaki ders için eğitimde kullanılacak, görsel açıdan tutarlı ve öğretim hedeflerine bağlı bir slayt sunumu hazırla.\n\nKAYNAK DERS BİLGİLERİ:\n'+JSON.stringify(context,null,2)+'\n\nSUNUM AYARLARI:\n- Tam slayt sayısı: '+count+'. Kapak ve kaynakça slaytları bu sayıya dahildir.\n- Tasarım: '+el('svStyle').value+'.\n- Oran: '+el('svRatio').value+'.\n- Ek talimat: '+(el('svNotes').value.trim()||'Ek talimat yok.')+'\n\nİÇERİK KURALLARI:\n1. Slaytları dersin öğrenme hedeflerine göre mantıklı bir öğretim sırasına koy: kapak, hedefler, temel kavramlar, ana anlatım, örnek/şema, özet ve kaynakça. Gereksiz bölüm ekleme.\n2. Her slaytta kısa başlık, ekranda görünecek kısa metin (tercihen 3–5 madde), önerilen görsel/şema ve eğitmen notu ver. Uzun paragrafları slayta koyma.\n3. Slayt başına ayrıca konuşmacı notu taslağı ekle; ancak ayrıntılı seslendirme metni ikinci aşamada hazırlanacaktır.\n4. Terimler, sayılar, standartlar, mevzuat ve teknik iddialar yalnızca verilen içerikle desteklensin. Kaynakta bulunmayan bilgi uydurma; eksikleri [KAYNAKTA YOK – DOĞRULANMALI] olarak işaretle.\n5. Kaynak metindeki anlamı değiştirme, kapsamı kendiliğinden genişletme veya çelişkileri sessizce düzeltme. Belirsizlikleri ayrıca belirt.\n6. Tasarım bütünlüğü için renk paleti, yazı tipi yaklaşımı, ikon/şema dili ve görsel kullanım kurallarını başta tanımla.\n7. Teknik, askerî, arama-kurtarma veya tıbbi konularda kaynağın desteklemediği ekipman, işaret, prosedür veya uygulama ayrıntısı ekleme; güvenlik ve uzman inceleme notlarını koru.\n\nÇIKTI FORMATI:\nA) Sunumun genel tasarım rehberi\nB) Slayt 1–'+count+' için ayrı ayrı: başlık, ekranda görünen metin, görsel/şema yönergesi, eğitmen notu, kaynak dayanağı\nC) Kaynakça ve doğrulanması gereken hususlar\nD) Öğrenme hedefleriyle slayt eşleştirmesi\n\nTam olarak '+count+' slayt üret. Her slaytı açıkça numaralandır. Sunum aracıyla PPTX'e aktarılabilecek kadar düzenli ve tutarlı çıktı ver.';
 el('svSlideOutput').value=prompt;say('svSlideStatus','Slayt üretim promptu hazır. Seçilen ders için tam '+count+' slayt istenecek.');
}
function buildVoice(){
 var source=el('svSlideSource').value.trim();if(!source){say('svVoiceStatus','Önce oluşturduğun slaytların içeriğini buraya yapıştırmalısın.');return}
 var minutes=Math.max(1,Math.min(240,Number(el('svVoiceMinutes').value)||10)),rate=Number(el('svVoiceRate').value)||125,words=minutes*rate;
 var prompt='GÖREV: Aşağıda verilen slaytları sırasıyla takip eden, her slaytla birebir eşleşen, doğrudan seslendirmeye uygun bir eğitmen konuşma metni hazırla.\n\nSLAYT KAYNAĞI (SIRAYI VE BAŞLIKLARI KORU):\n'+source+'\n\nSESLENDİRME AYARLARI:\n- Hedef toplam süre: '+minutes+' dakika.\n- Anlatım hızı: yaklaşık '+rate+' kelime/dakika.\n- Hedef uzunluk: yaklaşık '+words+' kelime.\n- Üslup: '+el('svVoiceStyle').value+'.\n- Ek talimat: '+(el('svVoiceNotes').value.trim()||'Ek talimat yok.')+'\n\nANLATIM KURALLARI:\n1. Her slayt için ayrı bir seslendirme bölümü üret ve slayt numarası/başlığını aynen koru. Slayt sırasını değiştirme, yeni slayt ekleme veya slayt atlama.\n2. Ekrandaki maddeleri kelimesi kelimesine okumak yerine anlamını açıklayan, doğal ve akıcı bir anlatı kur. Slaytta olmayan yeni olgusal bilgi ekleme.\n3. Her bölümün başında [SLAYT X GÖSTER] ve sonunda [SLAYT X BİTİŞ] işareti kullan. Gerekli yerlerde [KISA DURAKLAMA], [VURGU] ve [GÖRSELİ İŞARET ET] notlarını konuşma metninden ayrı belirt.\n4. Slaytlar arasında kısa, doğal geçiş cümleleri kur. Açılış ve kapanış dahil olsun.\n5. Teknik terimleri ilk kullanımda açıkla. Sayı, ölçü, standart, mevzuat ve prosedürleri yalnızca slayt kaynağının desteklediği biçimde aktar. Belirsizliği [DOĞRULANMALI] diye işaretle.\n6. Metin yapay sesle okunmaya uygun olsun: kısa/orta uzunlukta cümleler, doğru noktalama, kısaltmaların okunuşu ve telaffuzu zor terimler için parantez içinde okunuş önerisi.\n7. Slayt başına tahmini süre ve kelime sayısı, ayrıca toplam süre/kelime tahmini ver. Hedef süreye ulaşmak için tekrar veya kaynak dışı bilgi ekleme.\n\nÇIKTI:\nA) Slayt başına süre ve kelime planı\nB) Slayt 1'den son slayta kadar ayrı seslendirme metinleri\nC) Tek parça birleştirilmiş seslendirme metni\nD) Telaffuz sözlüğü ve seslendirme notları\nE) Süre kontrolü ve uzman/kaynak doğrulaması gereken noktalar\n\nSlayt kaynağındaki içerik yetersizse bunu açıkça söyle; boşlukları tahminle doldurma.';
 el('svVoiceOutput').value=prompt;say('svVoiceStatus','Slayt bazlı seslendirme promptu hazır. Hedef yaklaşık '+words+' kelime / '+minutes+' dakika.');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
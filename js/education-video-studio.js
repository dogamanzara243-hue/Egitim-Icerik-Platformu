(function(){
'use strict';
var rootId='educationVideoStudio', scenes=[], audioUrl='', audioCtx=null, mediaSource=null, renderedUrl='', selectedCourse=null, selectedModule=null, selectedLesson=null;
function el(id){return document.getElementById(id)}
function db(){return window.platformDB}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function say(id,msg){if(el(id))el(id).textContent=msg}
function download(name,data,type){var a=document.createElement('a'),u=URL.createObjectURL(new Blob([data],{type:type||'text/plain;charset=utf-8'}));a.href=u;a.download=name;a.click();setTimeout(function(){URL.revokeObjectURL(u)},1500)}
function selected(){return {course:(el('evCourse')&&el('evCourse').selectedOptions[0]&&el('evCourse').selectedOptions[0].text)||'',module:(el('evModule')&&el('evModule').selectedOptions[0]&&el('evModule').selectedOptions[0].text)||'',lesson:(el('evLesson')&&el('evLesson').selectedOptions[0]&&el('evLesson').selectedOptions[0].text)||''}}
function show(){document.querySelectorAll('.layout>main .panel').forEach(function(p){p.classList.remove('active')});el(rootId).classList.add('active');document.querySelectorAll('[data-pw],[data-media-page],[data-slide-page],[data-ev-page]').forEach(function(b){b.classList.toggle('active',b.dataset.evPage==='studio')});if(!el('evCourse').options.length||el('evCourse').options.length===1)loadCourses()}
function init(){
 var nav=document.querySelector('.layout>nav'),main=document.querySelector('.layout>main');if(!nav||!main||el(rootId))return;
 var holder=el('mediaProductionNav');
 if(holder){holder.insertAdjacentHTML('beforeend','<button type="button" data-ev-page="studio">🎞️ <span>Eğitim videosu oluştur</span></button>')}
 else{nav.insertAdjacentHTML('beforeend','<div class="nav-group"><details open><summary>VİDEO ÜRETİMİ</summary><button type="button" data-ev-page="studio">🎞️ <span>Eğitim videosu oluştur</span></button></details></div>')}
 main.insertAdjacentHTML('beforeend',
 '<section class="panel" id="'+rootId+'">'+
 '<div class="card"><span class="tag">Aşama 1 · Görsel planı</span><h2>Eğitime uygun görsel promptları hazırla</h2><p class="hint">Eğitim, modül ve dersi seç; kaç görsel istediğini belirle. Sistem her görsel için ayrı, sıralı ve aynı görsel anlatım dilini koruyan promptlar oluşturur. Promptları başka bir yapay zekâ aracında kullanıp görselleri buraya yükleyebilirsin.</p>'+
 '<div class="grid"><div><label>Eğitim</label><select id="evCourse"><option value="">Eğitim seçin</option></select></div><div><label>Modül</label><select id="evModule"><option value="">Önce eğitim seçin</option></select></div></div><label>Ders</label><select id="evLesson"><option value="">Önce modül seçin</option></select>'+
 '<div class="grid"><div><label>Görsel sayısı</label><input id="evCount" type="number" min="1" max="50" value="8"></div><div><label>Görsel tarzı</label><select id="evStyle"><option>Gerçekçi, belgesel ve akademik</option><option>Kurumsal eğitim infografiği</option><option>3D teknik illüstrasyon</option><option>Fotogerçekçi sinematik eğitim</option><option>Sade vektörel eğitim çizimi</option></select></div></div>'+
 '<label>Özel görsel talimatı (isteğe bağlı)</label><textarea id="evVisualNotes" placeholder="Örn. Her görselde aynı renk paleti ve aynı karakter/ekipman devam etsin."></textarea>'+
 '<button class="btn primary full" id="evMakePrompts">Görsel promptlarını oluştur</button><label>Görsel üretim promptları</label><textarea id="evPromptOut" class="output" placeholder="Her sahne için ayrı prompt burada oluşacak..."></textarea><div class="rowbtn"><button class="btn soft" id="evCopyPrompts">Promptları kopyala</button><button class="btn soft" id="evDownloadPrompts">TXT indir</button></div><p class="hint" id="evPromptStatus"></p></div>'+
 '<div class="card"><span class="tag">Aşama 2 · Konuşma metni</span><h2>Seslendirme metnini hazırla</h2><p class="hint">Dersin içeriğine göre seslendirme metni oluşturmak için prompt hazırlayabilir veya kendi metnini doğrudan yazıp/yapıştırabilirsin. Hazırladığın metni TXT olarak indirebilirsin.</p>'+
 '<div class="grid"><div><label>Hedef seslendirme süresi (dakika)</label><input id="evMinutes" type="number" min="1" max="180" value="5"></div><div><label>Anlatım tarzı</label><select id="evNarrationStyle"><option>Doğal, akıcı ve öğretici</option><option>Resmî ve kurumsal</option><option>Sakin, açıklayıcı ve anlaşılır</option><option>Teknik, ciddi ve ayrıntılı</option></select></div></div>'+
 '<button class="btn primary full" id="evMakeScriptPrompt">Konuşma metni hazırlama promptunu oluştur</button><label>Metin hazırlama promptu</label><textarea id="evScriptPrompt" class="output" placeholder="Konuşma metni hazırlama promptu burada..."></textarea><div class="rowbtn"><button class="btn soft" id="evCopyScriptPrompt">Promptu kopyala</button><button class="btn soft" id="evDownloadScriptPrompt">Promptu TXT indir</button></div>'+
 '<label>Seslendirmede okunacak nihai konuşma metni</label><textarea id="evScriptText" class="large" placeholder="Yapay zekâda hazırladığın veya kendi yazdığın konuşma metnini buraya yapıştır..."></textarea><div class="rowbtn"><button class="btn soft" id="evDownloadScript">Konuşma metnini TXT indir</button></div><div class="grid"><div><label>Yapay ses</label><select id="evTtsVoice"><option value="coral">Coral · Türkçe için doğal</option><option value="alloy">Alloy · Dengeli</option><option value="sage">Sage · Sakin</option><option value="marin">Marin · Akıcı</option><option value="cedar">Cedar · Tok</option><option value="verse">Verse · Anlatıcı</option></select></div><div><label>Konuşma hızı</label><select id="evTtsSpeed"><option value="0.85">Yavaş</option><option value="1" selected>Normal</option><option value="1.1">Akıcı</option></select></div></div><button class="btn primary full" id="evGenerateAudio">Yapay zekâ ile MP3 seslendir</button><p class="hint" id="evTtsStatus">MP3 üretimi için Supabase Edge Function ve OPENAI_API_KEY kurulumu gerekir.</p><audio id="evTtsPreview" controls style="display:none;width:100%"></audio><div class="rowbtn" id="evTtsDownloadRow" style="display:none"><a class="btn soft" id="evTtsDownload" download="egitim-seslendirme.mp3">MP3 dosyasını indir</a></div><p class="hint" id="evScriptStatus"></p></div>'+
 '<div class="card"><span class="tag">Aşama 3 · Dosyaları yükle ve sırala</span><h2>Görselleri ve ses dosyasını ekle</h2><p class="hint">Görselleri toplu seçebilirsin. Yükleme sırasına göre listelenir; yukarı/aşağı düğmeleriyle sıralamayı değiştir. Her sahnenin ekranda kalma süresini ayarlayabilirsin.</p>'+
 '<label>Görseller (PNG, JPG, WEBP)</label><input id="evImages" type="file" accept="image/png,image/jpeg,image/webp" multiple><div id="evSceneList" class="ev-scene-list"><p class="hint">Henüz görsel eklenmedi.</p></div>'+
 '<label>Seslendirme dosyası (MP3, WAV, M4A veya tarayıcının desteklediği ses formatı)</label><input id="evAudio" type="file" accept="audio/*"><p class="hint" id="evAudioStatus">Henüz ses dosyası seçilmedi.</p>'+
 '<div class="grid"><div><label>Video çözünürlüğü</label><select id="evResolution"><option value="1280x720">HD · 1280 × 720</option><option value="1920x1080">Full HD · 1920 × 1080</option></select></div><div><label>Görsel geçişi</label><select id="evTransition"><option value="fade">Yumuşak kararma / açılma</option><option value="cut">Doğrudan geçiş</option></select></div></div>'+
 '<div class="notice">Video oluşturma bu tarayıcıda yapılır. İlk sürüm, tarayıcı desteğine göre WebM video üretir; MP4 garantisi vermez. Ses ve görseller bu işlem sırasında tarayıcıda işlenir. Büyük dosyalarda işlem süresi ve bellek ihtiyacı artabilir.</div>'+
 '<button class="btn primary full" id="evRender">Görselleri ve sesi birleştir, videoyu oluştur</button><p id="evRenderStatus" class="hint" aria-live="polite"></p><div id="evVideoResult" style="display:none"><video id="evPreview" controls playsinline style="width:100%;max-height:420px;background:#111;border-radius:10px"></video><div class="rowbtn"><a class="btn primary" id="evDownloadVideo" download="egitim-videosu.webm">Videoyu indir (WebM)</a></div></div></div>'+
 '<div class="notice">Eğitim içeriğinde kullanılan görsel ve konuşma metinleri, özellikle teknik veya yüksek riskli konularda, yetkili uzman tarafından kontrol edilmelidir. Gizli, kişisel veya operasyonel hassas bilgileri harici yapay zekâ araçlarına yükleme.</div></section>');
 nav.addEventListener('click',function(e){var b=e.target.closest('[data-ev-page]');if(b){e.preventDefault();show() }});
 el('evCourse').addEventListener('change',function(){loadModules(this.value)});
 el('evModule').addEventListener('change',function(){loadLessons(this.value)});
 el('evMakePrompts').onclick=makePrompts;el('evCopyPrompts').onclick=function(){copy('evPromptOut','evPromptStatus')};el('evDownloadPrompts').onclick=function(){download('egitim-gorsel-promptlari.txt',el('evPromptOut').value)};
 el('evMakeScriptPrompt').onclick=makeScriptPrompt;el('evCopyScriptPrompt').onclick=function(){copy('evScriptPrompt','evScriptStatus')};el('evDownloadScriptPrompt').onclick=function(){download('konusma-metni-hazirlama-promptu.txt',el('evScriptPrompt').value)};
 el('evDownloadScript').onclick=function(){if(!el('evScriptText').value.trim())return say('evScriptStatus','Önce konuşma metnini gir.');download('egitim-seslendirme-metni.txt',el('evScriptText').value)};el('evGenerateAudio').onclick=generateAudio;
 el('evImages').addEventListener('change',addImages);el('evAudio').addEventListener('change',addAudio);el('evRender').onclick=renderVideo;
 loadCourses();
}
async function loadCourses(){
 var d=db();if(!d)return say('evPromptStatus','Eğitim listesini almak için platform oturumu gerekli.');
 var r=await d.from('courses').select('*').order('created_at',{ascending:false});if(r.error)return say('evPromptStatus','Eğitimler alınamadı: '+r.error.message);
 el('evCourse').innerHTML='<option value="">Eğitim seçin</option>'+(r.data||[]).map(function(c){return '<option value="'+esc(c.id)+'">'+esc(c.title)+'</option>'}).join('');
}
async function loadModules(id){
 var s=el('evModule'),l=el('evLesson');s.innerHTML='<option value="">Modül seçin</option>';l.innerHTML='<option value="">Ders seçin</option>';if(!id)return;
 var r=await db().from('modules').select('*').eq('course_id',id).order('module_no');if(r.error)return say('evPromptStatus','Modüller alınamadı: '+r.error.message);
 s.innerHTML='<option value="">Modül seçin</option>'+(r.data||[]).map(function(x){return '<option value="'+esc(x.id)+'">'+esc(x.module_no+'. '+x.title)+'</option>'}).join('');
}
async function loadLessons(id){
 var s=el('evLesson');s.innerHTML='<option value="">Ders seçin</option>';if(!id)return;
 var r=await db().from('lessons').select('*').eq('module_id',id).order('lesson_no');if(r.error)return say('evPromptStatus','Dersler alınamadı: '+r.error.message);
 s.innerHTML='<option value="">Ders seçin</option>'+(r.data||[]).map(function(x){return '<option value="'+esc(x.id)+'">'+esc(x.lesson_no+'. '+x.title)+'</option>'}).join('');
}
async function lessonData(){
 var c=el('evCourse').value,m=el('evModule').value,l=el('evLesson').value;if(!c||!m||!l)return null;
 var results=await Promise.all([db().from('courses').select('*').eq('id',c).single(),db().from('modules').select('*').eq('id',m).single(),db().from('lessons').select('*').eq('id',l).single()]);
 if(results.some(function(x){return x.error}))return null;return {course:results[0].data,module:results[1].data,lesson:results[2].data};
}
function contextText(x){return ['EĞİTİM: '+(x.course.title||''),'HEDEF KİTLE: '+(x.course.audience||'Belirtilmemiş'),'EĞİTİM AMACI: '+(x.course.purpose||''),'MODÜL: '+(x.module.title||''),'DERS: '+(x.lesson.title||''),'DERS ÖZETİ: '+(x.lesson.summary||''),'DERS İÇERİĞİ: '+(x.lesson.content||''),'ÖĞRENME KAZANIMLARI: '+JSON.stringify(x.lesson.learning_objectives||[]),'EĞİTMEN NOTLARI: '+(x.lesson.instructor_notes||''),'KONUŞMA METNİ KAYDI: '+(x.lesson.narration_script||'')].join('\n')}
async function makePrompts(){
 var count=Math.max(1,Math.min(50,parseInt(el('evCount').value,10)||8));el('evCount').value=count;
 var x=await lessonData();if(!x)return say('evPromptStatus','Önce eğitim, modül ve ders seç.');var style=el('evStyle').value,notes=el('evVisualNotes').value.trim();
 var storyboard=Array.isArray(x.lesson.storyboard)?x.lesson.storyboard:[],objectives=Array.isArray(x.lesson.learning_objectives)?x.lesson.learning_objectives:[],terms=Array.isArray(x.lesson.key_terms)?x.lesson.key_terms:[],paragraphs=String(x.lesson.content||x.lesson.summary||x.lesson.title||'').split(/[\n.!?]+/).map(function(v){return v.trim()}).filter(function(v){return v.length>28});
 var topics=[];for(var j=0;j<count;j++){var b=storyboard[j],o=objectives[j],t=terms[j];topics.push(b?(b.title||b.visual||b.narration||JSON.stringify(b)):o?(typeof o==='string'?o:JSON.stringify(o)):t?(typeof t==='string'?t:(t.term||t.definition||JSON.stringify(t))):paragraphs[j%Math.max(1,paragraphs.length)]||x.lesson.title)}
 var out='EĞİTİM İÇİN GÖRSEL ÜRETİM GÖREVİ\n\n'+contextText(x)+'\n\nGENEL GÖRSEL DİLİ\n- Toplam görsel sayısı: '+count+'.\n- Görsel tarzı: '+style+'.\n- Tüm görseller aynı eğitim videosunun parçaları gibi görünmeli; renk paleti, ışık, gerçekçilik seviyesi ve görsel dil tutarlı olmalı.\n- Her görsel 16:9 yatay kadrajda, yüksek çözünürlüklü ve tek başına anlaşılır olmalı.\n- Görselin içine yazı, başlık, altyazı, logo, filigran veya anlamsız harf ekleme. Metinler videoda ayrıca kullanılacak.\n- Eğitim içeriğine sadık kal; kaynakta olmayan olay, ekipman veya teknik ayrıntı uydurma.\n- İnsan figürleri gerekiyorsa saygılı, gerçekçi ve eğitim bağlamına uygun tasvir et.\n- Her prompt farklı bir sahneyi temsil etmeli; karakter, ortam ve renk paleti sürekliliğini koru.\n- Hassas veya yüksek riskli uygulamaları gösteren görsellerde yalnızca güvenli, genel ve uzman gözetimini vurgulayan eğitim temsilleri kullan.\n'+(notes?'- Kullanıcının özel talimatı: '+notes+'\n':'')+'\nAŞAĞIDAKİ HER SAHNE İÇİN AYRI GÖRSEL ÜRET. Sıra numaralarını koru. Her prompt tek bir görsel oluşturmalı; kolaj veya çok panelli görsel üretme.\n\n';
 for(var i=1;i<=count;i++){var topic=topics[i-1];out+='GÖRSEL '+i+' / '+count+'\nSahne amacı: '+topic+'\nGörsel promptu: '+topic+' konusunu '+style.toLocaleLowerCase('tr-TR')+' tarzında, eğitim videosunun '+i+'. sahnesi olarak tek bir yatay 16:9 görselde anlat. Ana özneyi ve ortamı net tanımla; sahne önceki/sonraki görsellerin aynı eğitim serisine ait olduğunu hissettirsin. Konu dışı ayrıntı ekleme. Yazı, logo, filigran, kolaj veya çoklu panel kullanma.\n\n'}
 el('evPromptOut').value=out;say('evPromptStatus',count+' adet numaralı görsel promptu hazırlandı.');el('evPromptOut').scrollIntoView({behavior:'smooth',block:'center'});
}
async function makeScriptPrompt(){
 var x=await lessonData();if(!x)return say('evScriptStatus','Önce eğitim, modül ve ders seç.');
 var mins=Math.max(1,Math.min(180,Number(el('evMinutes').value)||5));
 var p='GÖREV: Aşağıdaki ders için '+mins+' dakika civarında, doğal biçimde seslendirilebilecek Türkçe konuşma metni yaz.\nANLATIM TARZI: '+el('evNarrationStyle').value+'\n\n'+contextText(x)+'\n\nKURALLAR:\n- Metin giriş, açıklayıcı gelişme ve kısa sonuç bölümlerinden oluşsun.\n- Cümleler konuşma dilinde akıcı, açık ve doğru olsun; gereksiz tekrar ve yapay ifadeler kullanma.\n- Kısaltmaları ilk geçtiği yerde açıkla. Teknik terimleri anlaşılır biçimde tanımla.\n- Kaynakta bulunmayan bilgi, istatistik, olay veya teknik ayrıntı uydurma.\n- Görsel sahneleri için [GÖRSEL 1], [GÖRSEL 2] biçiminde yer tutucular ekle; toplam sahne sayısı '+(parseInt(el('evCount').value,10)||8)+' olsun.\n- Yüksek riskli teknik konularda uygulamalı talimat vermek yerine güvenli eğitim çerçevesini ve yetkili eğitmen/kurum prosedürlerinin önemini vurgula.\n- Sadece seslendirilecek nihai metni üret; metin dışında açıklama yazma.';
 el('evScriptPrompt').value=p;say('evScriptStatus','Konuşma metni hazırlama promptu oluşturuldu.');
}
function copy(id,status){var t=el(id).value;if(!t)return say(status,'Önce metin oluştur.');if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(function(){say(status,'Panoya kopyalandı.')}).catch(function(){el(id).select();say(status,'Metni seçip kopyalayabilirsin.')});else{el(id).select();try{document.execCommand('copy');say(status,'Panoya kopyalandı.')}catch(e){say(status,'Metni seçip kopyalayabilirsin.')}}}
function addImages(e){
 Array.from(e.target.files||[]).forEach(function(file){if(!/^image\/(png|jpeg|webp)$/.test(file.type))return;var url=URL.createObjectURL(file),img=new Image();img.onload=function(){scenes.push({file:file,url:url,img:img,duration:5,caption:''});renderSceneList()};img.onerror=function(){URL.revokeObjectURL(url)};img.src=url});
 e.target.value='';
}
function renderSceneList(){
 var box=el('evSceneList');if(!scenes.length){box.innerHTML='<p class="hint">Henüz görsel eklenmedi.</p>';return}
 box.innerHTML=scenes.map(function(s,i){return '<div class="ev-scene"><img src="'+s.url+'" alt="Sahne '+(i+1)+'"><div class="ev-scene-info"><b>Görsel '+(i+1)+'</b><span class="hint">'+esc(s.file.name)+'</span><label>Süre (saniye)<input type="number" min="1" max="120" value="'+s.duration+'" data-duration="'+i+'"></label><label>Sahne altyazısı (isteğe bağlı)<textarea rows="2" maxlength="180" data-caption="'+i+'" placeholder="Bu sahnede ekranda görünecek kısa açıklama">'+esc(s.caption||'')+'</textarea></label><div class="rowbtn"><button type="button" class="btn soft" data-up="'+i+'" '+(i===0?'disabled':'')+'>↑</button><button type="button" class="btn soft" data-down="'+i+'" '+(i===scenes.length-1?'disabled':'')+'>↓</button><button type="button" class="btn danger" data-remove="'+i+'">Sil</button></div></div></div>'}).join('');
 box.querySelectorAll('[data-up]').forEach(function(b){b.onclick=function(){var i=+b.dataset.up;if(i>0){var t=scenes[i-1];scenes[i-1]=scenes[i];scenes[i]=t;renderSceneList()}}});
 box.querySelectorAll('[data-down]').forEach(function(b){b.onclick=function(){var i=+b.dataset.down;if(i<scenes.length-1){var t=scenes[i+1];scenes[i+1]=scenes[i];scenes[i]=t;renderSceneList()}}});
 box.querySelectorAll('[data-remove]').forEach(function(b){b.onclick=function(){var s=scenes.splice(+b.dataset.remove,1)[0];URL.revokeObjectURL(s.url);renderSceneList()}});
 box.querySelectorAll('[data-duration]').forEach(function(inp){inp.onchange=function(){scenes[+inp.dataset.duration].duration=Math.max(1,Math.min(120,Number(inp.value)||5));inp.value=scenes[+inp.dataset.duration].duration}});\n box.querySelectorAll('[data-caption]').forEach(function(inp){inp.oninput=function(){scenes[+inp.dataset.caption].caption=inp.value}});
}
function addAudio(e){
 var f=e.target.files&&e.target.files[0];if(!f)return;if(audioUrl)URL.revokeObjectURL(audioUrl);audioUrl=URL.createObjectURL(f);
 var a=new Audio();a.preload='metadata';a.onloadedmetadata=function(){say('evAudioStatus',f.name+' · '+Math.round(a.duration)+' saniye · ses dosyası hazır.');a.src='';};a.onerror=function(){say('evAudioStatus','Ses dosyası okunamadı veya tarayıcı formatı desteklemiyor.')};a.src=audioUrl;
}
function drawCover(ctx,img,w,h,alpha){var scale=Math.max(w/img.width,h/img.height),sw=w/scale,sh=h/scale,sx=(img.width-sw)/2,sy=(img.height-sh)/2;ctx.save();ctx.globalAlpha=alpha==null?1:alpha;ctx.drawImage(img,sx,sy,sw,sh,0,0,w,h);ctx.restore()}\nfunction drawCaption(ctx,text,w,h){if(!text)return;var maxWidth=w*.84,lineHeight=Math.round(h*.045),fontSize=Math.max(22,Math.round(h*.034)),words=String(text).split(/\\s+/),lines=[],line='';ctx.save();ctx.font='600 '+fontSize+'px Arial';words.forEach(function(word){var test=line?line+' '+word:word;if(ctx.measureText(test).width>maxWidth&&line){lines.push(line);line=word}else line=test});if(line)lines.push(line);lines=lines.slice(0,3);var boxH=lines.length*lineHeight+fontSize,y=h-Math.round(h*.06)-boxH;ctx.fillStyle='rgba(0,0,0,.68)';ctx.fillRect(w*.06,y-fontSize*.45,w*.88,boxH+fontSize*.8);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='top';lines.forEach(function(t,i){ctx.fillText(t,w/2,y+i*lineHeight,maxWidth)});ctx.restore()}
async function generateAudio(){
 var textValue=el('evScriptText').value.trim(),d=db();
 if(!textValue)return say('evTtsStatus','Önce seslendirilecek konuşma metnini gir.');
 if(!d)return say('evTtsStatus','Önce platform hesabınla giriş yap ve Supabase bağlantısını kontrol et.');
 if(textValue.length>12000)return say('evTtsStatus','Tek seferde en fazla 12.000 karakter seslendirilebilir. Metni bölümlere ayır.');
 var btn=el('evGenerateAudio');btn.disabled=true;say('evTtsStatus','Yapay ses oluşturuluyor. Metnin uzunluğuna göre biraz sürebilir.');
 try{
  var result=await d.functions.invoke('generate-speech',{body:{text:textValue,voice:el('evTtsVoice').value,speed:Number(el('evTtsSpeed').value)||1},responseType:'blob'});
  if(result.error)throw result.error;
  var blob=result.data instanceof Blob?result.data:new Blob([result.data],{type:'audio/mpeg'});
  if(!blob.size)throw new Error('Ses servisi boş dosya döndürdü.');
  if(audioUrl)URL.revokeObjectURL(audioUrl);
  audioUrl=URL.createObjectURL(blob);
  var preview=el('evTtsPreview');preview.src=audioUrl;preview.style.display='block';
  el('evTtsDownload').href=audioUrl;el('evTtsDownloadRow').style.display='flex';
  say('evTtsStatus','MP3 hazır · '+(blob.size/1024).toFixed(0)+' KB. Bu ses video oluşturma aşamasında otomatik kullanılacak.');
  say('evAudioStatus','Yapay zekâ ile oluşturulan MP3 hazır; video üretiminde kullanılacak.');
 }catch(err){say('evTtsStatus','MP3 oluşturulamadı: '+(err&&err.message||'Bilinmeyen hata')+'. Supabase Edge Function dağıtımını ve OPENAI_API_KEY ayarını kontrol et.')}
 finally{btn.disabled=false}
}
function renderVideo(){
 if(!scenes.length)return say('evRenderStatus','Önce en az bir görsel yükle.');
 if(!audioUrl)return say('evRenderStatus','Önce seslendirme dosyası yükle.');
 if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return say('evRenderStatus','Bu tarayıcı video kaydını desteklemiyor. Güncel Chrome veya Edge deneyin.');
 var parts=el('evResolution').value.split('x').map(Number),w=parts[0],h=parts[1],canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;var ctx=canvas.getContext('2d');
 var audio=new Audio();audio.src=audioUrl;audio.preload='auto';
 audio.dataset.started='';audio.onloadedmetadata=function(){if(audio.dataset.started)return;audio.dataset.started='1';startRecording(audio,canvas,ctx,w,h)};
 audio.onerror=function(){say('evRenderStatus','Ses dosyası açılamadı. MP3 veya WAV deneyin.')};
 audio.oncanplay=function(){if(!audio.dataset.started){audio.dataset.started='1';startRecording(audio,canvas,ctx,w,h)}};
 say('evRenderStatus','Ses dosyası hazırlanıyor...');audio.load();
}
async function startRecording(audio,canvas,ctx,w,h){
 var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return say('evRenderStatus','Tarayıcı ses birleştirmeyi desteklemiyor.');
 try{
 if(!audioCtx)audioCtx=new AC();if(audioCtx.state==='suspended')await audioCtx.resume();
 if(mediaSource){try{mediaSource.disconnect()}catch(e){}}
 mediaSource=audioCtx.createMediaElementSource(audio);var dest=audioCtx.createMediaStreamDestination();mediaSource.connect(dest);mediaSource.connect(audioCtx.destination);
 var stream=canvas.captureStream(30);dest.stream.getAudioTracks().forEach(function(t){stream.addTrack(t)});
 var mime=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(function(t){return MediaRecorder.isTypeSupported(t)});
 if(!mime)return say('evRenderStatus','Bu tarayıcı uygun WebM video kodlayıcısı sunmuyor.');
 var recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:4500000}),chunks=[];
 recorder.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data)};
 recorder.onerror=function(){say('evRenderStatus','Video oluşturulurken tarayıcı kayıt hatası oluştu.')};
 recorder.onstop=function(){var blob=new Blob(chunks,{type:mime});if(renderedUrl)URL.revokeObjectURL(renderedUrl);renderedUrl=URL.createObjectURL(blob);el('evPreview').src=renderedUrl;el('evDownloadVideo').href=renderedUrl;el('evVideoResult').style.display='block';say('evRenderStatus','Video hazır. Dosya boyutu: '+(blob.size/1024/1024).toFixed(1)+' MB. WebM olarak indirebilirsin.');stream.getTracks().forEach(function(t){t.stop()})};
 var durations=scenes.map(function(s){return s.duration*1000}),total=durations.reduce(function(a,b){return a+b},0),audioMs=Number.isFinite(audio.duration)?audio.duration*1000:0,runMs=Math.max(total,audioMs);
 var start=performance.now();recorder.start(250);await audio.play();
 function frame(now){
 var elapsed=now-start,offset=0,index=0;
 while(index<durations.length-1&&elapsed>=offset+durations[index]){offset+=durations[index];index++}
 if(index>=scenes.length)index=scenes.length-1;
 var local=elapsed-offset,fade=el('evTransition').value==='fade'?Math.min(650,durations[index]/4):0,alpha=1;
 if(fade&&local<fade)alpha=local/fade;else if(fade&&durations[index]-local<fade)alpha=Math.max(0,(durations[index]-local)/fade);
 ctx.fillStyle='#101820';ctx.fillRect(0,0,w,h);drawCover(ctx,scenes[index].img,w,h,alpha);drawCaption(ctx,scenes[index].caption,w,h);
 if(elapsed<runMs){say('evRenderStatus','Video oluşturuluyor: %'+Math.min(99,Math.floor(elapsed/runMs*100))+' · '+(index+1)+'/'+scenes.length+' görsel');requestAnimationFrame(frame)}
 else{try{audio.pause()}catch(e){};recorder.stop()}
 }
 requestAnimationFrame(frame);
 }catch(err){say('evRenderStatus','Video oluşturulamadı: '+(err&&err.message||'Tarayıcı hatası'))}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
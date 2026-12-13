(function(){
'use strict';
var groups=[
 {title:'Eğitim Tasarımı',pages:['educationWizard','setup','master','modules']},
 {title:'İçerik ve Medya Üretimi',pages:['aiWorkflow','research','documents','video','portal']},
 {title:'Eğitim Yönetimi',pages:['courseManagement','lessons','resources','questions','announcements']},
 {title:'Onay ve Yayın',pages:['adminContentReview','approvedImport']},
 {title:'Arşiv',pages:['archive']}
];
var labels={home:'Ana Ekran',educationWizard:'Yeni Eğitim Oluştur',setup:'Eğitim Bilgileri',master:'Tam Eğitim Promptu',modules:'Modüller',research:'Kaynak Kontrolü',documents:'Word / PDF',video:'Video / NotebookLM',aiWorkflow:'Yapay Zekâ İçerik Aktarımı',courseManagement:'Kurs Yönetimi',lessons:'Dersler',resources:'Kaynaklar',questions:'Sınav Soruları',announcements:'Duyurular',portal:'Portal Aktarımı',adminContentReview:'Yönetici İncelemesi',approvedImport:'Onaylı İçerik Aktarımı',archive:'İçerik Arşivi'};
function setup(){
 var nav=document.querySelector('.layout > nav'),header=document.querySelector('header');
 if(!nav||nav.dataset.grouped==='true')return;
 var buttons=Array.from(nav.querySelectorAll(':scope > button[data-page]'));
 if(!buttons.length)return;
 var byPage={};buttons.forEach(function(b){byPage[b.dataset.page]=b;b.title=labels[b.dataset.page]||b.textContent.trim()});
 nav.innerHTML='<div class="sidebar-top"><span class="sidebar-brand">MENÜ</span><button type="button" id="sidebarCollapse" aria-label="Menüyü daralt" title="Menüyü daralt">‹</button></div>';
 var home=byPage.home;if(home){home.classList.add('sidebar-home');nav.appendChild(home)}
 groups.forEach(function(g,i){
  var section=document.createElement('details');section.className='nav-group';section.open=false;
  var summary=document.createElement('summary');summary.textContent=g.title;section.appendChild(summary);
  g.pages.forEach(function(id){if(byPage[id]){var b=byPage[id];b.classList.add('sidebar-link');b.querySelector('span')&&(b.querySelector('span').textContent=labels[id]||b.querySelector('span').textContent);section.appendChild(b);delete byPage[id]}});
  if(section.querySelector('button'))nav.appendChild(section);
 });
 Object.keys(byPage).forEach(function(id){nav.appendChild(byPage[id])});
 nav.dataset.grouped='true';
 var toggle=document.createElement('button');toggle.type='button';toggle.id='sidebarToggle';toggle.className='sidebar-mobile-toggle';toggle.setAttribute('aria-label','Menüyü aç veya kapat');toggle.innerHTML='<span aria-hidden="true">☰</span> Menü';
 header.insertBefore(toggle,header.firstChild);
 var backdrop=document.createElement('button');backdrop.type='button';backdrop.id='sidebarBackdrop';backdrop.setAttribute('aria-label','Menüyü kapat');document.body.appendChild(backdrop);
 function mobile(){return window.matchMedia('(max-width: 760px)').matches}
 function closeMobile(){document.body.classList.remove('sidebar-open');toggle.setAttribute('aria-expanded','false')}
 function toggleMenu(){if(mobile()){var open=document.body.classList.toggle('sidebar-open');toggle.setAttribute('aria-expanded',String(open))}else{document.body.classList.toggle('sidebar-collapsed');toggle.setAttribute('aria-expanded',String(!document.body.classList.contains('sidebar-collapsed')))}}
 toggle.onclick=toggleMenu;
 E('sidebarCollapse').onclick=toggleMenu;
 backdrop.onclick=closeMobile;
 nav.addEventListener('click',function(ev){
  var b=ev.target.closest('button[data-page]');if(!b)return;
  var group=b.closest('details');if(group)group.open=true;
  nav.querySelectorAll('button[data-page]').forEach(function(x){x.classList.toggle('active',x===b)});
  if(mobile())closeMobile();
 });
 window.addEventListener('resize',function(){if(!mobile())closeMobile();else document.body.classList.remove('sidebar-collapsed')});
}
function E(id){return document.getElementById(id)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup();
})();
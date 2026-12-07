
/* ── v2: hero quick start, Bella, gallery arrows, reels, mobile bar ── */
function heroStart(project){
  openWizard('Hero Quick Start', project);
  if(project!=='Other')nextStep(2);
  else setTimeout(()=>document.getElementById('projectOther')?.focus({preventScroll:true}),400);
}
function openBella(){
  if(window.StoneChatWidget){window.StoneChatWidget.open();return}
  window.location.href='tel:+15512928353';
}
function scrollGallery(dir){
  const el=document.getElementById('galScroll');if(!el)return;
  const card=el.querySelector('.g-img');
  const step=card?card.getBoundingClientRect().width+12:320;
  el.scrollBy({left:dir*step*2,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
(function reels(){
  const vids=[...document.querySelectorAll('.reel video[data-src]')];
  if(!vids.length)return;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const load=v=>{if(!v.src){v.src=v.dataset.src}};
  if(reduce||!('IntersectionObserver' in window))return;
  const io=new IntersectionObserver(entries=>entries.forEach(e=>{
    const v=e.target;
    if(e.isIntersecting){load(v);v.play().catch(()=>{})}
    else v.pause();
  }),{threshold:.35});
  vids.forEach(v=>io.observe(v));
})();
(function mobileBar(){
  const bar=document.getElementById('mbar');if(!bar)return;
  document.body.classList.add('has-mbar');
  const hero=document.getElementById('home');
  const wizard=document.getElementById('wizard-section');
  let wizardVisible=false;
  if('IntersectionObserver' in window&&wizard){
    new IntersectionObserver(es=>{wizardVisible=es[0].isIntersecting;update()},{threshold:.15}).observe(wizard);
  }
  function update(){
    const past=hero?hero.getBoundingClientRect().bottom<0:scrollY>500;
    bar.classList.toggle('show',past&&!wizardVisible);
  }
  addEventListener('scroll',update,{passive:true});
  update();
})();
document.querySelectorAll('[data-year]').forEach(el=>{el.textContent=new Date().getFullYear()});

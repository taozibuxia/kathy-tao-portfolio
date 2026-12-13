(() => {
  const nav = document.querySelector('.contents');
  const toggle = nav.querySelector('button');
  const mobile = matchMedia('(max-width:900px)');
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map(a => document.querySelector(a.hash));
  const header = document.querySelector('.mast');
  function size() { nav.style.setProperty('--top',header.offsetHeight+'px'); }
  size();
  new ResizeObserver(size).observe(header);
  function open(value) { toggle.setAttribute('aria-expanded',String(value)); }
  toggle.addEventListener('click',()=>open(toggle.getAttribute('aria-expanded')==='false'));
  document.addEventListener('click',e=>{ if (!toggle.contains(e.target)) open(false); });
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape' && toggle.getAttribute('aria-expanded')==='true') {
      open(false);toggle.focus();
    }
  });
  nav.addEventListener('focusout',e=>{if(e.relatedTarget && !nav.contains(e.relatedTarget))open(false)});
  mobile.addEventListener('change',()=>open(false));
  let last = -1, queued = false;
  function update() {
    queued=false;
    let current=0;
    sections.forEach((section,i)=>{
      if(section.getBoundingClientRect().top<=Math.max(170,innerHeight*.31)) current=i;
    });
    if(innerHeight+scrollY>=document.documentElement.scrollHeight-3) current=links.length-1;
    if(last===current)return;
    last=current;
    links.forEach((a,i)=>{
      a.classList.toggle('active',i===current);
      if(i===current)a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
    toggle.querySelector('span').textContent=links[current].textContent;
    if(!mobile.matches && nav.scrollHeight>nav.clientHeight) {
      const a=links[current].getBoundingClientRect(),b=nav.getBoundingClientRect();
      if(a.bottom>b.bottom || a.top<b.top)nav.scrollTop+=a.top-b.top-40;
    }
  }
  function request(){if(!queued){queued=true;requestAnimationFrame(update)}}
  window.addEventListener('scroll',request,{passive:true});
  window.addEventListener('resize',request);
  window.addEventListener('pageshow',request);
  document.addEventListener('toggle',request,true);
  update();
  for (const tabs of document.querySelectorAll('.switch-keys')) {
    const marker=document.createElement('i');
    marker.className='marker';
    function align(){
      const el=tabs.querySelector('[aria-pressed=true]');
      marker.style.width=el.offsetWidth+'px';
      marker.style.height=el.offsetHeight+'px';
      marker.style.transform='translate('+el.offsetLeft+'px,'+el.offsetTop+'px)';
    }
    tabs.append(marker);
    align();
    new ResizeObserver(align).observe(tabs);
    new MutationObserver(align).observe(tabs,{subtree:true,attributes:true,attributeFilter:['aria-pressed']});
  }
  for(const group of document.querySelectorAll('.ideas,.milestones,.release-loop,.pack-art,.notes-grid,.brief-sheet,.releases')){
    [...group.children].forEach((child,i)=>child.style.setProperty('--i',i));
  }
  const enter=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(entry.isIntersecting){entry.target.classList.add('seen');enter.unobserve(entry.target);}
  }),{rootMargin:'0px 0px -4% 0px'});
  document.querySelectorAll('.visual').forEach(node=>enter.observe(node));
})();

// 从页首成果或外部锚点直接阅读功能清单，普通浏览时保持折叠。
(() => {
  const list = document.getElementById('features');
  if (!list) return;
  function reveal(){
    if (location.hash === '#features') list.open = true;
  }
  document.querySelector('a[href="#features"]').addEventListener('click', () => {list.open=true;});
  window.addEventListener('hashchange',reveal);
  reveal();
})();

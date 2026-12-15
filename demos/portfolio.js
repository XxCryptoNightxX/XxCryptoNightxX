const demos = [
  ['scheduler','Interview Scheduler'],['lightbnb','LightBnB'],['jungle','Jungle'],
  ['tweeter','Tweeter'],['tinyapp','TinyApp'],['quote-generator','Quote Generator'],
  ['igdm','IGdm'],['freecodecamp','Web Studio'],
];
const slug = document.body.dataset.demo;
const nav = document.createElement('nav');
nav.className = 'portfolio-nav';
nav.setAttribute('aria-label','Portfolio demos');
const home = document.createElement('a');
home.href = '../'; home.textContent = 'GL / Playground';
const label = document.createElement('label');
const caption = document.createElement('span'); caption.textContent = 'Explore another project';
const select = document.createElement('select'); select.setAttribute('aria-label','Choose a demo');
for (const [value,name] of demos) select.add(new Option(name,value,false,value===slug));
select.addEventListener('change',()=>{ location.href = '../'+select.value+'/'; });
label.append(caption,select); nav.append(home,label); document.body.prepend(nav);

// Search existing rendered lists without changing their app-owned saved data.
const lists = {
  tinyapp: { target:'#links', items:':scope > li', before:'#links', name:'Find a saved link' },
  tweeter: { target:'.feed', items:'#tweets-container article, #sample-feed article', before:'.timeline-header', name:'Search the timeline' },
  'quote-generator': { target:'.collection', items:'.quote-list li', before:'.quote-list', name:'Search your collection' },
};
const config = lists[slug];
if (config) {
  function install() {
    const target=document.querySelector(config.target);
    const before=document.querySelector(config.before);
    if (!target || !before) return false;
    const wrapper=document.createElement('label'); wrapper.className='portfolio-search'; wrapper.textContent=config.name;
    const input=document.createElement('input'); input.type='search'; input.placeholder=config.name; wrapper.append(input);
    const status=document.createElement('p'); status.className='portfolio-results'; status.setAttribute('role','status');
    before.before(wrapper,status);
    function filter() {
      const term=input.value.trim().toLocaleLowerCase();
      const items=[...target.querySelectorAll(config.items)];
      for(const item of items) {
        const content=item.textContent+' '+[...item.querySelectorAll('input')].map(input=>input.value).join(' ');
        item.hidden=!!term && !content.toLocaleLowerCase().includes(term);
      }
      const visible=items.filter(item=>!item.hidden).length;
      const message=term ? `${visible} ${visible===1?'result':'results'}${visible?'':' · Try a different search.'}` : '';
      if(status.textContent!==message) status.textContent=message;
    }
    input.addEventListener('input',filter);
    const observer=new MutationObserver(filter);
    observer.observe(target,{childList:true,subtree:true});
    return true;
  }
  // React's initial render may follow module execution; watch only until mounted.
  if(!install()) {
    const observer=new MutationObserver(()=>{if(install()) observer.disconnect();});
    observer.observe(document.body,{childList:true,subtree:true});
  }
}

const cards=[...document.querySelectorAll('.project-card')];
const search=document.querySelector('#project-search');
let category='all';
function filter() {
  const term=search.value.trim().toLocaleLowerCase();
  for(const card of cards) {
    const match=category==='all'||card.dataset.category===category||(category==='Tools'&&card.dataset.category==='Planning');
    card.hidden=!match||!card.textContent.toLocaleLowerCase().includes(term);
  }
  const count=cards.filter(card=>!card.hidden).length;
  document.querySelector('#project-status').textContent=`${count} ${count===1?'project':'projects'} to explore`;
  document.querySelector('#project-empty').hidden=count>0;
}
search.addEventListener('input',filter);
for(const button of document.querySelectorAll('[data-filter]')) button.addEventListener('click',()=>{
  category=button.dataset.filter;
  for(const item of document.querySelectorAll('[data-filter]')) item.setAttribute('aria-pressed',String(item===button));
  filter();
});
filter();

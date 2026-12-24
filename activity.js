(() => {
  const get = selector => document.querySelector('#github ' + selector);
  const source = 'https://raw.githubusercontent.com/KrishnaKapoor29/KrishnaKapoor29/main/activity.json';
  const sum = values => values.reduce((a,b) => a+b,0);
  const dateLabel = timestamp => new Date(timestamp).toLocaleDateString('en-GB',
    {day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  const create = (parent,tag,text='') => {
    const el=document.createElement(tag);
    el.textContent=text;
    parent.append(el);
    return el;
  };
  function draw(data, fallback) {
    const {counts,languages,commits,repositories,start,updated}=data;
    if (!Array.isArray(counts) || counts.length<350 || counts.length>380 ||
        !counts.every(n=>Number.isInteger(n)&&n>=0) || !languages.length) throw Error('Missing data');
    const day=i=>dateLabel(Date.parse(start)+i*86400000);
    const last=counts.length-1;
    const stats=get('.gh-stats');
    stats.replaceChildren();
    for(const [title,value] of [['Public repos (excl. forks)',repositories],['Contributions · past year',sum(counts)],
       ['Commits · past year',commits],['Active days',counts.filter(Boolean).length]]){
      const item=create(stats,'div');
      create(item,'dt',title);
      create(item,'dd',value.toLocaleString('en'));
    }
    const strip=get('.gh-strip'), key=get('.gh-key');
    strip.replaceChildren();key.replaceChildren();
    const total=sum(languages.map(l=>l.bytes));
    const palette={C:'#84e6c0',HTML:'#ff935f',Python:'#78bef5','C++':'#f885a7',CSS:'#b5a1ff'};
    for(const {name,bytes,color} of languages){
      const part=create(strip,'i'), li=create(key,'li');
      part.style.flexGrow=bytes;
      create(li,'i').style.background=part.style.background=palette[name]||color;
      li.append(name);
      create(li,'b',(100*bytes/total).toFixed(1)+'%');
    }
    const offset=new Date(start).getUTCDay();
    const weeks=[];
    counts.forEach((n,i)=>{const k=Math.floor((i+offset)/7);weeks[k]=(weeks[k]||0)+n});
    const recent=weeks.slice(-12), bars=get('.gh-weeks');
    bars.replaceChildren();
    get('#gh-recent').textContent=sum(counts.slice(-30))+' contributions in 30 days · Last 12 weeks shown';
    recent.forEach((n,i)=>{
      const bar=create(bars,'div');
      bar.style.height=4+94*n/Math.max(1,...recent)+'px';
      if(n)create(bar,'b',n);else bar.style.background='#466863';
      bar.title='Week of '+day((weeks.length-12+i)*7-offset)+' · '+n;
      bar.setAttribute('aria-label',bar.title);
    });
    const map=get('.gh-map svg'), slider=get('input');
    map.setAttribute('preserveAspectRatio','none');
    const max=Math.max(1,...counts);
    map.innerHTML=counts.map((n,i)=>{
      const k=i+offset,x=130+17.8*Math.floor(k/7)-17.8*(k%7),y=65+1.75*Math.floor(k/7)+8*(k%7);
      const h=3+Math.round(50*Math.log1p(n)/Math.log1p(max));
      return '<g data-day="'+i+'" transform="translate('+x+' '+y+')"><title>'+day(i)+' · '+n+'</title>'+
        '<path fill="'+(n?'#289677':'#244643')+'" d="M-17 8l17 2v-'+h+'l-17 -2Z"/>'+
        '<path fill="'+(n?'#46c99b':'#2c5652')+'" d="M0 10l17 -8v-'+h+'l-17 8Z"/>'+
        '<path fill="'+(n?'#8cf1c4':'#39605c')+'" d="M0 -'+h+'l17 2 -17 8 -17 -2Z"/></g>';
    }).join('');
    slider.max=last;
    let selected;
    function select(i){
      if(selected)selected.removeAttribute('style');
      selected=map.children[i];
      selected.style.stroke='#ff945e';
      slider.value=i;
      const label=day(i)+' · '+counts[i]+' contribution'+(counts[i]===1?'':'s');
      slider.setAttribute('aria-valuetext',label);
      get('#gh-day').textContent=label;
    }
    slider.oninput=()=>select(+slider.value);
    map.onpointerover=map.onclick=e=>{
      const cell=e.target.closest('[data-day]');
      if(cell)select(+cell.dataset.day);
    };
    select(counts.lastIndexOf(max)>=0?counts.lastIndexOf(max):last);
    get('#gh-start').textContent=day(0);
    get('#gh-end').textContent=day(last);
    get('#gh-sync').textContent=(fallback?'Saved snapshot':'GitHub · 6-hour refresh')+' · '+dateLabel(updated)+' · '+updated.slice(11,16)+' UTC';
    get('#gh-data').hidden=false;
  }
  async function refresh(){
    for(const url of [source,'activity.json']){
      try{
        if(url!==source && !get('#gh-data').hidden) return;
        const response=await fetch(url,{signal:AbortSignal.timeout?.(7000),cache:'no-cache'});
        if(!response.ok)continue;
        draw(await response.json(),url!==source);
        return;
      }catch{ /* Keep the profile link available even when both requests fail. */ }
    }
  }
  refresh();
  setInterval(refresh,6*60*60*1000);
})();

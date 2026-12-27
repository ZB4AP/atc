(()=>{let nu=1000,q=[],id=0;performance.now=()=>nu;window.requestAnimationFrame=f=>{q.push([++id,f]);return id};window.cancelAnimationFrame=i=>{q=q.filter(x=>x[0]!==i)};
window.stap=(ms,n=1)=>{for(let i=0;i<n;i++){nu+=ms;const l=q;q=[];for(const [,f] of l)f(nu)}};
const W=window.Worker;window.Worker=function(u,o){if(String(u).startsWith('blob:'))return{postMessage(){},terminate(){}};return new W(u,o)};
window.bot=()=>{const l=[...document.querySelectorAll('#lijst .roept')];l[0]?.click();const g=document.querySelector('#knoppen .goed');if(g){g.click();return 1}return 0};})()

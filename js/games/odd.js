GAMES.odd = function(stage,L,done){
  const b=document.createElement('button');b.textContent='odd';b.addEventListener('click',done);stage.append(b);
  idleHint(()=>({tap:b}));
  return ()=>{};
};

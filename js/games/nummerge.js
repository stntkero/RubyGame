GAMES.nummerge = function(stage,L,done){
  const b=document.createElement('button');b.textContent='nummerge';b.addEventListener('click',done);stage.append(b);
  idleHint(()=>({tap:b}));
  return ()=>{};
};

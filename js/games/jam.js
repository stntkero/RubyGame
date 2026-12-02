GAMES.jam = function(stage,L,done){
  const b=document.createElement('button');b.textContent='jam';b.addEventListener('click',done);stage.append(b);
  idleHint(()=>({tap:b}));
  return ()=>{};
};

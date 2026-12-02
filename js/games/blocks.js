GAMES.blocks = function(stage,L,done){
  const b=document.createElement('button');b.textContent='blocks';b.addEventListener('click',done);stage.append(b);
  idleHint(()=>({tap:b}));
  return ()=>{};
};

GAMES.tiles = function(stage,L,done){
  const b=document.createElement('button');b.textContent='tiles';b.addEventListener('click',done);stage.append(b);
  idleHint(()=>({tap:b}));
  return ()=>{};
};

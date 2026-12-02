GAMES.garden = function(stage,L,done){
  const b=document.createElement('button');b.textContent='garden';b.addEventListener('click',done);stage.append(b);
  idleHint(()=>({tap:b}));
  return ()=>{};
};

GAMES.sea = function(stage,L,done){
  const b=document.createElement('button');b.textContent='sea';b.addEventListener('click',done);stage.append(b);
  idleHint(()=>({tap:b}));
  return ()=>{};
};

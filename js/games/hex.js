GAMES.hex = function(stage,L,done){
  const b=document.createElement('button');b.textContent='hex';b.addEventListener('click',done);stage.append(b);
  idleHint(()=>({tap:b}));
  return ()=>{};
};

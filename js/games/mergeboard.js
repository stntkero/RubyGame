GAMES.mergeboard = function(stage,L,done){
  const b=document.createElement('button');b.textContent='mergeboard';b.addEventListener('click',done);stage.append(b);
  idleHint(()=>({tap:b}));
  return ()=>{};
};

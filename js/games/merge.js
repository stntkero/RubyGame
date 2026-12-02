GAMES.merge = function(stage,L,done){
  const b=document.createElement('button');b.textContent='merge';b.addEventListener('click',done);stage.append(b);
  idleHint(()=>({tap:b}));
  return ()=>{};
};

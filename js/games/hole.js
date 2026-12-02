GAMES.hole = function(stage,L,done){
  const b=document.createElement('button');b.textContent='hole';b.addEventListener('click',done);stage.append(b);
  idleHint(()=>({tap:b}));
  return ()=>{};
};

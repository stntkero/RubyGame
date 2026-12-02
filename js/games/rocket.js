GAMES.rocket = function(stage,L,done){
  const b=document.createElement('button');b.textContent='rocket';b.addEventListener('click',done);stage.append(b);
  idleHint(()=>({tap:b}));
  return ()=>{};
};

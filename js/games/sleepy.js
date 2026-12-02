GAMES.sleepy = function(stage,L,done){
  const b=document.createElement('button');b.textContent='sleepy';b.addEventListener('click',done);stage.append(b);
  idleHint(()=>({tap:b}));
  return ()=>{};
};

GAMES.pop = function(stage,L,done){
  const b=document.createElement('button');b.textContent='pop';b.addEventListener('click',done);stage.append(b);
  idleHint(()=>({tap:b}));
  return ()=>{};
};

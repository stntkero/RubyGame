GAMES.tower = function(stage,L,done){
  const b=document.createElement('button');b.textContent='tower';b.addEventListener('click',done);stage.append(b);
  idleHint(()=>({tap:b}));
  return ()=>{};
};

GAMES.screw = function(stage,L,done){
  const b=document.createElement('button');b.textContent='screw';b.addEventListener('click',done);stage.append(b);
  idleHint(()=>({tap:b}));
  return ()=>{};
};

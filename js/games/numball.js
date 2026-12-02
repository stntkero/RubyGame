GAMES.numball = function(stage,L,done){
  const b=document.createElement('button');b.textContent='numball';b.addEventListener('click',done);stage.append(b);
  idleHint(()=>({tap:b}));
  return ()=>{};
};

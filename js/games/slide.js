GAMES.slide = function(stage,L,done){
  const b=document.createElement('button');b.textContent='slide';b.addEventListener('click',done);stage.append(b);
  idleHint(()=>({tap:b}));
  return ()=>{};
};

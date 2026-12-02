GAMES.link = function(stage,L,done){
  const b=document.createElement('button');b.textContent='link';b.addEventListener('click',done);stage.append(b);
  idleHint(()=>({tap:b}));
  return ()=>{};
};

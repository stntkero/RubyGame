GAMES.cards = function(stage,L,done){
  const b=document.createElement('button');b.textContent='cards';b.addEventListener('click',done);stage.append(b);
  idleHint(()=>({tap:b}));
  return ()=>{};
};

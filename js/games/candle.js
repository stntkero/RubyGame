GAMES.candle = function(stage,L,done){
  const b=document.createElement('button');b.textContent='candle';b.addEventListener('click',done);stage.append(b);
  idleHint(()=>({tap:b}));
  return ()=>{};
};

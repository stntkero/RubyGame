GAMES.shelf = function(stage,L,done){
  const b=document.createElement('button');b.textContent='shelf';b.addEventListener('click',done);stage.append(b);
  idleHint(()=>({tap:b}));
  return ()=>{};
};

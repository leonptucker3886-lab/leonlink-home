// LeonLink loading screen dismiss: on window load (min 900ms), hard timeout 3500ms.
// Games inline this for reliability; keep in sync.
(function(){var t=Date.now(),done=false;function hide(){if(done)return;done=true;var e=document.getElementById('ll-load');if(!e)return;e.classList.add('ll-done');setTimeout(function(){if(e.parentNode)e.parentNode.removeChild(e)},500)}
function ready(){setTimeout(hide,Math.max(0,900-(Date.now()-t)))}
if(document.readyState==='complete')ready();else addEventListener('load',ready);
setTimeout(hide,3500);})();

var and = document.getElementById('and'), abrir = document.getElementById('abrir');
if (/iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1) location.replace('app/');
else if (/Android/.test(navigator.userAgent)) { if (abrir) abrir.className = 'b s'; } // no Android, o app instalado é melhor
else if (and) and.className = 'b s'; // no computador, abrir no navegador é o principal

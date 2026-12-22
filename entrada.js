if (/iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1) location.replace('app/');
else if (/Android/.test(navigator.userAgent)) document.getElementById('ip').className = 'b s';

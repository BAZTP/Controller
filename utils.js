// utils.js
// Utilidades generales y variables globales

window.currentUser = null;
window.editUserId = null;

function getData(key){
    const d = localStorage.getItem(key);
    return d ? JSON.parse(d) : [];
}

function setData(key, value){
    localStorage.setItem(key, JSON.stringify(value));
}

function mostrarAlerta(msg, tipo="success"){
    const a = document.getElementById("alerta");
    const t = document.getElementById("alerta-mensaje");
    if(!a || !t) return;

    a.className = "alert alert-"+tipo+" fade show";
    t.textContent = msg;
    setTimeout(()=>a.classList.remove("show"), 3000);
}

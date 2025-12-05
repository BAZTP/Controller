// init.js
document.addEventListener("DOMContentLoaded", ()=>{
    renderUsuarios();
    renderCasos();
    renderAsignaciones();
    renderBackups();

    if (typeof initPagosUI === "function") {
        initPagosUI();
    }
});

// roles.js
// Manejo de sesión, roles y visibilidad de pestañas

(function(){
    const uStr = localStorage.getItem("usuarioActual");
    if(!uStr){
        // Si no hay usuario logueado, regresar al login
        window.location.replace("index.html");
        return;
    }

    window.currentUser = JSON.parse(uStr);

    const navUser = document.getElementById("nav_user");
    if(navUser){
        navUser.textContent = currentUser.nombre + " (" + currentUser.rol + ")";
    }

    /* =======================================================
       OCULTAR pestaña Usuarios SOLO para rol NORMAL
       (SUPERADMIN y ADMIN sí la pueden ver)
       ======================================================= */
    if(currentUser.rol === "normal"){
        const tabUsuariosBtn = document.getElementById("tabUsuariosBtn");
        if(tabUsuariosBtn){
            tabUsuariosBtn.classList.add("d-none");
        }

        // Cambiar automáticamente a pestaña Casos
        const tabCasosBtn = document.getElementById("tabCasosBtn");
        if(tabCasosBtn){
            const tab = new bootstrap.Tab(tabCasosBtn);
            tab.show();
        }
    }

    // Logout
    const btnLogout = document.getElementById("btn_logout");
    if(btnLogout){
        btnLogout.addEventListener("click", ()=>{
            localStorage.removeItem("usuarioActual");
            localStorage.removeItem("collections_autosave");
            window.location.replace("index.html");
        });
    }
})();

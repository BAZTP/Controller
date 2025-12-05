// logout.js
// Cierre de sesión usando Bootstrap Toast (sin modales)

document.addEventListener("DOMContentLoaded", () => {

    const btnLogout = document.getElementById("btn_logout");
    const btnConfirm = document.getElementById("btn_confirm_logout");

    // Inicializar toast
    const toastEl = document.getElementById("toastLogout");
    const toastLogout = new bootstrap.Toast(toastEl);

    // Mostrar toast al hacer clic en cerrar sesión
    if (btnLogout) {
        btnLogout.addEventListener("click", () => {
            toastLogout.show();
        });
    }

    // Confirmar cierre desde toast
    if (btnConfirm) {
        btnConfirm.addEventListener("click", () => {

            // Borrar sesión
            localStorage.removeItem("usuarioActual");
            localStorage.removeItem("collections_autosave");

            // Redirigir
            window.location.replace("index.html");
        });
    }

});

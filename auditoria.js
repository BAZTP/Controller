// auditoria.js
// Historial de acciones por usuario (auditoría simple)

function getAuditoria() {
    return getData("auditoria") || [];
}

function setAuditoria(arr) {
    setData("auditoria", arr || []);
}

/**
 * Registrar una acción en la auditoría.
 * @param {string} accion  - Tipo corto: "CREAR_USUARIO", "CREAR_CASO", etc.
 * @param {string} detalle - Descripción más larga para mostrar en la tabla.
 */
function registrarAuditoria(accion, detalle){
    const logs = getAuditoria();
    const user = window.currentUser || null;
    const ahora = new Date();

    const nuevoId = logs.length ? Math.max(...logs.map(l => l.id || 0)) + 1 : 1;

    logs.push({
        id: nuevoId,
        fecha: ahora.toISOString(),          // guardamos en ISO
        usuarioId: user ? user.id : null,
        usuarioNombre: user ? user.nombre : "[Desconocido]",
        accion,
        detalle
    });

    setAuditoria(logs);
    if (typeof renderAuditoria === "function") {
        renderAuditoria();
    }
}

/**
 * Renderizar tabla de auditoría y combo de usuarios.
 */
function renderAuditoria(){
    const logs = getAuditoria();
    const usuarios = getData("usuarios") || [];

    const selFiltro = document.getElementById("select_aud_usuario");
    const tbody     = document.getElementById("tbody_auditoria");
    const navItem   = document.getElementById("nav_auditoria_item");

    // Si no hay elementos en el DOM (otra página, por ej.) salimos
    if(!selFiltro || !tbody || !navItem) return;

    // Ocultar pestaña si NO es superadmin
    if(!window.currentUser || currentUser.rol !== "superadmin"){
        navItem.style.display = "none";
        // Si alguien intenta ver la tab por URL, no mostramos nada
        tbody.innerHTML = "";
        return;
    } else {
        navItem.style.display = ""; // visible
    }

    // Llenar combo de usuarios (si aún no se ha llenado)
    const valorActual = selFiltro.value;
    selFiltro.innerHTML = '<option value="">Todos</option>';
    usuarios.forEach(u=>{
        const op = document.createElement("option");
        op.value = u.id;
        op.textContent = u.nombre;
        selFiltro.appendChild(op);
    });
    // Si había un filtro seleccionado y aún existe, lo conservamos
    if(valorActual) selFiltro.value = valorActual;

    const filtroId = selFiltro.value ? parseInt(selFiltro.value) : null;

    tbody.innerHTML = "";
    if(!logs.length){
        const tr = document.createElement("tr");
        tr.innerHTML = '<td colspan="4" class="text-center text-muted">Sin registros de auditoría.</td>';
        tbody.appendChild(tr);
        return;
    }

    // Ordenar por fecha descendente (último primero)
    const ordenados = [...logs].sort((a,b)=>{
        return new Date(b.fecha) - new Date(a.fecha);
    });

    ordenados.forEach(l=>{
        if(filtroId && l.usuarioId !== filtroId) return;

        const tr = document.createElement("tr");
        const fechaLocal = l.fecha
            ? new Date(l.fecha).toLocaleString()
            : "";

        tr.innerHTML = `
            <td>${fechaLocal}</td>
            <td>${l.usuarioNombre || ""}</td>
            <td>${l.accion || ""}</td>
            <td>${l.detalle || ""}</td>
        `;
        tbody.appendChild(tr);
    });

    if(!tbody.children.length){
        const tr = document.createElement("tr");
        tr.innerHTML = '<td colspan="4" class="text-center text-muted">Sin registros para este usuario.</td>';
        tbody.appendChild(tr);
    }
}

// Eventos
document.addEventListener("DOMContentLoaded", ()=>{
    const selFiltro = document.getElementById("select_aud_usuario");
    if(selFiltro){
        selFiltro.addEventListener("change", ()=>{
            renderAuditoria();
        });
    }
    // Primera renderizada (cuando ya haya currentUser)
    setTimeout(renderAuditoria, 200); // pequeño delay para que init.js cargue currentUser
});

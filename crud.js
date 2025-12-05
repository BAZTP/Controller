// crud.js
// Render y lógica de CRUD para usuarios, casos y asignaciones

/* ======================= RENDER USUARIOS ======================= */
function renderUsuarios(){
    const usuarios = getData("usuarios");
    const sel = document.getElementById("select_usuario");
    const selAsig = document.getElementById("select_asig_usuario");
    if(!sel || !selAsig) return;

    sel.innerHTML = '<option value="">-- Seleccione --</option>';
    selAsig.innerHTML = '<option value="">-- Seleccione --</option>';

    usuarios.forEach(u=>{
        const op = document.createElement("option");
        op.value = u.id;
        op.textContent = `${u.nombre} (${u.rol})`;
        sel.appendChild(op);

        const op2 = document.createElement("option");
        op2.value = u.id;
        op2.textContent = u.nombre;
        selAsig.appendChild(op2);
    });

    // También actualizamos combo de auditoría (por si cambia usuarios)
    if (typeof renderAuditoria === "function") {
        renderAuditoria();
    }
}

/* ======================= RENDER CASOS ======================= */
function renderCasos(){
    const casos = getData("casos");
    const sel = document.getElementById("select_caso");
    const selAsig = document.getElementById("select_asig_caso");
    const tbody = document.getElementById("tbody_casos");
    if(!sel || !selAsig || !tbody) return;

    sel.innerHTML = '<option value="">-- Seleccione --</option>';
    selAsig.innerHTML = '<option value="">-- Seleccione --</option>';
    tbody.innerHTML = "";

    casos.forEach(c=>{
        const txt = `#${c.id} - ${c.nombre} - $${c.valor}`;

        // opción para selects
        const op = document.createElement("option");
        op.value = c.id;
        op.textContent = txt;
        op.dataset.nombre     = c.nombre || "";
        op.dataset.numero     = c.numero || "";
        op.dataset.valor      = c.valor  || 0;
        op.dataset.aplicacion = c.aplicacion || "";
        op.dataset.producto   = c.producto || "";
        op.dataset.stp        = c.stp || "";
        op.dataset.fecha      = c.fecha || "";
        op.dataset.estado     = c.estado || "Pendiente";
        sel.appendChild(op);

        const op2 = document.createElement("option");
        op2.value = c.id;
        op2.textContent = txt;
        selAsig.appendChild(op2);

        // fila para la tabla
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${c.id}</td>
            <td>${c.nombre || ""}</td>
            <td>${c.numero || ""}</td>
            <td>${(parseFloat(c.valor)||0).toFixed(2)}</td>
            <td>${c.aplicacion || ""}</td>
            <td>${c.producto || ""}</td>
            <td>${c.stp || ""}</td>
            <td>${c.fecha || ""}</td>
            <td>${c.estado || ""}</td>
        `;
        tr.addEventListener("click", ()=>{
            sel.value = c.id;
            cargarCasoEnFormulario(c);
            mostrarAlerta("Caso cargado desde la tabla.","info");
        });
        tbody.appendChild(tr);
    });

    if (typeof renderResumenCobradores === "function") renderResumenCobradores();
    if (typeof renderGlobalResumen === "function")     renderGlobalResumen();
}

/* ================== RENDER ASIGNACIONES ================== */
function renderAsignaciones(){
    const asig = getData("asignaciones");
    const casos = getData("casos");
    const usuarios = getData("usuarios");
    const tbody = document.getElementById("tbody_asignaciones");
    if(!tbody) return;

    tbody.innerHTML = "";
    if(!asig.length){
        const tr = document.createElement("tr");
        tr.innerHTML = '<td colspan="6" class="text-center text-muted">Sin asignaciones.</td>';
        tbody.appendChild(tr);
        return;
    }

    asig.forEach(a=>{
        const c = casos.find(x=>x.id===a.idCaso);
        const u = usuarios.find(x=>x.id===a.idUsuario);
        if(!c || !u) return;

        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${c.id}</td>
            <td>${c.nombre}</td>
            <td>${u.nombre}</td>
            <td>${a.prioridad}</td>
            <td>${c.stp || ""}</td>
            <td>${c.estado || ""}</td>
        `;
        tbody.appendChild(tr);
    });
}

/* ============== AUX: CARGAR CASO EN FORMULARIO ============== */
function cargarCasoEnFormulario(c){
    document.getElementById("c_nombre").value     = c.nombre || "";
    document.getElementById("c_numero").value     = c.numero || "";
    document.getElementById("c_valor").value      = c.valor  || "";
    document.getElementById("c_aplicacion").value = c.aplicacion || "";
    document.getElementById("c_producto").value   = c.producto || "";
    document.getElementById("c_stp").value        = c.stp || "";
    document.getElementById("c_fecha").value      = c.fecha || "";
    document.getElementById("c_estado").value     = c.estado || "Pendiente";
}

/* ======================= EVENTOS PRINCIPALES ======================= */
document.addEventListener("DOMContentLoaded", ()=>{

    /* ---------- USUARIOS ---------- */
    const selUsuario   = document.getElementById("select_usuario");
    const formUsuario  = document.getElementById("form_usuario");
    const btnNuevo     = document.getElementById("btn_nuevo_usuario");
    const btnGuardar   = document.getElementById("btn_guardar_usuario");
    const btnEliminar  = document.getElementById("btn_eliminar_usuario");
    const buscarUsuario= document.getElementById("buscar_usuario");

    if(selUsuario){
        selUsuario.addEventListener("change", ()=>{
            const id = parseInt(selUsuario.value);
            const usuarios = getData("usuarios");
            const u = usuarios.find(us=>us.id===id);
            if(!u){
                window.editUserId = null;
                formUsuario && formUsuario.reset();
                return;
            }
            window.editUserId = id;

            document.getElementById("u_id").value       = u.id;
            document.getElementById("u_nombre").value   = u.nombre || "";
            document.getElementById("u_username").value = u.username || "";
            document.getElementById("u_password").value = u.password || "";
            document.getElementById("u_correo").value   = u.correo || "";
            document.getElementById("u_telefono").value = u.telefono || "";
            document.getElementById("u_estado").value   = u.estado || "Activo";
            document.getElementById("u_rol").value      = u.rol || "normal";

            mostrarAlerta("Usuario cargado.","info");
        });
    }

    if(btnNuevo){
        btnNuevo.onclick = ()=>{
            window.editUserId = null;
            formUsuario && formUsuario.reset();
            document.getElementById("u_id").value = "";
            mostrarAlerta("Nuevo usuario listo.","info");
        };
    }

    if(btnGuardar){
        btnGuardar.onclick = ()=>{
            if(!window.currentUser || currentUser.rol !== "superadmin"){
                return mostrarAlerta("Solo SUPER ADMIN puede guardar usuarios.","danger");
            }

            const nombre   = document.getElementById("u_nombre").value.trim();
            const username = document.getElementById("u_username").value.trim();
            const password = document.getElementById("u_password").value.trim();
            const correo   = document.getElementById("u_correo").value.trim();
            const telefono = document.getElementById("u_telefono").value.trim();
            const estado   = document.getElementById("u_estado").value;
            const rol      = document.getElementById("u_rol").value;

            if(!nombre || !username || !password){
                return mostrarAlerta("Nombre, usuario y contraseña obligatorios.","warning");
            }

            const usuarios = getData("usuarios");

            if(window.editUserId){
                const idx = usuarios.findIndex(u=>u.id===window.editUserId);
                if(idx !== -1){
                    usuarios[idx] = {
                        ...usuarios[idx],
                        nombre, username, password, correo, telefono, estado, rol
                    };
                }
                mostrarAlerta("Usuario actualizado.","success");
                if (typeof registrarAuditoria === "function"){
                    registrarAuditoria("ACTUALIZAR_USUARIO", `Actualizó usuario: ${nombre} (${username})`);
                }
            }else{
                const nuevoId = usuarios.length ? Math.max(...usuarios.map(u=>u.id))+1 : 1;
                usuarios.push({id:nuevoId, nombre, username, password, correo, telefono, estado, rol});
                mostrarAlerta("Usuario creado.","success");
                if (typeof registrarAuditoria === "function"){
                    registrarAuditoria("CREAR_USUARIO", `Creó usuario: ${nombre} (${username})`);
                }
            }

            setData("usuarios", usuarios);
            renderUsuarios();
        };
    }

    if(btnEliminar){
        btnEliminar.onclick = ()=>{
            if(!window.currentUser || currentUser.rol !== "superadmin"){
                return mostrarAlerta("Solo SUPER ADMIN puede eliminar usuarios.","danger");
            }
            if(!window.editUserId){
                return mostrarAlerta("Seleccione un usuario.","warning");
            }
            if(window.editUserId === currentUser.id){
                return mostrarAlerta("No puedes eliminar tu propio usuario.","warning");
            }

            let usuarios = getData("usuarios");
            const uBorrar = usuarios.find(u=>u.id===window.editUserId);
            usuarios = usuarios.filter(u=>u.id!==window.editUserId);
            setData("usuarios", usuarios);

            if (typeof registrarAuditoria === "function" && uBorrar){
                registrarAuditoria("ELIMINAR_USUARIO", `Eliminó usuario: ${uBorrar.nombre} (${uBorrar.username})`);
            }

            window.editUserId = null;
            formUsuario && formUsuario.reset();
            selUsuario.value = "";
            renderUsuarios();
            mostrarAlerta("Usuario eliminado.","info");
        };
    }

    if(buscarUsuario && selUsuario){
        buscarUsuario.addEventListener("input", ()=>{
            const f = buscarUsuario.value.toLowerCase();
            for(let o of selUsuario.options){
                if(!o.value) continue;
                o.hidden = !o.text.toLowerCase().includes(f);
            }
        });
    }

    /* ---------- CASOS ---------- */
    const btnGuardarCaso = document.getElementById("btn_guardar_caso");
    const btnLimpiarCaso = document.getElementById("btn_limpiar_caso");
    const selCaso        = document.getElementById("select_caso");
    const buscarCaso     = document.getElementById("buscar_caso");

    if(btnGuardarCaso){
        btnGuardarCaso.onclick = ()=>{
            if(!window.currentUser ||
               (currentUser.rol !== "admin" && currentUser.rol !== "superadmin")){
                return mostrarAlerta("Solo ADMIN o SUPER ADMIN pueden guardar casos.","danger");
            }

            const nombre     = document.getElementById("c_nombre").value.trim();
            const numero     = document.getElementById("c_numero").value.trim();
            const valor      = parseFloat(document.getElementById("c_valor").value) || 0;
            const aplicacion = document.getElementById("c_aplicacion").value.trim();
            const producto   = document.getElementById("c_producto").value.trim();
            const stp        = document.getElementById("c_stp").value.trim();
            const fecha      = document.getElementById("c_fecha").value;
            const estado     = document.getElementById("c_estado").value;

            if(!nombre){
                return mostrarAlerta("El campo NOMBRE es obligatorio.","warning");
            }

            const casos = getData("casos");
            const nuevoId = casos.length ? Math.max(...casos.map(c=>c.id))+1 : 100;

            casos.push({
                id: nuevoId,
                nombre,
                numero,
                valor,
                aplicacion,
                producto,
                stp,
                fecha,
                estado
            });

            setData("casos", casos);
            renderCasos();
            renderAsignaciones();
            mostrarAlerta("Caso guardado.","success");

            if (typeof registrarAuditoria === "function"){
                registrarAuditoria("CREAR_CASO", `Creó caso #${nuevoId} para ${nombre} por $${valor.toFixed(2)}`);
            }
        };
    }

    if(btnLimpiarCaso){
        btnLimpiarCaso.onclick = ()=>{
            const formCaso = document.getElementById("form_caso");
            formCaso && formCaso.reset();
            if(selCaso) selCaso.value = "";
            mostrarAlerta("Formulario de caso limpiado.","info");
        };
    }

    if(selCaso){
        selCaso.addEventListener("change", ()=>{
            const id = parseInt(selCaso.value);
            const casos = getData("casos");
            const c = casos.find(x=>x.id===id);
            if(!c) return;
            cargarCasoEnFormulario(c);
            mostrarAlerta("Caso cargado en el formulario.","info");
        });
    }

    if(buscarCaso){
        buscarCaso.addEventListener("input", ()=>{
            const filtro = buscarCaso.value.toLowerCase();
            if(selCaso){
                for(let o of selCaso.options){
                    if(!o.value) continue;
                    o.hidden = !o.text.toLowerCase().includes(filtro);
                }
            }
            const tbody = document.getElementById("tbody_casos");
            if(tbody){
                for(let tr of tbody.rows){
                    const txt = tr.innerText.toLowerCase();
                    tr.style.display = txt.includes(filtro) ? "" : "none";
                }
            }
        });
    }

    /* ---------- ASIGNACIONES ---------- */
    const btnGuardarAsig = document.getElementById("btn_guardar_asig");
    if(btnGuardarAsig){
        btnGuardarAsig.onclick = ()=>{
            if(!window.currentUser ||
               (currentUser.rol !== "admin" && currentUser.rol !== "superadmin")){
                return mostrarAlerta("Solo ADMIN o SUPER ADMIN pueden asignar casos.","danger");
            }

            const idCaso    = parseInt(document.getElementById("select_asig_caso").value);
            const idUsuario = parseInt(document.getElementById("select_asig_usuario").value);
            const prioridad = document.getElementById("asig_prioridad").value;

            if(!idCaso || !idUsuario){
                return mostrarAlerta("Selecciona caso y usuario.","warning");
            }

            const asig = getData("asignaciones");
            asig.push({ idCaso, idUsuario, prioridad });
            setData("asignaciones", asig);

            renderAsignaciones();
            if (typeof renderCasosDeCobrador === "function") {
                renderCasosDeCobrador(idUsuario);
            }
            if (typeof renderResumenCobradores === "function") {
                renderResumenCobradores();
            }

            const casos = getData("casos");
            const usuarios = getData("usuarios");
            const caso = casos.find(c=>c.id===idCaso);
            const user = usuarios.find(u=>u.id===idUsuario);

            if (typeof registrarAuditoria === "function"){
                registrarAuditoria(
                    "ASIGNAR_CASO",
                    `Asignó caso #${idCaso} (${caso ? caso.nombre : "?"}) a ${user ? user.nombre : "?"} con prioridad ${prioridad}`
                );
            }

            mostrarAlerta("Asignación guardada.","success");
        };
    }
});

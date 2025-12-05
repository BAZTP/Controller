// backups.js
// Autosave + historial localStorage + integración con Electron (si existe)

// Autosave antes de cerrar
window.addEventListener("beforeunload", ()=>{
    setData("collections_autosave", {
        usuarios:     getData("usuarios"),
        casos:        getData("casos"),
        asignaciones: getData("asignaciones"),
        pagos:        getData("pagos"),
        fecha:        new Date().toLocaleString()
    });
});

// Restaurar autosave si existe
(function(){
    const auto = localStorage.getItem("collections_autosave");
    if(auto){
        const d = JSON.parse(auto);
        setData("usuarios",     d.usuarios     || []);
        setData("casos",        d.casos        || []);
        setData("asignaciones", d.asignaciones || []);
        setData("pagos",        d.pagos        || []);
    }
})();

// Historial de backups (localStorage)
function renderBackups(){
    const backups = getData("collections_backups");
    const tbody = document.getElementById("tbody_backups");
    if(!tbody) return;

    tbody.innerHTML = "";
    if(!backups.length){
        const tr = document.createElement("tr");
        tr.innerHTML = '<td colspan="5" class="text-center text-muted">Sin backups en historial.</td>';
        tbody.appendChild(tr);
        return;
    }

    backups.forEach((b, i)=>{
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${i+1}</td>
            <td>${b.fecha}</td>
            <td>${(b.usuarios||[]).length}</td>
            <td>${(b.casos||[]).length}</td>
            <td>${(b.asignaciones||[]).length}</td>
        `;
        tbody.appendChild(tr);
    });
}

// Crear backup (local + Electron)
async function backupDatos(){
    const payload = {
        usuarios:     getData("usuarios"),
        casos:        getData("casos"),
        asignaciones: getData("asignaciones"),
        pagos:        getData("pagos"),
        fecha:        new Date().toLocaleString()
    };

    // 1) Guardar en historial localStorage
    const list = getData("collections_backups");
    list.push({ id: Date.now(), ...payload });
    setData("collections_backups", list);
    renderBackups();

    // 2) Si existe Electron → guardar también a disco
    if(window.electronAPI){
        try{
            let msg = "";

            if(typeof window.electronAPI.saveBackup === "function"){
                const r = await window.electronAPI.saveBackup(payload);
                if(r && r.ok) msg += "Backup en carpeta interna.\n";
            }

            if(typeof window.electronAPI.saveBackupAs === "function"){
                const r2 = await window.electronAPI.saveBackupAs(payload);
                if(r2 && r2.ok) {
                    msg += "Backup adicional guardado en:\n"+r2.filePath;
                }else if(r2 && r2.canceled){
                    msg += (msg ? "\n" : "") + "Guardado opcional cancelado.";
                }
            }

            mostrarAlerta(msg || "Backup realizado.","success");
        }catch(e){
            console.error(e);
            mostrarAlerta("Error al guardar backup en carpeta.","danger");
        }
    }else{
        mostrarAlerta(`Backup #${list.length} guardado (localStorage).`,"success");
    }
}

// Restaurar último backup (Electron o localStorage)
async function restoreDatos(){
    if(window.electronAPI && typeof window.electronAPI.restoreLatestBackup === "function"){
        try{
            const res = await window.electronAPI.restoreLatestBackup();
            if(!res.ok){
                mostrarAlerta("No hay backups en la carpeta interna.","warning");
                return;
            }
            const d = res.data;
            setData("usuarios",     d.usuarios     || []);
            setData("casos",        d.casos        || []);
            setData("asignaciones", d.asignaciones || []);
            setData("pagos",        d.pagos        || []);

            renderUsuarios();
            renderCasos();
            renderAsignaciones();
            renderBackups();
            if (typeof renderPagos === "function")             renderPagos();
            if (typeof renderResumenCobradores === "function") renderResumenCobradores();

            mostrarAlerta("Backup de carpeta restaurado.","info");
            return;
        }catch(e){
            console.error(e);
            mostrarAlerta("Error restaurando backup de carpeta.","danger");
            return;
        }
    }

    // Fallback: último backup en localStorage
    const list = getData("collections_backups");
    if(!list.length){
        mostrarAlerta("No hay backups en localStorage.","warning");
        return;
    }
    const ultimo = list[list.length - 1];

    setData("usuarios",     ultimo.usuarios     || []);
    setData("casos",        ultimo.casos        || []);
    setData("asignaciones", ultimo.asignaciones || []);
    setData("pagos",        ultimo.pagos        || []);

    renderUsuarios();
    renderCasos();
    renderAsignaciones();
    renderBackups();
    if (typeof renderPagos === "function")             renderPagos();
    if (typeof renderResumenCobradores === "function") renderResumenCobradores();

    mostrarAlerta("Backup local restaurado (último historial).","info");
}

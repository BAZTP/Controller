// excel_io.js
// Exportar e importar datos en formato Excel usando XLSX.js

// --- pequeña "encriptación" de contraseña (Base64) para exportar ---
function encriptarPassword(pwd){
    if(!pwd) return "";
    try {
        return btoa(pwd);   // Base64
    } catch(e){
        return pwd;
    }
}

/* ============================================================
   EXPORTAR A EXCEL
   Crea un archivo collections_backup.xlsx con 4 hojas:
   - Usuarios (password encriptada)
   - Casos (incluye STP)
   - Asignaciones (ID, Cliente, Cobrador, Prioridad, STP, Estado)
   - Pagos
   ============================================================ */
function exportarExcel(){
    const usuariosRaw   = getData("usuarios")        || [];
    const casos         = getData("casos")           || [];
    const asignaciones  = getData("asignaciones")    || [];
    const pagos         = getData("pagos")           || [];

    // clonamos usuarios y encriptamos la contraseña
    const usuariosSafe = usuariosRaw.map(u => ({
        ...u,
        password: encriptarPassword(u.password)
    }));

    const wb = XLSX.utils.book_new();

    // -------- Hoja Usuarios --------
    const wsUsuarios = XLSX.utils.json_to_sheet(usuariosSafe);
    XLSX.utils.book_append_sheet(wb, wsUsuarios, "Usuarios");

    // -------- Hoja Casos (tal como están en localStorage, ya incluye stp) --------
    const wsCasos = XLSX.utils.json_to_sheet(casos);
    XLSX.utils.book_append_sheet(wb, wsCasos, "Casos");

    // -------- Hoja Asignaciones (formato amigable: ID, Cliente, Cobrador, Prioridad, STP, Estado) --------
    const asignacionesExport = asignaciones.map(a => {
        const c = casos.find(x => x.id === a.idCaso) || {};
        const u = usuariosRaw.find(x => x.id === a.idUsuario) || {};
        return {
            ID:        c.id       ?? a.idCaso ?? "",
            Cliente:   c.nombre   ?? "",
            Cobrador:  u.nombre   ?? "",
            Prioridad: a.prioridad ?? "",
            STP:       c.stp      ?? "",
            Estado:    c.estado   ?? ""
        };
    });

    const wsAsig = XLSX.utils.json_to_sheet(asignacionesExport);
    XLSX.utils.book_append_sheet(wb, wsAsig, "Asignaciones");

    // -------- Hoja Pagos --------
    const wsPagos = XLSX.utils.json_to_sheet(pagos);
    XLSX.utils.book_append_sheet(wb, wsPagos, "Pagos");

    XLSX.writeFile(wb, "collections_backup.xlsx");
    mostrarAlerta("Excel exportado con éxito.","success");
}

/* ============================================================
   IMPORTAR DESDE EXCEL
   Espera un archivo con hojas:
   - Usuarios (opcional)
   - Casos (opcional)
   - Asignaciones (opcional)
   - Pagos (opcional)

   Para Asignaciones soporta dos formatos:
   1) crudo: {idCaso, idUsuario, prioridad}
   2) amigable: {ID, Cliente, Cobrador, Prioridad, STP, Estado}
      -> busca el caso por ID o Cliente y el usuario por nombre.
   ============================================================ */
function importarExcel(event){
    const file = event.target.files[0];
    if(!file){
        mostrarAlerta("No se seleccionó archivo.","warning");
        return;
    }

    const reader = new FileReader();
    reader.onload = function(e){
        try{
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type:"array" });

            /* ---------- USUARIOS ---------- */
            const usuariosSheet = workbook.Sheets["Usuarios"];
            let usuarios = [];
            if(usuariosSheet){
                usuarios = XLSX.utils.sheet_to_json(usuariosSheet) || [];
                // (Si quisieras desencriptar password, aquí iría atob)
            }

            /* ---------- CASOS ---------- */
            const casosSheet = workbook.Sheets["Casos"];
            let casos = [];
            if(casosSheet){
                const casosRaw = XLSX.utils.sheet_to_json(casosSheet) || [];

                casos = casosRaw.map(r => {
                    const valor = r.valor ??
                                  r["valor a pagar"] ??
                                  r.valor_pagar ??
                                  0;

                    const fecha = r.fecha ??
                                  r.FECHA ??
                                  r.Fecha ??
                                  "";

                    return {
                        id:        r.id        ?? r.ID        ?? 0,
                        nombre:    r.nombre    ?? r.Nombre    ?? "",
                        numero:    r.numero    ?? r.Numero    ?? "",
                        valor:     parseFloat(valor) || 0,
                        aplicacion:r.aplicacion?? r.Aplicacion?? "",
                        producto:  r.producto  ?? r.Producto  ?? "",
                        stp:       r.stp       ?? r.STP       ?? "",
                        fecha,
                        estado:    r.estado    ?? r.Estado    ?? "Pendiente"
                    };
                });
            }

            /* ---------- ASIGNACIONES ---------- */
            const asigSheet = workbook.Sheets["Asignaciones"];
            let asignaciones = [];
            if(asigSheet){
                const rows = XLSX.utils.sheet_to_json(asigSheet) || [];

                const casosLocal    = casos.length ? casos : getData("casos") || [];
                const usuariosLocal = usuarios.length ? usuarios : getData("usuarios") || [];

                rows.forEach(r=>{
                    // Formato 1: crudo
                    let idCaso    = r.idCaso    ?? r.id_caso    ?? null;
                    let idUsuario = r.idUsuario ?? r.id_usuario ?? null;
                    let prioridad = r.prioridad ?? r.Prioridad ?? "";

                    // Formato 2: amigable (ID, Cliente, Cobrador, Prioridad)
                    if(!idCaso){
                        const idExcel = r.ID ?? r.Id ?? null;
                        if(idExcel){
                            const cPorId = casosLocal.find(c => c.id == idExcel);
                            if(cPorId) idCaso = cPorId.id;
                        }
                        if(!idCaso && r.Cliente){
                            const cPorNombre = casosLocal.find(c =>
                                (c.nombre || "").toLowerCase() === String(r.Cliente).toLowerCase()
                            );
                            if(cPorNombre) idCaso = cPorNombre.id;
                        }
                    }

                    if(!idUsuario && r.Cobrador){
                        const uPorNombre = usuariosLocal.find(u =>
                            (u.nombre || "").toLowerCase() === String(r.Cobrador).toLowerCase()
                        );
                        if(uPorNombre) idUsuario = uPorNombre.id;
                    }

                    if(!idCaso || !idUsuario) return; // fila no válida

                    asignaciones.push({
                        idCaso,
                        idUsuario,
                        prioridad
                    });
                });
            }

            /* ---------- PAGOS ---------- */
            const pagosSheet = workbook.Sheets["Pagos"];
            let pagos = [];
            if(pagosSheet){
                pagos = XLSX.utils.sheet_to_json(pagosSheet) || [];
            }

            // Guardamos solo lo que tenga datos
            if(usuarios.length)     setData("usuarios", usuarios);
            if(casos.length)        setData("casos", casos);
            if(asignaciones.length) setData("asignaciones", asignaciones);
            if(pagos.length)        setData("pagos", pagos);

            // Refrescamos todo el dashboard
            if (typeof renderUsuarios === "function")          renderUsuarios();
            if (typeof renderCasos === "function")             renderCasos();
            if (typeof renderAsignaciones === "function")      renderAsignaciones();
            if (typeof renderBackups === "function")           renderBackups();

            if (typeof renderPagos === "function")             renderPagos();
            if (typeof renderResumenCobradores === "function") renderResumenCobradores();
            if (typeof llenarSelectCobradoresPago === "function") llenarSelectCobradoresPago();
            if (typeof renderCasosDeCobrador === "function")   renderCasosDeCobrador(null);
            if (typeof actualizarDisponibilidadUI === "function") actualizarDisponibilidadUI(null);
            if (typeof renderGlobalResumen === "function")     renderGlobalResumen();

            mostrarAlerta("Datos importados desde Excel correctamente (Asignaciones soporta ambos formatos).","success");
        }catch(err){
            console.error(err);
            mostrarAlerta(
                "Formato de Excel inválido. Revisa que existan las hojas 'Usuarios', 'Casos', 'Asignaciones' y/o 'Pagos'.",
                "danger"
            );
        }
    };

    reader.readAsArrayBuffer(file);
}

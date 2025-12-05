// payments.js
// Gestión de pagos por cobrador, disponibilidad, vistas y resumen global

function getPagosPorCaso(idCaso){
    const pagos = getData("pagos");
    return pagos.filter(p => p.idCaso === idCaso);
}

function getTotalPagadoPorCaso(idCaso){
    return getPagosPorCaso(idCaso)
        .reduce((s,p)=> s + (parseFloat(p.monto) || 0), 0);
}

function getSaldoCaso(caso){
    const valor = parseFloat(caso.valor) || 0;
    const pagado = getTotalPagadoPorCaso(caso.id);
    const saldo = valor - pagado;
    return saldo > 0 ? saldo : 0;
}

function getCasosAsignadosAUsuario(idUsuario){
    const asignaciones = getData("asignaciones");
    const casos = getData("casos");

    const idsCasos = asignaciones
        .filter(a => a.idUsuario === idUsuario)
        .map(a => a.idCaso);

    return casos.filter(c => idsCasos.includes(c.id));
}

// Pendiente por usuario = suma de saldos de sus casos
function calcularPendienteUsuario(idUsuario){
    const casos = getCasosAsignadosAUsuario(idUsuario);
    return casos.reduce((acc,c)=> acc + getSaldoCaso(c), 0);
}

function renderCasosDeCobrador(idUsuario){
    const tbody = document.getElementById("tbody_casos_cobrador");
    if(!tbody) return;

    tbody.innerHTML = "";
    if(!idUsuario){
        const tr = document.createElement("tr");
        tr.innerHTML = '<td colspan="5" class="text-center text-muted">Seleccione un cobrador.</td>';
        tbody.appendChild(tr);
        return;
    }

    const casos = getCasosAsignadosAUsuario(idUsuario);

    if(!casos.length){
        const tr = document.createElement("tr");
        tr.innerHTML = '<td colspan="5" class="text-center text-muted">No tiene casos asignados.</td>';
        tbody.appendChild(tr);
        return;
    }

    casos.forEach(c=>{
        const valor = parseFloat(c.valor) || 0;
        const saldo = getSaldoCaso(c);

        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${c.id}</td>
            <td>${c.nombre}</td>
            <td>${valor.toFixed(2)}</td>
            <td>${saldo.toFixed(2)}</td>
            <td>${c.estado}</td>
        `;
        tbody.appendChild(tr);
    });
}

function renderResumenCobradores(){
    const tbody = document.getElementById("tbody_resumen_cobradores");
    if(!tbody) return;

    const usuarios = getData("usuarios");
    tbody.innerHTML = "";

    const cobradores = usuarios.filter(u => u.rol !== "superadmin");

    if(!cobradores.length){
        const tr = document.createElement("tr");
        tr.innerHTML = '<td colspan="4" class="text-center text-muted">No hay cobradores registrados.</td>';
        tbody.appendChild(tr);
        return;
    }

    cobradores.forEach(u=>{
        const casos = getCasosAsignadosAUsuario(u.id);
        const totalPendiente = calcularPendienteUsuario(u.id);
        const disp = totalPendiente > 0 ? "NO DISPONIBLE" : "DISPONIBLE";
        const clase = totalPendiente > 0 ? "bg-danger" : "bg-success";

        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${u.nombre}</td>
            <td>${casos.length}</td>
            <td>${totalPendiente.toFixed(2)}</td>
            <td><span class="badge ${clase}">${disp}</span></td>
        `;
        tbody.appendChild(tr);
    });
}

function renderPagos(){
    const tbody = document.getElementById("tbody_pagos_registrados");
    if(!tbody) return;

    const pagos = getData("pagos");
    const usuarios = getData("usuarios");
    const casos = getData("casos");

    tbody.innerHTML = "";
    if(!pagos.length){
        const tr = document.createElement("tr");
        tr.innerHTML = '<td colspan="4" class="text-center text-muted">Sin pagos registrados.</td>';
        tbody.appendChild(tr);
        return;
    }

    pagos
        .sort((a,b)=> (a.fechaPago || "").localeCompare(b.fechaPago || ""))
        .forEach(p=>{
            const u = usuarios.find(x=>x.id === p.idUsuario);
            const c = casos.find(x=>x.id === p.idCaso);
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>${p.fechaPago || ""}</td>
                <td>${u ? u.nombre : "-"}</td>
                <td>${c ? c.nombre : "-"}</td>
                <td>${(parseFloat(p.monto) || 0).toFixed(2)}</td>
            `;
            tbody.appendChild(tr);
        });
}

function actualizarDisponibilidadUI(idUsuario){
    const badge = document.getElementById("badge_disponibilidad");
    const texto = document.getElementById("texto_disponibilidad");
    if(!badge || !texto) return;

    if(!idUsuario){
        badge.className = "badge bg-secondary";
        badge.textContent = "–";
        texto.textContent = "";
        return;
    }

    const pendiente = calcularPendienteUsuario(idUsuario);
    if(pendiente > 0){
        badge.className = "badge bg-danger";
        badge.textContent = "NO DISPONIBLE";
        texto.textContent = `Tiene ${pendiente.toFixed(2)} pendientes por cobrar.`;
    }else{
        badge.className = "badge bg-success";
        badge.textContent = "DISPONIBLE";
        texto.textContent = "No tiene casos pendientes.";
    }
}

function llenarSelectCobradoresPago(){
    const sel = document.getElementById("select_cobrador_pago");
    if(!sel) return;

    const usuarios = getData("usuarios");
    const cobradores = usuarios.filter(u=>u.rol !== "superadmin");

    sel.innerHTML = '<option value="">-- Seleccione --</option>';
    cobradores.forEach(u=>{
        const op = document.createElement("option");
        op.value = u.id;
        op.textContent = u.nombre;
        sel.appendChild(op);
    });
}

function llenarSelectCasosPago(idUsuario){
    const sel = document.getElementById("select_caso_pago");
    if(!sel) return;

    sel.innerHTML = '<option value="">-- Seleccione --</option>';
    if(!idUsuario) return;

    const casos = getCasosAsignadosAUsuario(idUsuario);

    casos.forEach(c=>{
        const saldo = getSaldoCaso(c);
        const op = document.createElement("option");
        op.value = c.id;
        op.textContent = `#${c.id} - ${c.nombre} - $${c.valor} (pend: ${saldo.toFixed(2)})`;
        op.dataset.nombre = c.nombre;
        op.dataset.numero = c.numero;
        op.dataset.valor  = c.valor;
        sel.appendChild(op);
    });
}

function limpiarFormPago(){
    document.getElementById("p_nombre").value = "";
    document.getElementById("p_numero").value = "";
    document.getElementById("p_valor").value = "";
    document.getElementById("p_monto_pago").value = "";
    document.getElementById("p_nota").value = "";
    const fechaInput = document.getElementById("p_fecha_pago");
    if(fechaInput){
        const hoy = new Date().toISOString().slice(0,10);
        fechaInput.value = hoy;
    }
}

function renderGlobalResumen(){
    const divTotalValor      = document.getElementById("global_total_valor");
    const divTotalPagado     = document.getElementById("global_total_pagado");
    const divTotalPendiente  = document.getElementById("global_total_pendiente");
    if(!divTotalValor || !divTotalPagado || !divTotalPendiente) return;

    const casos = getData("casos");
    const pagos = getData("pagos");

    const totalValor = casos.reduce((s,c)=> s + (parseFloat(c.valor) || 0), 0);
    const totalPagado = pagos.reduce((s,p)=> s + (parseFloat(p.monto) || 0), 0);
    const totalPendiente = totalValor - totalPagado > 0 ? totalValor - totalPagado : 0;

    divTotalValor.textContent     = totalValor.toFixed(2);
    divTotalPagado.textContent    = totalPagado.toFixed(2);
    divTotalPendiente.textContent = totalPendiente.toFixed(2);
}

function initPagosUI(){
    const selCobrador = document.getElementById("select_cobrador_pago");
    const selCaso = document.getElementById("select_caso_pago");
    const btnPago = document.getElementById("btn_registrar_pago");

    if(!selCobrador || !selCaso || !btnPago) return;

    // llenar cobradores y renders base
    llenarSelectCobradoresPago();
    limpiarFormPago();
    renderPagos();
    renderResumenCobradores();
    renderCasosDeCobrador(null);
    actualizarDisponibilidadUI(null);
    renderGlobalResumen();

    selCobrador.addEventListener("change", ()=>{
        const idUsuario = parseInt(selCobrador.value);
        if(isNaN(idUsuario)){
            llenarSelectCasosPago(null);
            renderCasosDeCobrador(null);
            actualizarDisponibilidadUI(null);
            renderGlobalResumen();
            limpiarFormPago();
            return;
        }
        llenarSelectCasosPago(idUsuario);
        renderCasosDeCobrador(idUsuario);
        actualizarDisponibilidadUI(idUsuario);
        renderGlobalResumen();
        limpiarFormPago();
    });

    selCaso.addEventListener("change", ()=>{
        const op = selCaso.options[selCaso.selectedIndex];
        if(!op || !op.value){
            limpiarFormPago();
            return;
        }
        document.getElementById("p_nombre").value = op.dataset.nombre || "";
        document.getElementById("p_numero").value = op.dataset.numero || "";
        document.getElementById("p_valor").value  = op.dataset.valor  || "";
        document.getElementById("p_monto_pago").value = op.dataset.valor || "";
        const fechaInput = document.getElementById("p_fecha_pago");
        if(fechaInput && !fechaInput.value){
            const hoy = new Date().toISOString().slice(0,10);
            fechaInput.value = hoy;
        }
    });

    btnPago.addEventListener("click", ()=>{
        const idUsuario = parseInt(selCobrador.value);
        const idCaso = parseInt(selCaso.value);
        const monto = parseFloat(document.getElementById("p_monto_pago").value) || 0;
        const fechaPago = document.getElementById("p_fecha_pago").value;
        const nota = document.getElementById("p_nota").value.trim();

        if(!idUsuario || !idCaso){
            mostrarAlerta("Seleccione cobrador y caso.","warning");
            return;
        }
        if(monto <= 0){
            mostrarAlerta("Ingrese un monto de pago válido.","warning");
            return;
        }

        // Cargar datos actuales
        const casos = getData("casos");
        const idx = casos.findIndex(c=>c.id === idCaso);
        if(idx === -1){
            mostrarAlerta("Caso no encontrado.","danger");
            return;
        }

        const valorCaso = parseFloat(casos[idx].valor) || 0;

        // Total pagado previo
        const pagosPrevios = getPagosPorCaso(idCaso);
        const totalPrevio = pagosPrevios.reduce((s,p)=> s + (parseFloat(p.monto) || 0), 0);
        const totalNuevo = totalPrevio + monto;

        // Actualizar estado según lo pagado TOTAL
        if(totalNuevo >= valorCaso){
            casos[idx].estado = "Pagado";
        }else{
            casos[idx].estado = "En gestión";
        }
        setData("casos", casos);

        // Registrar pago
        const pagos = getData("pagos");
        pagos.push({
            id: Date.now(),
            idUsuario,
            idCaso,
            monto,
            fechaPago,
            nota
        });
        setData("pagos", pagos);

        // Refrescar vistas
        renderPagos();
        renderCasos();
        renderAsignaciones();
        renderCasosDeCobrador(idUsuario);
        renderResumenCobradores();
        actualizarDisponibilidadUI(idUsuario);
        llenarSelectCasosPago(idUsuario);
        renderGlobalResumen();

        mostrarAlerta("Pago registrado correctamente. Deuda actualizada.","success");
        limpiarFormPago();
    });
}

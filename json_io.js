// json_io.js
// Exportar e importar datos en formato JSON

function exportarJSON(){
    const data = {
        usuarios: getData("usuarios"),
        casos: getData("casos"),
        asignaciones: getData("asignaciones"),
        fecha: new Date().toLocaleString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {type:"application/json"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "collections_backup.json";
    a.click();
    mostrarAlerta("JSON exportado.","success");
}

function importarJSON(ev){
    const file = ev.target.files[0];
    if(!file){
        mostrarAlerta("No se seleccionó archivo.","warning");
        return;
    }

    if(!file.name.toLowerCase().endsWith(".json")){
        mostrarAlerta("Solo se permiten archivos .json","danger");
        return;
    }

    const reader = new FileReader();
    reader.onload = e => {
        try{
            const data = JSON.parse(e.target.result);

            if(
                !data.hasOwnProperty("usuarios") ||
                !data.hasOwnProperty("casos") ||
                !data.hasOwnProperty("asignaciones")
            ){
                mostrarAlerta("El archivo no es un backup válido del sistema.","danger");
                return;
            }

            if(!Array.isArray(data.usuarios) || !Array.isArray(data.casos) || !Array.isArray(data.asignaciones)){
                mostrarAlerta("Formato incorrecto: los datos deben ser listas.","danger");
                return;
            }

            setData("usuarios", data.usuarios);
            setData("casos", data.casos);
            setData("asignaciones", data.asignaciones);

            renderUsuarios();
            renderCasos();
            renderAsignaciones();
            renderBackups();

            mostrarAlerta("Datos importados desde JSON correctamente.","success");
        }catch{
            mostrarAlerta("Error: archivo JSON no válido.","danger");
        }
    };
    reader.readAsText(file);
}

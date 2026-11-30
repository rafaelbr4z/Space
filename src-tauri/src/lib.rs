//! Goat Space — casca de desktop (Tauri 2).
//!
//! O app inteiro é a página web gerada por `build.py` (pasta `app/`). Ela é servida em
//! http://localhost:PORT pelo plugin localhost — e não pelo protocolo tauri:// — por dois motivos:
//! 1. players do YouTube/Vimeo exigem uma origem http com Referer (senão dão "erro 153");
//! 2. a porta fixa mantém a mesma origem, então o IndexedDB (onde ficam os boards) persiste entre aberturas.

use tauri::{Emitter, Listener, Manager, WebviewUrl, WebviewWindowBuilder};

mod bridge;
mod extension;

/// Porta fixa: mudar isso troca a origem e "esconde" os dados salvos.
const PORT: u16 = 47470;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_localhost::Builder::new(PORT).build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        // atualização dentro do app: baixa das Releases do repositório Space (assinado)
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        // prévia de links (título, imagem, favicon de qualquer site): fetch sem CORS pela página
        .plugin(tauri_plugin_http::init())
        // lembretes das tarefas: notificação do sistema (Mac/Windows) enquanto o app está aberto
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            let url = format!("http://localhost:{}", PORT).parse().expect("valid url");
            WebviewWindowBuilder::new(app, "main", WebviewUrl::External(url))
                .title("Goat Space")
                .inner_size(1440.0, 900.0)
                .min_inner_size(900.0, 600.0)
                // deixa o arrastar-e-soltar de arquivos do Finder chegar na página (HTML5 drop)
                .disable_drag_drop_handler()
                .build()?;

            // extensão do Chrome: os arquivos ficam numa pasta fixa dos dados do app, de onde o Chrome carrega
            if let Ok(dir) = app.path().app_data_dir() {
                if let Err(e) = extension::install(&dir.join(extension::FOLDER)) {
                    eprintln!("extension: {e}");
                }
            }
            // a ponte só abre a porta quando a página avisa que está pronta para receber ('capture-ready'):
            // antes disso a extensão vê o app como fechado e guarda o item, em vez de ele se perder
            let handle = app.handle().clone();
            let started = std::sync::Once::new();
            app.listen("capture-ready", move |_| {
                let handle = handle.clone();
                started.call_once(move || {
                    bridge::start(move |origin, body| {
                        let _ = handle.emit("capture", serde_json::json!({ "origin": origin, "body": body }));
                    });
                });
            });
            // pasta de mídia escolhida pelo usuário (pode ser um HD externo, fora de $HOME): a página avisa o caminho
            // a cada abertura ('media-allow') e a pasta entra no escopo de arquivos e no protocolo asset, só ela
            let handle = app.handle().clone();
            app.listen("media-allow", move |ev| {
                let dir: String = serde_json::from_str(ev.payload()).unwrap_or_default();
                let res = media_allow(&handle, &dir);
                let _ = handle.emit("media-allowed", serde_json::json!({ "dir": dir, "ok": res.is_ok(), "error": res.err() }));
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Space");
}

/// Libera uma pasta (e o que há dentro) para leitura e escrita pela página e para o protocolo `asset`.
fn media_allow(app: &tauri::AppHandle, dir: &str) -> Result<(), String> {
    use tauri_plugin_fs::FsExt;
    let p = std::path::PathBuf::from(dir);
    if !p.is_absolute() || !p.is_dir() {
        return Err("not a folder".into());
    }
    app.fs_scope().allow_directory(&p, true).map_err(|e| e.to_string())?;
    app.asset_protocol_scope().allow_directory(&p, true).map_err(|e| e.to_string())?;
    Ok(())
}

//! A extensão do Chrome viaja dentro do app.
//!
//! Os arquivos da pasta `extension/` do repositório são embutidos no executável e gravados, a cada abertura,
//! numa pasta fixa dos dados do app ("Goat Space Extension"). O Chrome carrega a extensão dessa pasta
//! ("Load unpacked"); como o caminho não muda, a extensão continua a mesma e recebe os arquivos novos
//! quando o app é atualizado.

use std::{fs, io, path::Path};

pub const FOLDER: &str = "Goat Space Extension";

pub const FILES: &[(&str, &[u8])] = &[
    ("manifest.json", include_bytes!("../../extension/manifest.json")),
    ("background.js", include_bytes!("../../extension/background.js")),
    ("popup.html", include_bytes!("../../extension/popup.html")),
    ("popup.js", include_bytes!("../../extension/popup.js")),
    ("icons/16.png", include_bytes!("../../extension/icons/16.png")),
    ("icons/32.png", include_bytes!("../../extension/icons/32.png")),
    ("icons/48.png", include_bytes!("../../extension/icons/48.png")),
    ("icons/128.png", include_bytes!("../../extension/icons/128.png")),
];

/// Grava os arquivos em `dir`. Só reescreve o que mudou.
pub fn install(dir: &Path) -> io::Result<()> {
    for (name, bytes) in FILES {
        let path = dir.join(name);
        if let Some(parent) = path.parent() { fs::create_dir_all(parent)?; }
        if fs::read(&path).map(|old| old != *bytes).unwrap_or(true) { fs::write(&path, bytes)?; }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    fn walk(dir: &Path, base: &Path, out: &mut Vec<String>) {
        for e in fs::read_dir(dir).unwrap().flatten() {
            let p = e.path();
            if p.is_dir() { walk(&p, base, out); } else { out.push(p.strip_prefix(base).unwrap().to_string_lossy().replace('\\', "/")); }
        }
    }

    /// arquivo novo na pasta `extension/` precisa entrar em FILES, senão não chega no app instalado
    #[test]
    fn every_extension_file_is_embedded() {
        let src: PathBuf = Path::new(file!()).parent().unwrap().join("../../extension");
        let mut on_disk = Vec::new(); walk(&src, &src, &mut on_disk); on_disk.sort();
        let mut embedded: Vec<String> = FILES.iter().map(|(n, _)| n.to_string()).collect(); embedded.sort();
        assert_eq!(on_disk, embedded);
    }

    #[test]
    fn install_writes_and_refreshes() {
        let dir = std::env::temp_dir().join(format!("goat-ext-test-{}", std::process::id())).join(FOLDER);
        let _ = fs::remove_dir_all(&dir);
        install(&dir).unwrap();
        for (name, bytes) in FILES { assert_eq!(&fs::read(dir.join(name)).unwrap(), bytes, "{name}"); }
        fs::write(dir.join("background.js"), b"old").unwrap();
        install(&dir).unwrap();
        assert_eq!(fs::read(dir.join("background.js")).unwrap(), FILES[1].1);
        let _ = fs::remove_dir_all(dir.parent().unwrap());
    }
}

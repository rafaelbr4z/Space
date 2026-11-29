// Usado por test/extension.mjs: roda a ponte de verdade (o mesmo bridge.rs do app) fora do Tauri
// e imprime, uma linha por pedido aceito, o que ela repassaria para a página: origem <TAB> corpo.
#[path = "../src-tauri/src/bridge.rs"]
mod bridge;
fn main() {
    bridge::start(|origin, body| println!("{}\t{}", origin, body));
    loop { std::thread::sleep(std::time::Duration::from_secs(3600)); }
}

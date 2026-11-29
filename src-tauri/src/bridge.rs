//! Ponte com a extensão do navegador.
//!
//! Escuta só em 127.0.0.1 (nada de fora da máquina alcança). Aceita apenas pedidos cuja origem é uma
//! extensão do Chrome (`chrome-extension://…`): páginas da web não conseguem forjar esse cabeçalho.
//! Cada pedido aceito vira um evento `capture` para a página, que decide (pede confirmação na primeira vez).
//! Sem dependências novas: HTTP mínimo em cima de `std::net`.

use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::time::Duration;

pub const PORT: u16 = 47471;
const MAX_BODY: usize = 2 * 1024 * 1024;

pub struct Reply {
    pub status: &'static str,
    pub body: &'static str,
    pub origin: Option<String>,
    /// corpo a repassar para a página (só em POST aceito)
    pub forward: Option<String>,
}

fn header<'a>(head: &'a str, name: &str) -> Option<&'a str> {
    head.lines().skip(1).find_map(|l| {
        let (k, v) = l.split_once(':')?;
        if k.trim().eq_ignore_ascii_case(name) { Some(v.trim()) } else { None }
    })
}

fn is_extension(origin: &str) -> bool {
    match origin.strip_prefix("chrome-extension://") {
        Some(id) => id.len() == 32 && id.bytes().all(|b| (b'a'..=b'p').contains(&b)),
        None => false,
    }
}

/// Decide a resposta a partir do cabeçalho e do corpo já lidos. Função pura, coberta por testes.
pub fn handle(head: &str, body: &str) -> Reply {
    let mut first = head.lines().next().unwrap_or("").split_whitespace();
    let method = first.next().unwrap_or("");
    let path = first.next().unwrap_or("");
    let origin = header(head, "origin").filter(|o| is_extension(o)).map(|o| o.to_string());
    if method == "OPTIONS" {
        return Reply { status: "204 No Content", body: "", origin, forward: None };
    }
    if origin.is_none() {
        return Reply { status: "403 Forbidden", body: "{\"ok\":false}", origin: None, forward: None };
    }
    match (method, path) {
        ("GET", "/ping") => Reply { status: "200 OK", body: "{\"ok\":true,\"app\":\"goat-space\"}", origin, forward: None },
        ("POST", "/capture") | ("POST", "/hello") => {
            let fwd = if body.trim().is_empty() { "{}".to_string() } else { body.to_string() };
            Reply { status: "202 Accepted", body: "{\"ok\":true}", origin, forward: Some(fwd) }
        }
        _ => Reply { status: "404 Not Found", body: "{\"ok\":false}", origin, forward: None },
    }
}

fn serve(mut s: TcpStream, on_item: &dyn Fn(String, String)) {
    let _ = s.set_read_timeout(Some(Duration::from_secs(5)));
    let mut buf: Vec<u8> = Vec::new();
    let mut chunk = [0u8; 8192];
    let head_end = loop {
        match s.read(&mut chunk) {
            Ok(0) | Err(_) => return,
            Ok(n) => buf.extend_from_slice(&chunk[..n]),
        }
        if let Some(p) = buf.windows(4).position(|w| w == b"\r\n\r\n") { break p + 4; }
        if buf.len() > 64 * 1024 { return; }
    };
    let head = String::from_utf8_lossy(&buf[..head_end]).to_string();
    let len = header(&head, "content-length").and_then(|v| v.parse::<usize>().ok()).unwrap_or(0);
    if len > MAX_BODY { let _ = s.write_all(b"HTTP/1.1 413 Payload Too Large\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"); return; }
    while buf.len() < head_end + len {
        match s.read(&mut chunk) {
            Ok(0) | Err(_) => return,
            Ok(n) => buf.extend_from_slice(&chunk[..n]),
        }
    }
    let body = String::from_utf8_lossy(&buf[head_end..head_end + len]).to_string();
    let r = handle(&head, &body);
    let cors = match &r.origin {
        Some(o) => format!("Access-Control-Allow-Origin: {o}\r\nVary: Origin\r\nAccess-Control-Allow-Methods: GET, POST, OPTIONS\r\nAccess-Control-Allow-Headers: content-type\r\nAccess-Control-Allow-Private-Network: true\r\nAccess-Control-Max-Age: 600\r\n"),
        None => String::new(),
    };
    let out = format!("HTTP/1.1 {}\r\nContent-Type: application/json\r\nContent-Length: {}\r\n{}Connection: close\r\n\r\n{}", r.status, r.body.len(), cors, r.body);
    let _ = s.write_all(out.as_bytes());
    if let (Some(o), Some(b)) = (r.origin, r.forward) { on_item(o, b); }
}

/// Sobe a ponte numa thread. Se a porta estiver ocupada, o app segue sem a extensão.
pub fn start<F: Fn(String, String) + Send + 'static>(on_item: F) {
    std::thread::spawn(move || {
        let listener = match TcpListener::bind(("127.0.0.1", PORT)) { Ok(l) => l, Err(e) => { eprintln!("bridge: {e}"); return; } };
        for conn in listener.incoming().flatten() { serve(conn, &on_item); }
    });
}

#[cfg(test)]
mod tests {
    use super::*;
    const EXT: &str = "chrome-extension://abcdefghijklmnopabcdefghijklmnop";
    fn head(line: &str, origin: Option<&str>) -> String { format!("{line}\r\nHost: 127.0.0.1\r\n{}\r\n", origin.map(|o| format!("Origin: {o}\r\n")).unwrap_or_default()) }
    #[test] fn ping_from_extension() { let r = handle(&head("GET /ping HTTP/1.1", Some(EXT)), ""); assert_eq!(r.status, "200 OK"); assert!(r.forward.is_none()); assert_eq!(r.origin.as_deref(), Some(EXT)); }
    #[test] fn capture_is_forwarded() { let r = handle(&head("POST /capture HTTP/1.1", Some(EXT)), "{\"items\":[]}"); assert_eq!(r.status, "202 Accepted"); assert_eq!(r.forward.as_deref(), Some("{\"items\":[]}")); }
    #[test] fn hello_with_empty_body() { let r = handle(&head("POST /hello HTTP/1.1", Some(EXT)), ""); assert_eq!(r.forward.as_deref(), Some("{}")); }
    #[test] fn web_pages_are_refused() { for o in [Some("https://evil.example"), Some("http://localhost:3000"), None, Some("chrome-extension://short"), Some("chrome-extension://ABCDEFGHIJKLMNOPABCDEFGHIJKLMNOP")] { let r = handle(&head("POST /capture HTTP/1.1", o), "{}"); assert_eq!(r.status, "403 Forbidden"); assert!(r.forward.is_none()); } }
    #[test] fn preflight_never_forwards() { let r = handle(&head("OPTIONS /capture HTTP/1.1", Some(EXT)), ""); assert_eq!(r.status, "204 No Content"); assert!(r.forward.is_none()); }
    #[test] fn unknown_path() { let r = handle(&head("GET /x HTTP/1.1", Some(EXT)), ""); assert_eq!(r.status, "404 Not Found"); }
    #[test] fn real_socket_roundtrip() {
        use std::sync::mpsc; let (tx, rx) = mpsc::channel(); start(move |o, b| { let _ = tx.send((o, b)); });
        std::thread::sleep(Duration::from_millis(200));
        let mut s = TcpStream::connect(("127.0.0.1", PORT)).unwrap(); let body = "{\"items\":[{\"kind\":\"link\",\"url\":\"https://a.com\"}]}";
        write!(s, "POST /capture HTTP/1.1\r\nHost: 127.0.0.1:{PORT}\r\nOrigin: {EXT}\r\nContent-Type: application/json\r\nContent-Length: {}\r\n\r\n{}", body.len(), body).unwrap();
        let mut out = String::new(); s.read_to_string(&mut out).unwrap(); assert!(out.starts_with("HTTP/1.1 202"), "{out}"); assert!(out.contains(&format!("Access-Control-Allow-Origin: {EXT}")));
        let (o, b) = rx.recv_timeout(Duration::from_secs(2)).unwrap(); assert_eq!(o, EXT); assert_eq!(b, body);
    }
}

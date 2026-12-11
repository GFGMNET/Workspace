//! The app's own login to MCPs that need one (plan ANY-LLM, function 5 — e.g. Higgsfield). The MCP standard's way (OAuth):
//! the MCP names its login server; the app registers itself there once, opens the login page in the browser (with PKCE),
//! the person logs in, the browser comes back to the app (`/api/mcp-login/callback`), and the app gets a pass for the MCP.
//! The pass is kept as a secret (`mcp-login.<server>`, under Settings → Secrets — deleting it logs out) and renewed by
//! itself. Claude CLI has its own login and does not use this.
use pw_core::workspace::Workspace;
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

struct Pending { verifier: String, client_id: String, token_endpoint: String, redirect: String, server: String, resource: String, at: u64 }
fn pending() -> &'static Mutex<HashMap<String, Pending>> { static P: OnceLock<Mutex<HashMap<String, Pending>>> = OnceLock::new(); P.get_or_init(|| Mutex::new(HashMap::new())) }

fn now() -> u64 { SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0) }
fn random(n: usize) -> Vec<u8> { let mut b = vec![0u8; n]; getrandom::getrandom(&mut b).expect("random numbers"); b }
/// base64url without padding (RFC 4648 §5), for PKCE and the state.
fn b64url(b: &[u8]) -> String {
    const A: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    let mut s = String::new();
    for c in b.chunks(3) {
        let n = (c[0] as u32) << 16 | (*c.get(1).unwrap_or(&0) as u32) << 8 | *c.get(2).unwrap_or(&0) as u32;
        for i in 0..=c.len() { s.push(A[(n >> (18 - 6 * i) & 63) as usize] as char); }
    }
    s
}
/// The secret's name for a server's login (letters, digits, `_ . -`, at most 64 characters).
pub fn secret_name(server: &str) -> String {
    let clean: String = server.chars().map(|c| if c.is_ascii_alphanumeric() || c == '_' || c == '-' || c == '.' { c } else { '-' }).collect();
    format!("mcp-login.{clean}").chars().take(64).collect()
}
fn client_secret_name(server: &str) -> String { secret_name(server).replacen("mcp-login.", "mcp-client.", 1) }
fn http() -> reqwest::Client { reqwest::Client::builder().connect_timeout(Duration::from_secs(15)).timeout(Duration::from_secs(30)).build().unwrap_or_else(|_| reqwest::Client::new()) }
async fn get_json(c: &reqwest::Client, url: &str) -> Option<Value> {
    let r = c.get(url).header("Accept", "application/json").send().await.ok()?;
    if !r.status().is_success() { return None; }
    r.json::<Value>().await.ok()
}

/// The pass for a server, when the person logged in before; renewed first when it is about to run out.
pub async fn bearer(ws: &Workspace, server: &str) -> Option<String> {
    let name = secret_name(server);
    let mut v: Value = ws.secret_get(&name).ok().flatten().and_then(|t| serde_json::from_str(&t).ok())?;
    let expires = v["expires_at"].as_u64().unwrap_or(0);
    if expires != 0 && expires < now() + 60 {
        let refresh = v["refresh_token"].as_str()?.to_string();
        let mut form = vec![("grant_type", "refresh_token".to_string()), ("refresh_token", refresh), ("client_id", v["client_id"].as_str().unwrap_or("").to_string())];
        if let Some(r) = v["resource"].as_str().filter(|r| !r.is_empty()) { form.push(("resource", r.to_string())); }
        let r = http().post(v["token_endpoint"].as_str()?).form(&form).send().await.ok()?;
        if !r.status().is_success() { let _ = ws.secret_remove(&name); return None; }
        let t: Value = r.json().await.ok()?;
        v["access_token"] = t["access_token"].clone();
        if t["refresh_token"].is_string() { v["refresh_token"] = t["refresh_token"].clone(); }
        v["expires_at"] = json!(t["expires_in"].as_u64().map(|e| now() + e).unwrap_or(0));
        let _ = ws.secret_set(&name, &v.to_string());
    }
    v["access_token"].as_str().map(|s| s.to_string())
}

/// Starts a login: finds the MCP's login server, registers the app there (once), and gives the address of the login
/// page to open in the browser. `port` is the app's own port (the browser comes back to it).
pub async fn start(ws: &Workspace, server: &str, mcp_url: &str, port: u16) -> Result<String, String> {
    let c = http();
    // 1) the MCP says where its login details are (or the well-known places)
    let hello = json!({ "jsonrpc": "2.0", "id": 1, "method": "initialize", "params": { "protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": { "name": "Workspace", "version": env!("CARGO_PKG_VERSION") } } });
    let r = c.post(mcp_url).header("Accept", "application/json, text/event-stream").json(&hello).send().await.map_err(|e| format!("can't be reached ({e})"))?;
    let www = r.headers().get("www-authenticate").and_then(|h| h.to_str().ok()).unwrap_or("").to_string();
    let named = www.split("resource_metadata=\"").nth(1).and_then(|s| s.split('"').next()).map(|s| s.to_string());
    let u = reqwest::Url::parse(mcp_url).map_err(|e| e.to_string())?;
    let origin = format!("{}://{}", u.scheme(), u.host_str().unwrap_or("")) + &u.port().map(|p| format!(":{p}")).unwrap_or_default();
    let path = u.path().trim_end_matches('/').to_string();
    let mut tries: Vec<String> = named.into_iter().collect();
    tries.push(format!("{origin}/.well-known/oauth-protected-resource{path}"));
    tries.push(format!("{origin}/.well-known/oauth-protected-resource"));
    let mut pr = None;
    for t in &tries { if let Some(v) = get_json(&c, t).await.filter(|v| v["authorization_servers"].is_array()) { pr = Some(v); break; } }
    let pr = pr.ok_or("it names no login server")?;
    let resource = pr["resource"].as_str().unwrap_or(mcp_url).to_string();
    let as_url = pr["authorization_servers"][0].as_str().ok_or("it names no login server")?.trim_end_matches('/').to_string();
    // 2) the login server's details
    let au = reqwest::Url::parse(&as_url).map_err(|e| e.to_string())?;
    let a_origin = format!("{}://{}", au.scheme(), au.host_str().unwrap_or("")) + &au.port().map(|p| format!(":{p}")).unwrap_or_default();
    let a_path = au.path().trim_end_matches('/').to_string();
    let mut md = None;
    for t in [format!("{a_origin}/.well-known/oauth-authorization-server{a_path}"), format!("{a_origin}/.well-known/openid-configuration{a_path}"), format!("{as_url}/.well-known/openid-configuration")] {
        if let Some(v) = get_json(&c, &t).await.filter(|v| v["authorization_endpoint"].is_string() && v["token_endpoint"].is_string()) { md = Some(v); break; }
    }
    let md = md.ok_or("its login server gives no details")?;
    let redirect = format!("http://127.0.0.1:{port}/api/mcp-login/callback");
    // 3) the app registers itself there, once per server and address
    let cname = client_secret_name(server);
    let known: Option<Value> = ws.secret_get(&cname).ok().flatten().and_then(|t| serde_json::from_str(&t).ok())
        .filter(|v: &Value| v["redirect"] == redirect.as_str() && v["issuer"] == as_url.as_str());
    let client_id = match known.and_then(|v| v["client_id"].as_str().map(|s| s.to_string())) {
        Some(id) => id,
        None => {
            let reg = md["registration_endpoint"].as_str().ok_or("its login server doesn't let apps register")?;
            let body = json!({ "client_name": "Workspace", "redirect_uris": [redirect], "grant_types": ["authorization_code", "refresh_token"], "response_types": ["code"], "token_endpoint_auth_method": "none" });
            let r = c.post(reg).json(&body).send().await.map_err(|e| e.to_string())?;
            let v: Value = r.json().await.map_err(|e| e.to_string())?;
            let id = v["client_id"].as_str().ok_or_else(|| format!("registering the app failed: {}", v.to_string().chars().take(200).collect::<String>()))?.to_string();
            let _ = ws.secret_set(&cname, &json!({ "client_id": id, "redirect": redirect, "issuer": as_url }).to_string());
            id
        }
    };
    // 4) the login page, with PKCE (S256)
    let verifier = b64url(&random(32));
    let challenge = b64url(&Sha256::digest(verifier.as_bytes()));
    let state = b64url(&random(16));
    let mut params = vec![("response_type", "code".to_string()), ("client_id", client_id.clone()), ("redirect_uri", redirect.clone()),
        ("code_challenge", challenge), ("code_challenge_method", "S256".into()), ("state", state.clone()), ("resource", resource.clone())];
    let scopes: Vec<String> = pr["scopes_supported"].as_array().map(|a| a.iter().filter_map(|x| x.as_str().map(|s| s.to_string())).collect()).unwrap_or_default();
    if !scopes.is_empty() { params.push(("scope", scopes.join(" "))); }
    let url = reqwest::Url::parse_with_params(md["authorization_endpoint"].as_str().unwrap_or(""), &params).map_err(|e| e.to_string())?;
    {
        let mut p = pending().lock().unwrap();
        p.retain(|_, x| x.at + 3600 > now());
        p.insert(state, Pending { verifier, client_id, token_endpoint: md["token_endpoint"].as_str().unwrap_or("").to_string(), redirect, server: server.to_string(), resource, at: now() });
    }
    Ok(url.to_string())
}

/// GET /api/mcp-login/callback?code&state — the browser comes back after the login; the app gets the pass and keeps it.
pub async fn callback(ws: &Workspace, q: &HashMap<String, String>) -> (bool, String) {
    if let Some(e) = q.get("error") { return (false, format!("The login was not finished ({e}).")); }
    let Some(p) = q.get("state").and_then(|s| pending().lock().unwrap().remove(s)) else { return (false, "This login is unknown or too old. Start it again from the chat.".into()) };
    let Some(code) = q.get("code") else { return (false, "The login sent no code back.".into()) };
    let form = vec![("grant_type", "authorization_code".to_string()), ("code", code.clone()), ("redirect_uri", p.redirect.clone()),
        ("client_id", p.client_id.clone()), ("code_verifier", p.verifier.clone()), ("resource", p.resource.clone())];
    let r = match http().post(&p.token_endpoint).form(&form).send().await { Ok(r) => r, Err(e) => return (false, format!("The login server can't be reached ({e}).")) };
    let ok = r.status().is_success();
    let t: Value = r.json().await.unwrap_or(Value::Null);
    let Some(access) = t["access_token"].as_str().filter(|_| ok) else { return (false, format!("The login server gave no pass: {}", t.to_string().chars().take(200).collect::<String>())) };
    let v = json!({ "access_token": access, "refresh_token": t["refresh_token"], "expires_at": t["expires_in"].as_u64().map(|e| now() + e).unwrap_or(0),
        "client_id": p.client_id, "token_endpoint": p.token_endpoint, "resource": p.resource });
    match ws.secret_set(&secret_name(&p.server), &v.to_string()) {
        Ok(_) => (true, format!("Logged in to \"{}\". You can close this tab and send your message in the chat again.", p.server)),
        Err(e) => (false, format!("The pass could not be saved: {}", e.message)),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn base64url_without_padding() {
        assert_eq!(b64url(b""), "");
        assert_eq!(b64url(b"f"), "Zg");
        assert_eq!(b64url(b"fo"), "Zm8");
        assert_eq!(b64url(b"foo"), "Zm9v");
        assert_eq!(b64url(&[0xfb, 0xff]), "-_8");
        // RFC 7636 appendix B: the verifier's challenge
        assert_eq!(b64url(&Sha256::digest(b"dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")), "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
    }
    #[test]
    fn names() {
        assert_eq!(secret_name("higgsfield"), "mcp-login.higgsfield");
        assert_eq!(secret_name("my server"), "mcp-login.my-server");
        assert_eq!(client_secret_name("higgsfield"), "mcp-client.higgsfield");
    }
}

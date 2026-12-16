//! The app as an MCP client (plan ANY-LLM): a chat that is not Claude CLI gets the project's MCP connections from the app.
//! The app reads `.mcp.json` (the same file Claude CLI reads), starts or reaches each server, lists its tools and runs a
//! tool when the model asks for it. Two ways to reach a server, as the MCP standard names them: `stdio` (a program the app
//! starts; one JSON message per line) and `http` (Streamable HTTP: JSON-RPC by POST, the answer as JSON or as an event
//! stream), and the older `sse` way (an event stream the server keeps open; it names the address for the messages first).
use serde_json::{json, Value};
use std::collections::HashMap;
use std::path::Path;
use std::process::Stdio;
use std::time::Duration;
use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
use tokio::process::{Child, ChildStdin, ChildStdout};

const PROTOCOL: &str = "2025-06-18";

/// One MCP tool as the model sees it: `name` is what goes to the model (letters, digits, `_`, `-`, at most 64 characters),
/// `shown` is the name in the chat and for "Always allow" (`mcp__<server>__<tool>`, as Claude CLI names it).
#[derive(Clone)]
pub struct McpTool { pub name: String, pub shown: String, pub server: usize, pub tool: String, pub description: String, pub schema: Value }

enum Way {
    Stdio { _child: Child, input: ChildStdin, output: BufReader<ChildStdout> },
    Http { url: String, headers: Vec<(String, String)>, session: Option<String>, client: reqwest::Client },
    /// the older way: answers come on the event stream (read by a task), messages go by POST to the address it named
    Sse { post: String, headers: Vec<(String, String)>, client: reqwest::Client, answers: tokio::sync::mpsc::UnboundedReceiver<Value>, _reader: tokio::task::JoinHandle<()> },
}
pub struct Server { pub name: String, way: Way, next: u64 }

/// `${NAME}` in a value of `.mcp.json` is filled from the environment (Claude CLI does the same; the app's secrets are in
/// it as `PW_SECRET_…`). A name that is not there stays as it is.
fn fill(s: &str, env: &[(String, String)]) -> String {
    let mut out = String::new(); let mut rest = s;
    while let Some(i) = rest.find("${") {
        out.push_str(&rest[..i]);
        let after = &rest[i + 2..];
        match after.find('}') {
            Some(j) => {
                let (name, default) = match after[..j].split_once(":-") { Some((n, d)) => (n, Some(d)), None => (&after[..j], None) };
                match env.iter().find(|(k, _)| k == name).map(|(_, v)| v.clone()).or(default.map(|d| d.to_string())) {
                    Some(v) => out.push_str(&v),
                    None => out.push_str(&rest[i..i + 2 + j + 1]),
                }
                rest = &after[j + 1..];
            }
            None => { out.push_str(&rest[i..]); rest = ""; }
        }
    }
    out.push_str(rest);
    out
}
fn strs(v: &Value) -> Vec<String> { v.as_array().map(|a| a.iter().map(|x| x.as_str().map(|s| s.to_string()).unwrap_or_else(|| x.to_string())).collect()).unwrap_or_default() }
fn pairs(v: &Value) -> Vec<(String, String)> {
    v.as_object().map(|o| o.iter().map(|(k, x)| (k.clone(), x.as_str().map(|s| s.to_string()).unwrap_or_else(|| x.to_string()))).collect()).unwrap_or_default()
}

/// The way an entry of `.mcp.json` is reached: "stdio", "http", or "sse" (not offered).
pub fn kind(entry: &Value) -> String {
    let t = entry["type"].as_str().or(entry["transport"].as_str()).unwrap_or("").to_lowercase();
    if !t.is_empty() { return if t == "streamable-http" || t == "streamable_http" { "http".into() } else { t }; }
    if entry["url"].is_string() { "http".into() } else { "stdio".into() }
}

impl Server {
    /// Starts (stdio) or reaches (http) one server and says hello (`initialize`, then `notifications/initialized`).
    pub async fn open(name: &str, entry: &Value, dir: &Path, env: &[(String, String)]) -> Result<Server, String> {
        let way = match kind(entry).as_str() {
            "stdio" => {
                let cmd = fill(entry["command"].as_str().unwrap_or(""), env);
                if cmd.trim().is_empty() { return Err("no command".into()); }
                let args: Vec<String> = strs(&entry["args"]).iter().map(|a| fill(a, env)).collect();
                let mut all = env.to_vec();
                for (k, v) in pairs(&entry["env"]) { let v = fill(&v, env); all.retain(|(x, _)| !x.eq_ignore_ascii_case(&k)); all.push((k, v)); }
                let program = crate::chat::find_program(&cmd, &all);
                let mut c = tokio::process::Command::new(&program);
                #[cfg(windows)]
                c.creation_flags(0x0800_0000);
                c.args(&args).current_dir(dir).env_clear().envs(all).stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::null()).kill_on_drop(true);
                let mut child = c.spawn().map_err(|e| format!("can't start {cmd}: {e}"))?;
                let input = child.stdin.take().ok_or("no input")?;
                let output = BufReader::new(child.stdout.take().ok_or("no output")?);
                Way::Stdio { _child: child, input, output }
            }
            "http" => {
                let url = fill(entry["url"].as_str().unwrap_or(""), env);
                if url.trim().is_empty() { return Err("no url".into()); }
                let headers = pairs(&entry["headers"]).into_iter().map(|(k, v)| (k, fill(&v, env))).collect();
                let client = reqwest::Client::builder().connect_timeout(Duration::from_secs(15)).build().map_err(|e| e.to_string())?;
                Way::Http { url, headers, session: None, client }
            }
            "sse" => {
                let url = fill(entry["url"].as_str().unwrap_or(""), env);
                if url.trim().is_empty() { return Err("no url".into()); }
                let headers: Vec<(String, String)> = pairs(&entry["headers"]).into_iter().map(|(k, v)| (k, fill(&v, env))).collect();
                let client = reqwest::Client::builder().connect_timeout(Duration::from_secs(15)).build().map_err(|e| e.to_string())?;
                let mut r = client.get(&url).header("Accept", "text/event-stream");
                for (k, v) in &headers { r = r.header(k.as_str(), v.as_str()); }
                let mut resp = r.send().await.map_err(|e| format!("can't be reached ({e})"))?;
                if !resp.status().is_success() { return Err(format!("answered {}", resp.status().as_u16())); }
                let (tx, answers) = tokio::sync::mpsc::unbounded_channel::<Value>();
                let (etx, erx) = tokio::sync::oneshot::channel::<String>();
                let reader = tokio::spawn(async move {
                    let (mut buf, mut event, mut data) = (String::new(), String::new(), String::new());
                    let mut etx = Some(etx);
                    while let Ok(Some(b)) = resp.chunk().await {
                        buf.push_str(&String::from_utf8_lossy(&b));
                        while let Some(i) = buf.find('\n') {
                            let line = buf[..i].trim_end_matches('\r').to_string(); buf = buf[i + 1..].to_string();
                            if line.is_empty() {
                                if event == "endpoint" { if let Some(t) = etx.take() { let _ = t.send(data.trim().to_string()); } }
                                else if let Ok(v) = serde_json::from_str::<Value>(data.trim()) { let _ = tx.send(v); }
                                event.clear(); data.clear();
                            } else if let Some(e) = line.strip_prefix("event:") { event = e.trim().to_string(); }
                            else if let Some(d) = line.strip_prefix("data:") { if !data.is_empty() { data.push('\n'); } data.push_str(d.trim_start()); }
                        }
                    }
                });
                let endpoint = tokio::time::timeout(Duration::from_secs(30), erx).await.map_err(|_| "it named no address for messages".to_string())?.map_err(|_| "the event stream ended".to_string())?;
                let post = reqwest::Url::parse(&url).and_then(|u| u.join(&endpoint)).map_err(|e| e.to_string())?.to_string();
                Way::Sse { post, headers, client, answers, _reader: reader }
            }
            other => return Err(format!("the way \"{other}\" is not offered (only stdio, http and sse)")),
        };
        let mut s = Server { name: name.to_string(), way, next: 1 };
        let hello = json!({ "protocolVersion": PROTOCOL, "capabilities": {}, "clientInfo": { "name": "Workspace", "version": env!("CARGO_PKG_VERSION") } });
        tokio::time::timeout(Duration::from_secs(60), s.call("initialize", hello)).await.map_err(|_| "no answer in 60 seconds".to_string())??;
        s.notify("notifications/initialized").await?;
        Ok(s)
    }

    async fn notify(&mut self, method: &str) -> Result<(), String> {
        let msg = json!({ "jsonrpc": "2.0", "method": method });
        match &mut self.way {
            Way::Stdio { input, .. } => { input.write_all(format!("{msg}\n").as_bytes()).await.map_err(|e| e.to_string())?; input.flush().await.map_err(|e| e.to_string()) }
            Way::Sse { post, headers, client, .. } => {
                let mut r = client.post(post.as_str()).json(&msg);
                for (k, v) in headers.iter() { r = r.header(k.as_str(), v.as_str()); }
                r.send().await.map_err(|e| e.to_string()).map(|_| ())
            }
            Way::Http { url, headers, session, client } => {
                let mut r = client.post(url.as_str()).header("Accept", "application/json, text/event-stream").header("MCP-Protocol-Version", PROTOCOL).json(&msg);
                for (k, v) in headers.iter() { r = r.header(k.as_str(), v.as_str()); }
                if let Some(sid) = session { r = r.header("Mcp-Session-Id", sid.as_str()); }
                r.send().await.map_err(|e| e.to_string()).map(|_| ())
            }
        }
    }

    /// One request; the answer's `result`, or the server's error message.
    pub async fn call(&mut self, method: &str, params: Value) -> Result<Value, String> {
        let id = self.next; self.next += 1;
        let msg = json!({ "jsonrpc": "2.0", "id": id, "method": method, "params": params });
        let answer = match &mut self.way {
            Way::Stdio { input, output, .. } => {
                input.write_all(format!("{msg}\n").as_bytes()).await.map_err(|e| format!("the server stopped ({e})"))?;
                input.flush().await.map_err(|e| e.to_string())?;
                loop {
                    let mut line = String::new();
                    if output.read_line(&mut line).await.map_err(|e| e.to_string())? == 0 { return Err("the server stopped".into()); }
                    let Ok(v) = serde_json::from_str::<Value>(line.trim()) else { continue };
                    // a request or note from the server (e.g. a log line) is not the answer
                    if v["id"] == json!(id) && v.get("method").is_none() { break v; }
                }
            }
            Way::Sse { post, headers, client, answers, .. } => {
                let mut r = client.post(post.as_str()).json(&msg);
                for (k, v) in headers.iter() { r = r.header(k.as_str(), v.as_str()); }
                let resp = r.send().await.map_err(|e| format!("can't be reached ({e})"))?;
                if !resp.status().is_success() { return Err(format!("answered {}", resp.status().as_u16())); }
                loop {
                    let v = answers.recv().await.ok_or("the event stream ended")?;
                    if v["id"] == json!(id) && v.get("method").is_none() { break v; }
                }
            }
            Way::Http { url, headers, session, client } => {
                let mut r = client.post(url.as_str()).header("Accept", "application/json, text/event-stream").header("MCP-Protocol-Version", PROTOCOL).json(&msg);
                for (k, v) in headers.iter() { r = r.header(k.as_str(), v.as_str()); }
                if let Some(sid) = session.as_ref() { r = r.header("Mcp-Session-Id", sid.as_str()); }
                let resp = r.send().await.map_err(|e| format!("can't be reached ({e})"))?;
                if let Some(sid) = resp.headers().get("mcp-session-id").and_then(|h| h.to_str().ok()) { *session = Some(sid.to_string()); }
                let status = resp.status();
                let stream = resp.headers().get("content-type").and_then(|h| h.to_str().ok()).map(|c| c.contains("text/event-stream")).unwrap_or(false);
                let body = resp.text().await.map_err(|e| e.to_string())?;
                if !status.is_success() { return Err(format!("answered {}: {}", status.as_u16(), body.chars().take(300).collect::<String>())); }
                let found = if stream {
                    body.lines().filter_map(|l| l.strip_prefix("data:")).filter_map(|d| serde_json::from_str::<Value>(d.trim()).ok()).find(|v| v["id"] == json!(id))
                } else { serde_json::from_str::<Value>(&body).ok() };
                found.ok_or("no answer from the server")?
            }
        };
        if let Some(e) = answer.get("error").filter(|e| !e.is_null()) { return Err(e["message"].as_str().map(|s| s.to_string()).unwrap_or_else(|| e.to_string())); }
        Ok(answer["result"].clone())
    }

    /// All tools of the server (`tools/list`, page by page).
    pub async fn tools(&mut self) -> Result<Vec<Value>, String> {
        let mut all = vec![]; let mut cursor: Option<String> = None;
        for _ in 0..20 {
            let params = match &cursor { Some(c) => json!({ "cursor": c }), None => json!({}) };
            let r = tokio::time::timeout(Duration::from_secs(60), self.call("tools/list", params)).await.map_err(|_| "no tool list in 60 seconds".to_string())??;
            all.extend(r["tools"].as_array().cloned().unwrap_or_default());
            cursor = r["nextCursor"].as_str().map(|s| s.to_string());
            if cursor.is_none() { break; }
        }
        Ok(all)
    }

    /// Runs one tool; (ok, the text for the model, the pictures it sent as (type, base64)) — plan ANY-LLM, function 6.
    pub async fn run(&mut self, tool: &str, args: &Value) -> (bool, String, Vec<(String, String)>) {
        let args = if args.is_object() { args.clone() } else { json!({}) };
        match self.call("tools/call", json!({ "name": tool, "arguments": args })).await {
            Err(e) => (false, format!("The MCP \"{}\": {e}", self.name), vec![]),
            Ok(r) => {
                let mut parts: Vec<String> = vec![];
                let mut pictures: Vec<(String, String)> = vec![];
                for c in r["content"].as_array().cloned().unwrap_or_default() {
                    match c["type"].as_str().unwrap_or("") {
                        "text" => parts.push(c["text"].as_str().unwrap_or("").to_string()),
                        "resource" => parts.push(c["resource"]["text"].as_str().map(|s| s.to_string()).unwrap_or_else(|| c["resource"]["uri"].as_str().unwrap_or("").to_string())),
                        "resource_link" => parts.push(format!("{} {}", c["name"].as_str().unwrap_or(""), c["uri"].as_str().unwrap_or("")).trim().to_string()),
                        "image" if c["data"].is_string() => {
                            pictures.push((c["mimeType"].as_str().unwrap_or("image/png").to_string(), c["data"].as_str().unwrap_or("").to_string()));
                            parts.push(format!("(picture {}: see the next message)", pictures.len()));
                        }
                        t => parts.push(format!("({t} content)")),
                    }
                }
                if parts.is_empty() && !r["structuredContent"].is_null() { parts.push(r["structuredContent"].to_string()); }
                let mut t = parts.join("\n");
                if t.chars().count() > 100_000 { t = t.chars().take(100_000).collect::<String>() + "\n…(cut)"; }
                (r["isError"] != true, t, pictures)
            }
        }
    }
}

/// The name for the model: `mcp__<server>__<tool>` with only letters, digits, `_` and `-`, at most 64 characters (the
/// limit of the OpenAI-style tool list); a name that is taken already gets a number.
fn model_name(server: &str, tool: &str, taken: &HashMap<String, ()>) -> String {
    let clean = |s: &str| s.chars().map(|c| if c.is_ascii_alphanumeric() || c == '_' || c == '-' { c } else { '_' }).collect::<String>();
    let base: String = format!("mcp__{}__{}", clean(server), clean(tool)).chars().take(64).collect();
    if !taken.contains_key(&base) { return base; }
    (2..).map(|n| { let tail = format!("_{n}"); base.chars().take(64 - tail.len()).collect::<String>() + &tail }).find(|x| !taken.contains_key(x)).unwrap()
}

/// Starts every server of `.mcp.json` text; the ones that work with their tools, and a line for each one that does not.
/// A server that can't be used: (its name, its address when it is reached by http, why).
pub type Problem = (String, Option<String>, String);
pub async fn open_all(mcp_json: &str, dir: &Path, env: &[(String, String)], reserved: &[&str]) -> (Vec<Server>, Vec<McpTool>, Vec<Problem>) {
    let (mut servers, mut tools, mut problems) = (vec![], vec![], vec![]);
    let Some(list) = serde_json::from_str::<Value>(mcp_json).ok().and_then(|v| v["mcpServers"].as_object().cloned()) else { return (servers, tools, problems) };
    let mut taken: HashMap<String, ()> = reserved.iter().map(|r| (r.to_string(), ())).collect();
    for (name, entry) in list {
        let url = if kind(&entry) == "http" { entry["url"].as_str().map(|u| fill(u, env)) } else { None };
        let mut s = match Server::open(&name, &entry, dir, env).await { Ok(s) => s, Err(e) => { problems.push((name.clone(), url, format!("the MCP \"{name}\" can't be used ({e})"))); continue } };
        match s.tools().await {
            Err(e) => { problems.push((name.clone(), url, format!("the MCP \"{name}\" gave no tools ({e})"))); continue }
            Ok(list) => {
                let idx = servers.len();
                for t in list {
                    let Some(tool) = t["name"].as_str() else { continue };
                    let n = model_name(&name, tool, &taken); taken.insert(n.clone(), ());
                    let mut schema = t["inputSchema"].clone();
                    if !schema.is_object() { schema = json!({ "type": "object", "properties": {} }); }
                    tools.push(McpTool { name: n, shown: format!("mcp__{name}__{tool}"), server: idx, tool: tool.to_string(),
                        description: t["description"].as_str().unwrap_or("").chars().take(1000).collect(), schema });
                }
                servers.push(s);
            }
        }
    }
    (servers, tools, problems)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn fills_names_from_the_environment() {
        let env = vec![("PW_SECRET_KEY".to_string(), "abc".to_string())];
        assert_eq!(fill("Bearer ${PW_SECRET_KEY}", &env), "Bearer abc");
        assert_eq!(fill("${MISSING}", &env), "${MISSING}");
        assert_eq!(fill("${MISSING:-x}/y", &env), "x/y");
        assert_eq!(fill("no names", &env), "no names");
    }
    #[test]
    fn names_for_the_model() {
        let mut t = HashMap::new();
        assert_eq!(model_name("my server", "do.it", &t), "mcp__my_server__do_it");
        t.insert("mcp__a__b".to_string(), ());
        assert_eq!(model_name("a", "b", &t), "mcp__a__b_2");
        assert!(model_name(&"x".repeat(80), "y", &HashMap::new()).len() <= 64);
    }
    #[test]
    fn ways() {
        assert_eq!(kind(&json!({ "command": "x" })), "stdio");
        assert_eq!(kind(&json!({ "url": "http://x" })), "http");
        assert_eq!(kind(&json!({ "type": "sse", "url": "http://x" })), "sse");
        assert_eq!(kind(&json!({ "transport": "streamable-http", "url": "http://x" })), "http");
    }
}

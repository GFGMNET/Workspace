//! The MCP folder (plan docs/plans/done/MCP-YAML.md). One YAML file per MCP in `data/mcp/` says how its MCP server is started
//! or reached, what Claude keeps in the project folder, and an example sentence:
//!   name: Blender
//!   transport: stdio            (or http, with url: and headers:)
//!   command: uvx
//!   args: [blender-mcp]
//!   keep: the .blend files and exports
//!   example: Build me a Medieval Tavern in Blender, use Low Poly
//! The file's name (`blender`) is the name a project writes under its feature MCP (`mcp:` in project.yaml) and the name of
//! the project folder for the results. Only the MCPs a project names are used there. A connection that says itself how it
//! is started or reached counts; the file is used only when the connection says nothing. The files are read each time they
//! are needed, so a new file is found without a restart. The files that come with the app are in `app/starter/mcp/`.
//! Before 1.0.2 the MCPs of programs were a fixed list in the program, switched on with `programs:` in project.yaml.
use crate::workspace::{self as w, Project, Workspace};
use crate::yaml;
use serde_json::{json, Map, Value};
use std::fs;
use std::path::PathBuf;

fn str_of(v: &Value) -> String { match v { Value::String(s) => s.clone(), Value::Null => String::new(), other => other.to_string() } }

/// One MCP of the folder.
#[derive(Clone, Debug)]
pub struct FolderMcp {
    /// the file's name without .yaml: the name in a project, and the project folder for its results
    pub key: String,
    pub name: String,
    /// the entry for .mcp.json
    pub server: Value,
    /// what Claude keeps in the folder (the note in the chat)
    pub keep: String,
    pub example: String,
}
/// What is in the folder now: the MCPs that can be used, and the files that are left out (name, why).
#[derive(Clone, Debug, Default)]
pub struct McpFolder {
    pub mcps: Vec<FolderMcp>,
    pub left_out: Vec<(String, String)>,
}
impl McpFolder {
    pub fn find(&self, key: &str) -> Option<&FolderMcp> { self.mcps.iter().find(|m| m.key == key) }
}

/// How an MCP server is started or reached — from a connection of the feature MCP or from a file in the MCP folder — as its
/// entry for .mcp.json. None: it says nothing (or not enough) about that.
pub fn server_entry(r: &Value) -> Option<Value> {
    let has = |k: &str| r.get(k).map(|v| !v.is_null()).unwrap_or(false);
    let transport = r.get("transport").or(r.get("type")).map(str_of).filter(|s| !s.is_empty())
        .or_else(|| if has("url") { Some("http".into()) } else if has("command") { Some("stdio".into()) } else { None });
    let mut s = Map::new();
    match transport.as_deref() {
        Some("stdio") if has("command") => {
            let args: Vec<Value> = match r.get("args") { Some(Value::Array(a)) => a.iter().map(|x| json!(str_of(x))).collect(), Some(v) if !v.is_null() => str_of(v).split_whitespace().map(|x| json!(x)).collect(), _ => vec![] };
            s.insert("type".into(), json!("stdio")); s.insert("command".into(), json!(str_of(&r["command"]))); s.insert("args".into(), json!(args));
        }
        Some(t @ ("http" | "sse")) if has("url") => {
            s.insert("type".into(), json!(t)); s.insert("url".into(), json!(str_of(&r["url"])));
            if let Some(h) = r.get("headers").filter(|h| h.is_object()) { s.insert("headers".into(), h.clone()); }
        }
        _ => return None,
    }
    if let Some(e) = r.get("env").and_then(|e| e.as_object()).filter(|e| !e.is_empty()) { s.insert("env".into(), Value::Object(e.clone())); }
    Some(Value::Object(s))
}

/// The name of a connection (an item of the feature MCP) as it stands in .mcp.json: from its `name`, else from its file's name.
pub fn card_name(item: &Value) -> String {
    w::slugify(&item["data"].get("name").map(str_of).filter(|s| !s.is_empty()).unwrap_or_else(|| str_of(&item["id"])))
}

/// New names as new lines at the end of the `key:` part of a project.yaml, so nothing that is already there is written
/// again. None when the part is not written as a block (then the caller uses update_mapping).
fn add_lines_under(text: &str, key: &str, cur: &Value, add: &[String]) -> Option<String> {
    let mut lines: Vec<String> = text.split('\n').map(|l| l.to_string()).collect();
    let head = format!("{key}:");
    let at = lines.iter().position(|l| l.strip_prefix(head.as_str()).map(|r| { let r = r.trim(); r.is_empty() || r.starts_with('#') }).unwrap_or(false))?;
    // the part ends before the next key in the first column; blank lines and comments in the first column right before that key belong to it
    let top = |l: &str| l.chars().next().map(|c| !c.is_whitespace() && c != '#' && c != '-').unwrap_or(false);
    let mut end = at + 1;
    while end < lines.len() && !top(lines[end].as_str()) { end += 1; }
    while end > at + 1 && (lines[end - 1].trim().is_empty() || lines[end - 1].starts_with('#')) { end -= 1; }
    let indent_of = |l: &str| l[..l.len() - l.trim_start().len()].to_string();
    let fresh: Vec<String> = match cur {
        Value::Array(_) => {
            let item = lines[at + 1..end].iter().find(|l| { let t = l.trim_start(); t.trim_end() == "-" || t.starts_with("- ") })?;
            let indent = indent_of(item.as_str());
            add.iter().map(|n| format!("{indent}- {n}")).collect()
        }
        Value::Object(o) if !o.contains_key("items") => {
            let child = lines[at + 1..end].iter().find(|l| { let t = l.trim_start(); t.len() < l.len() && !t.is_empty() && !t.starts_with('#') && !t.starts_with('-') && t.contains(':') })?;
            let indent = indent_of(child.as_str());
            let mut v = vec![format!("{indent}items:")];
            v.extend(add.iter().map(|n| format!("{indent}  - {n}")));
            v
        }
        _ => return None,
    };
    let tail = lines.split_off(end);
    lines.extend(fresh);
    lines.extend(tail);
    Some(lines.join("\n"))
}

/// A project.yaml text with the names of `programs:` moved under `key:` (the project's feature MCP; decision 18).
/// `programs:` is taken out with update_mapping (everything else stays byte for byte). The names are added as new lines at
/// the end of the `key:` part, or as a new part when the project has none — so no comment is lost. Only a part that is not
/// written as a block is written again. None: there is no `programs:` (or the text can't be read).
pub fn programs_under_mcp(text: &str, key: &str) -> Option<String> {
    let v = match yaml::parse(text) { Ok(Value::Object(o)) => o, _ => return None };
    let programs = v.get("programs")?;
    let raw: Vec<String> = match programs { Value::Array(a) => a.iter().map(str_of).collect(), Value::Null => vec![], other => str_of(other).split(',').map(|x| x.to_string()).collect() };
    let mut names: Vec<String> = vec![];
    for r in raw {
        if r.trim().is_empty() { continue; }
        let n = w::slugify(r.trim());
        if !names.contains(&n) { names.push(n); }
    }
    let mut data = v.clone();
    data.remove("programs");
    let Some(cur) = v.get(key).filter(|m| !m.is_null()).cloned() else {
        if !names.is_empty() { data.insert(key.to_string(), json!(names)); }
        return Some(yaml::update_mapping(text, &data));
    };
    let name_of = |x: &Value| -> String { w::slugify(&match x { Value::Object(o) => o.get("name").or(o.get("title")).map(str_of).unwrap_or_default(), other => str_of(other) }) };
    let cards: Vec<Value> = match &cur { Value::Array(a) => a.clone(), Value::Object(o) => o.get("items").and_then(|i| i.as_array()).cloned().unwrap_or_default(), _ => vec![] };
    let add: Vec<String> = names.iter().filter(|n| !cards.iter().any(|c| name_of(c) == **n)).cloned().collect();
    let without = yaml::update_mapping(text, &data);
    if add.is_empty() { return Some(without); }
    let mut all = cards;
    all.extend(add.iter().map(|n| json!(n)));
    let want = match &cur { Value::Object(o) => { let mut o = o.clone(); o.insert("items".into(), Value::Array(all)); Value::Object(o) }, _ => Value::Array(all) };
    let mut wanted = data.clone();
    wanted.insert(key.to_string(), want);
    if let Some(tried) = add_lines_under(&without, key, &cur, &add) {
        if yaml::parse(&tried).ok() == Some(Value::Object(wanted.clone())) { return Some(tried); }
    }
    Some(yaml::update_mapping(&without, &wanted))
}

impl Workspace {
    pub fn mcp_dir(&self) -> PathBuf { self.root.join("mcp") }

    /// Every MCP in `data/mcp/`, read now. A broken or incomplete file is left out (with why).
    pub fn mcp_folder(&self) -> McpFolder {
        let dir = self.mcp_dir();
        let mut names: Vec<String> = fs::read_dir(&dir).map(|rd| rd.flatten().filter(|e| e.path().is_file()).map(|e| e.file_name().to_string_lossy().to_string())
            .filter(|n| n.ends_with(".yaml") && !n.starts_with('.') && !n.starts_with('_')).collect()).unwrap_or_default();
        names.sort();
        let mut out = McpFolder::default();
        for n in names {
            let key = w::slugify(n.trim_end_matches(".yaml"));
            if key.is_empty() || out.find(&key).is_some() || out.left_out.iter().any(|(k, _)| *k == key) { continue; }
            let d = match fs::read_to_string(dir.join(&n)).ok().map(|t| yaml::parse(&t)) {
                Some(Ok(Value::Object(o))) => Value::Object(o),
                _ => { out.left_out.push((key, "can't be read".to_string())); continue; }
            };
            let name = d.get("name").map(str_of).unwrap_or_default().trim().to_string();
            let text = |k: &str| d.get(k).map(str_of).unwrap_or_default().trim().to_string();
            match server_entry(&d) {
                Some(server) if !name.is_empty() => { let (keep, example) = (text("keep"), text("example")); out.mcps.push(FolderMcp { key, name, server, keep, example }); }
                _ => out.left_out.push((key, "is incomplete".to_string())),
            }
        }
        out
    }

    /// The MCPs of the folder that a project uses: its connections that say nothing themselves and are named like a file.
    /// Second: the files it names that are left out (name, why) — for the note in the chat.
    pub fn project_mcps(&self, p: &Project) -> (Vec<FolderMcp>, Vec<(String, String)>) {
        let folder = self.mcp_folder();
        let mut used: Vec<FolderMcp> = vec![];
        let mut bad: Vec<(String, String)> = vec![];
        for f in p.features.iter().filter(|f| !f.missing && f.def.as_ref().map(|d| d["for_claude"] == "mcp").unwrap_or(false)) {
            for it in crate::items::list_records(p, f) {
                if server_entry(&it["data"]).is_some() { continue; }
                let name = card_name(&it);
                if let Some(m) = folder.find(&name) {
                    if !used.iter().any(|u| u.key == m.key) { used.push(m.clone()); }
                } else if let Some(b) = folder.left_out.iter().find(|(k, _)| *k == name) {
                    if !bad.contains(b) { bad.push(b.clone()); }
                }
            }
        }
        (used, bad)
    }

    /// The project folder for an MCP's results (plan FOLDERS): `folder:` of its entry under the feature MCP in project.yaml,
    /// else `folder:` of its card, else the MCP's name (as before).
    pub fn mcp_results_folder(&self, p: &Project, key: &str) -> String {
        let named = |v: &Value| v.as_str().map(|x| x.trim().to_string()).filter(|x| !x.is_empty());
        for f in p.features.iter().filter(|f| !f.missing && f.def.as_ref().map(|d| d["for_claude"] == "mcp").unwrap_or(false)) {
            for seed in f.seeds.iter().filter(|x| x.is_object()) {
                if w::slugify(&str_of(&seed["name"])) == key { if let Some(d) = named(&seed["folder"]) { return d; } }
            }
            for it in crate::items::list_records(p, f) {
                if card_name(&it) == key { if let Some(d) = named(&it["data"]["folder"]) { return d; } }
            }
        }
        key.to_string()
    }

    /// 1.0.1 → 1.0.2 (decision 18): the names in `programs:` of one project move under its feature MCP, and their cards are
    /// made. Nothing happens when the project has no `programs:`.
    pub fn move_programs_in(&self, slug: &str) -> bool {
        let Ok(p) = self.load_project(slug) else { return false };
        if p.error.is_some() || !p.data.contains_key("programs") { return false; }
        // the project's own key for the feature MCP (normally `mcp`)
        let key = p.features.iter().find(|f| !f.missing && f.def.as_ref().map(|d| d["for_claude"] == "mcp").unwrap_or(false)).map(|f| f.key.clone()).unwrap_or_else(|| "mcp".to_string());
        let Some(text) = programs_under_mcp(&p.yaml, &key) else { return false };
        if fs::write(&p.file, text).is_err() { return false; }
        let _ = self.sync_project(slug);
        true
    }
    /// The same for every project, at the start of the app.
    pub(crate) fn move_programs(&self) -> Vec<String> {
        let mut notes = vec![];
        for e in fs::read_dir(self.projects_dir()).map(|rd| rd.flatten().collect::<Vec<_>>()).unwrap_or_default() {
            let slug = e.file_name().to_string_lossy().to_string();
            if slug.starts_with('_') || slug.starts_with('.') || !e.path().join("project.yaml").exists() { continue; }
            if self.move_programs_in(&slug) { notes.push(format!("{slug}: the MCPs moved from programs: under the feature MCP")); }
        }
        notes
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn parsed(t: &str) -> Value { yaml::parse(t).ok().expect("yaml") }

    #[test]
    fn entry_for_mcp_json() {
        assert_eq!(server_entry(&json!({ "transport": "stdio", "command": "uvx", "args": ["blender-mcp"] })), Some(json!({ "type": "stdio", "command": "uvx", "args": ["blender-mcp"] })));
        assert_eq!(server_entry(&json!({ "url": "http://localhost:8080/mcp" })), Some(json!({ "type": "http", "url": "http://localhost:8080/mcp" })));
        assert_eq!(server_entry(&json!({ "command": "freecad-mcp", "env": { "FREECAD_MODE": "xmlrpc" } })), Some(json!({ "type": "stdio", "command": "freecad-mcp", "args": [], "env": { "FREECAD_MODE": "xmlrpc" } })));
        assert_eq!(server_entry(&json!({ "name": "blender" })), None);
        assert_eq!(server_entry(&json!({ "transport": "http" })), None);
        assert_eq!(card_name(&json!({ "id": "x", "data": { "name": "My Service" } })), "my-service");
        assert_eq!(card_name(&json!({ "id": "blender", "data": {} })), "blender");
    }

    #[test]
    fn programs_move_into_a_new_part() {
        let before = "name: Old one\n# made with 1.0.1\nwiki:\n  - Home\nprograms: [blender, godot]   # ticked under Manage\nchat:\n  permissions: ask\n";
        let after = programs_under_mcp(before, "mcp").expect("moved");
        let v = parsed(&after);
        assert!(v.get("programs").is_none());
        assert_eq!(v["mcp"], json!(["blender", "godot"]));
        assert_eq!(v["wiki"], json!(["Home"]));
        assert!(after.contains("# made with 1.0.1") && after.contains("wiki:\n  - Home\n") && after.contains("chat:\n  permissions: ask\n"));
        assert_eq!(programs_under_mcp("name: x\nwiki: {}\n", "mcp"), None);
    }

    #[test]
    fn programs_move_as_new_lines_and_comments_stay() {
        let before = "name: Old two\nmcp:\n  - name: filesystem   # mine\n    transport: stdio\n    command: npx\n    args: [-y, \"@modelcontextprotocol/server-filesystem\", \".\"]\n# programs I use\nprograms:\n  - Blender\n  - openscad\nchat:\n  permissions: ask\n";
        let after = programs_under_mcp(before, "mcp").expect("moved");
        let v = parsed(&after);
        assert!(v.get("programs").is_none());
        assert_eq!(v["mcp"][0]["name"], "filesystem");
        assert_eq!(v["mcp"][1], "blender");
        assert_eq!(v["mcp"][2], "openscad");
        // nothing in the part was written again
        assert!(after.contains("  - name: filesystem   # mine\n    transport: stdio\n    command: npx\n    args: [-y, \"@modelcontextprotocol/server-filesystem\", \".\"]\n  - blender\n  - openscad\n"));
        assert!(after.contains("chat:\n  permissions: ask\n"));

        let settings = "name: Old three\nmcp:\n  title: Connections   # own title\nprograms: freecad\nchat:\n  permissions: ask\n";
        let after = programs_under_mcp(settings, "mcp").expect("moved");
        assert!(after.contains("  title: Connections   # own title\n  items:\n    - freecad\n"));
        assert_eq!(parsed(&after)["mcp"], json!({ "title": "Connections", "items": ["freecad"] }));

        let flat = "name: Old four\nprograms:\n- unreal\nmcp:\n- one   # first\n- two\n\n# the chat\nchat:\n  permissions: ask\n";
        let after = programs_under_mcp(flat, "mcp").expect("moved");
        assert!(after.contains("mcp:\n- one   # first\n- two\n- unreal\n\n# the chat\nchat:\n"));
        assert_eq!(parsed(&after)["mcp"], json!(["one", "two", "unreal"]));
    }

    #[test]
    fn programs_move_when_the_part_is_on_one_line_or_already_has_the_name() {
        let line = "name: Old five\nmcp: { title: Short }\nprograms: unity, godot\nchat:\n  permissions: ask\n";
        let v = parsed(&programs_under_mcp(line, "mcp").expect("moved"));
        assert!(v.get("programs").is_none());
        assert_eq!(v["mcp"], json!({ "title": "Short", "items": ["unity", "godot"] }));

        let there = "name: Old six\nmcp:\n  - blender   # already here\nprograms: [blender]\n";
        let after = programs_under_mcp(there, "mcp").expect("moved");
        assert_eq!(parsed(&after)["mcp"], json!(["blender"]));
        assert!(after.contains("  - blender   # already here\n") && !after.contains("programs"));

        let own = "name: Old seven\nconnections:\n  feature: mcp\nprograms: [godot]\n";
        let after = programs_under_mcp(own, "connections").expect("moved");
        assert_eq!(parsed(&after)["connections"], json!({ "feature": "mcp", "items": ["godot"] }));
    }
}

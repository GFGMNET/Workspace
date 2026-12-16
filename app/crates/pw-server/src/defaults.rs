//! "Download default" (plan docs/plans/done/DOWNLOAD-DEFAULT.md): the button in the MCP tab and the one in the Skills tab get
//! the default MCPs (`default/mcp/*.yaml`) or the default skills (`default/skills/<name>/` with a `SKILL.md`) from
//! the app's own repository on GitHub — the repository the update check asks, branch `main` — and put them into `data/mcp/`
//! or `data/skills/`. A default that is missing is added; one that is there is only replaced when the one from the
//! repository has a higher `version:` (the same rule as at the start of the app, `Workspace::take_default_mcp`).
//! Nothing else in the folder is touched, and nothing is switched on in a project.
//! GitHub is asked like the update check does it: without a sign-in, `UPDATE_API` stands in for it in the tests.
use crate::github::http;
use pw_core::paths;
use pw_core::workspace::{err, HttpError, Workspace};
use serde_json::{json, Value};
use std::time::Duration;

const API: &str = "https://api.github.com";
/// Where GitHub hands out the files of a public repository.
const RAW: &str = "https://raw.githubusercontent.com/";
const BRANCH: &str = "main";
/// Limits, so a mistake in the repository can't fill the disk: one file, the files of one skill, folders inside a skill.
const MAX_FILE: u64 = 1024 * 1024;
const MAX_FILES: usize = 200;
const MAX_DEPTH: usize = 4;

/// The name of a default MCP or skill (as in pw-core): letters, digits, `-` and `_`; not hidden.
fn name_ok(n: &str) -> bool {
    !n.is_empty() && !n.starts_with('.') && !n.starts_with('_') && n.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
}
/// The name of a file or folder inside a skill: one plain name (it becomes part of an address, so no `?`, `#` or `%`).
fn part_ok(n: &str) -> bool { !n.is_empty() && n != "." && n != ".." && !n.contains(['/', '\\', ':', '?', '#', '%']) }
fn repo_ok(r: &str) -> bool {
    let mut parts = r.split('/');
    let ok = |p: Option<&str>| p.map(|p| !p.is_empty() && p != "." && p != ".." && p.chars().all(|c| c.is_ascii_alphanumeric() || "_.-".contains(c))).unwrap_or(false);
    ok(parts.next()) && ok(parts.next()) && parts.next().is_none()
}

/// What is in one folder of the repository (GitHub's "contents"). A folder that is not there is an empty list.
async fn list(api: &str, repo: &str, path: &str) -> Result<Vec<Value>, HttpError> {
    let r = http().get(format!("{api}/repos/{repo}/contents/{path}?ref={BRANCH}")).header("Accept", "application/vnd.github+json")
        .timeout(Duration::from_secs(15)).send().await
        .map_err(|e| err(502, format!("GitHub can't be reached. Nothing was changed. ({e})")))?;
    let code = r.status().as_u16();
    if code == 404 { return Ok(vec![]); }
    if code == 403 || code == 429 { return Err(err(429, "GitHub doesn't answer right now (too many requests). Try again later. Nothing was changed.")); }
    if !r.status().is_success() { return Err(err(502, format!("GitHub answered {code}. Nothing was changed."))); }
    let v: Value = r.json().await.map_err(|e| err(502, format!("GitHub answered something unexpected: {e}")))?;
    Ok(v.as_array().cloned().unwrap_or_default())
}

/// One file of a listing. It is only taken from GitHub's own address for files (in the tests: from the stand-in).
async fn fetch(api: &str, entry: &Value) -> Option<Vec<u8>> {
    let url = entry["download_url"].as_str()?;
    let stand_in = format!("{api}/");
    if !(url.starts_with(RAW) || (api != API && url.starts_with(stand_in.as_str()))) { return None; }
    if entry["size"].as_u64().unwrap_or(0) > MAX_FILE { return None; }
    let r = http().get(url).timeout(Duration::from_secs(30)).send().await.ok()?;
    if !r.status().is_success() { return None; }
    let b = r.bytes().await.ok()?;
    if b.len() as u64 > MAX_FILE { return None; }
    Some(b.to_vec())
}

/// Every file of one default skill: its path inside the skill, and its entry in the listing.
async fn skill_entries(api: &str, repo: &str, name: &str) -> Result<Vec<(String, Value)>, HttpError> {
    let root = format!("{}/{name}", paths::REPO_DEFAULT_SKILLS);
    let mut out: Vec<(String, Value)> = vec![];
    let mut todo: Vec<(String, usize)> = vec![(String::new(), 0)];
    while let Some((rel, depth)) = todo.pop() {
        let path = if rel.is_empty() { root.clone() } else { format!("{root}/{rel}") };
        for e in list(api, repo, &path).await? {
            let n = e["name"].as_str().unwrap_or("").to_string();
            if !part_ok(&n) { continue; }
            let inside = if rel.is_empty() { n } else { format!("{rel}/{n}") };
            if e["type"] == "file" {
                if out.len() < MAX_FILES { out.push((inside, e)); }
            } else if e["type"] == "dir" && depth < MAX_DEPTH {
                todo.push((inside, depth + 1));
            }
        }
    }
    Ok(out)
}

/// POST /api/defaults/{what} — what: `mcp` or `skills`. The answer has a short `message` for the screen.
pub async fn download(ws: &Workspace, what: &str) -> Result<Value, HttpError> {
    if what != "mcp" && what != "skills" { return Err(err(400, "Only the defaults of MCP and of Skills can be downloaded")); }
    let api = std::env::var("UPDATE_API").unwrap_or_else(|_| API.into());
    let api = api.trim_end_matches('/');
    let repo = crate::updater::repo(ws);
    if !repo_ok(&repo) { return Err(err(400, "The repository in settings.yaml (updates: repo:) must look like owner/name")); }
    let mut added: Vec<String> = vec![];
    let mut updated: Vec<String> = vec![];
    let mut failed: Vec<String> = vec![];
    let mut found = 0usize;
    if what == "mcp" {
        for e in list(api, &repo, paths::REPO_DEFAULT_MCP).await? {
            let file = e["name"].as_str().unwrap_or("").to_string();
            let Some(key) = file.strip_suffix(".yaml").filter(|k| name_ok(k)).map(|k| k.to_string()) else { continue };
            if e["type"] != "file" { continue; }
            found += 1;
            let Some(text) = fetch(api, &e).await.and_then(|b| String::from_utf8(b).ok()) else { failed.push(key); continue };
            match ws.take_default_mcp(&file, &text) {
                Some("added") => added.push(key),
                Some(_) => updated.push(key),
                None => {}
            }
        }
    } else {
        for e in list(api, &repo, paths::REPO_DEFAULT_SKILLS).await? {
            let name = e["name"].as_str().unwrap_or("").to_string();
            if e["type"] != "dir" || !name_ok(&name) { continue; }
            let entries = skill_entries(api, &repo, &name).await?;
            // a folder without SKILL.md is not a skill
            let Some((_, md)) = entries.iter().find(|(rel, _)| rel.as_str() == "SKILL.md") else { continue };
            found += 1;
            let Some(text) = fetch(api, md).await.and_then(|b| String::from_utf8(b).ok()) else { failed.push(name); continue };
            if !ws.default_skill_wanted(&name, &text) { continue; }
            let mut files: Vec<(String, Vec<u8>)> = vec![];
            let mut complete = true;
            for (rel, entry) in &entries {
                if rel.as_str() == "SKILL.md" { files.push((rel.clone(), text.clone().into_bytes())); continue; }
                match fetch(api, entry).await {
                    Some(b) => files.push((rel.clone(), b)),
                    None => { complete = false; break; }
                }
            }
            if !complete { failed.push(name); continue; }
            match ws.take_default_skill(&name, &files) {
                Some("added") => added.push(name),
                Some(_) => updated.push(name),
                None => failed.push(name),
            }
        }
    }
    let thing = if what == "mcp" { "MCPs" } else { "skills" };
    let mut parts: Vec<String> = vec![];
    if !added.is_empty() { parts.push(format!("{} new ({})", added.len(), added.join(", "))); }
    if !updated.is_empty() { parts.push(format!("{} updated ({})", updated.len(), updated.join(", "))); }
    let mut message = if found == 0 { format!("There are no default {thing} yet.") }
        else if !parts.is_empty() { format!("Default {thing}: {}.", parts.join(", ")) }
        else if failed.is_empty() { "Everything is up to date.".to_string() }
        else { String::new() };
    if !failed.is_empty() { message = format!("{message} Could not get: {}.", failed.join(", ")).trim().to_string(); }
    Ok(json!({ "what": what, "found": found, "added": added, "updated": updated, "failed": failed, "message": message }))
}

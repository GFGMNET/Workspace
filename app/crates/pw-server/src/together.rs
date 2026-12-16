//! Working together in the app (plan docs/plans/done/WORKING-TOGETHER.md): when the file `workspace.yaml` next to the program
//! names a shared folder, the app keeps its pages (the data folder it works on) on this PC and lets
//! `pw_core::together::Session` carry the changes to and from the shared folder — looking every few seconds.
//! Without that file nothing here runs and the app works as before.
use pw_core::together::{self, Session};
use pw_core::workspace::Workspace;
use serde_json::{json, Value};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};
use std::time::Duration;

struct Shared { folder: PathBuf, pages: PathBuf, session: Mutex<Session> }
static SHARED: OnceLock<Shared> = OnceLock::new();

/// Seconds between two looks.
const EVERY: u64 = 2;

/// This PC's own place for the pages of a shared folder: `PW_LOCAL_DIR`, or the user's local app data.
fn local_base() -> PathBuf {
    if let Some(d) = std::env::var_os("PW_LOCAL_DIR").filter(|d| !d.is_empty()) { return PathBuf::from(d); }
    if cfg!(windows) { if let Some(d) = std::env::var_os("LOCALAPPDATA") { return PathBuf::from(d).join("Workspace"); } }
    if let Some(d) = std::env::var_os("XDG_DATA_HOME").filter(|d| !d.is_empty()) { return PathBuf::from(d).join("workspace"); }
    std::env::var_os("HOME").or_else(|| std::env::var_os("USERPROFILE")).map(PathBuf::from).unwrap_or_else(|| PathBuf::from(".")).join(".local").join("share").join("workspace")
}
/// The name shown to the others: the name this person is signed in with on this PC.
fn user_name() -> String {
    ["PW_USER", "USERNAME", "USER"].iter().find_map(|k| std::env::var(k).ok().filter(|v| !v.trim().is_empty())).unwrap_or_else(|| "someone".into())
}
/// Where the pages of this shared folder are kept on this PC (the app's data folder), and what it remembers about it.
fn places(shared: &Path) -> (PathBuf, PathBuf) {
    let key = together::hash(shared.to_string_lossy().to_lowercase().replace('\\', "/").trim_end_matches('/').as_bytes());
    let base = local_base().join("shared").join(&key[key.len() - 16..]);
    (base.join("data"), base.join("state"))
}

/// The data folder to work on when `workspace.yaml` names a shared folder; None: no such file, the app works as before.
pub fn data_folder(install: &Path) -> Option<PathBuf> {
    let shared = together::named_data_folder(install)?;
    Some(places(&shared).0)
}

/// A shared folder that already holds a plain data folder (it was shared before 1.0.4, or is a copy of someone's data
/// folder) and no change files yet: its pages are taken over once, as the start. The files there are left as they are.
fn take_over(shared: &Path, pages: &Path) {
    if pages.join(".together.json").exists() || shared.join("changes").exists() || !shared.join("projects").is_dir() { return; }
    fn copy(from: &Path, to: &Path, base: &Path) {
        let Ok(rd) = fs::read_dir(from) else { return };
        for e in rd.flatten() {
            let p = e.path();
            let rel = p.strip_prefix(base).map(|r| r.components().map(|c| c.as_os_str().to_string_lossy().to_string()).collect::<Vec<_>>().join("/")).unwrap_or_default();
            if p.is_dir() { if together::shared_path(&format!("{rel}/x")) { copy(&p, &to.join(e.file_name()), base); } }
            else if together::shared_path(&rel) && !to.join(e.file_name()).exists() { let _ = fs::create_dir_all(to); let _ = fs::copy(&p, to.join(e.file_name())); }
        }
    }
    copy(shared, pages, shared);
}

/// Before the app looks at its data folder for the first time: bring in what the others have done.
pub fn first_look(ws: &Workspace) {
    let Some(shared) = together::named_data_folder(&ws.install) else { return };
    let (pages, state) = places(&shared);
    if pages != ws.root { return; }                              // WORKSPACE_DIR names another folder: that one counts
    let _ = fs::create_dir_all(&shared);
    take_over(&shared, &pages);
    let mut session = Session::open(&shared, &pages, &state, &user_name());
    session.poll();
    let _ = SHARED.set(Shared { folder: shared, pages, session: Mutex::new(session) });
}

/// From then on: a look every few seconds.
pub fn keep_looking() {
    if SHARED.get().is_none() { return; }
    std::thread::spawn(|| loop {
        std::thread::sleep(Duration::from_secs(EVERY));
        if let Some(s) = SHARED.get() { if let Ok(mut session) = s.session.lock() { session.poll(); } }
    });
}

/// For the screens: is working together on, with which folder, as whom — and the message of an app that is too old.
pub fn state() -> Value {
    let Some(s) = SHARED.get() else { return json!({ "on": false }) };
    let Ok(session) = s.session.lock() else { return json!({ "on": true }) };
    json!({ "on": true, "shared": s.folder.to_string_lossy(), "pages": s.pages.to_string_lossy(), "user": &*session.user,
        "update": session.blocked, "message": session.messages.last() })
}

/// One look right now (after the app saved something, so the others get it without waiting for the next look).
pub fn look_now() { if let Some(s) = SHARED.get() { if let Ok(mut session) = s.session.lock() { session.poll(); } } }

/// A file of the data folder as the engine names it (`projects/<slug>/wiki/home.md`); None: not in the shared part.
fn rel_of(file: &Path) -> Option<(String, &'static Shared)> {
    let s = SHARED.get()?;
    let r = file.strip_prefix(&s.pages).ok()?;
    let rel = r.components().map(|c| c.as_os_str().to_string_lossy().to_string()).collect::<Vec<_>>().join("/");
    together::shared_path(&rel).then_some((rel, s))
}
/// A text is saved that the user had open since `base`: the text to write so that nobody's change in between is taken
/// away. None: write it as it is (working together is off, or nothing happened in between).
pub fn merged(file: &Path, base: &str, new: &str) -> Option<String> {
    let (rel, s) = rel_of(file)?;
    s.session.lock().ok()?.merged(&rel, base, new)
}
/// Who else is changing this file right now (their change arrived in the last 10 seconds).
pub fn who(file: &Path) -> Vec<String> {
    let Some((rel, s)) = rel_of(file) else { return vec![] };
    s.session.lock().map(|x| x.writing(&rel, 10_000)).unwrap_or_default()
}
/// After the app saved something: a look in the background, so the others get it without waiting for the next look.
pub fn saved() { if SHARED.get().is_some() { std::thread::spawn(look_now); } }

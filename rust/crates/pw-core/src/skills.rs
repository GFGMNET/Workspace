//! The Skills folder (plan docs/plans/done/SKILLS-FOLDER.md). One folder per skill in `data/skills/`, with its `SKILL.md` — the
//! form the Claude CLI uses:
//!   data/skills/release/SKILL.md      (and the skill's other files next to it)
//! The folder's name (`release`) is the name a project uses for the skill. The Claude CLI only finds a skill inside the
//! project folder, so a skill a project names is copied into `.claude/skills/<name>/` of that project. Only the named
//! skills are copied. When the skill changes in the folder later, the project gets the change — unless the skill was
//! changed inside the project: then it is the project's own and is never touched.
//! "Not changed inside the project" means it is exactly what the app itself put there: the empty start text of a new
//! skill, or the last copy. The app remembers the last copy in a small hidden file next to it (`.from-skills-folder.json`).
//! The folder is read each time it is needed, so a new skill is found without a restart. No skills come with the app.
use crate::items;
use crate::workspace::{self as w, Project, Workspace};
use serde_json::{json, Value};
use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};

/// What the app copied, next to the copy: `{ "files": { "<path>": "<fingerprint>" } }`.
pub const NOTE: &str = ".from-skills-folder.json";

/// What one look at a project's skills did (names of skills).
#[derive(Clone, Debug, Default, PartialEq)]
pub struct SkillsSync {
    /// copied from the folder for the first time
    pub copied: Vec<String>,
    /// copied again, because the skill changed in the folder
    pub updated: Vec<String>,
    /// in the folder too, but changed or written in the project: left alone
    pub own: Vec<String>,
    /// already what the folder has
    pub same: Vec<String>,
}

/// A fingerprint of a file's content (FNV-1a, 64 bit, and the length) — to see whether a file changed, not for security.
fn fingerprint(bytes: &[u8]) -> String {
    let mut h: u64 = 0xcbf2_9ce4_8422_2325;
    for b in bytes { h ^= u64::from(*b); h = h.wrapping_mul(0x0000_0100_0000_01b3); }
    format!("{h:016x}-{}", bytes.len())
}

fn join(base: &Path, rel: &str) -> PathBuf {
    let mut p = base.to_path_buf();
    for part in rel.split('/') { p.push(part); }
    p
}

/// Windows: a file marked read-only can't be replaced or removed; the mark is taken off first.
#[cfg(windows)]
fn unlock(p: &Path) {
    if let Ok(m) = fs::metadata(p) {
        let mut perm = m.permissions();
        if perm.readonly() { perm.set_readonly(false); let _ = fs::set_permissions(p, perm); }
    }
}
#[cfg(not(windows))]
fn unlock(_p: &Path) {}

/// Every file of a skill with its fingerprint (paths with `/` on every system) — without the note and without a `.git`
/// folder. Second: something is there that is not a plain file or folder (a link), or something can't be read.
fn files_of(dir: &Path) -> (BTreeMap<String, String>, bool) {
    fn walk(d: &Path, rel: &str, out: &mut BTreeMap<String, String>, odd: &mut bool) {
        let Ok(rd) = fs::read_dir(d) else { *odd = true; return };
        for e in rd.flatten() {
            let n = e.file_name().to_string_lossy().to_string();
            let r = if rel.is_empty() { n.clone() } else { format!("{rel}/{n}") };
            let Ok(t) = e.file_type() else { *odd = true; continue };
            if t.is_dir() {
                if n != ".git" { walk(&e.path(), &r, out, odd); }
            } else if t.is_file() {
                if r == NOTE { continue; }
                match fs::read(e.path()) { Ok(b) => { out.insert(r, fingerprint(&b)); } Err(_) => *odd = true }
            } else {
                *odd = true;
            }
        }
    }
    let mut out = BTreeMap::new();
    let mut odd = false;
    if dir.is_dir() { walk(dir, "", &mut out, &mut odd); }
    (out, odd)
}

/// The skills in the Skills folder: the name a project uses, and where the skill is. A folder without `SKILL.md` is not
/// a skill; names starting with `.` or `_` are left out.
fn folder_skills(dir: &Path) -> Vec<(String, PathBuf)> {
    let mut names: Vec<String> = fs::read_dir(dir).map(|rd| rd.flatten().map(|e| e.file_name().to_string_lossy().to_string())
        .filter(|n| !n.starts_with('.') && !n.starts_with('_')).collect()).unwrap_or_default();
    names.sort();
    let mut out: Vec<(String, PathBuf)> = vec![];
    for n in names {
        let d = dir.join(&n);
        if !d.is_dir() || !d.join("SKILL.md").is_file() { continue; }
        let key = w::slugify(&n);
        if out.iter().any(|(k, _)| *k == key) { continue; }
        out.push((key, d));
    }
    out.sort_by(|a, b| a.0.cmp(&b.0));
    out
}

/// The empty text the app writes for a new skill (items::skill_stub), with any title and description.
fn is_start_text(text: &str, id: &str) -> bool {
    let t = text.replace("\r\n", "\n");
    let Some(rest) = t.strip_prefix(format!("---\nname: {id}\ndescription: ").as_str()) else { return false };
    let Some((_description, rest)) = rest.split_once('\n') else { return false };
    let Some(rest) = rest.strip_prefix("---\n\n# ") else { return false };
    let Some((_title, rest)) = rest.split_once('\n') else { return false };
    rest == "\n## Instructions\n\n1. ...\n"
}

/// One skills folder of a project (`mine`, normally `.claude/skills`) against the Skills folder. For every skill the
/// project has: when the folder has one with that name, and the project's one is still what the app itself put there,
/// the folder's skill is copied. Anything else is not touched.
fn sync_dir(folder: &[(String, PathBuf)], mine: &Path) -> SkillsSync {
    let mut done = SkillsSync::default();
    if folder.is_empty() { return done; }
    // only real folders: a skill that is a link to somewhere else is the user's own business
    let mut ids: Vec<String> = fs::read_dir(mine).map(|rd| rd.flatten().filter(|e| e.file_type().map(|t| t.is_dir()).unwrap_or(false))
        .map(|e| e.file_name().to_string_lossy().to_string()).collect()).unwrap_or_default();
    ids.sort();
    for id in ids {
        let Some((_, src)) = folder.iter().find(|(k, _)| *k == id) else { continue };
        let dst = mine.join(&id);
        let (have, odd) = files_of(&dst);
        let note = read_note(&dst);
        let untouched = !odd && match &note {
            Some(n) => *n == have,
            None => have.len() == 1 && have.contains_key("SKILL.md") && fs::read_to_string(dst.join("SKILL.md")).map(|t| is_start_text(&t, &id)).unwrap_or(false),
        };
        if !untouched { done.own.push(id); continue; }
        let (want, _) = files_of(src);
        if note.as_ref() == Some(&want) { done.same.push(id); continue; }
        // a file that is gone in the folder goes in the project too (and a folder that is empty after that)
        for f in have.keys().filter(|f| !want.contains_key(*f)) {
            let file = join(&dst, f);
            unlock(&file);
            let _ = fs::remove_file(&file);
            let mut up = file.parent().map(|p| p.to_path_buf());
            while let Some(p) = up {
                if p == dst || fs::remove_dir(&p).is_err() { break; }
                up = p.parent().map(|x| x.to_path_buf());
            }
        }
        for (f, fp) in &want {
            if have.get(f) == Some(fp) { continue; }
            let to = join(&dst, f);
            if let Some(d) = to.parent() { let _ = fs::create_dir_all(d); }
            unlock(&to);
            let _ = fs::copy(join(src, f), &to);
        }
        // the note says what the app left in the project: when a file could not be copied, it is tried again next time
        let (now, _) = files_of(&dst);
        let complete = now == want;
        write_note(&dst, &now);
        if !complete { continue; }
        if note.is_some() { done.updated.push(id); } else { done.copied.push(id); }
    }
    done
}

// ---------- the note, and the projects ----------

fn note_text(files: &BTreeMap<String, String>) -> String {
    serde_json::to_string_pretty(&json!({ "files": files })).unwrap_or_default() + "\n"
}
fn read_note(skill: &Path) -> Option<BTreeMap<String, String>> {
    let v: Value = serde_json::from_str(&fs::read_to_string(skill.join(NOTE)).ok()?).ok()?;
    Some(v.get("files")?.as_object()?.iter().map(|(k, x)| (k.clone(), x.as_str().unwrap_or("").to_string())).collect())
}
/// Written only when it says something new (every change in a project makes the screens look again).
fn write_note(skill: &Path, files: &BTreeMap<String, String>) {
    let text = note_text(files);
    let file = skill.join(NOTE);
    if fs::read_to_string(&file).ok().as_deref() != Some(text.as_str()) { let _ = fs::write(file, text); }
}

impl Workspace {
    pub fn skills_dir(&self) -> PathBuf { self.root.join("skills") }

    /// The names of the skills in `data/skills/`, read now.
    pub fn skills_folder(&self) -> Vec<String> { folder_skills(&self.skills_dir()).into_iter().map(|(k, _)| k).collect() }

    /// Brings the skills of a project that come from the Skills folder up to date (see the top of this file). Called when
    /// a project is set up, when a skill is made, when the Skills tab is opened and when a chat begins.
    pub fn sync_skills(&self, p: &Project) -> SkillsSync {
        let mut done = SkillsSync::default();
        if p.error.is_some() { return done; }
        let mut dirs: Vec<PathBuf> = vec![];
        for f in p.features.iter().filter(|f| !f.missing && f.def.as_ref().map(|d| d["for_claude"] == "skills").unwrap_or(false)) {
            if let Ok(d) = items::feature_dir(p, f) { if !dirs.contains(&d) { dirs.push(d); } }
        }
        if dirs.is_empty() { return done; }
        let folder = folder_skills(&self.skills_dir());
        for d in dirs {
            let one = sync_dir(&folder, &d);
            done.copied.extend(one.copied);
            done.updated.extend(one.updated);
            done.own.extend(one.own);
            done.same.extend(one.same);
        }
        done
    }

    /// The skills folders of a project (one per Skills tab; a shared folder once).
    fn skill_dirs(p: &Project) -> Vec<PathBuf> {
        let mut dirs: Vec<PathBuf> = vec![];
        for f in p.features.iter().filter(|f| !f.missing && f.def.as_ref().map(|d| d["for_claude"] == "skills").unwrap_or(false)) {
            if let Ok(d) = items::feature_dir(p, f) { if !dirs.contains(&d) { dirs.push(d); } }
        }
        dirs
    }

    /// The project's skills for a chat that is not Claude CLI (plan ANY-LLM): (name, description, path of its SKILL.md
    /// inside the project). The model gets this list and reads a SKILL.md when a task fits it (the Agent Skills way).
    pub fn project_skill_list(&self, p: &Project) -> Vec<(String, String, String)> {
        let mut out = vec![];
        if p.error.is_some() { return out; }
        for d in Self::skill_dirs(p) {
            let Ok(rd) = fs::read_dir(&d) else { continue };
            let mut ids: Vec<String> = rd.flatten().filter(|e| e.path().join("SKILL.md").is_file()).map(|e| e.file_name().to_string_lossy().to_string()).collect();
            ids.sort();
            for id in ids {
                let file = d.join(&id).join("SKILL.md");
                let text = fs::read_to_string(&file).unwrap_or_default();
                let (meta, _) = w::split_front_matter(&text);
                let name = meta.get("name").and_then(|v| v.as_str()).map(|s| s.to_string()).unwrap_or_else(|| id.clone());
                let desc = meta.get("description").and_then(|v| v.as_str()).unwrap_or("").replace('\n', " ");
                let rel = file.strip_prefix(&p.dir).map(|r| r.to_string_lossy().replace('\\', "/")).unwrap_or_else(|_| file.to_string_lossy().to_string());
                out.push((name, desc, rel));
            }
        }
        out
    }

    /// Claude CLI only finds skills in `.claude/skills/` of the project (plan ANY-LLM). A Skills tab that keeps its skills
    /// somewhere else (the neutral `skills/`) gets a copy there before Claude CLI starts. Each copy carries a small file
    /// (`MIRROR`); only folders with it are replaced or removed — a skill written straight into `.claude/skills/` stays.
    pub fn mirror_skills_for_claude(&self, p: &Project) {
        if p.error.is_some() { return; }
        let target = p.dir.join(".claude").join("skills");
        let mut wanted: Vec<String> = vec![];
        for d in Self::skill_dirs(p).into_iter().filter(|d| *d != target) {
            let Ok(rd) = fs::read_dir(&d) else { continue };
            for e in rd.flatten().filter(|e| e.path().join("SKILL.md").is_file()) {
                let id = e.file_name().to_string_lossy().to_string();
                let dst = target.join(&id);
                if dst.exists() && !dst.join(MIRROR).exists() { continue; }
                let _ = fs::remove_dir_all(&dst);
                if w::copy_dir(&e.path(), &dst).is_ok() { let _ = fs::write(dst.join(MIRROR), "Copied by Workspace for Claude CLI. Change the skill in the Skills tab.\n"); }
                wanted.push(id);
            }
        }
        // a copy whose skill is gone goes too
        if let Ok(rd) = fs::read_dir(&target) {
            for e in rd.flatten() {
                let id = e.file_name().to_string_lossy().to_string();
                if e.path().join(MIRROR).exists() && !wanted.contains(&id) { let _ = fs::remove_dir_all(e.path()); }
            }
        }
    }
}

/// The mark on a copy that `mirror_skills_for_claude` made.
pub const MIRROR: &str = ".workspace-copy";

#[cfg(test)]
mod tests {
    use super::*;

    fn temp(name: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("pw-skills-{}-{name}", std::process::id()));
        let _ = fs::remove_dir_all(&d);
        fs::create_dir_all(&d).unwrap();
        d
    }
    fn put(base: &Path, rel: &str, text: &str) {
        let f = join(base, rel);
        fs::create_dir_all(f.parent().unwrap()).unwrap();
        fs::write(f, text).unwrap();
    }
    fn text(base: &Path, rel: &str) -> String { fs::read_to_string(join(base, rel)).unwrap_or_default() }
    fn skill(name: &str, body: &str) -> String { format!("---\nname: {name}\ndescription: Use this for {name}.\n---\n\n# {name}\n\n{body}\n") }
    fn stub(id: &str) -> String { items::skill_stub(id, id, None) }

    #[test]
    fn fingerprints_and_the_start_text() {
        assert_eq!(fingerprint(b""), "cbf29ce484222325-0");
        assert_eq!(fingerprint(b"a"), "af63dc4c8601ec8c-1");
        assert_ne!(fingerprint(b"one"), fingerprint(b"two"));
        assert!(is_start_text(&stub("release"), "release"));
        assert!(is_start_text(&items::skill_stub("release", "Release notes", Some("Use this when asked to publish.")), "release"));
        assert!(is_start_text(&stub("release").replace('\n', "\r\n"), "release"));
        assert!(!is_start_text(&stub("release"), "other"));
        assert!(!is_start_text(&(stub("release") + "2. My own step.\n"), "release"));
        assert!(!is_start_text(&skill("release", "1. Run the tests."), "release"));
    }

    #[test]
    fn the_folder_and_the_first_copy() {
        let t = temp("first");
        let (folder, mine) = (t.join("skills"), t.join("project").join(".claude").join("skills"));
        put(&folder, "release/SKILL.md", &skill("release", "1. Run the tests."));
        put(&folder, "release/scripts/check.sh", "#!/bin/sh\necho ok\n");
        put(&folder, "release/.git/config", "[core]\n");
        put(&folder, "Review Text/SKILL.md", &skill("review-text", "1. Read it twice."));
        put(&folder, "empty-folder/readme.txt", "no SKILL.md here");
        put(&folder, "_off/SKILL.md", &skill("off", "x"));
        put(&folder, "notes.txt", "not a skill");
        let found = folder_skills(&folder);
        assert_eq!(found.iter().map(|(k, _)| k.as_str()).collect::<Vec<_>>(), vec!["release", "review-text"]);

        // the project names "release" (the app wrote the empty start text) and has a skill of its own
        put(&mine, "release/SKILL.md", &stub("release"));
        put(&mine, "my-own/SKILL.md", &stub("my-own"));
        let first = sync_dir(&found, &mine);
        assert_eq!(first, SkillsSync { copied: vec!["release".into()], ..Default::default() });
        assert_eq!(text(&mine, "release/SKILL.md"), skill("release", "1. Run the tests."));
        assert_eq!(text(&mine, "release/scripts/check.sh"), "#!/bin/sh\necho ok\n");
        assert!(!mine.join("release").join(".git").exists(), "a .git folder is not part of the skill");
        assert!(mine.join("release").join(NOTE).is_file());
        assert!(!mine.join("review-text").exists(), "only the named skills");
        assert_eq!(text(&mine, "my-own/SKILL.md"), stub("my-own"));
        // nothing changed: nothing is copied or written again
        let note = text(&mine, &format!("release/{NOTE}"));
        assert_eq!(sync_dir(&found, &mine), SkillsSync { same: vec!["release".into()], ..Default::default() });
        assert_eq!(text(&mine, &format!("release/{NOTE}")), note);
        let _ = fs::remove_dir_all(&t);
    }

    #[test]
    fn a_change_in_the_folder_arrives_unless_the_project_changed_the_skill() {
        let t = temp("change");
        let (folder, mine) = (t.join("skills"), t.join("project").join(".claude").join("skills"));
        put(&folder, "release/SKILL.md", &skill("release", "1. Run the tests."));
        put(&folder, "release/scripts/check.sh", "echo ok\n");
        put(&mine, "release/SKILL.md", &stub("release"));
        sync_dir(&folder_skills(&folder), &mine);

        // the skill changes in the folder: new text, a new file, a file that is gone
        put(&folder, "release/SKILL.md", &skill("release", "1. Run the tests.\n2. Tell the team."));
        put(&folder, "release/reference.md", "# Reference\n");
        fs::remove_dir_all(folder.join("release").join("scripts")).unwrap();
        assert_eq!(sync_dir(&folder_skills(&folder), &mine), SkillsSync { updated: vec!["release".into()], ..Default::default() });
        assert!(text(&mine, "release/SKILL.md").contains("2. Tell the team."));
        assert_eq!(text(&mine, "release/reference.md"), "# Reference\n");
        assert!(!mine.join("release").join("scripts").exists(), "the file that is gone in the folder goes in the project, with its empty folder");

        // changed inside the project: never overwritten
        put(&mine, "release/SKILL.md", &(text(&mine, "release/SKILL.md") + "3. My own step.\n"));
        put(&folder, "release/SKILL.md", &skill("release", "A completely new text."));
        assert_eq!(sync_dir(&folder_skills(&folder), &mine), SkillsSync { own: vec!["release".into()], ..Default::default() });
        assert!(text(&mine, "release/SKILL.md").contains("3. My own step."));

        // a file of one's own next to a copied skill makes it the project's own
        put(&folder, "review/SKILL.md", &skill("review", "1. Read it twice."));
        put(&mine, "review/SKILL.md", &stub("review"));
        sync_dir(&folder_skills(&folder), &mine);
        put(&mine, "review/my-notes.md", "mine");
        put(&folder, "review/SKILL.md", &skill("review", "1. Read it three times."));
        let r = sync_dir(&folder_skills(&folder), &mine);
        assert_eq!(r.own, vec!["release".to_string(), "review".to_string()]);
        assert!(text(&mine, "review/SKILL.md").contains("twice") && mine.join("review").join("my-notes.md").is_file());

        // a skill written in the project stays, also when the folder gets one with the same name later
        put(&mine, "deploy/SKILL.md", &skill("deploy", "My way."));
        put(&folder, "deploy/SKILL.md", &skill("deploy", "The folder's way."));
        let r = sync_dir(&folder_skills(&folder), &mine);
        assert!(r.own.contains(&"deploy".to_string()) && r.copied.is_empty() && r.updated.is_empty());
        assert!(text(&mine, "deploy/SKILL.md").contains("My way."));
        assert!(!mine.join("deploy").join(NOTE).exists());
        let _ = fs::remove_dir_all(&t);
    }

    #[test]
    fn the_note() {
        let t = temp("note");
        let mut files = BTreeMap::new();
        files.insert("SKILL.md".to_string(), fingerprint(b"x"));
        files.insert("scripts/check.sh".to_string(), fingerprint(b"y"));
        write_note(&t, &files);
        assert_eq!(read_note(&t), Some(files.clone()));
        assert!(text(&t, NOTE).starts_with("{\n  \"files\": {\n    \"SKILL.md\": \""));
        fs::write(t.join(NOTE), "not json").unwrap();
        assert_eq!(read_note(&t), None);
        let _ = fs::remove_dir_all(&t);
    }
}

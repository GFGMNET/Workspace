//! Working together (plan docs/plans/done/WORKING-TOGETHER.md, part 8): several people, each with their own app, on one
//! shared folder — shared any way they like (network drive, DAV, OneDrive …).
//!
//! The one rule everything rests on: **no PC ever writes a file that another PC writes.** A session writes only into
//! `<shared>/changes/<its own name>/`, small change files that it adds and never changes. The readable pages are built
//! on each PC's own disk (`pages`) from all change files, by fixed rules, so every PC ends with the same pages — no
//! matter in which order or how late the change files arrive. Nothing here waits for the system to announce a change:
//! `poll()` looks itself.
//!
//! Kinds of files: text (changes of several people are put together letter by letter), records (YAML: one value per
//! top-level key, the later one counts), whole files (JSON: the later one counts), and everything that is not text
//! (pictures …: the later one counts; when two people replace it at the same time, both are kept as two files).
use serde_json::{json, Map, Value};
use std::collections::{BTreeMap, BTreeSet, HashMap, HashSet};
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::Arc;

/// What this app writes. An app that meets a higher number in the shared folder does not work on it (function 6).
pub const FORMAT: u64 = 1;
/// Text files up to this size are put together letter by letter; bigger ones count as "not text".
const TEXT_MAX: usize = 1_000_000;
const MARK: &str = ".together.json";

// ---------- ids ----------

/// The name of one change (and of one letter of a text): a counter that only goes up, the PC, a number.
#[derive(Clone, Debug, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct Id { pub l: u64, pub pc: Arc<str>, pub n: u64 }
impl Id {
    pub fn text(&self) -> String { format!("{}~{}~{}", self.l, self.pc, self.n) }
    pub fn parse(s: &str) -> Option<Id> {
        let mut p = s.splitn(3, '~');
        Some(Id { l: p.next()?.parse().ok()?, pc: Arc::from(p.next()?), n: p.next()?.parse().ok()? })
    }
    fn at(&self, i: u64) -> Id { Id { l: self.l, pc: self.pc.clone(), n: self.n + i } }
}

#[derive(Clone, Debug)]
enum Body {
    Ins { after: Option<Id>, s: String },
    Del { ranges: Vec<(Id, u64)> },
    Set { key: String, text: Option<String> },
    Order { keys: Vec<String> },
    Whole { text: String },
    Put { blob: String, hash: String, parent: Option<Id> },
    Rm { seen: Vec<Id> },
}
#[derive(Clone, Debug)]
struct Op {
    id: Id, file: String, user: Arc<str>, by_pc: Arc<str>, body: Body,
    /// The deletions of this file that the writer knew of when he made this change.
    gen: Vec<Id>,
    /// Made when the file was not there on the writer's PC (a new file, or one made again after it was deleted).
    fresh: bool,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Kind { Text, Record, Whole, Blob }

/// A stretch of a text that came with one change: its first letter's id, how many letters, and who typed it.
#[derive(Clone, Debug, PartialEq)]
pub struct Run { pub id: Id, pub len: u64, pub user: Arc<str> }

/// A page as it stands after all changes that are here.
#[derive(Clone, Debug, PartialEq)]
pub enum Built {
    Text { text: String, runs: Vec<Run> },
    Record { text: String },
    Whole { text: String },
    Blob { head: Id, hash: String, blob: String, extra: Vec<(String, String, String)> },
}
impl Built {
    fn hash(&self) -> String {
        match self { Built::Text { text, .. } | Built::Record { text } | Built::Whole { text } => hash(text.as_bytes()), Built::Blob { hash, .. } => hash.clone() }
    }
    fn text(&self) -> Option<&str> {
        match self { Built::Text { text, .. } | Built::Record { text } | Built::Whole { text } => Some(text), Built::Blob { .. } => None }
    }
    fn kind(&self) -> Kind { match self { Built::Text { .. } => Kind::Text, Built::Record { .. } => Kind::Record, Built::Whole { .. } => Kind::Whole, Built::Blob { .. } => Kind::Blob } }
}

/// Length and a checksum — enough to see whether a file changed or arrived whole (not a protection against attacks).
pub fn hash(b: &[u8]) -> String {
    let (mut a, mut c) = (0xcbf29ce484222325u64, 0x84222325cbf29ce4u64);
    for &x in b { a = (a ^ x as u64).wrapping_mul(0x100000001b3); c = (c.rotate_left(5) ^ x as u64).wrapping_mul(0x9E3779B97F4A7C15); }
    format!("{:x}-{:016x}{:016x}", b.len(), a, c)
}
fn now_ms() -> u64 { std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0) }

// ---------- comparing an old and a new text ----------

/// Pairs (index in a, index in b) of the parts that stay.
fn diff<T: PartialEq>(a: &[T], b: &[T]) -> Vec<(usize, usize)> {
    let mut s = 0; while s < a.len() && s < b.len() && a[s] == b[s] { s += 1; }
    let mut e = 0; while e < a.len() - s && e < b.len() - s && a[a.len() - 1 - e] == b[b.len() - 1 - e] { e += 1; }
    let (ma, mb) = (&a[s..a.len() - e], &b[s..b.len() - e]);
    let mut keep: Vec<(usize, usize)> = (0..s).map(|i| (i, i)).collect();
    let (n, m) = (ma.len(), mb.len());
    if n > 0 && m > 0 && n * m <= 4_000_000 {
        let w = m + 1; let mut t = vec![0u32; (n + 1) * w];
        for i in (0..n).rev() { for j in (0..m).rev() {
            t[i * w + j] = if ma[i] == mb[j] { t[(i + 1) * w + j + 1] + 1 } else { t[(i + 1) * w + j].max(t[i * w + j + 1]) };
        } }
        let (mut i, mut j) = (0, 0);
        while i < n && j < m {
            if ma[i] == mb[j] { keep.push((s + i, s + j)); i += 1; j += 1; }
            else if t[(i + 1) * w + j] >= t[i * w + j + 1] { i += 1 } else { j += 1 }
        }
    }
    for i in 0..e { keep.push((a.len() - e + i, b.len() - e + i)); }
    keep
}
fn lines(s: &str) -> Vec<&str> { if s.is_empty() { vec![""] } else { s.split_inclusive('\n').collect() } }
fn words(s: &str) -> Vec<&str> {
    let mut out = vec![]; let mut start = 0; let mut sp: Option<bool> = None;
    for (i, c) in s.char_indices() {
        let w = c.is_whitespace();
        if sp.is_some() && sp != Some(w) { out.push(&s[start..i]); start = i; }
        sp = Some(w);
    }
    if start < s.len() { out.push(&s[start..]); }
    out
}
/// Lines first, then words. A new line or word is all new; one that went away goes away whole; a changed word is
/// replaced whole. Inside a changed line the words that stayed are kept — but only when at least one real word stayed:
/// an empty line that becomes a line of text is a new line. So a line or a word is never built from pieces of another,
/// which would mix up what two people typed at the same time (or leave half a word when one of them deletes it).
fn diff_text(old: &str, new: &str) -> Vec<(usize, usize)> {
    let offs = |p: &[&str]| { let mut o = vec![0usize]; for x in p { o.push(o[o.len() - 1] + x.chars().count()); } o };
    let (pa, pb) = (lines(old), lines(new));
    let (oa, ob) = (offs(&pa), offs(&pb));
    let mut keep: Vec<(usize, usize)> = vec![];
    let (mut pi, mut pj) = (0, 0);
    let mut pairs = diff(&pa, &pb); pairs.push((pa.len(), pb.len()));
    for (i, j) in pairs {
        if i - pi == j - pj { for k in 0..i - pi {
            let (wa, wb) = (words(pa[pi + k]), words(pb[pj + k]));
            let same = diff(&wa, &wb);
            if !same.iter().any(|(x, _)| !wa[*x].chars().all(char::is_whitespace)) { continue; }
            let (wo, vo) = (offs(&wa), offs(&wb));
            for (x, y) in same { for c in 0..wo[x + 1] - wo[x] { keep.push((oa[pi + k] + wo[x] + c, ob[pj + k] + vo[y] + c)); } }
        } }
        if i < pa.len() { for k in 0..oa[i + 1] - oa[i] { keep.push((oa[i] + k, ob[j] + k)); } }
        pi = i + 1; pj = j + 1;
    }
    keep.sort();
    keep
}

/// A record's parts: one per top-level key (with the lines below it); what stands before the first key has the key "".
fn blocks(text: &str) -> Vec<(String, String)> {
    let mut out: Vec<(String, String)> = vec![]; let mut cur = (String::new(), String::new());
    for line in text.split_inclusive('\n') {
        let key = line.find(':').filter(|&i| i > 0 && line[..i].chars().enumerate().all(|(n, c)| c.is_ascii_alphanumeric() || c == '_' || (n > 0 && (c == ' ' || c == '.' || c == '-')))
            && line[i + 1..].chars().next().map(|c| c.is_whitespace()).unwrap_or(true)).map(|i| line[..i].to_string());
        if let Some(k) = key { if !cur.0.is_empty() || !cur.1.is_empty() { out.push(cur); } cur = (k, String::new()); }
        cur.1.push_str(line);
    }
    if !cur.0.is_empty() || !cur.1.is_empty() { out.push(cur); }
    let mut merged: Vec<(String, String)> = vec![];
    for (k, t) in out { if let Some(m) = merged.iter_mut().find(|m| m.0 == k) { m.1.push_str(&t); } else { merged.push((k, t)); } }
    merged
}

fn kind_of(file: &str, bytes: &[u8]) -> Kind {
    if bytes.len() > TEXT_MAX || bytes.contains(&0) || std::str::from_utf8(bytes).is_err() { return Kind::Blob; }
    let f = file.to_lowercase();
    if f.ends_with(".yaml") || f.ends_with(".yml") { Kind::Record } else if f.ends_with(".json") { Kind::Whole } else { Kind::Text }
}

/// What is not shared: the app's own files at the top of the data folder (secrets, window, update state …), each
/// project's trash and local Version Control copy, personal Claude settings, and this module's own helper files.
pub fn shared_path(rel: &str) -> bool {
    let parts: Vec<&str> = rel.split('/').collect();
    if parts[0].starts_with('.') { return false; }
    if parts.iter().any(|p| matches!(*p, ".trash" | ".version-control" | ".git" | "node_modules" | ".update") || p.starts_with(".pw-sync-")) { return false; }
    !rel.ends_with(".claude/settings.local.json")
}
fn walk(dir: &Path, base: &Path, out: &mut Vec<String>) {
    let Ok(rd) = fs::read_dir(dir) else { return };
    for e in rd.flatten() {
        let p = e.path();
        let Ok(r) = p.strip_prefix(base) else { continue };
        let rel = r.components().map(|c| c.as_os_str().to_string_lossy().to_string()).collect::<Vec<_>>().join("/");
        let Ok(ft) = e.file_type() else { continue };
        if ft.is_dir() { if shared_path(&format!("{rel}/x")) { walk(&p, base, out); } } else if ft.is_file() && shared_path(&rel) { out.push(rel); }
    }
}
fn write_atomic(f: &Path, data: &[u8]) -> std::io::Result<()> {
    if let Some(d) = f.parent() { fs::create_dir_all(d)?; }
    let tmp = f.with_file_name(format!(".pw-sync-{}.tmp", now_ms()));
    fs::write(&tmp, data)?;
    fs::rename(&tmp, f).or_else(|_| { let _ = fs::remove_file(f); fs::rename(&tmp, f) })
}

// ---------- op <-> JSON ----------

fn op_json(o: &Op) -> Value {
    let mut m = Map::new();
    m.insert("id".into(), json!(o.id.text())); m.insert("file".into(), json!(o.file));
    if !o.gen.is_empty() { m.insert("gen".into(), json!(o.gen.iter().map(|i| i.text()).collect::<Vec<_>>())); }
    if o.fresh { m.insert("new".into(), json!(true)); }
    match &o.body {
        Body::Ins { after, s } => { m.insert("t".into(), json!("ins")); m.insert("after".into(), after.as_ref().map(|a| json!(a.text())).unwrap_or(Value::Null)); m.insert("s".into(), json!(s)); }
        Body::Del { ranges } => { m.insert("t".into(), json!("del")); m.insert("r".into(), json!(ranges.iter().map(|(i, n)| json!([i.text(), n])).collect::<Vec<_>>())); }
        Body::Set { key, text } => { m.insert("t".into(), json!("set")); m.insert("key".into(), json!(key)); m.insert("text".into(), text.as_ref().map(|t| json!(t)).unwrap_or(Value::Null)); }
        Body::Order { keys } => { m.insert("t".into(), json!("order")); m.insert("keys".into(), json!(keys)); }
        Body::Whole { text } => { m.insert("t".into(), json!("whole")); m.insert("text".into(), json!(text)); }
        Body::Put { blob, hash, parent } => { m.insert("t".into(), json!("put")); m.insert("blob".into(), json!(blob)); m.insert("hash".into(), json!(hash)); m.insert("parent".into(), parent.as_ref().map(|a| json!(a.text())).unwrap_or(Value::Null)); }
        Body::Rm { seen } => { m.insert("t".into(), json!("rm")); m.insert("seen".into(), json!(seen.iter().map(|i| i.text()).collect::<Vec<_>>())); }
    }
    Value::Object(m)
}
fn op_parse(v: &Value, user: &Arc<str>, pc: &Arc<str>) -> Option<Op> {
    let id = Id::parse(v["id"].as_str()?)?; let file = v["file"].as_str()?.to_string();
    let oid = |x: &Value| x.as_str().and_then(Id::parse);
    let body = match v["t"].as_str()? {
        "ins" => Body::Ins { after: oid(&v["after"]), s: v["s"].as_str()?.to_string() },
        "del" => Body::Del { ranges: v["r"].as_array()?.iter().filter_map(|r| Some((Id::parse(r[0].as_str()?)?, r[1].as_u64()?))).collect() },
        "set" => Body::Set { key: v["key"].as_str()?.to_string(), text: v["text"].as_str().map(|s| s.to_string()) },
        "order" => Body::Order { keys: v["keys"].as_array()?.iter().filter_map(|k| k.as_str().map(|s| s.to_string())).collect() },
        "whole" => Body::Whole { text: v["text"].as_str()?.to_string() },
        "put" => Body::Put { blob: v["blob"].as_str()?.to_string(), hash: v["hash"].as_str()?.to_string(), parent: oid(&v["parent"]) },
        "rm" => Body::Rm { seen: v["seen"].as_array()?.iter().filter_map(oid).collect() },
        _ => return None,
    };
    let gen = v["gen"].as_array().map(|a| a.iter().filter_map(oid).collect()).unwrap_or_default();
    Some(Op { id, file, user: user.clone(), by_pc: pc.clone(), body, gen, fresh: v["new"].as_bool().unwrap_or(false) })
}
fn built_json(b: &Built) -> Value {
    match b {
        Built::Text { text, runs } => json!({ "k": "text", "text": text, "runs": runs.iter().map(|r| json!([r.id.text(), r.len, &*r.user])).collect::<Vec<_>>() }),
        Built::Record { text } => json!({ "k": "record", "text": text }),
        Built::Whole { text } => json!({ "k": "whole", "text": text }),
        Built::Blob { head, hash, blob, extra } => json!({ "k": "blob", "head": head.text(), "hash": hash, "blob": blob, "extra": extra.iter().map(|x| json!([x.0, x.1, x.2])).collect::<Vec<_>>() }),
    }
}
fn built_parse(v: &Value) -> Option<Built> {
    Some(match v["k"].as_str()? {
        "text" => Built::Text { text: v["text"].as_str()?.to_string(), runs: v["runs"].as_array()?.iter().filter_map(|r| Some(Run { id: Id::parse(r[0].as_str()?)?, len: r[1].as_u64()?, user: Arc::from(r[2].as_str()?) })).collect() },
        "record" => Built::Record { text: v["text"].as_str()?.to_string() },
        "whole" => Built::Whole { text: v["text"].as_str()?.to_string() },
        "blob" => Built::Blob { head: Id::parse(v["head"].as_str()?)?, hash: v["hash"].as_str()?.to_string(), blob: v["blob"].as_str()?.to_string(),
            extra: v["extra"].as_array()?.iter().filter_map(|x| Some((x[0].as_str()?.to_string(), x[1].as_str()?.to_string(), x[2].as_str()?.to_string()))).collect() },
        _ => return None,
    })
}

// ---------- the session: the app on one PC ----------

struct Shown { cur: Built, sig: String }

pub struct Session {
    pub shared: PathBuf,
    pub pages: PathBuf,
    state: PathBuf,
    pub pc: Arc<str>,
    pub user: Arc<str>,
    pub format: u64,
    clock: u64,
    seq: u64,
    n: u64,
    ops: BTreeMap<Id, Op>,
    by_file: HashMap<String, BTreeSet<Id>>,
    known: HashSet<String>,
    seen_at: HashMap<Id, u64>,
    shown: HashMap<String, Shown>,
    /// What a page looked like when it was last read: length, time of change, checksum, and when it was read.
    stat: HashMap<String, (u64, u128, String, u64)>,
    buffers: BTreeMap<String, String>,
    extras: HashSet<String>,
    dead: HashMap<String, String>,
    /// What each page looked like before its last changes (the newest first, since the app started), to find the state a late save was made from.
    history: HashMap<String, std::collections::VecDeque<Built>>,
    waiting: std::cell::RefCell<HashSet<String>>,
    verified: std::cell::RefCell<HashSet<String>>,
    /// Set when a newer app uses the shared folder: this app then does not work on it.
    pub blocked: bool,
    /// Everything the user is told (only the message of `blocked`).
    pub messages: Vec<String>,
    /// Every path this session wrote in the shared folder (for the checks).
    pub wrote: Vec<String>,
    clock_ms: Option<u64>,
}

fn clean(s: &str) -> String { let t: String = s.to_lowercase().chars().map(|c| if c.is_ascii_alphanumeric() { c } else { '-' }).collect(); let t = t.trim_matches('-').to_string(); if t.is_empty() { "pc".into() } else { t } }

impl Session {
    /// `state` is this PC's own folder for what it remembers; it holds the PC's name, which never leaves this PC.
    pub fn open(shared: &Path, pages: &Path, state: &Path, user: &str) -> Session {
        let _ = fs::create_dir_all(state); let _ = fs::create_dir_all(pages);
        let name_file = state.join("pc");
        let pc = fs::read_to_string(&name_file).ok().map(|s| s.trim().to_string()).filter(|s| !s.is_empty()).unwrap_or_else(|| {
            let mut b = [0u8; 4]; let _ = getrandom::getrandom(&mut b);
            let name = format!("{}-{}", clean(user), b.iter().map(|x| format!("{x:02x}")).collect::<String>());
            let _ = fs::write(&name_file, &name); name
        });
        Session::open_as(shared, pages, state, user, &pc, FORMAT)
    }
    pub fn open_as(shared: &Path, pages: &Path, state: &Path, user: &str, pc: &str, format: u64) -> Session {
        let _ = fs::create_dir_all(state); let _ = fs::create_dir_all(pages);
        let mut s = Session { shared: shared.to_path_buf(), pages: pages.to_path_buf(), state: state.to_path_buf(), pc: Arc::from(clean(pc).as_str()), user: Arc::from(user), format,
            clock: 0, seq: 0, n: 0, ops: BTreeMap::new(), by_file: HashMap::new(), known: HashSet::new(), seen_at: HashMap::new(), shown: HashMap::new(), stat: HashMap::new(),
            buffers: BTreeMap::new(), extras: HashSet::new(), dead: HashMap::new(), history: HashMap::new(), waiting: Default::default(), verified: Default::default(), blocked: false, messages: vec![], wrote: vec![], clock_ms: None };
        s.load();
        s
    }
    /// For tests: a clock of their own.
    pub fn set_clock(&mut self, ms: u64) { self.clock_ms = Some(ms); }
    fn now(&self) -> u64 { self.clock_ms.unwrap_or_else(now_ms) }
    fn mine(&self) -> PathBuf { self.shared.join("changes").join(&*self.pc) }

    fn snap_file(&self, file: &str) -> PathBuf { self.state.join("shown").join(format!("{}.json", hash(file.as_bytes()))) }
    fn load(&mut self) {
        let st: Value = fs::read_to_string(self.state.join("state.json")).ok().and_then(|t| serde_json::from_str(&t).ok()).unwrap_or(Value::Null);
        self.clock = st["clock"].as_u64().unwrap_or(0); self.seq = st["seq"].as_u64().unwrap_or(0);
        // the pages folder was emptied or is new: start as a new PC — everything is built again, nothing counts as deleted
        if !self.pages.join(MARK).exists() { let _ = fs::remove_dir_all(self.state.join("shown")); let _ = fs::remove_file(self.state.join("stat.json")); return; }
        if let Some(m) = fs::read_to_string(self.state.join("stat.json")).ok().and_then(|t| serde_json::from_str::<Value>(&t).ok()).and_then(|v| v.as_object().cloned()) {
            for (k, v) in m { if let (Some(a), Some(b), Some(h)) = (v[0].as_u64(), v[1].as_str().and_then(|x| x.parse::<u128>().ok()), v[2].as_str()) { self.stat.insert(k, (a, b, h.to_string(), v[3].as_u64().unwrap_or(0))); } }
        }
        let Ok(rd) = fs::read_dir(self.state.join("shown")) else { return };
        for e in rd.flatten() {
            let Some(v) = fs::read_to_string(e.path()).ok().and_then(|t| serde_json::from_str::<Value>(&t).ok()) else { continue };
            let (Some(path), Some(cur)) = (v["path"].as_str(), built_parse(&v["cur"])) else { continue };
            // the page was being written when the app stopped: which of the two is on the disk?
            let on_disk = fs::read(self.pages.join(path)).ok().map(|b| hash(&b));
            let prev = built_parse(&v["prev"]);
            let use_prev = match (&on_disk, &prev) { (Some(h), Some(p)) => *h != cur.hash() && *h == p.hash(), _ => false };
            if use_prev { self.shown.insert(path.to_string(), Shown { cur: prev.unwrap(), sig: String::new() }); }
            else { self.shown.insert(path.to_string(), Shown { cur, sig: v["sig"].as_str().unwrap_or("").to_string() }); }
        }
        self.extras = self.shown.values().flat_map(|s| match &s.cur { Built::Blob { extra, .. } => extra.iter().map(|x| x.0.clone()).collect::<Vec<_>>(), _ => vec![] }).collect();
    }
    fn save(&self) {
        let _ = write_atomic(&self.state.join("state.json"), json!({ "clock": self.clock, "seq": self.seq }).to_string().as_bytes());
        let m: Map<String, Value> = self.stat.iter().map(|(k, v)| (k.clone(), json!([v.0, v.1.to_string(), v.2, v.3]))).collect();
        let _ = write_atomic(&self.state.join("stat.json"), Value::Object(m).to_string().as_bytes());
    }

    fn write_shared(&mut self, rel: &str, data: &[u8]) -> std::io::Result<()> {
        let f = self.shared.join(rel);
        if let Some(d) = f.parent() { fs::create_dir_all(d)?; }
        let mut h = fs::OpenOptions::new().write(true).create_new(true).open(&f)?;      // adds a file; never changes one
        h.write_all(data)?; h.flush()?;
        self.wrote.push(rel.to_string());
        Ok(())
    }
    fn id(&mut self) -> Id { self.clock += 1; self.n += 1; Id { l: self.clock, pc: self.pc.clone(), n: self.n } }
    fn add(&mut self, o: Op) -> bool {
        if self.ops.contains_key(&o.id) { return false; }
        self.clock = self.clock.max(o.id.l);
        self.by_file.entry(o.file.clone()).or_default().insert(o.id.clone());
        self.ops.insert(o.id.clone(), o);
        true
    }

    // ----- the open file in the editor -----

    /// What the user has typed in an open file and the app has not written down yet.
    pub fn type_text(&mut self, file: &str, text: &str) { self.buffers.insert(file.to_string(), text.to_string()); }
    /// What the user sees in the open file.
    pub fn screen(&self, file: &str) -> String {
        if let Some(b) = self.buffers.get(file) { return b.clone(); }
        self.shown.get(file).and_then(|s| s.cur.text()).unwrap_or("").to_string()
    }
    pub fn kind(&self, file: &str) -> Option<Kind> { self.shown.get(file).map(|s| s.cur.kind()) }
    /// Who else is changing this file right now: people whose change arrived in the last `within` milliseconds.
    pub fn writing(&self, file: &str, within: u64) -> Vec<String> {
        let t = self.now(); let mut who = BTreeSet::new();
        if let Some(ids) = self.by_file.get(file) { for id in ids { if let Some(at) = self.seen_at.get(id) { if t.saturating_sub(*at) <= within { who.insert(self.ops[id].user.to_string()); } } } }
        who.into_iter().collect()
    }
    /// The text of a file in pieces, each with the name of the person it comes from.
    pub fn parts(&self, file: &str) -> Vec<(String, String)> {
        let Some(Shown { cur: Built::Text { text, runs }, .. }) = self.shown.get(file) else { return vec![] };
        let mut out: Vec<(String, String)> = vec![]; let mut it = text.chars();
        for r in runs {
            let piece: String = it.by_ref().take(r.len as usize).collect();
            match out.last_mut() { Some(l) if l.0 == *r.user => l.1.push_str(&piece), _ => out.push((r.user.to_string(), piece)) }
        }
        out
    }

    // ----- changes of this PC -> entries of a change file -----

    fn mk(&self, id: Id, file: &str, body: Body) -> Op { Op { id, file: file.to_string(), user: self.user.clone(), by_pc: self.pc.clone(), body, gen: vec![], fresh: false } }
    fn changes_for(&mut self, file: &str, bytes: &[u8], out: &mut Vec<Op>) {
        let before = out.len();
        self.changes_for_inner(file, bytes, out);
        if out.len() > before {
            let gen = self.rms(file); let fresh = !self.shown.contains_key(file);
            for o in &mut out[before..] { o.gen = gen.clone(); o.fresh = fresh; }
        }
    }
    /// The deletions of this file that are known here.
    fn rms(&self, file: &str) -> Vec<Id> { self.by_file.get(file).map(|s| s.iter().filter(|i| matches!(self.ops[*i].body, Body::Rm { .. })).cloned().collect()).unwrap_or_default() }
    /// A save of a text that was made from an earlier state of the page: someone had the page open in the app, a change
    /// of someone else arrived in the meantime, and now the old text is saved with his own changes. Written over the page
    /// as it is, that save would take the other's change away again. This gives back the text that has both: the page as
    /// it is now, with only the changes between `base` (what he had in front of him) and `new` (what he saves).
    /// None: the page is still what he had in front of him, or that state is not known any more — save as it is.
    pub fn merged(&mut self, file: &str, base: &str, new: &str) -> Option<String> {
        let cur = self.shown.get(file).map(|s| s.cur.clone())?;
        if !matches!(cur.kind(), Kind::Text | Kind::Record) || cur.text() == Some(base) || cur.text() == Some(new) || base == new { return None; }
        let from = self.history.get(file)?.iter().find(|h| h.kind() == cur.kind() && h.text() == Some(base))?.clone();
        let mut ops: Vec<Op> = vec![];
        self.changes_from(file, Some(from), new.as_bytes(), &mut ops);
        let gen = self.rms(file);
        let ids: Vec<Id> = ops.iter().map(|o| o.id.clone()).collect();
        for mut o in ops { o.gen = gen.clone(); self.add(o); }                  // only to see what the page would be …
        let built = self.build(file);
        for id in &ids { self.ops.remove(id); if let Some(s) = self.by_file.get_mut(file) { s.remove(id); } }   // … nothing is written down here
        built.and_then(|b| b.text().map(|t| t.to_string()))
    }
    fn changes_for_inner(&mut self, file: &str, bytes: &[u8], out: &mut Vec<Op>) {
        let sh = self.shown.get(file).map(|s| s.cur.clone());
        if sh.as_ref().map(|b| b.hash() == hash(bytes)).unwrap_or(false) { return; }
        self.changes_from(file, sh, bytes, out);
    }
    /// The changes that turn `sh` (a state of the page, or None for a new file) into this content.
    fn changes_from(&mut self, file: &str, sh: Option<Built>, bytes: &[u8], out: &mut Vec<Op>) {
        let kind = sh.as_ref().map(|b| b.kind()).unwrap_or_else(|| kind_of(file, bytes));
        let text = std::str::from_utf8(bytes).ok();
        if kind == Kind::Blob || text.is_none() {
            if !matches!(sh, None | Some(Built::Blob { .. })) { return; }                       // a text that stopped being text: left alone
            let id = self.id(); let blob = format!("changes/{}/{:08}-{}.bin", self.pc, self.seq + 1, self.n);
            if self.write_shared(&blob, bytes).is_err() { return; }
            let parent = match &sh { Some(Built::Blob { head, .. }) => Some(head.clone()), _ => None };
            out.push(self.mk(id, file, Body::Put { blob, hash: hash(bytes), parent }));
            return;
        }
        let text = text.unwrap();
        match kind {
            Kind::Whole => { let id = self.id(); out.push(self.mk(id, file, Body::Whole { text: text.to_string() })); }
            Kind::Record => {
                let was = blocks(sh.as_ref().and_then(|b| b.text()).unwrap_or("")); let now = blocks(text);
                for (k, t) in &now { if was.iter().find(|w| w.0 == *k).map(|w| &w.1) != Some(t) { let id = self.id(); out.push(self.mk(id, file, Body::Set { key: k.clone(), text: Some(t.clone()) })); } }
                for (k, _) in &was { if !now.iter().any(|n| n.0 == *k) { let id = self.id(); out.push(self.mk(id, file, Body::Set { key: k.clone(), text: None })); } }
                let keys: Vec<String> = now.iter().map(|n| n.0.clone()).collect();
                if sh.is_none() || keys != was.iter().map(|w| w.0.clone()).collect::<Vec<_>>() { let id = self.id(); out.push(self.mk(id, file, Body::Order { keys })); }
            }
            Kind::Text => {
                let Some(Built::Text { text: old, runs }) = sh else {
                    // a new file: its first entry is named after its content, so the same file made on two PCs
                    // independently (an example project, a data folder taken over twice) is one file, not two
                    let salt: Vec<String> = self.rms(file).iter().map(|i| i.text()).collect();
                    let name = hash(format!("{file}\n{}\n{text}", salt.join(",")).as_bytes());
                    out.push(self.mk(Id { l: 0, pc: Arc::from(format!("={name}").as_str()), n: 1 }, file, Body::Ins { after: None, s: text.to_string() }));
                    return;
                };
                let mut ids: Vec<Id> = Vec::with_capacity(old.len());
                for r in &runs { for i in 0..r.len { ids.push(r.id.at(i)); } }
                let keep = diff_text(&old, text);
                let b: Vec<char> = text.chars().collect();
                let kept_a: HashSet<usize> = keep.iter().map(|k| k.0).collect();
                let mut ranges: Vec<(Id, u64)> = vec![];
                for (i, id) in ids.iter().enumerate() {
                    if kept_a.contains(&i) { continue; }
                    match ranges.last_mut() { Some((s, n)) if s.l == id.l && s.pc == id.pc && s.n + *n == id.n => *n += 1, _ => ranges.push((id.clone(), 1)) }
                }
                if !ranges.is_empty() { let id = self.id(); out.push(self.mk(id, file, Body::Del { ranges })); }
                let from_b: HashMap<usize, usize> = keep.iter().map(|k| (k.1, k.0)).collect();
                let mut prev: Option<Id> = None; let mut run: Option<(Id, Option<Id>, String, u64)> = None;
                let flush = |run: &mut Option<(Id, Option<Id>, String, u64)>, out: &mut Vec<Op>, me: &Session| {
                    if let Some((id, after, s, _)) = run.take() { out.push(me.mk(id, file, Body::Ins { after, s })); }
                };
                for (j, ch) in b.iter().enumerate() {
                    if let Some(i) = from_b.get(&j) { flush(&mut run, out, self); prev = ids.get(*i).cloned(); continue; }
                    if run.is_none() { let id = self.id(); run = Some((id, prev.clone(), String::new(), 0)); } else { self.n += 1; }
                    let r = run.as_mut().unwrap(); r.2.push(*ch); prev = Some(r.0.at(r.3)); r.3 += 1;
                }
                flush(&mut run, out, self);
            }
            Kind::Blob => {}
        }
    }

    // ----- all changes that are here -> the page -----

    fn sig(&self, file: &str) -> String {
        let Some(ids) = self.by_file.get(file) else { return String::new() };
        let mut x = 0u64; for id in ids { let h = hash(id.text().as_bytes()); x ^= u64::from_str_radix(&h[h.len() - 16..], 16).unwrap_or(0); }
        format!("{}-{:x}", ids.len(), x)
    }
    /// Has this picture arrived whole? (Looked at once; a file in the shared folder never changes.)
    fn blob_whole(&self, file: &str, blob: &str, want: &str) -> bool {
        if self.verified.borrow().contains(blob) { return true; }
        let ok = fs::read(self.shared.join(blob)).map(|b| hash(&b) == want).unwrap_or(false);
        if ok { self.verified.borrow_mut().insert(blob.to_string()); } else { self.waiting.borrow_mut().insert(file.to_string()); }
        ok
    }
    /// None: the file does not exist (never made, deleted, or its content has not arrived whole yet).
    fn build(&self, file: &str) -> Option<Built> {
        let ids = self.by_file.get(file)?;
        let ops: Vec<&Op> = ids.iter().map(|i| &self.ops[i]).collect();           // sorted by id: the later one counts
        // A deletion takes away every change its writer had seen. It does not count when someone else changed the file
        // at the same time, without knowing of the deletion: then the file stays, with that change — nothing is lost.
        // A file made again after a deletion starts new: the old content stays away.
        let all: Vec<&&Op> = ops.iter().filter(|o| !matches!(o.body, Body::Rm { .. })).collect();
        let mut seen: HashSet<&Id> = HashSet::new();
        for r in &ops { if let Body::Rm { seen: s } = &r.body {
            let s: HashSet<&Id> = s.iter().collect();
            let overridden = all.iter().any(|o| !o.fresh && !s.contains(&o.id) && !o.gen.contains(&r.id));
            if !overridden { seen.extend(s); }
        } }
        let content: Vec<&&Op> = all.into_iter().filter(|o| !seen.contains(&o.id)).collect();
        if content.is_empty() { return None; }
        match content[0].body {
            Body::Ins { .. } | Body::Del { .. } => {
                // every letter is a node; a letter stands behind the one it was typed after
                let mut start: HashMap<(u64, &str), (u64, usize, usize)> = HashMap::new();   // (l, pc) -> first n, first node, how many
                let mut node_id: Vec<Id> = vec![]; let mut ch: Vec<char> = vec![]; let mut by: Vec<&Arc<str>> = vec![];
                for o in &content { if let Body::Ins { s, .. } = &o.body {
                    let base = node_id.len(); let mut k = 0u64;
                    for c in s.chars() { node_id.push(o.id.at(k)); ch.push(c); by.push(&o.user); k += 1; }
                    start.insert((o.id.l, &o.id.pc), (o.id.n, base, k as usize));
                } }
                let find = |id: &Id| -> Option<usize> { start.get(&(id.l, &*id.pc)).and_then(|(n0, base, len)| (id.n >= *n0 && ((id.n - n0) as usize) < *len).then(|| base + (id.n - n0) as usize)) };
                let mut gone = vec![false; node_id.len()];
                for o in &content { if let Body::Del { ranges } = &o.body { for (id, n) in ranges { for i in 0..*n { if let Some(x) = find(&id.at(i)) { gone[x] = true; } } } } }
                // children of a node: the next letter of the same change, and the first letters of changes typed after it
                let mut kids: HashMap<Option<usize>, Vec<usize>> = HashMap::new();
                for o in &content { if let Body::Ins { after: a, s } = &o.body { if s.is_empty() { continue; }
                    let first = find(&o.id).unwrap();
                    match a { None => kids.entry(None).or_default().push(first), Some(p) => { if let Some(x) = find(p) { kids.entry(Some(x)).or_default().push(first); } } }   // not here yet: waits
                } }
                let mut next_in_run = vec![false; node_id.len()];
                for (_, base, len) in start.values() { for i in 0..len.saturating_sub(1) { next_in_run[base + i] = true; } }
                let mut text = String::new(); let mut runs: Vec<Run> = vec![];
                let mut stack: Vec<usize> = kids.get(&None).cloned().unwrap_or_default();
                stack.sort_by(|a, b| node_id[*a].cmp(&node_id[*b]));                         // the biggest on top: the later change first
                while let Some(x) = stack.pop() {
                    if !gone[x] {
                        text.push(ch[x]);
                        match runs.last_mut() { Some(r) if r.id.l == node_id[x].l && r.id.pc == node_id[x].pc && r.id.n + r.len == node_id[x].n && Arc::ptr_eq(&r.user, by[x]) => r.len += 1,
                            _ => runs.push(Run { id: node_id[x].clone(), len: 1, user: by[x].clone() }) }
                    }
                    let mut k: Vec<usize> = kids.get(&Some(x)).cloned().unwrap_or_default();
                    if next_in_run[x] { k.push(x + 1); }
                    if k.len() > 1 { k.sort_by(|a, b| node_id[*a].cmp(&node_id[*b])); }
                    stack.extend(k);
                }
                Some(Built::Text { text, runs })
            }
            Body::Set { .. } | Body::Order { .. } => {
                let mut val: Vec<(&str, &Option<String>)> = vec![]; let mut order: Option<&Vec<String>> = None;
                for o in &content { match &o.body {
                    Body::Set { key, text } => { if let Some(v) = val.iter_mut().find(|v| v.0 == key) { v.1 = text; } else { val.push((key, text)); } }
                    Body::Order { keys } => order = Some(keys),
                    _ => {}
                } }
                let mut keys: Vec<&str> = order.map(|o| o.iter().map(|k| k.as_str()).filter(|k| val.iter().any(|v| v.0 == *k)).collect()).unwrap_or_default();
                for v in &val { if !keys.contains(&v.0) { keys.push(v.0); } }
                let mut text = String::new();
                for k in keys { if let Some(t) = val.iter().find(|v| v.0 == k).and_then(|v| v.1.as_ref()) { text.push_str(t); if !t.ends_with('\n') { text.push('\n'); } } }
                Some(Built::Record { text })
            }
            Body::Whole { .. } => content.iter().rev().find_map(|o| if let Body::Whole { text } = &o.body { Some(Built::Whole { text: text.clone() }) } else { None }),
            Body::Put { .. } => {
                let puts: Vec<&&Op> = content.iter().filter(|o| matches!(&o.body, Body::Put { blob, hash, .. } if self.blob_whole(file, blob, hash))).copied().collect();
                let replaced: HashSet<&Id> = puts.iter().filter_map(|o| if let Body::Put { parent: Some(p), .. } = &o.body { Some(p) } else { None }).collect();
                let mut heads: Vec<&&Op> = puts.iter().filter(|o| !replaced.contains(&o.id)).copied().collect();
                let get = |o: &Op| -> (String, String) { if let Body::Put { blob, hash, .. } = &o.body { (blob.clone(), hash.clone()) } else { unreachable!() } };
                let main = heads.pop()?; let (blob, h) = get(main);
                let (stem, ext) = match file.rfind('.') { Some(i) if i > file.rfind('/').map(|s| s + 1).unwrap_or(0) => (&file[..i], &file[i..]), _ => (file, "") };
                let mut extra: Vec<(String, String, String)> = vec![]; let mut hashes: HashSet<String> = HashSet::from([h.clone()]);
                for o in heads { let (b, hh) = get(o); if !hashes.insert(hh.clone()) { continue; }          // the very same picture twice is one picture
                    let mut name = format!("{stem} ({}){ext}", o.user);
                    if extra.iter().any(|x| x.0 == name) { name = format!("{stem} ({}, {}){ext}", o.user, o.by_pc); }
                    extra.push((name, b, hh)); }
                Some(Built::Blob { head: main.id.clone(), hash: h, blob, extra })
            }
            Body::Rm { .. } => None,
        }
    }

    // ----- one look around -----

    fn put_page(&mut self, file: &str, data: &[u8]) -> bool {
        let f = self.pages.join(file);
        if fs::read(&f).map(|b| b == data).unwrap_or(false) { self.note_stat(file, data); return false; }
        if write_atomic(&f, data).is_err() { return false; }
        self.note_stat(file, data); true
    }
    fn note_stat(&mut self, file: &str, data: &[u8]) {
        if let Ok(m) = fs::metadata(self.pages.join(file)) { self.stat.insert(file.to_string(), (m.len(), mtime(&m), hash(data), now_ms())); }
    }
    fn remove_page(&mut self, file: &str) {
        let f = self.pages.join(file);
        if f.is_file() {
            // not thrown away: into the trash of this PC
            let t = self.pages.join(".trash").join("together").join(format!("{}-{}", self.now(), file.replace('/', "__")));
            if let Some(d) = t.parent() { let _ = fs::create_dir_all(d); }
            if fs::rename(&f, &t).is_err() { let _ = fs::remove_file(&f); }
            let mut d = f.parent().map(|p| p.to_path_buf());
            while let Some(dir) = d { if dir == self.pages || fs::remove_dir(&dir).is_err() { break; } d = dir.parent().map(|p| p.to_path_buf()); }
        }
        self.stat.remove(file);
    }

    /// One look around. The app does this every few seconds. Returns the pages that changed on this PC's disk.
    pub fn poll(&mut self) -> Vec<String> {
        // an app that is too old for this shared folder does not work on it (function 6)
        let mut newest = self.format;
        if let Ok(rd) = fs::read_dir(self.shared.join("changes")) { for e in rd.flatten() {
            if let Some(f) = fs::read_to_string(e.path().join("app.json")).ok().and_then(|t| serde_json::from_str::<Value>(&t).ok()).and_then(|v| v["format"].as_u64()) { newest = newest.max(f); }
        } }
        if newest > self.format {
            if !self.blocked { self.messages.push("This shared folder is used by a newer Workspace. Please update Workspace.".into()); }
            self.blocked = true; return vec![];
        }
        if fs::create_dir_all(self.mine()).is_err() { return vec![]; }                         // the shared folder can't be reached right now: later
        if !self.mine().join("app.json").exists() { let rel = format!("changes/{}/app.json", self.pc); let _ = self.write_shared(&rel, json!({ "format": self.format }).to_string().as_bytes()); }
        if !self.pages.join(MARK).exists() {
            // the pages folder is new or was emptied: start as a new PC — everything is built again, and nothing counts as deleted
            self.shown.clear(); self.stat.clear(); self.extras.clear(); self.dead.clear(); let _ = fs::remove_dir_all(self.state.join("shown"));
            if fs::create_dir_all(&self.pages).is_err() || fs::write(self.pages.join(MARK), json!({ "pc": &*self.pc }).to_string()).is_err() { return vec![]; }
        }

        // 1) what this PC changed: typed in the app, or changed in the pages outside the app
        self.n = 0; let mut own: Vec<Op> = vec![];
        let buffers = std::mem::take(&mut self.buffers);
        for (file, text) in &buffers { self.changes_for(file, text.as_bytes(), &mut own); }
        let mut on_disk: Vec<String> = vec![]; walk(&self.pages.clone(), &self.pages.clone(), &mut on_disk);
        let mut from_disk: Vec<String> = vec![];
        let here: HashSet<&String> = on_disk.iter().collect();
        for file in &on_disk {
            if buffers.contains_key(file) || self.extras.contains(file) { continue; }
            let Ok(m) = fs::metadata(self.pages.join(file)) else { continue };
            // not read again when length and time of change are as they were — unless it was read within 3 seconds of
            // that change: on a disk that notes times only roughly, a second change could hide behind the same time
            if let Some((len, mt, _, read)) = self.stat.get(file) { if *len == m.len() && *mt == mtime(&m) && (*read as u128) > mt / 1_000_000 + 3000 { continue; } }
            let Ok(bytes) = fs::read(self.pages.join(file)) else { continue };
            let before = own.len();
            self.changes_for(file, &bytes, &mut own);
            if own.len() > before { from_disk.push(file.clone()); }
            self.stat.insert(file.clone(), (m.len(), mtime(&m), hash(&bytes), now_ms()));
        }
        let gone: Vec<String> = self.shown.keys().filter(|f| !here.contains(f) && !buffers.contains_key(*f)).cloned().collect();
        for file in gone {
            let seen: Vec<Id> = self.by_file.get(&file).map(|s| s.iter().filter(|i| !matches!(self.ops[*i].body, Body::Rm { .. })).cloned().collect()).unwrap_or_default();
            let id = self.id(); own.push(self.mk(id, &file, Body::Rm { seen }));
        }
        let mut touched: BTreeSet<String> = BTreeSet::new();
        if !own.is_empty() {
            // this PC's own change file. A name that is taken (a file left half-written before a crash) is skipped.
            let doc = json!({ "format": self.format, "pc": &*self.pc, "user": &*self.user, "ops": own.iter().map(op_json).collect::<Vec<_>>() }).to_string();
            let mut ok = false;
            for _ in 0..50 { self.seq += 1; let name = format!("changes/{}/{:08}.json", self.pc, self.seq); if self.write_shared(&name, doc.as_bytes()).is_ok() { self.known.insert(name); ok = true; break; } }
            if ok { for o in own { touched.insert(o.file.clone()); self.add(o); } }
            else { for f in from_disk { self.stat.remove(&f); } self.buffers = buffers; return vec![]; }          // not written down: looked at again next time
        }

        // 2) what has arrived from the others (and, after a restart, this PC's own earlier changes)
        let mut names: Vec<(String, PathBuf)> = vec![];
        if let Ok(rd) = fs::read_dir(self.shared.join("changes")) { for d in rd.flatten() {
            let pc = d.file_name().to_string_lossy().to_string();
            if let Ok(r2) = fs::read_dir(d.path()) { for f in r2.flatten() {
                let n = f.file_name().to_string_lossy().to_string();
                if n.ends_with(".json") && n != "app.json" { names.push((format!("changes/{pc}/{n}"), f.path())); }
            } }
        } }
        names.sort();
        let t = self.now();
        for (name, path) in names {
            if self.known.contains(&name) { continue; }
            let Some(doc) = fs::read_to_string(&path).ok().and_then(|t| serde_json::from_str::<Value>(&t).ok()) else { continue };     // half arrived: next time
            let Some(ops) = doc["ops"].as_array() else { continue };
            let pc: Arc<str> = Arc::from(doc["pc"].as_str().unwrap_or("")); let user: Arc<str> = Arc::from(doc["user"].as_str().unwrap_or(""));
            self.known.insert(name.clone());
            let own_file = pc == self.pc;
            if own_file { if let Some(n) = name.rsplit('/').next().and_then(|n| n.strip_suffix(".json")).and_then(|n| n.parse::<u64>().ok()) { self.seq = self.seq.max(n); } }
            for v in ops { if let Some(o) = op_parse(v, &user, &pc) {
                let (file, id) = (o.file.clone(), o.id.clone());
                if self.add(o) { if !own_file { self.seen_at.insert(id, t); } touched.insert(file); }
            } }
        }
        // a picture whose file came later than its entry, and files not built since the app started
        for file in self.waiting.take() { touched.insert(file); }
        for file in self.by_file.keys() {
            if touched.contains(file) { continue; }
            let now = self.sig(file);
            let same = match self.shown.get(file) { Some(s) => s.sig == now, None => self.dead.get(file) == Some(&now) };
            if !same { touched.insert(file.clone()); }
        }

        // 3) build the pages that changed, on this PC's own disk
        let mut changed = vec![];
        for file in touched {
            if !shared_path(&file) { continue; }
            let sig = self.sig(&file);
            let b = self.build(&file);
            let old = self.shown.get(&file).map(|s| s.cur.clone());
            // The page on the disk must still be what this session last saw. If the app or someone else has just written
            // it (after the look in step 1), it is left alone now: the next look takes that change in first.
            let on_disk = fs::read(self.pages.join(&file)).ok().map(|d| hash(&d));
            if let Some(h) = &on_disk { if self.stat.get(&file).map(|s| &s.2) != Some(h) && b.as_ref().map(|n| n.hash()).as_ref() != Some(h) { continue; } }
            match b {
                None => {
                    self.dead.insert(file.clone(), sig);
                    if let Some(o) = old { if let Built::Blob { extra, .. } = &o { for x in extra { self.remove_page(&x.0); self.extras.remove(&x.0); } }
                        self.remove_page(&file); self.shown.remove(&file); let _ = fs::remove_file(self.snap_file(&file)); changed.push(file); }
                }
                Some(new) => {
                    self.dead.remove(&file);
                    if old.as_ref() == Some(&new) {
                        if let Some(s) = self.shown.get_mut(&file) { s.sig = sig; }
                        // nothing new, but the page on the disk is not what it should be (a late save of an old state): written again
                        if on_disk.is_some() && on_disk != Some(new.hash()) { if let Some(t) = new.text() { if self.put_page(&file, t.as_bytes()) { changed.push(file); } } }
                        continue;
                    }
                    if let Some(o) = &old { let h = self.history.entry(file.clone()).or_default(); h.push_front(o.clone()); h.truncate(20); }
                    // first what the page will be (and what it was), then the page: so a stop in between is found at the next start
                    let snap = json!({ "path": file, "cur": built_json(&new), "prev": old.as_ref().map(built_json).unwrap_or(Value::Null), "sig": sig });
                    let _ = write_atomic(&self.snap_file(&file), snap.to_string().as_bytes());
                    let mut did = false;
                    match &new {
                        Built::Blob { blob, extra, .. } => {
                            if let Ok(data) = fs::read(self.shared.join(blob)) { did |= self.put_page(&file, &data); }
                            for x in extra { if let Ok(data) = fs::read(self.shared.join(&x.1)) { did |= self.put_page(&x.0, &data); self.extras.insert(x.0.clone()); } }
                            if let Some(Built::Blob { extra: was, .. }) = &old { for x in was { if !extra.iter().any(|e| e.0 == x.0) { self.remove_page(&x.0); self.extras.remove(&x.0); } } }
                        }
                        other => { did |= self.put_page(&file, other.text().unwrap_or("").as_bytes()); }
                    }
                    self.shown.insert(file.clone(), Shown { cur: new, sig });
                    if did { changed.push(file); }
                }
            }
        }
        self.save();
        changed
    }
}

fn mtime(m: &fs::Metadata) -> u128 { m.modified().ok().and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok()).map(|d| d.as_nanos()).unwrap_or(0) }

// ---------- function 5: where the data folder is ----------

/// The YAML file next to the program that names the data folder.
pub const LOCATION_FILE: &str = "workspace.yaml";
/// The folder named in `workspace.yaml` (`data: <folder>`), or None when the file or the line is not there.
/// A folder that does not start at a drive or at `/` counts from the program's folder.
pub fn named_data_folder(install: &Path) -> Option<PathBuf> {
    let text = fs::read_to_string(install.join(LOCATION_FILE)).ok()?;
    for line in text.lines() {
        let Some(rest) = line.strip_prefix("data:") else { continue };
        let v = rest.trim();
        let v = if (v.starts_with('"') && v.len() > 1 && v[1..].contains('"')) || (v.starts_with('\'') && v.len() > 1 && v[1..].contains('\'')) { let q = &v[..1]; let end = v[1..].find(q).unwrap(); &v[1..1 + end] }
            else { v.split(" #").next().unwrap_or("").trim() };
        if v.is_empty() { return None; }
        let p = PathBuf::from(v);
        return Some(if p.is_absolute() { p } else { install.join(p) });
    }
    None
}

#[cfg(test)]
#[path = "together_tests.rs"]
mod tests;

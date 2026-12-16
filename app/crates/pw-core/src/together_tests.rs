// Tests of working together (docs/plans/done/WORKING-TOGETHER.md): several sessions (one per PC) on one shared folder on this
// machine. Two ways of sharing are tried:
//   Drive  all sessions use the very same folder (like a network drive)
//   Cloud  every PC has its own copy of the shared folder, and a stand-in for a sharing tool carries the files between
//          them — late, in any order, sometimes only half a file at first (like OneDrive or DAV). The stand-in makes a
//          conflict copy whenever two PCs changed the same file, as real sharing tools do.
use super::*;
use std::collections::BTreeMap;

fn rng(seed: u64) -> impl FnMut() -> f64 {
    let mut s = seed.wrapping_mul(0x9E3779B97F4A7C15) | 1;
    move || { s ^= s << 13; s ^= s >> 7; s ^= s << 17; (s >> 11) as f64 / (1u64 << 53) as f64 }
}
fn files(dir: &Path) -> Vec<String> {
    fn go(d: &Path, base: &Path, out: &mut Vec<String>) {
        let Ok(rd) = fs::read_dir(d) else { return };
        for e in rd.flatten() { let p = e.path(); if p.is_dir() { go(&p, base, out) } else { out.push(p.strip_prefix(base).unwrap().components().map(|c| c.as_os_str().to_string_lossy().to_string()).collect::<Vec<_>>().join("/")); } }
    }
    let mut out = vec![]; go(dir, dir, &mut out); out.sort(); out
}
fn put(dir: &Path, rel: &str, data: &[u8]) { let f = dir.join(rel); fs::create_dir_all(f.parent().unwrap()).unwrap(); fs::write(f, data).unwrap(); }

struct Rep { dir: PathBuf, base: BTreeMap<String, String>, half: BTreeMap<String, String> }
struct Cloud { files: BTreeMap<String, Vec<u8>>, reps: Vec<Rep>, conflicts: usize }
impl Cloud {
    fn step(&mut self, rand: &mut dyn FnMut() -> f64, p: f64, partial: f64) {
        let mut jobs: Vec<(usize, String, bool)> = vec![];
        for (i, r) in self.reps.iter().enumerate() { for f in files(&r.dir) { jobs.push((i, f, true)); } for f in self.files.keys() { jobs.push((i, f.clone(), false)); } }
        for i in (1..jobs.len()).rev() { let j = (rand() * (i + 1) as f64) as usize; jobs.swap(i, j); }
        for (i, rel, up) in jobs { if rand() > p { continue; } if up { self.up(i, &rel) } else { let part = rand() < partial; self.down(i, &rel, part) } }
    }
    fn up(&mut self, i: usize, rel: &str) {
        let f = self.reps[i].dir.join(rel); let Ok(buf) = fs::read(&f) else { return }; let h = hash(&buf);
        if self.reps[i].half.get(rel) == Some(&h) || self.reps[i].base.get(rel) == Some(&h) { return; }
        let c = self.files.get(rel).cloned();
        match c {
            None => { self.files.insert(rel.into(), buf); self.reps[i].base.insert(rel.into(), h); }
            Some(c) if Some(&hash(&c)) == self.reps[i].base.get(rel) => { self.files.insert(rel.into(), buf); self.reps[i].base.insert(rel.into(), h); }
            Some(c) if hash(&c) == h => { self.reps[i].base.insert(rel.into(), h); }
            Some(c) => { self.conflicts += 1; fs::write(format!("{}.conflict-{}", f.display(), self.conflicts), &buf).unwrap(); fs::write(&f, &c).unwrap(); self.reps[i].base.insert(rel.into(), hash(&c)); }
        }
    }
    fn down(&mut self, i: usize, rel: &str, partial: bool) {
        let c = self.files[rel].clone(); let hc = hash(&c); let f = self.reps[i].dir.join(rel);
        if let Ok(have) = fs::read(&f) {
            let h = hash(&have);
            if h == hc { self.reps[i].base.insert(rel.into(), hc); self.reps[i].half.remove(rel); return; }
            if self.reps[i].half.get(rel) != Some(&h) && self.reps[i].base.get(rel) != Some(&h) { if self.reps[i].base.get(rel) != Some(&hc) { self.up(i, rel); } return; }
        } else if c.len() > 1 && partial {
            let part = &c[..c.len() / 2]; put(&self.reps[i].dir, rel, part); self.reps[i].half.insert(rel.into(), hash(part)); return;
        }
        put(&self.reps[i].dir, rel, &c); self.reps[i].base.insert(rel.into(), hc); self.reps[i].half.remove(rel);
    }
}

struct Group { root: PathBuf, cloud: Option<Cloud>, all: Vec<Session>, rand: Box<dyn FnMut() -> f64>, clock: u64, wrote: Vec<(String, String)> }
static NEXT: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
impl Group {
    fn new(names: &[&str], cloud: bool, seed: u64) -> Group {
        let root = std::env::temp_dir().join(format!("pw-together-{}-{}", std::process::id(), NEXT.fetch_add(1, std::sync::atomic::Ordering::SeqCst)));
        let _ = fs::remove_dir_all(&root);
        let mut g = Group { root, cloud: cloud.then(|| Cloud { files: BTreeMap::new(), reps: vec![], conflicts: 0 }), all: vec![], rand: Box::new(rng(seed)), clock: 1_000_000, wrote: vec![] };
        for n in names { g.join(n, FORMAT); }
        g
    }
    fn dirs(&self, name: &str) -> (PathBuf, PathBuf, PathBuf) {
        let pc = self.root.join(format!("pc-{}", name.to_lowercase()));
        (if self.cloud.is_some() { pc.join("shared") } else { self.root.join("shared") }, pc.join("pages"), pc.join("state"))
    }
    /// A PC joins, or its app is closed and started again.
    fn join(&mut self, name: &str, format: u64) {
        let (shared, pages, state) = self.dirs(name);
        fs::create_dir_all(&shared).unwrap();
        if let Some(c) = &mut self.cloud { if !c.reps.iter().any(|r| r.dir == shared) { c.reps.push(Rep { dir: shared.clone(), base: BTreeMap::new(), half: BTreeMap::new() }); } }
        let mut s = Session::open_as(&shared, &pages, &state, name, &format!("pc-{}", name.to_lowercase()), format);
        s.set_clock(self.clock);
        if let Some(i) = self.all.iter().position(|x| &*x.user == name) { let old = std::mem::replace(&mut self.all[i], s); self.keep_wrote(&old); } else { self.all.push(s); }
    }
    fn keep_wrote(&mut self, s: &Session) { for w in &s.wrote { self.wrote.push((s.pc.to_string(), format!("{}|{w}", s.shared.display()))); } }
    fn s(&mut self, name: &str) -> &mut Session { self.all.iter_mut().find(|x| &*x.user == name).unwrap() }
    fn poll(&mut self, name: &str) { self.s(name).poll(); }
    fn carry(&mut self, p: f64, partial: f64) { if let Some(c) = &mut self.cloud { c.step(&mut *self.rand, p, partial); } }
    fn arrive(&mut self) { for _ in 0..3 { self.carry(1.0, 0.0); } }
    fn settle(&mut self) { for _ in 0..8 { for s in &mut self.all { s.poll(); } self.carry(1.0, 0.0); } for s in &mut self.all { s.poll(); } }
    fn tick(&mut self, ms: u64) { self.clock += ms; let c = self.clock; for s in &mut self.all { s.set_clock(c); } }
    fn pages(&self, name: &str) -> PathBuf { self.dirs(name).1 }
    fn page(&self, name: &str, rel: &str) -> String { fs::read_to_string(self.pages(name).join(rel)).unwrap_or_else(|_| "<no file>".into()) }
    fn snap(&self, s: &Session) -> String { files(&s.pages).into_iter().filter(|f| shared_path(f)).map(|f| format!("{f}:{}", hash(&fs::read(s.pages.join(&f)).unwrap()))).collect::<Vec<_>>().join("|") }
    /// Do all PCs have exactly the same pages?
    fn same(&self) -> bool { let live: Vec<&Session> = self.all.iter().filter(|s| !s.blocked).collect(); live.iter().all(|s| self.snap(s) == self.snap(live[0])) }
    fn edit(&mut self, name: &str, rel: &str, f: impl Fn(String) -> String) { let s = self.s(name); let t = f(s.screen(rel)); s.type_text(rel, &t); }
    /// What must hold after every try.
    fn finish(mut self) {
        let all = std::mem::take(&mut self.all);
        for s in &all { self.keep_wrote(s); assert!(s.messages.is_empty() || s.blocked, "the app told the user something: {:?}", s.messages); }
        if let Some(c) = &self.cloud { assert_eq!(c.conflicts, 0, "the sharing tool stand-in made a conflict copy"); }
        let mut seen = std::collections::HashSet::new();
        for (pc, w) in &self.wrote {
            let rel = w.split('|').nth(1).unwrap();
            assert!(rel.starts_with(&format!("changes/{pc}/")), "{pc} wrote a file that is not its own: {rel}");
            assert!(seen.insert(w.clone()), "a file in the shared folder was written twice: {w}");
        }
        for s in &all { for f in files(&s.shared) {
            let p: Vec<&str> = f.split('/').collect();
            assert!(p.len() == 3 && p[0] == "changes" && (p[2] == "app.json" || p[2].ends_with(".json") || p[2].ends_with(".bin")), "something else lies in the shared folder: {f}");
        } }
        let _ = fs::remove_dir_all(&self.root);
    }
}
fn both(f: impl Fn(bool)) { f(false); f(true); }

#[test]
fn different_files_and_the_same_file() { both(|cloud| {
    let mut g = Group::new(&["Anna", "Ben"], cloud, 1);
    g.s("Anna").type_text("game/wiki/story.md", "# Story\nA knight.\n"); g.s("Ben").type_text("game/scripts/jump.gd", "func jump():\n\tpass\n");
    g.poll("Anna"); g.poll("Ben"); g.settle();
    assert_eq!(g.page("Ben", "game/wiki/story.md"), "# Story\nA knight.\n"); assert_eq!(g.page("Anna", "game/scripts/jump.gd"), "func jump():\n\tpass\n"); assert!(g.same());
    // the same file, different places
    g.s("Anna").type_text("game/wiki/plan.md", "one\ntwo\nthree\n"); g.settle();
    g.edit("Anna", "game/wiki/plan.md", |t| t.replace("one", "ONE by Anna")); g.edit("Ben", "game/wiki/plan.md", |t| t.replace("three", "THREE by Ben"));
    g.poll("Anna"); g.poll("Ben"); g.settle();
    assert_eq!(g.page("Anna", "game/wiki/plan.md"), "ONE by Anna\ntwo\nTHREE by Ben\n"); assert!(g.same());
    // a change that arrives late, after the other one saved three times
    g.edit("Ben", "game/wiki/plan.md", |t| t + "late line by Ben\n"); g.poll("Ben");
    for w in ["first", "second", "third"] { g.edit("Anna", "game/wiki/plan.md", |t| t.replace("two", &format!("two {w}"))); g.poll("Anna"); }
    g.settle();
    let t = g.page("Anna", "game/wiki/plan.md");
    assert!(t.contains("late line by Ben") && t.contains("two third second first") && g.same(), "{t}");
    g.finish();
}); }

#[test]
fn the_same_place() { both(|cloud| {
    let mut g = Group::new(&["Anna", "Ben"], cloud, 2);
    let f = "game/scripts/move.gd";
    g.s("Anna").type_text(f, "speed = 10\njump = 4\n"); g.settle();
    g.edit("Anna", f, |t| t.replace("speed = 10\n", "speed = 10\n# Anna: faster in water\n")); g.edit("Ben", f, |t| t.replace("speed = 10\n", "speed = 10\n# Ben: slower on ice\n"));
    g.poll("Anna"); g.poll("Ben"); g.settle();
    let t = g.page("Anna", f);
    assert!(t.contains("# Anna: faster in water\n") && t.contains("# Ben: slower on ice\n") && t.starts_with("speed = 10\n") && t.ends_with("jump = 4\n") && g.same(), "{t}");
    g.edit("Anna", f, |t| t.replace("jump = 4", "jump = 6")); g.edit("Ben", f, |t| t.replace("jump = 4", "jump = 9"));
    g.poll("Anna"); g.poll("Ben"); g.settle();
    let last = g.page("Ben", f).trim().lines().last().unwrap().to_string();
    assert!(last.contains('6') && last.contains('9') && g.same(), "{last}");
    // a single value of a record: the later one counts, the other one stays in its change file
    let y = "game/tasks/build-level.yaml";
    g.s("Anna").type_text(y, "title: Build level 1\nstatus: open\nowner: nobody\n"); g.settle();
    g.edit("Anna", y, |t| t.replace("status: open", "status: doing")); g.poll("Anna");
    g.edit("Ben", y, |t| t.replace("status: open", "status: done")); g.poll("Ben"); g.settle();
    let t = g.page("Anna", y); let st: Vec<&str> = t.lines().filter(|l| l.starts_with("status:")).collect();
    assert!(st.len() == 1 && (st[0] == "status: doing" || st[0] == "status: done") && g.same(), "{t}");
    let shared = g.dirs("Anna").0; let all: String = files(&shared).iter().filter(|f| f.ends_with(".json")).map(|f| fs::read_to_string(shared.join(f)).unwrap()).collect();
    assert!(all.contains("status: doing") && all.contains("status: done"));
    g.edit("Anna", y, |t| t.replace("owner: nobody", "owner: Anna")); g.edit("Ben", y, |t| t.replace("title: Build level 1", "title: Build level 1 and 2"));
    g.poll("Anna"); g.poll("Ben"); g.settle();
    let t = g.page("Ben", y); assert!(t.contains("owner: Anna") && t.contains("title: Build level 1 and 2") && g.same(), "{t}");
    g.finish();
}); }

#[test]
fn pictures() { both(|cloud| {
    let mut g = Group::new(&["Anna", "Ben"], cloud, 3);
    let pic = |n: &str| { let mut v = vec![0x89u8, 0x50, 0x4e, 0x47, 0, 1, 2, 3]; v.extend(format!("picture {n}").bytes()); v };
    let f = "game/gallery/hero.png";
    put(&g.pages("Anna"), f, &pic("first")); g.settle();
    assert_eq!(fs::read(g.pages("Ben").join(f)).unwrap(), pic("first"));
    put(&g.pages("Anna"), f, &pic("second")); g.settle();
    assert_eq!(files(&g.pages("Ben")).iter().filter(|x| x.contains("hero")).count(), 1); assert_eq!(fs::read(g.pages("Ben").join(f)).unwrap(), pic("second"));
    // both replace it at the same time: both are kept, as two files
    put(&g.pages("Anna"), f, &pic("by Anna")); put(&g.pages("Ben"), f, &pic("by Ben"));
    g.poll("Anna"); g.poll("Ben"); g.settle();
    let heroes: Vec<String> = files(&g.pages("Anna")).into_iter().filter(|x| x.contains("hero")).collect();
    let bodies: Vec<String> = heroes.iter().map(|h| String::from_utf8_lossy(&fs::read(g.pages("Anna").join(h)).unwrap()).to_string()).collect();
    assert!(heroes.len() == 2 && bodies.iter().any(|b| b.ends_with("by Anna")) && bodies.iter().any(|b| b.ends_with("by Ben")) && g.same(), "{heroes:?}");
    g.settle(); g.settle();
    assert_eq!(files(&g.pages("Anna")).iter().filter(|x| x.contains("hero")).count(), 2); assert!(g.same());
    // the very same picture put in by both at the same time is one picture
    put(&g.pages("Anna"), "game/gallery/logo.png", &pic("logo")); put(&g.pages("Ben"), "game/gallery/logo.png", &pic("logo"));
    g.poll("Anna"); g.poll("Ben"); g.settle();
    assert_eq!(files(&g.pages("Ben")).iter().filter(|x| x.contains("logo")).count(), 1); assert!(g.same());
    g.finish();
}); }

#[test]
fn mike_types_and_anna_sees_it() { both(|cloud| {
    let mut g = Group::new(&["Mike", "Anna"], cloud, 4);
    let f = "game/scripts/player.gd";
    g.s("Mike").type_text(f, "extends Node\n\nfunc _ready():\n\tpass\n"); g.settle(); g.tick(60_000);
    let before = files(&g.dirs("Mike").0).len();
    g.edit("Mike", f, |t| t + "func shoot():\n");                 // Mike is typing; he has not saved
    g.poll("Mike"); g.arrive(); g.poll("Anna");                   // the app's look every few seconds, nothing else
    assert!(g.s("Anna").screen(f).ends_with("func shoot():\n"));
    assert_eq!(g.s("Anna").writing(f, 10_000), vec!["Mike".to_string()]); assert!(g.s("Mike").writing(f, 10_000).is_empty());
    let mikes: String = g.s("Anna").parts(f).into_iter().filter(|p| p.0 == "Mike").map(|p| p.1).collect();
    assert!(mikes.ends_with("func shoot():\n"));
    // Anna has typed and not saved; Mike's next line arrives in the same moment
    g.edit("Anna", f, |t| t.replace("\tpass\n", "\tprint(\"ready\")\n")); g.edit("Mike", f, |t| t + "\tbullets -= 1\n");
    g.poll("Mike"); g.arrive(); g.poll("Anna");
    let scr = g.s("Anna").screen(f); assert!(scr.contains("print(\"ready\")") && scr.ends_with("\tbullets -= 1\n"), "{scr}");
    g.settle();
    assert_eq!(g.page("Mike", f), "extends Node\n\nfunc _ready():\n\tprint(\"ready\")\nfunc shoot():\n\tbullets -= 1\n"); assert!(g.same());
    g.tick(30_000); assert!(g.s("Anna").writing(f, 10_000).is_empty());
    assert!(files(&g.dirs("Mike").0).len() > before);
    g.finish();
}); }

#[test]
fn outside_changes_restarts_and_a_late_pc() { both(|cloud| {
    let mut g = Group::new(&["Anna", "Ben"], cloud, 5);
    let f = "game/wiki/notes.md";
    g.s("Anna").type_text(f, "alpha\nbeta\n"); g.settle();
    put(&g.pages("Ben"), f, b"alpha\nbeta\ngamma (written by Claude in the project folder)\n"); g.settle();
    assert!(g.page("Anna", f).contains("gamma (written by Claude") && g.same());
    let n = files(&g.dirs("Anna").0).len();
    g.join("Anna", FORMAT); g.join("Ben", FORMAT); g.settle();
    assert_eq!(files(&g.dirs("Anna").0).len(), n, "a restart wrote something again"); assert!(g.page("Anna", f).contains("gamma") && g.same());
    // Ben's app is closed. Anna goes on; Ben changes his page outside the app; then he starts the app.
    g.edit("Anna", f, |t| t.replace("alpha", "alpha (Anna, while Ben was away)")); g.poll("Anna"); g.arrive();
    let cur = g.page("Ben", f); put(&g.pages("Ben"), f, format!("{cur}delta (Ben, while his app was closed)\n").as_bytes());
    g.join("Ben", FORMAT); g.settle();
    let t = g.page("Ben", f);
    assert!(t.contains("alpha (Anna, while Ben was away)") && t.contains("delta (Ben, while his app was closed)") && t.contains("gamma") && g.same(), "{t}");
    g.join("Cem", FORMAT); g.settle();
    assert_eq!(files(&g.pages("Cem")).iter().filter(|x| shared_path(x)).count(), files(&g.pages("Anna")).iter().filter(|x| shared_path(x)).count()); assert!(g.same());
    g.finish();
}); }

#[test]
fn deleting() { both(|cloud| {
    let mut g = Group::new(&["Anna", "Ben"], cloud, 6);
    g.s("Anna").type_text("p/wiki/old.md", "to be deleted\n"); g.s("Anna").type_text("p/wiki/kept.md", "stays\n"); g.s("Anna").type_text("p/tasks/t.yaml", "title: T\n"); g.settle();
    fs::remove_file(g.pages("Ben").join("p/wiki/old.md")).unwrap(); fs::remove_file(g.pages("Ben").join("p/tasks/t.yaml")).unwrap(); g.settle();
    assert!(!g.pages("Anna").join("p/wiki/old.md").exists() && !g.pages("Anna").join("p/tasks").exists() && g.pages("Anna").join("p/wiki/kept.md").exists() && g.same());
    assert!(files(&g.pages("Anna").join(".trash")).iter().any(|f| f.contains("old.md")), "a page deleted by someone else goes into this PC's trash");
    // made again with the same text: it is there again
    g.s("Anna").type_text("p/wiki/old.md", "to be deleted\n"); g.settle();
    assert_eq!(g.page("Ben", "p/wiki/old.md"), "to be deleted\n"); assert!(g.same());
    // one deletes the file while the other changes it: the file stays, with the change — nothing is lost
    fs::remove_file(g.pages("Ben").join("p/wiki/kept.md")).unwrap(); g.edit("Anna", "p/wiki/kept.md", |t| t + "Anna's new line\n");
    g.poll("Ben"); g.poll("Anna"); g.settle();
    assert_eq!(g.page("Ben", "p/wiki/kept.md"), "stays\nAnna's new line\n"); assert!(g.same());
    // a pages folder that was emptied (not by the user deleting pages one by one in the app) deletes nothing for the others
    let pages = g.pages("Ben"); fs::remove_dir_all(&pages).unwrap(); g.settle();
    assert_eq!(g.page("Anna", "p/wiki/kept.md"), "stays\nAnna's new line\n"); assert_eq!(g.page("Ben", "p/wiki/kept.md"), "stays\nAnna's new line\n"); assert!(g.same());
    g.finish();
}); }

#[test]
fn the_same_new_file_on_two_pcs_and_json() { both(|cloud| {
    let mut g = Group::new(&["Anna", "Ben"], cloud, 7);
    // both add the example project at the same time: the pages are there once, not twice
    for n in ["Anna", "Ben"] { put(&g.pages(n), "home-lab/wiki/home.md", b"# Home lab\nWelcome.\n"); put(&g.pages(n), "home-lab/project.yaml", b"name: Home lab\nwiki:\n  - Home\n"); put(&g.pages(n), "home-lab/.mcp.json", b"{\"mcpServers\":{}}\n"); }
    g.poll("Anna"); g.poll("Ben"); g.settle();
    assert_eq!(g.page("Anna", "home-lab/wiki/home.md"), "# Home lab\nWelcome.\n"); assert_eq!(g.page("Ben", "home-lab/project.yaml"), "name: Home lab\nwiki:\n  - Home\n"); assert!(g.same());
    // a JSON file written by both apps: one whole file counts, never a mix
    put(&g.pages("Anna"), "home-lab/.mcp.json", b"{\"mcpServers\":{\"a\":{}}}\n"); put(&g.pages("Ben"), "home-lab/.mcp.json", b"{\"mcpServers\":{\"b\":{}}}\n");
    g.poll("Anna"); g.poll("Ben"); g.settle();
    let j = g.page("Anna", "home-lab/.mcp.json"); assert!(j == "{\"mcpServers\":{\"a\":{}}}\n" || j == "{\"mcpServers\":{\"b\":{}}}\n", "{j}"); assert!(g.same());
    // the app's own files are not shared
    put(&g.pages("Anna"), ".secrets.json", b"{}"); put(&g.pages("Anna"), "home-lab/.trash/x.md", b"x"); put(&g.pages("Anna"), "home-lab/.claude/settings.local.json", b"{}"); put(&g.pages("Anna"), "home-lab/.claude/skills/s/SKILL.md", b"skill\n");
    g.settle();
    assert!(!g.pages("Ben").join(".secrets.json").exists() && !g.pages("Ben").join("home-lab/.trash/x.md").exists() && !g.pages("Ben").join("home-lab/.claude/settings.local.json").exists());
    assert_eq!(g.page("Ben", "home-lab/.claude/skills/s/SKILL.md"), "skill\n");
    g.finish();
}); }

#[test]
fn an_older_and_a_newer_app() { both(|cloud| {
    let mut g = Group::new(&["Old"], cloud, 8);
    g.join("New", FORMAT + 1);
    let f = "game/wiki/home.md";
    g.s("Old").type_text(f, "written with the older app\n"); g.poll("Old"); g.arrive();
    g.poll("New"); g.arrive();
    assert_eq!(g.page("New", f), "written with the older app\n");
    let wrote = g.s("Old").wrote.len(); put(&g.pages("Old"), f, b"the older app would write this\n");
    g.s("Old").type_text("game/wiki/more.md", "and this\n"); g.poll("Old"); g.poll("Old");
    assert!(g.s("Old").blocked && g.s("Old").messages.len() == 1 && g.s("Old").messages[0].contains("newer Workspace"));
    assert_eq!(g.s("Old").wrote.len(), wrote);
    g.s("New").type_text("game/wiki/new.md", "the newer app goes on\n"); g.settle();
    assert_eq!(g.page("New", "game/wiki/new.md"), "the newer app goes on\n"); assert!(g.s("New").messages.is_empty() && !g.s("New").blocked);
    g.finish();
}); }

#[test]
fn a_stop_while_a_page_is_written() {
    let mut g = Group::new(&["Anna", "Ben"], false, 9);
    let f = "p/wiki/a.md";
    g.s("Anna").type_text(f, "one\ntwo\n"); g.settle();
    g.edit("Ben", f, |t| t + "three by Ben\n"); g.poll("Ben");
    // Anna's app takes Ben's line in, and stops right after noting what the page will be — before writing the page
    g.poll("Anna"); put(&g.pages("Anna"), f, b"one\ntwo\n");
    g.join("Anna", FORMAT); g.settle();
    assert_eq!(g.page("Anna", f), "one\ntwo\nthree by Ben\n"); assert_eq!(g.page("Ben", f), "one\ntwo\nthree by Ben\n");
    g.finish();
}

#[test]
fn a_late_save_of_an_old_state() { both(|cloud| {
    let mut g = Group::new(&["Anna", "Ben"], cloud, 10);
    let f = "p/wiki/plan.md"; let y = "p/tasks/level.yaml";
    g.s("Anna").type_text(f, "one\ntwo\nthree\n"); g.s("Anna").type_text(y, "title: Level\nstatus: open\nowner: nobody\n"); g.settle();
    // Anna opens the page and the task in the app. While she has them open, Ben's changes arrive on her PC.
    let (open_page, open_task) = (g.page("Anna", f), g.page("Anna", y));
    g.edit("Ben", f, |t| t.replace("three", "THREE by Ben")); g.edit("Ben", y, |t| t.replace("status: open", "status: done")); g.poll("Ben"); g.arrive(); g.poll("Anna");
    assert_eq!(g.page("Anna", f), "one\ntwo\nTHREE by Ben\n");
    // Now Anna saves what she had open, with her own change. The app asks first what the page must be so that nobody's
    // change is taken away, and writes that.
    let (mine, task) = (open_page.replace("one", "ONE by Anna"), open_task.replace("owner: nobody", "owner: Anna"));
    let m = g.s("Anna").merged(f, &open_page, &mine); assert_eq!(m.as_deref(), Some("ONE by Anna\ntwo\nTHREE by Ben\n"));
    let t = g.s("Anna").merged(y, &open_task, &task); assert_eq!(t.as_deref(), Some("title: Level\nstatus: done\nowner: Anna\n"));
    put(&g.pages("Anna"), f, m.unwrap().as_bytes()); put(&g.pages("Anna"), y, t.unwrap().as_bytes());
    g.settle();
    assert_eq!(g.page("Ben", f), "ONE by Anna\ntwo\nTHREE by Ben\n", "Ben's change must not be taken away by Anna's late save");
    assert_eq!(g.page("Ben", y), "title: Level\nstatus: done\nowner: Anna\n"); assert!(g.same());
    // A page that is still what she had in front of her needs nothing put together; and she can take Ben's line out again.
    let now = g.page("Anna", f);
    assert_eq!(g.s("Anna").merged(f, &now, &now.replace("THREE by Ben\n", "")), None);
    put(&g.pages("Anna"), f, now.replace("THREE by Ben\n", "").as_bytes()); g.settle();
    assert_eq!(g.page("Ben", f), "ONE by Anna\ntwo\n"); assert!(g.same());
    g.finish();
}); }

#[test]
fn many_changes_in_any_order() {
    // more runs when asked for: PW_TOGETHER_RUNS=300 cargo test -p pw-core together
    let more: u64 = std::env::var("PW_TOGETHER_RUNS").ok().and_then(|v| v.parse().ok()).unwrap_or(0);
    let mut runs: Vec<(u64, usize, bool)> = vec![(11, 2, true), (12, 3, true), (13, 4, true), (14, 3, false), (15, 4, false), (16, 3, true), (17, 4, true), (18, 4, false)];
    for i in 0..more { runs.push((100 + i, 2 + (i % 3) as usize, i % 3 != 2)); }
    for (seed, people, by_lines) in runs {
        let names = &["Anna", "Ben", "Cem", "Dana"][..people];
        let mut g = Group::new(names, true, seed);
        let fl = ["p/wiki/a.md", "p/wiki/b.md", "p/scripts/c.gd"];
        let mut rand = rng(seed * 7919); let sep = if by_lines { "\n" } else { " " };
        let mut made: Vec<(usize, String)> = vec![]; let mut removed: std::collections::HashSet<String> = Default::default(); let mut n = 0;
        for _ in 0..60 {
            for name in names {
                if rand() < 0.5 { continue; }
                let fi = (rand() * fl.len() as f64) as usize; let f = fl[fi];
                let mut parts: Vec<String> = g.s(name).screen(f).split(sep).filter(|x| !x.is_empty()).map(|x| x.to_string()).collect();
                let own: Vec<String> = parts.iter().filter(|w| w.starts_with(&format!("<{}", &name[..1])) && w.ends_with('>') && !removed.contains(*w)).cloned().collect();
                if by_lines && !own.is_empty() && rand() < 0.25 { let w = own[(rand() * own.len() as f64) as usize].clone(); parts.retain(|x| *x != w); removed.insert(w); }
                else { n += 1; let w = format!("<{}{n}>", &name[..1]); made.push((fi, w.clone())); let at = (rand() * (parts.len() + 1) as f64) as usize; parts.insert(at, w); }
                let text: String = parts.iter().map(|w| format!("{w}{sep}")).collect();
                g.s(name).type_text(f, &text);
                if rand() < 0.7 { g.poll(name); }
            }
            g.carry(0.3, 0.4);                                   // only some files are carried, some of them only half
            if rand() < 0.5 { let i = (rand() * g.all.len() as f64) as usize; g.all[i].poll(); }
        }
        g.settle();
        assert!(g.same(), "seed {seed}: the PCs ended with different pages");
        for (fi, w) in &made {
            let text = g.page("Anna", fl[*fi]);
            let count = if by_lines { text.lines().filter(|l| l == w).count() } else { text.matches(w.as_str()).count() };
            if std::env::var("PW_TOGETHER_DUMP").is_ok() && count != if removed.contains(w) { 0 } else { 1 } {
                let shared = g.dirs("Anna").0;
                for f in files(&shared) { if f.ends_with(".json") { let t = fs::read_to_string(shared.join(&f)).unwrap(); if t.contains(fl[*fi]) { eprintln!("{f} {t}"); } } }
            }
            if removed.contains(w) { assert_eq!(count, 0, "seed {seed}: {w} was removed and is back") } else { assert_eq!(count, 1, "seed {seed}: {w} is there {count} times in {text:?}") }
        }
        g.finish();
    }
}

#[test]
fn where_the_data_folder_is() {
    let root = std::env::temp_dir().join(format!("pw-together-loc-{}", std::process::id())); let _ = fs::remove_dir_all(&root);
    let prog = root.join("Workspace"); fs::create_dir_all(&prog).unwrap();
    assert_eq!(named_data_folder(&prog), None);
    let share = root.join("shared drive").join("team data");
    fs::write(prog.join(LOCATION_FILE), format!("# where the data folder is\ndata: \"{}\"\n", share.display().to_string().replace('\\', "/"))).unwrap();
    assert_eq!(named_data_folder(&prog).map(|p| p.components().collect::<PathBuf>()), Some(share.components().collect::<PathBuf>()));
    fs::write(prog.join(LOCATION_FILE), "data: team   # next to the program\n").unwrap();
    assert_eq!(named_data_folder(&prog), Some(prog.join("team")));
    fs::write(prog.join(LOCATION_FILE), "data:\n").unwrap();
    assert_eq!(named_data_folder(&prog), None);
    let _ = fs::remove_dir_all(&root);
}

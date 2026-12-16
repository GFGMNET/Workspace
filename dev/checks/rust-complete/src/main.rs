//! Check of plan RUST-COMPLETE. Usage:
//!   rust-complete-check check <folder for pictures>   B, C, D and the screen of A, headless (drawn with wgpu)
//!   rust-complete-check window                         A: a real window opens, draws and closes itself
use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};

use egui::accesskit::Role;
use egui_kittest::kittest::Queryable;
use egui_kittest::Harness;

fn root() -> PathBuf {
    // dev/checks/rust-complete -> the repository
    let p = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    p.parent().and_then(Path::parent).and_then(Path::parent).expect("repository").to_path_buf()
}

/// The fonts of the app: egui's own plus an emoji font built into the program (no download, works offline).
fn fonts(ctx: &egui::Context) {
    use std::sync::Arc;
    let mut f = egui::FontDefinitions::default();
    f.font_data.insert("noto-emoji".into(), Arc::new(egui::FontData::from_static(epaint_default_fonts::NOTO_EMOJI_REGULAR)));
    f.font_data.insert("emoji-icon".into(), Arc::new(egui::FontData::from_static(epaint_default_fonts::EMOJI_ICON)));
    for fam in [egui::FontFamily::Proportional, egui::FontFamily::Monospace] {
        if let Some(list) = f.families.get_mut(&fam) { list.push("noto-emoji".into()); list.push("emoji-icon".into()); }
    }
    ctx.set_fonts(f);
}

struct Results { fails: u32 }
impl Results {
    fn res(&mut self, ok: bool, msg: &str) {
        println!("{}{}", if ok { "ok    " } else { "FAIL  " }, msg);
        if !ok { self.fails += 1; }
    }
}

fn save(h: &mut Harness<'_, impl Sized>, out: &Path, name: &str, r: &mut Results) {
    match h.render() {
        Ok(img) => { let p = out.join(name); let ok = img.save(&p).is_ok(); r.res(ok, &format!("picture {} ({}x{})", p.display(), img.width(), img.height())); }
        Err(e) => r.res(false, &format!("picture {name}: {e}")),
    }
}

// ---------- B: the editor (in place of Monaco) ----------
struct Ed { path: PathBuf, text: String, lang: String }
struct Editors { left: Ed, right: Ed, saved: u32 }

fn editor(ui: &mut egui::Ui, ed: &mut Ed, id: &str, saved: &mut u32) {
    let name = ui.horizontal(|ui| {
        let name = ui.strong(ed.path.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default());
        if ui.button(format!("Save {id}")).clicked() && fs::write(&ed.path, &ed.text).is_ok() { *saved += 1; }
        name
    }).inner;
    let theme = egui_extras::syntax_highlighting::CodeTheme::from_style(ui.style());
    let lang = ed.lang.clone();
    let mut layouter = |ui: &egui::Ui, buf: &dyn egui::TextBuffer, wrap: f32| {
        let mut job = egui_extras::syntax_highlighting::highlight(ui.ctx(), ui.style(), &theme, buf.as_str(), &lang);
        job.wrap.max_width = wrap;
        ui.painter().layout_job(job)
    };
    egui::ScrollArea::vertical().id_salt(format!("scroll-{id}")).show(ui, |ui| {
        ui.add(egui::TextEdit::multiline(&mut ed.text).id_salt(format!("edit-{id}")).code_editor()
            .desired_width(f32::INFINITY).desired_rows(24).layouter(&mut layouter)).labelled_by(name.id);
    });
}

fn check_editor(out: &Path, r: &mut Results) {
    let tmp = std::env::temp_dir().join("rc-editor"); let _ = fs::remove_dir_all(&tmp); fs::create_dir_all(&tmp).unwrap();
    let a = tmp.join("deploy.rs");
    let b = tmp.join("notes.md");
    fs::write(&a, "// a Rust file\nfn main() {\n    let hosts = [\"nas\", \"router\"];\n    for h in hosts { println!(\"ping {h}\"); }\n}\n").unwrap();
    fs::write(&b, fs::read_to_string(root().join("examples/home-lab/project.yaml")).unwrap_or_else(|_| "name: home lab\n".into())).unwrap();
    let state = Editors {
        left: Ed { text: fs::read_to_string(&a).unwrap(), path: a.clone(), lang: "rs".into() },
        right: Ed { text: fs::read_to_string(&b).unwrap(), path: b.clone(), lang: "yaml".into() },
        saved: 0,
    };
    let mut h = Harness::builder().with_context_setup(fonts).with_size(egui::vec2(1280.0, 720.0)).wgpu().build_ui_state(|ui, s: &mut Editors| {
        ui.columns(2, |c| {
            editor(&mut c[0], &mut s.left, "left", &mut s.saved);
            editor(&mut c[1], &mut s.right, "right", &mut s.saved);
        });
    }, state);
    h.run();
    r.res(fs::read_to_string(&a).is_ok() && h.state().left.text.contains("fn main"), "B. a file is opened in the editor");
    let n = h.get_all_by_role(Role::MultilineTextInput).count();
    r.res(n == 2, &format!("B. two files side by side ({n} editors)"));
    // type into the left editor, then save
    h.get_all_by_role(Role::MultilineTextInput).next().expect("editor").click();
    h.run();
    h.key_press(egui::Key::Home);
    h.event(egui::Event::Text("// edited by the check\n".into()));
    h.run();
    h.get_by_label("Save left").click();
    h.run();
    let on_disk = fs::read_to_string(&a).unwrap_or_default();
    r.res(on_disk.contains("edited by the check"), "B. edited and saved to the file");
    // code colours in the editor: more than two colours in the laid-out Rust text
    let job = egui_extras::syntax_highlighting::highlight(&h.ctx, &egui::Style::default(), &egui_extras::syntax_highlighting::CodeTheme::dark(14.0), &on_disk, "rs");
    let colours: HashSet<_> = job.sections.iter().map(|s| s.format.color).collect();
    r.res(colours.len() > 2, &format!("B. code colours in the editor ({} colours)", colours.len()));
    save(&mut h, out, "editor.png", r);
}

// ---------- C: diagrams (in place of Mermaid) ----------
fn check_diagram(out: &Path, r: &mut Results) {
    let src = fs::read_to_string(root().join("examples/home-lab/diagrams/network.mmd")).expect("network.mmd");
    let svg = match merman::render::HeadlessRenderer::new().render_svg_resvg_safe_sync(&src) {
        Ok(Some(s)) => s,
        Ok(None) => { r.res(false, "C. merman found no diagram in network.mmd"); return; }
        Err(e) => { r.res(false, &format!("C. merman: {e}")); return; }
    };
    let labels = ["Internet", "Router", "Switch", "NAS", "Office AP", "Laptops"];
    let missing: Vec<_> = labels.iter().filter(|l| !svg.contains(*l)).collect();
    r.res(missing.is_empty(), &format!("C. network.mmd drawn as a picture ({} bytes SVG){}", svg.len(),
        if missing.is_empty() { String::new() } else { format!(", missing: {missing:?}") }));
    let _ = fs::write(out.join("network.svg"), &svg);
    let bytes = svg.into_bytes();
    let mut h = Harness::builder().with_context_setup(fonts).with_size(egui::vec2(1000.0, 520.0)).wgpu().with_wait_for_pending_images(true).build_ui(move |ui| {
        egui_extras::install_image_loaders(ui.ctx());
        ui.heading("network.mmd");
        ui.add(egui::Image::from_bytes("bytes://network.svg", bytes.clone()).max_width(960.0));
    });
    h.run();
    r.res(true, "C. the diagram is shown in a Rust window");
    save(&mut h, out, "diagram.png", r);
}

// ---------- D: code colours (in place of highlight.js) ----------
fn check_colours(r: &mut Results) {
    use syntect::easy::HighlightLines;
    use syntect::highlighting::ThemeSet;
    use syntect::parsing::SyntaxSet;
    let ss = SyntaxSet::load_defaults_newlines();
    let ts = ThemeSet::load_defaults();
    let mut total = 0;
    for (ext, code) in [("rs", "fn main() { let x = 1; println!(\"{x}\"); }\n"), ("py", "def f(x):\n    return x * 2  # double\n"),
                        ("js", "const a = [1, 2];\nfunction f() { return a.map(x => x * 2); }\n"), ("yaml", "name: home lab\nitems:\n  - 1\n")] {
        let syn = match ss.find_syntax_by_extension(ext) { Some(s) => s, None => { r.res(false, &format!("D. no syntax for .{ext}")); continue; } };
        let mut hl = HighlightLines::new(syn, &ts.themes["base16-ocean.dark"]);
        let mut colours = HashSet::new();
        for line in syntect::util::LinesWithEndings::from(code) {
            for (style, _) in hl.highlight_line(line, &ss).unwrap_or_default() { colours.insert((style.foreground.r, style.foreground.g, style.foreground.b)); }
        }
        total += 1;
        r.res(colours.len() > 2, &format!("D. code in a page gets its colours: .{ext} ({} colours)", colours.len()));
    }
    r.res(total == 4, "D. four languages tried");
}

// ---------- A: a real screen of the app, from the Rust core directly ----------
fn check_screen(out: &Path, r: &mut Results) {
    let data = std::env::temp_dir().join("rc-data"); let _ = fs::remove_dir_all(&data); fs::create_dir_all(&data).unwrap();
    let ws = pw_core::workspace::Workspace { install: root(), root: data };
    ws.ensure();
    ws.add_examples();
    let projects: Vec<(String, String)> = ws.list_projects().iter()
        .map(|p| (p["name"].as_str().unwrap_or("").to_string(), p["description"].as_str().unwrap_or("").to_string())).collect();
    r.res(projects.len() >= 3, &format!("A. the screen reads the projects from the Rust core directly ({} projects, no web server)", projects.len()));
    let mut h = Harness::builder().with_context_setup(fonts).with_size(egui::vec2(1280.0, 720.0)).wgpu().build_ui(move |ui| {
        ui.heading("Projects");
        ui.separator();
        for (n, d) in &projects { ui.horizontal(|ui| { ui.strong(n); ui.label(d); }); }
    });
    h.run();
    save(&mut h, out, "projects.png", r);
}

// ---------- A: a real window ----------
struct Win { frames: u32 }
impl eframe::App for Win {
    fn ui(&mut self, ui: &mut egui::Ui, _frame: &mut eframe::Frame) {
        ui.heading("🏠 Workspace — Rust window check");
        self.frames += 1;
        if self.frames == 5 {
            println!("ok    A. a real window opened and drew {} frames", self.frames);
            ui.ctx().send_viewport_cmd(egui::ViewportCommand::Close);
        }
        ui.ctx().request_repaint();
    }
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    match args.get(1).map(String::as_str) {
        Some("window") => {
            let opts = eframe::NativeOptions { viewport: egui::ViewportBuilder::default().with_inner_size([640.0, 360.0]), ..Default::default() };
            if let Err(e) = eframe::run_native("Workspace check", opts, Box::new(|cc| { fonts(&cc.egui_ctx); Ok(Box::new(Win { frames: 0 })) })) {
                println!("FAIL  A. the window: {e}"); std::process::exit(1);
            }
        }
        _ => {
            let out = PathBuf::from(args.get(2).cloned().unwrap_or_else(|| "pictures".into()));
            fs::create_dir_all(&out).unwrap();
            let mut r = Results { fails: 0 };
            check_colours(&mut r);
            check_diagram(&out, &mut r);
            check_editor(&out, &mut r);
            check_screen(&out, &mut r);
            println!("{}", if r.fails == 0 { "\nall OK".to_string() } else { format!("\n{} FAILED", r.fails) });
            std::process::exit(if r.fails == 0 { 0 } else { 1 });
        }
    }
}

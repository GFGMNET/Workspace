//! Every folder path of the program in one place (plan REPO-STRUCTURE). Paths are written with `/` and are relative to
//! the program folder (`Workspace::install`); the `REPO_` paths are relative to the root of the repository on GitHub.
//! Nothing else in the program writes these folder names.
use std::path::{Path, PathBuf};

/// The screens.
pub const SCREENS: &str = "app/public";
/// The help pages and their pictures, made by the release build from `docs/wiki` and `docs/screenshots`.
pub const HELP_PAGES: &str = "app/help/pages";
pub const HELP_PICTURES: &str = "app/help/screenshots";
/// The same, straight from the documents (a program folder that is a copy of the repository).
pub const WIKI: &str = "docs/wiki";
pub const SCREENSHOTS: &str = "docs/screenshots";
/// What comes with the app: built-in features, MCP files, skills.
pub const DEFAULT_FEATURES: &str = "default/features";
pub const DEFAULT_MCP: &str = "default/mcp";
/// The example projects.
pub const EXAMPLES: &str = "examples";
/// "Download default": the folders in the repository on GitHub.
pub const REPO_DEFAULT_MCP: &str = "default/mcp";
pub const REPO_DEFAULT_SKILLS: &str = "default/skills";

/// `base` joined with one of the paths above.
pub fn join(base: &Path, rel: &str) -> PathBuf {
    rel.split('/').filter(|p| !p.is_empty()).fold(base.to_path_buf(), |p, part| p.join(part))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn joins_part_by_part() {
        assert_eq!(join(Path::new("x"), SCREENS), Path::new("x").join("app").join("public"));
        assert_eq!(join(Path::new("x"), EXAMPLES), Path::new("x").join("examples"));
    }
}

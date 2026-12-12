use anyhow::{Context, Result, ensure};

pub const CORE_EXE: &str = "nova.exe";
pub const LAUNCHER_EXE: &str = "nova-launcher.exe";
pub const RELEASE_ARCHIVE: &str = "nova-win64.zip";

const GITHUB_REPOSITORY: Option<&str> = option_env!("NOVA_GITHUB_REPOSITORY");

fn valid_repository(repository: &str) -> bool {
    let mut parts = repository.split('/');
    let owner = parts.next().unwrap_or_default();
    let name = parts.next().unwrap_or_default();
    let valid_part = |part: &str| {
        !part.is_empty()
            && part != "."
            && part != ".."
            && part
                .bytes()
                .all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'-' | b'_' | b'.'))
    };
    parts.next().is_none() && valid_part(owner) && valid_part(name)
}

pub fn github_repository() -> Result<&'static str> {
    let repository = GITHUB_REPOSITORY
        .context("NOVA self-updates are disabled. Build with NOVA_GITHUB_REPOSITORY=owner/repository to enable them.")?;
    ensure!(
        valid_repository(repository),
        "NOVA_GITHUB_REPOSITORY must be owner/repository"
    );
    Ok(repository)
}

pub fn updates_enabled() -> bool {
    github_repository().is_ok()
}

#[cfg(test)]
mod tests {
    #[test]
    fn repository_setting_accepts_only_a_github_owner_and_repo() {
        assert!(super::valid_repository("someone/nova-port"));
        assert!(super::valid_repository("someone_1/nova.port"));
        assert!(!super::valid_repository(""));
        assert!(!super::valid_repository("someone"));
        assert!(!super::valid_repository("someone/nova/extra"));
        assert!(!super::valid_repository("../nova"));
        assert!(!super::valid_repository("someone/nova?redirect=elsewhere"));
    }
}

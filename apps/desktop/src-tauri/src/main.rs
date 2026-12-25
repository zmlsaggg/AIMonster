use serde::{Deserialize, Serialize};
use std::{
    fs,
    path::{Component, Path, PathBuf},
    sync::Mutex,
};
use tauri::{AppHandle, State};
use tauri_plugin_dialog::DialogExt;

const MAX_FILES: usize = 4_000;
const MAX_FILE_BYTES: u64 = 512 * 1024;
const MAX_TOTAL_BYTES: usize = 5 * 1024 * 1024;
const SKIP_DIRS: &[&str] = &[
    ".git", "node_modules", ".next", "dist", "build", "coverage", "target",
    "vendor", ".venv", "venv", "__pycache__", ".cache",
];

#[derive(Default)]
struct WorkspaceState {
    selected_root: Mutex<Option<PathBuf>>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct WorkspaceFile {
    path: String,
    content: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct WorkspaceSnapshot {
    root_name: String,
    files: Vec<WorkspaceFile>,
}

#[derive(Deserialize)]
struct ChangedFile {
    path: String,
    content: String,
}

fn is_secret_name(name: &str) -> bool {
    let name = name.to_ascii_lowercase();
    name == ".env"
        || name.starts_with(".env.")
        || name == "credentials.json"
        || name == "secrets.json"
        || name == "id_rsa"
        || name == "id_ed25519"
        || name.ends_with(".pem")
        || name.ends_with(".p12")
        || name.ends_with(".pfx")
        || name.ends_with(".key")
}

fn is_skipped_directory(name: &str) -> bool {
    SKIP_DIRS.iter().any(|entry| name.eq_ignore_ascii_case(entry))
}

fn relative_name(path: &Path) -> Result<String, String> {
    path.components()
        .map(|component| match component {
            Component::Normal(value) => Ok(value.to_string_lossy().to_string()),
            _ => Err("Unsafe project path".to_string()),
        })
        .collect::<Result<Vec<_>, _>>()
        .map(|parts| parts.join("/"))
}

fn collect_files(
    root: &Path,
    folder: &Path,
    files: &mut Vec<WorkspaceFile>,
    total: &mut usize,
) -> Result<(), String> {
    if files.len() >= MAX_FILES || *total >= MAX_TOTAL_BYTES {
        return Ok(());
    }

    let mut entries = fs::read_dir(folder)
        .map_err(|error| format!("Could not list project folder: {error}"))?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|error| format!("Could not read project entry: {error}"))?;
    entries.sort_by_key(|entry| entry.file_name());

    for entry in entries {
        if files.len() >= MAX_FILES || *total >= MAX_TOTAL_BYTES {
            break;
        }

        let file_type = entry.file_type().map_err(|error| error.to_string())?;
        if file_type.is_symlink() {
            continue;
        }

        let name = entry.file_name().to_string_lossy().to_string();
        let path = entry.path();
        if file_type.is_dir() {
            if is_skipped_directory(&name) || is_secret_name(&name) {
                continue;
            }
            collect_files(root, &path, files, total)?;
            continue;
        }
        if !file_type.is_file() || is_secret_name(&name) {
            continue;
        }

        let metadata = entry.metadata().map_err(|error| error.to_string())?;
        if metadata.len() > MAX_FILE_BYTES {
            continue;
        }

        let relative = path
            .strip_prefix(root)
            .map_err(|_| "Project entry escaped its selected folder".to_string())?;
        let relative = relative_name(relative)?;
        if relative.is_empty() {
            continue;
        }

        let bytes = fs::read(&path).map_err(|error| format!("Could not read {relative}: {error}"))?;
        if bytes.contains(&0) || *total + bytes.len() > MAX_TOTAL_BYTES {
            continue;
        }
        let Ok(content) = String::from_utf8(bytes) else {
            continue;
        };

        *total += content.len();
        files.push(WorkspaceFile {
            path: relative,
            content,
        });
    }

    Ok(())
}

#[tauri::command]
async fn read_project_folder(
    app: AppHandle,
    state: State<'_, WorkspaceState>,
) -> Result<Option<WorkspaceSnapshot>, String> {
    let Some(selection) = app.dialog().file().blocking_pick_folder() else {
        return Ok(None);
    };
    let root = selection
        .into_path()
        .map_err(|error| format!("Could not open selected folder: {error}"))?
        .canonicalize()
        .map_err(|error| format!("Could not resolve selected folder: {error}"))?;
    if !root.is_dir() {
        return Err("The selected path is not a folder".to_string());
    }

    *state
        .selected_root
        .lock()
        .map_err(|_| "Project folder state is unavailable".to_string())? = Some(root.clone());

    let mut files = Vec::new();
    let mut total = 0;
    collect_files(&root, &root, &mut files, &mut total)?;

    let root_name = root
        .file_name()
        .map(|value| value.to_string_lossy().to_string())
        .filter(|value| !value.is_empty())
        .unwrap_or_else(|| root.to_string_lossy().to_string());

    Ok(Some(WorkspaceSnapshot { root_name, files }))
}

fn safe_relative_path(value: &str) -> Result<PathBuf, String> {
    if value.is_empty() || value.starts_with('/') || value.starts_with('\\') || value.contains('\\') || value.contains(':') {
        return Err("Unsafe project file path".to_string());
    }

    let path = Path::new(value);
    let mut parts = Vec::new();
    for component in path.components() {
        let Component::Normal(part) = component else {
            return Err("Unsafe project file path".to_string());
        };
        let name = part.to_string_lossy();
        if name.is_empty() || is_secret_name(&name) || is_skipped_directory(&name) {
            return Err("Secret or generated files cannot be written through the desktop workspace".to_string());
        }
        parts.push(part);
    }

    if parts.is_empty() {
        return Err("A project file path is required".to_string());
    }
    Ok(parts.into_iter().collect())
}

#[tauri::command]
async fn write_project_changes(
    state: State<'_, WorkspaceState>,
    files: Vec<ChangedFile>,
) -> Result<String, String> {
    if files.is_empty() || files.len() > 100 {
        return Err("Save between 1 and 100 changed files at a time".to_string());
    }

    let root = state
        .selected_root
        .lock()
        .map_err(|_| "Project folder state is unavailable".to_string())?
        .clone()
        .ok_or_else(|| "Choose a local project folder first".to_string())?
        .canonicalize()
        .map_err(|error| format!("The selected project folder is no longer available: {error}"))?;

    let mut total = 0usize;
    for file in &files {
        total += file.content.len();
        if file.content.len() > MAX_FILE_BYTES as usize {
            return Err(format!("{} is larger than 512 KB", file.path));
        }
        if total > MAX_TOTAL_BYTES {
            return Err("The selected changes exceed 5 MB".to_string());
        }
    }

    for file in &files {
        let relative = safe_relative_path(&file.path)?;
        let target = root.join(&relative);
        let parent = target
            .parent()
            .ok_or_else(|| "Invalid project file path".to_string())?;
        fs::create_dir_all(parent).map_err(|error| format!("Could not create folders for {}: {error}", file.path))?;

        let canonical_parent = parent
            .canonicalize()
            .map_err(|error| format!("Could not resolve the parent folder for {}: {error}", file.path))?;
        if !canonical_parent.starts_with(&root) {
            return Err(format!("{} resolves outside the selected project folder", file.path));
        }

        if let Ok(metadata) = fs::symlink_metadata(&target) {
            if metadata.file_type().is_symlink() || !metadata.is_file() {
                return Err(format!("Refusing to overwrite a link or non-file: {}", file.path));
            }
            let canonical_target = target
                .canonicalize()
                .map_err(|error| format!("Could not resolve {}: {error}", file.path))?;
            if !canonical_target.starts_with(&root) {
                return Err(format!("{} resolves outside the selected project folder", file.path));
            }
        }

        fs::write(&target, file.content.as_bytes())
            .map_err(|error| format!("Could not save {}: {error}", file.path))?;
    }

    Ok(format!("Applied {} file(s) to the selected local folder.", files.len()))
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(WorkspaceState::default())
        .invoke_handler(tauri::generate_handler![
            read_project_folder,
            write_project_changes
        ])
        .run(tauri::generate_context!())
        .expect("error while running AI Monster");
}

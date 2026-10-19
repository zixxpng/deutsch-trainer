// Placeholder shell from WS-00: loads the web build. WS-09b adds the http, fs, dialog, opener and updater plugins.

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running the Deutsch-Trainer app");
}

// Opcjonalny wrapper natywny CivisSim (Tauri v2).
// Udostępnia natywne okna dialogowe i dostęp do plików .civis.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .run(tauri::generate_context!())
        .expect("błąd podczas uruchamiania CivisSim");
}

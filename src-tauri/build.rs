fn main() {
    // SQLx embeds these files in the binary, including for development builds.
    println!("cargo:rerun-if-changed=migrations");
    tauri_build::build()
}

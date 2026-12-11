// Module for debug-harvest.mjs: opencode keeps its sessions in ~/.local/share/opencode/opencode.db (sqlite:
// session_v2, session_message with tokens and times). Not read yet – a later adapter opens it read-only.
export async function collect() {
  return { unsupported: "opencode: not supported yet (opencode.db) – tokens stay empty for this record" };
}

// Module for debug-harvest.mjs: Cline stores one ui_messages.json per task (api_req_started entries carry the
// tokens). Not read yet – a later adapter finds the task folder by cwd and time.
export async function collect() {
  return { unsupported: "cline: not supported yet (ui_messages.json) – tokens stay empty for this record" };
}

import { useRef, useState } from "react";
import { Loader2, Music } from "lucide-react";
import { supabase } from "../../lib/supabaseClient.js";
import { toast } from "../../store/uiStore.js";

const TYPES = {
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/aac": "aac",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/webm": "webm",
};
const MAX = 15 * 1024 * 1024;

// Single audio file field: uploads to the public site-audio bucket and returns the URL.
export default function AudioUpload({ value, onChange }) {
  const input = useRef();
  const [busy, setBusy] = useState(false);

  async function pick(file) {
    if (!file) return;
    if (!TYPES[file.type])
      return toast("Please choose an MP3, M4A, AAC, OGG or WAV file.", {
        kind: "error",
      });
    if (file.size > MAX)
      return toast("The song must be 15 MB or smaller.", { kind: "error" });
    setBusy(true);
    try {
      const name = `${crypto.randomUUID()}.${TYPES[file.type]}`;
      const { error } = await supabase.storage
        .from("site-audio")
        .upload(name, file, {
          contentType: file.type,
          cacheControl: "31536000",
        });
      if (error)
        throw new Error(
          "Upload failed. Run migration 0008 and check you are signed in as admin.",
        );
      onChange(
        supabase.storage.from("site-audio").getPublicUrl(name).data.publicUrl,
      );
    } catch (e) {
      toast(e.message, { kind: "error" });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="btn-outline !px-4 !py-1.5 !text-xs text-navy-800"
          onClick={() => input.current.click()}
          disabled={busy}
        >
          {busy ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <>
              <Music size={14} /> {value ? "Replace song" : "Upload song"}
            </>
          )}
        </button>
        {value && (
          <button
            type="button"
            className="text-xs text-red-600"
            onClick={() => onChange("")}
          >
            Remove
          </button>
        )}
      </div>
      {value && <audio src={value} controls className="w-full" />}
      <input
        ref={input}
        type="file"
        accept="audio/mpeg,audio/mp4,audio/aac,audio/ogg,audio/wav,audio/webm"
        hidden
        onChange={(e) => pick(e.target.files[0])}
      />
    </div>
  );
}

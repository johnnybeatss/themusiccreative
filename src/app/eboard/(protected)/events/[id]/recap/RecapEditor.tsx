"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ImagePlus, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { saveRecap } from "../../actions";

const BUCKET = "content-photos";
const LONGEST_SIDE = 2000;
const MAX_PHOTOS = 40;

type Photo = { key: string; url: string; file?: File };

// Phone photos are 3 to 10MB. Redrawing them at a size a screen can use gets
// that under 1MB, and drops the location the phone saved in the file.
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, LONGEST_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.86));
  if (!blob) throw new Error("no image");
  return blob;
}

export default function RecapEditor({ eventId, recap, photos }: { eventId: string; recap: string; photos: string[] }) {
  const [text, setText] = useState(recap);
  const [list, setList] = useState<Photo[]>(() => photos.map((url) => ({ key: url, url })));
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [over, setOver] = useState(false);
  const previews = useRef<string[]>([]);

  useEffect(() => {
    const made = previews.current;
    return () => made.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  function change(next: (l: Photo[]) => Photo[]) {
    setList(next);
    setSaved(false);
  }

  function add(files: FileList | File[]) {
    setError(null);
    const images = [...files].filter((f) => f.type.startsWith("image/") || /\.hei[cf]$/i.test(f.name));
    const room = MAX_PHOTOS - list.length;
    if (images.length > room) setError(`Only ${MAX_PHOTOS} photos fit, so the last ${images.length - room} got left off.`);
    const fresh = images.slice(0, Math.max(0, room)).map((file) => {
      const url = URL.createObjectURL(file);
      previews.current.push(url);
      return { key: crypto.randomUUID(), url, file };
    });
    if (fresh.length) change((l) => [...l, ...fresh]);
  }

  function move(i: number, by: number) {
    change((l) => {
      const next = [...l];
      const [p] = next.splice(i, 1);
      next.splice(i + by, 0, p);
      return next;
    });
  }

  async function save() {
    setError(null);
    setSaved(false);
    const bucket = createClient().storage.from(BUCKET);
    const total = list.filter((p) => p.file).length;
    const done = [...list];
    const uploaded: string[] = [];
    try {
      let n = 0;
      for (let i = 0; i < done.length; i++) {
        const { file } = done[i];
        if (!file) continue;
        setBusy(`Uploading ${++n} of ${total}`);
        let blob: Blob;
        try {
          blob = await shrink(file);
        } catch {
          setError(`This browser can't open ${file.name}. Open this page in Safari, or save the photo as a JPG first.`);
          return;
        }
        const path = `recaps/${eventId}/${crypto.randomUUID()}.jpg`;
        const { error: uploadError } = await bucket.upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
        if (uploadError) {
          setError(`${file.name} didn't upload: ${uploadError.message}`);
          return;
        }
        uploaded.push(path);
        done[i] = { key: done[i].key, url: bucket.getPublicUrl(path).data.publicUrl };
      }
      setBusy("Saving");
      // From here the event may already point at these files, even if the
      // answer gets lost on the way back. Only a clear "no" cleans them up.
      const mine = uploaded.splice(0);
      const result = await saveRecap({ eventId, recap: text, photos: done.map((p) => p.url) });
      if (result.error) {
        uploaded.push(...mine);
        setError(result.error);
        return;
      }
      setList(done);
      setSaved(true);
    } catch {
      setError("That didn't save. Check your connection and try again.");
    } finally {
      // Nothing saved means nothing should be left sitting in storage.
      if (uploaded.length) await bucket.remove(uploaded).catch(() => {});
      setBusy(null);
    }
  }

  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    if (!busy) add(e.dataTransfer.files);
  };
  const tool = "grid size-9 place-items-center rounded-full bg-abyss/85 text-ivory hover:bg-gold disabled:hidden";

  return (
    <div className="mt-8 space-y-10">
      <label className="label max-w-3xl">
        <span>How it went</span>
        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setSaved(false);
          }}
          rows={5}
          maxLength={2000}
          placeholder="Two or three sentences. Who came, what got made, the best moment."
          className="field"
        />
      </label>

      <section
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
      >
        <h2 className="hub-h2">Photos</h2>
        <p className="mt-2 max-w-2xl text-steel-light">
          Ten or so is plenty. The first one is the big one at the top of the event&apos;s page, so make it the best. Full-size photos off your phone are fine.
        </p>
        <label className={`key key-navy key-sm mt-5 cursor-pointer has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-accent ${over ? "!bg-gold" : ""}`}>
          <ImagePlus size={18} />
          {over ? "Drop them" : "Add photos"}
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={!!busy}
            className="sr-only"
            onChange={(e) => {
              if (e.target.files) add(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
        {list.length > 0 && (
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {list.map((p, i) => (
              <li key={p.key} className="relative aspect-[4/3] bg-navy-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={`Photo ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
                {i === 0 && <span className="tag tag-new absolute left-2 top-2">First</span>}
                <span className="absolute bottom-2 left-2 flex gap-1.5">
                  <button type="button" disabled={i === 0 || !!busy} onClick={() => move(i, -1)} aria-label={`Move photo ${i + 1} earlier`} className={tool}>
                    <ArrowLeft size={16} />
                  </button>
                  <button type="button" disabled={i === list.length - 1 || !!busy} onClick={() => move(i, 1)} aria-label={`Move photo ${i + 1} later`} className={tool}>
                    <ArrowRight size={16} />
                  </button>
                </span>
                <button type="button" disabled={!!busy} onClick={() => change((l) => l.filter((o) => o.key !== p.key))} aria-label={`Take off photo ${i + 1}`} className={`${tool} absolute right-2 top-2`}>
                  <X size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="button" onClick={save} disabled={!!busy} className="key">
          {busy ?? "Save recap"}
        </button>
        <p role="status">
          {saved && (
            <>
              Saved.{" "}
              <Link href={`/events/${eventId}`} className="link">
                See it on the site
              </Link>
            </>
          )}
        </p>
        {error && (
          <p role="alert" className="basis-full font-medium text-red-400">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

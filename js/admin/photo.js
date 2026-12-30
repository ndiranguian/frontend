// Shrinks a photo from the phone camera or gallery to a small JPEG before it is uploaded.
// A modern phone photo is 3 to 8 MB. The shop only needs about 800 pixels, so the result is roughly 60 to 150 KB.
const MAX_SIDE = 800;
const MAX_BYTES = 450_000; // the server accepts up to 500,000 bytes

// createImageBitmap reads the photo's rotation, so portrait phone photos are not turned sideways.
async function loadBitmap(file) {
  if ("createImageBitmap" in window) {
    try { return await createImageBitmap(file, { imageOrientation: "from-image" }); } catch { /* use the older route */ }
  }
  const dataUrl = await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("That file could not be read."));
    r.readAsDataURL(file);
  });
  return await new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("That file is not a picture this browser can open."));
    img.src = dataUrl;
  });
}

const dataUrlBytes = u => Math.floor((u.length - u.indexOf(",") - 1) * 0.75);

// Returns a "data:image/jpeg;base64,..." string.
export async function resizeToJpeg(file) {
  if (!file || !/^image\//.test(file.type || "image/")) throw new Error("Choose a picture file.");
  const bmp = await loadBitmap(file);
  const w0 = bmp.width, h0 = bmp.height;
  if (!w0 || !h0) throw new Error("That picture is empty.");
  let side = MAX_SIDE;
  for (let round = 0; round < 4; round++) {
    const scale = Math.min(1, side / Math.max(w0, h0));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w0 * scale));
    canvas.height = Math.max(1, Math.round(h0 * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff"; // transparent areas of a PNG become white instead of black
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    for (const q of [0.82, 0.7, 0.58]) {
      const out = canvas.toDataURL("image/jpeg", q);
      if (out.startsWith("data:image/jpeg") && dataUrlBytes(out) <= MAX_BYTES) {
        if (bmp.close) bmp.close();
        return out;
      }
    }
    side = Math.round(side * 0.75);
  }
  if (bmp.close) bmp.close();
  throw new Error("That picture is still too large after shrinking. Try another one.");
}

export const sizeLabel = dataUrl => Math.max(1, Math.round(dataUrlBytes(dataUrl) / 1024)) + " KB";

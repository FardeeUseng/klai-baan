const MAX_RAW_INPUT_BYTES = 12 * 1024 * 1024;
const MAX_COMPRESSED_BYTES = 5 * 1024 * 1024;

export function isValidImageFile(file: File): boolean {
  const validType =
    file.type === "image/jpeg" ||
    file.type === "image/jpg" ||
    file.type === "image/png" ||
    file.type === "image/webp";
  if (!validType) {
    return false;
  }
  if (file.size > MAX_RAW_INPUT_BYTES) {
    return false;
  }
  return true;
}

export function compressImageFileToBlob(
  file: File,
  maxDimension: number,
  quality = 0.82
): Promise<File> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => {
      resolve(file);
    };
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        resolve(file);
        return;
      }
      const image = new Image();
      image.onerror = () => {
        resolve(file);
      };
      image.onload = () => {
        let targetWidth = image.width;
        let targetHeight = image.height;
        if (targetWidth > maxDimension || targetHeight > maxDimension) {
          if (targetWidth >= targetHeight) {
            targetHeight = Math.round(
              (targetHeight * maxDimension) / targetWidth
            );
            targetWidth = maxDimension;
          } else {
            targetWidth = Math.round(
              (targetWidth * maxDimension) / targetHeight
            );
            targetHeight = maxDimension;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(image, 0, 0, targetWidth, targetHeight);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(file);
              return;
            }
            const cleanName = file.name.replace(/\.[^.]+$/, "");
            resolve(
              new File([blob], `${cleanName}.jpg`, { type: "image/jpeg" })
            );
          },
          "image/jpeg",
          quality
        );
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadPartnerImageFile(
  file: File,
  slot: "avatar" | "cover" | "gallery"
): Promise<{ ok: boolean; url: string | null; message: string }> {
  let maxDimension = 1280;
  if (slot === "avatar") {
    maxDimension = 512;
  } else if (slot === "cover") {
    maxDimension = 1440;
  }

  const compressedFile = await compressImageFileToBlob(file, maxDimension, 0.82);
  if (compressedFile.size > MAX_COMPRESSED_BYTES) {
    return {
      ok: false,
      url: null,
      message: "ขนาดไฟล์รูปภาพหลังย่อยังเกิน 5 MB กรุณาเลือกรูปอื่น",
    };
  }
  const formData = new FormData();
  formData.append("file", compressedFile);
  formData.append("slot", slot);

  let response: Response;
  try {
    response = await fetch("/api/uploads/partner-media", {
      method: "POST",
      body: formData,
    });
  } catch {
    return {
      ok: false,
      url: null,
      message: "เชื่อมต่อระบบอัปโหลดรูปภาพไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
    };
  }

  let payload: {
    ok?: boolean;
    url?: string | null;
    message?: string;
  } = {};
  try {
    payload = (await response.json()) as {
      ok?: boolean;
      url?: string | null;
      message?: string;
    };
  } catch {
    return {
      ok: false,
      url: null,
      message: "อัปโหลดรูปภาพไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
    };
  }

  if (!response.ok || !payload.ok || !payload.url) {
    let message = "อัปโหลดรูปภาพไม่สำเร็จ กรุณาลองใหม่อีกครั้ง";
    if (typeof payload.message === "string" && payload.message.length > 0) {
      message = payload.message;
    }
    return { ok: false, url: null, message };
  }

  return { ok: true, url: payload.url, message: "" };
}

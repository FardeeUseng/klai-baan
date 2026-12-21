import { NextResponse } from "next/server";

import { getCurrentAuthUser } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/server";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function resolveExtension(mimeType: string): string | null {
  if (mimeType === "image/jpeg" || mimeType === "image/jpg") {
    return "jpg";
  }

  if (mimeType === "image/png") {
    return "png";
  }

  if (mimeType === "image/webp") {
    return "webp";
  }

  return null;
}

function normalizeSlotName(rawSlot: FormDataEntryValue | null): string {
  if (rawSlot === "avatar") {
    return "avatar";
  }

  if (rawSlot === "cover") {
    return "cover";
  }

  return "gallery";
}

export async function POST(request: Request) {
  const supabase = createAdminClient();
  if (!supabase) {
    return NextResponse.json(
      {
        ok: true,
        mode: "fallback",
        url: null,
        message: "ยังไม่ได้ตั้งค่า Supabase Storage",
      },
      { status: 200 },
    );
  }

  const currentUser = await getCurrentAuthUser();
  if (!currentUser) {
    return NextResponse.json(
      {
        ok: false,
        mode: "supabase",
        message: "กรุณาเข้าสู่ระบบก่อนอัปโหลดรูปภาพ",
      },
      { status: 401 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        mode: "supabase",
        message: "ไม่สามารถอ่านข้อมูลไฟล์ที่อัปโหลดได้",
      },
      { status: 400 },
    );
  }

  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File)) {
    return NextResponse.json(
      {
        ok: false,
        mode: "supabase",
        message: "ไม่พบไฟล์รูปภาพที่ต้องการอัปโหลด",
      },
      { status: 400 },
    );
  }

  const extension = resolveExtension(fileEntry.type);
  if (!extension) {
    return NextResponse.json(
      {
        ok: false,
        mode: "supabase",
        message: "รองรับเฉพาะไฟล์ JPG, PNG หรือ WebP เท่านั้น",
      },
      { status: 400 },
    );
  }

  if (fileEntry.size === 0 || fileEntry.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      {
        ok: false,
        mode: "supabase",
        message: "ขนาดไฟล์รูปภาพต้องไม่เกิน 5 MB ต่อรูป",
      },
      { status: 400 },
    );
  }

  const slot = normalizeSlotName(formData.get("slot"));
  const arrayBuffer = await fileEntry.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const randomSuffix = Math.random().toString(36).slice(2, 8);
  const filePath = `partners/${Date.now()}-${randomSuffix}-${slot}.${extension}`;

  const uploadResult = await supabase.storage
    .from("klaibaan-media")
    .upload(filePath, buffer, {
      contentType: fileEntry.type,
      upsert: false,
    });

  if (uploadResult.error) {
    return NextResponse.json(
      {
        ok: false,
        mode: "supabase",
        message: "อัปโหลดรูปภาพขึ้นระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
      },
      { status: 500 },
    );
  }

  const publicUrlResult = supabase.storage
    .from("klaibaan-media")
    .getPublicUrl(filePath);

  if (!publicUrlResult.data.publicUrl) {
    return NextResponse.json(
      {
        ok: false,
        mode: "supabase",
        message: "ไม่สามารถสร้างลิงก์รูปภาพได้ กรุณาลองใหม่อีกครั้ง",
      },
      { status: 500 },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      mode: "supabase",
      url: publicUrlResult.data.publicUrl,
      message: "อัปโหลดรูปภาพเรียบร้อยแล้ว",
    },
    { status: 200 },
  );
}

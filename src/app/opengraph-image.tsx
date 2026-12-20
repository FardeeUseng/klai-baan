import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";

export const alt = "ใกล้บ้าน (KlaiBaan) | รวมช่างชุมชนและตลาดของกินใกล้คุณ";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

interface LoadedFont {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 700;
  style: "normal";
}

async function fetchPromptFont(weight: 400 | 700): Promise<LoadedFont | null> {
  try {
    const cssUrl = `https://fonts.googleapis.com/css2?family=Prompt:wght@${weight}&display=swap`;
    const cssRes = await fetch(cssUrl, {
      headers: {
        "User-Agent": "curl/8.0",
      },
      cache: "force-cache",
    });
    if (!cssRes.ok) {
      return null;
    }
    const cssText = await cssRes.text();
    const match = cssText.match(/url\((https:\/\/[^)]+\.ttf)\)/);
    if (!match || !match[1]) {
      return null;
    }
    const fontRes = await fetch(match[1], {
      cache: "force-cache",
    });
    if (!fontRes.ok) {
      return null;
    }
    const data = await fontRes.arrayBuffer();
    return {
      name: "Prompt",
      data,
      weight,
      style: "normal",
    };
  } catch {
    return null;
  }
}

async function loadBrandLogoDataUrl(): Promise<string | null> {
  try {
    const logoPath = path.join(process.cwd(), "public/images/klaibaan-logo.png");
    const buffer = await readFile(logoPath);
    return `data:image/png;base64,${buffer.toString("base64")}`;
  } catch {
    return null;
  }
}

export default async function OpenGraphImage() {
  const regularFont = await fetchPromptFont(400);
  const boldFont = await fetchPromptFont(700);
  const logoDataUrl = await loadBrandLogoDataUrl();
  const fonts: LoadedFont[] = [];
  if (regularFont) {
    fonts.push(regularFont);
  }
  if (boldFont) {
    fonts.push(boldFont);
  }

  let fontFamily = "sans-serif";
  if (fonts.length > 0) {
    fontFamily = "Prompt";
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background:
            "linear-gradient(135deg, #ecfdf5 0%, #faf9f6 52%, #fff7ed 100%)",
          padding: "54px",
          fontFamily,
          position: "relative",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            background: "#ffffff",
            borderRadius: "36px",
            border: "2px solid #d1fae5",
            boxShadow: "0 24px 60px rgba(15, 118, 110, 0.12)",
            padding: "56px 64px",
          }}
        >
          {/* Top Brand Row */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "18px",
              }}
            >
              {logoDataUrl && (
                <img
                  src={logoDataUrl}
                  alt="โลโก้ใกล้บ้าน อ.แว้ง"
                  width={84}
                  height={84}
                  style={{
                    width: "84px",
                    height: "84px",
                    borderRadius: "20px",
                    objectFit: "contain",
                  }}
                />
              )}
              {!logoDataUrl && (
                <div
                  style={{
                    width: "68px",
                    height: "68px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "20px",
                    background: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
                  }}
                >
                  <svg
                    width="38"
                    height="38"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M3 10.5L12 3L21 10.5V20C21 20.55 20.55 21 20 21H15V14.5H9V21H4C3.45 21 3 20.55 3 20V10.5Z"
                      fill="#ffffff"
                    />
                  </svg>
                </div>
              )}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <span
                  style={{
                    fontSize: "26px",
                    fontWeight: 700,
                    color: "#0f766e",
                  }}
                >
                  KlaiBaan
                </span>
                <span
                  style={{
                    fontSize: "18px",
                    fontWeight: 400,
                    color: "#64748b",
                  }}
                >
                  แพลตฟอร์มชุมชนท้องถิ่น
                </span>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                background: "#ecfdf5",
                border: "1px solid #99f6e4",
                borderRadius: "999px",
                padding: "10px 22px",
                fontSize: "20px",
                fontWeight: 700,
                color: "#0f766e",
              }}
            >
              อ.แว้ง จ.นราธิวาส
            </div>
          </div>

          {/* Main Headline */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "14px",
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: "64px",
                fontWeight: 700,
                color: "#0f172a",
                lineHeight: 1.15,
              }}
            >
              ใกล้บ้าน (KlaiBaan)
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "34px",
                fontWeight: 700,
                color: "#0d9488",
                lineHeight: 1.3,
              }}
            >
              รวมช่างชุมชนและตลาดของกินใกล้คุณ
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "22px",
                fontWeight: 400,
                color: "#475569",
                lineHeight: 1.5,
              }}
            >
              สั่งง่าย รวมรอบส่ง ตรวจสอบสถานะว่างและติดต่อผู้ให้บริการได้โดยตรง
            </div>
          </div>

          {/* Bottom Pills */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "18px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                background: "#0d9488",
                color: "#ffffff",
                borderRadius: "999px",
                padding: "14px 28px",
                fontSize: "22px",
                fontWeight: 700,
              }}
            >
              หาช่าง &amp; แรงงาน
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                background: "#f97316",
                color: "#ffffff",
                borderRadius: "999px",
                padding: "14px 28px",
                fontSize: "22px",
                fontWeight: 700,
              }}
            >
              ตลาดชุมชน • รอบส่งเย็น 16:30 น.
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: size.width,
      height: size.height,
      fonts,
    }
  );
}

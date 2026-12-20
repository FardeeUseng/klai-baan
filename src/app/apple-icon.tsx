import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #0d9488 0%, #0f766e 100%)",
          borderRadius: "40px",
        }}
      >
        <div
          style={{
            width: "136px",
            height: "136px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "30px",
            background: "rgba(255, 255, 255, 0.14)",
          }}
        >
          <svg
            width="92"
            height="92"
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
      </div>
    ),
    {
      width: size.width,
      height: size.height,
    }
  );
}

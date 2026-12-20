import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ใกล้บ้าน (KlaiBaan)",
    short_name: "ใกล้บ้าน",
    description:
      "แพลตฟอร์มรวมช่างฝีมือ บริการชุมชน และตลาดอาหารพื้นบ้าน อ.แว้ง จ.นราธิวาส",
    start_url: "/",
    display: "standalone",
    background_color: "#faf9f6",
    theme_color: "#0d9488",
    lang: "th",
    icons: [
      {
        src: "/icon",
        sizes: "32x32",
        type: "image/png",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}

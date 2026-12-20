import type { Metadata } from "next";
import { PartnerDetailScreen } from "@/components/detail/PartnerDetailScreen";
import { INITIAL_LISTINGS } from "@/data/mockData";
import { getAreaById, getCategoryById } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/supabase/types";

interface PartnerMetadataInfo {
  name: string;
  category: string;
  subDistrictName: string;
  description: string;
}

const SLUG_NAME_HINTS: Record<string, string> = {
  "abdul-electrician": "ช่างอับดุล",
  "decha-electrician": "ช่างอับดุล",
  decha: "ช่างอับดุล",
  "kasah-food": "กะซะห์",
  "pa-somanuk": "กะซะห์",
};

function findFallbackPartner(rawId: string): PartnerMetadataInfo | null {
  const exact = INITIAL_LISTINGS.find((item) => {
    return item.id === rawId;
  });
  if (exact) {
    return {
      name: exact.name,
      category: getCategoryById(exact.categoryId).label,
      subDistrictName: getAreaById(exact.areaId).shortName,
      description: exact.description,
    };
  }

  const hint = SLUG_NAME_HINTS[rawId];
  if (hint) {
    const matched = INITIAL_LISTINGS.find((item) => {
      return item.name.includes(hint);
    });
    if (matched) {
      return {
        name: matched.name,
        category: getCategoryById(matched.categoryId).label,
        subDistrictName: getAreaById(matched.areaId).shortName,
        description: matched.description,
      };
    }
  }

  return null;
}

async function fetchPartnerMetadata(
  rawId: string
): Promise<PartnerMetadataInfo | null> {
  const supabase = await createClient();
  if (supabase) {
    try {
      if (isUuid(rawId)) {
        const { data, error } = await supabase
          .from("ranked_listings")
          .select("name, category, sub_district_name, description")
          .eq("id", rawId)
          .maybeSingle();

        if (!error && data) {
          let subDistrictName = "อ.แว้ง";
          if (
            typeof data.sub_district_name === "string" &&
            data.sub_district_name.trim().length > 0
          ) {
            subDistrictName = data.sub_district_name.trim();
          }
          let description = data.name;
          if (
            typeof data.description === "string" &&
            data.description.trim().length > 0
          ) {
            description = data.description.trim();
          }
          return {
            name: String(data.name),
            category: String(data.category),
            subDistrictName,
            description,
          };
        }
      }

      const hint = SLUG_NAME_HINTS[rawId];
      if (hint) {
        const { data, error } = await supabase
          .from("ranked_listings")
          .select("name, category, sub_district_name, description")
          .ilike("name", `%${hint}%`)
          .limit(1)
          .maybeSingle();

        if (!error && data) {
          let subDistrictName = "อ.แว้ง";
          if (
            typeof data.sub_district_name === "string" &&
            data.sub_district_name.trim().length > 0
          ) {
            subDistrictName = data.sub_district_name.trim();
          }
          let description = data.name;
          if (
            typeof data.description === "string" &&
            data.description.trim().length > 0
          ) {
            description = data.description.trim();
          }
          return {
            name: String(data.name),
            category: String(data.category),
            subDistrictName,
            description,
          };
        }
      }
    } catch {
      return findFallbackPartner(rawId);
    }
  }

  return findFallbackPartner(rawId);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const partner = await fetchPartnerMetadata(id);

  const ogImages = [
    {
      url: "/opengraph-image",
      width: 1200,
      height: 630,
      alt: "ใกล้บ้าน (KlaiBaan) | รวมช่างชุมชนและตลาดของกินใกล้คุณ",
    },
  ];

  if (!partner) {
    const fallbackTitle = "บริการช่างและแรงงานชุมชน";
    const fallbackDescription =
      "ค้นหาช่างฝีมือและบริการชุมชนใกล้บ้านใน อ.แว้ง จ.นราธิวาส พร้อมสถานะว่างและเบอร์โทรติดต่อโดยตรง";
    return {
      title: fallbackTitle,
      description: fallbackDescription,
      openGraph: {
        type: "website",
        locale: "th_TH",
        siteName: "ใกล้บ้าน (KlaiBaan)",
        title: `${fallbackTitle} | ใกล้บ้าน`,
        description: fallbackDescription,
        images: ogImages,
      },
      twitter: {
        card: "summary_large_image",
        title: `${fallbackTitle} | ใกล้บ้าน`,
        description: fallbackDescription,
        images: ["/opengraph-image"],
      },
    };
  }

  const title = `${partner.name} (${partner.category} • ${partner.subDistrictName})`;
  const description = `${partner.description} — บริการ${partner.category} พื้นที่${partner.subDistrictName} อ.แว้ง จ.นราธิวาส`;

  return {
    title,
    description,
    openGraph: {
      type: "article",
      locale: "th_TH",
      siteName: "ใกล้บ้าน (KlaiBaan)",
      title: `${title} | ใกล้บ้าน`,
      description,
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ใกล้บ้าน`,
      description,
      images: ["/opengraph-image"],
    },
  };
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PartnerDetailScreen listingId={id} expectedMode="service" />;
}

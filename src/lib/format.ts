import type {
  AreaOption,
  CategoryId,
  QuickTagId,
  CategoryItem,
  SubDistrictId,
  BatchDeliveryGroup,
} from "@/types/klaibaan";

import { AREAS, CATEGORIES, QUICK_TAGS } from "@/data/mockData";

export function getAreaById(areaId: SubDistrictId): AreaOption {
  const found = AREAS.find((area) => {
    return area.id === areaId;
  });
  if (found) {
    return found;
  }
  return AREAS[0];
}

export function getCategoryById(categoryId: CategoryId): CategoryItem {
  const found = CATEGORIES.find((category) => {
    return category.id === categoryId;
  });
  if (found) {
    return found;
  }
  return CATEGORIES[0];
}

export function getQuickTagLabel(tagId: QuickTagId): string {
  const found = QUICK_TAGS.find((tag) => {
    return tag.id === tagId;
  });
  if (found) {
    return found.label;
  }
  return tagId;
}

export function formatThaiTimeLabel(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return "เมื่อสักครู่";
  }

  const day = parsed.getDate();
  const monthNames = [
    "ม.ค.",
    "ก.พ.",
    "มี.ค.",
    "เม.ย.",
    "พ.ค.",
    "มิ.ย.",
    "ก.ค.",
    "ส.ค.",
    "ก.ย.",
    "ต.ค.",
    "พ.ย.",
    "ธ.ค.",
  ];
  const month = monthNames[parsed.getMonth()];
  const hours = String(parsed.getHours()).padStart(2, "0");
  const minutes = String(parsed.getMinutes()).padStart(2, "0");

  return `${day} ${month} • ${hours}:${minutes} น.`;
}

export function formatCurrentClockLabel(): string {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes} น.`;
}

export interface PhoneValidationResult {
  isValid: boolean;
  digits: string;
  errorMessage: string;
}

export function validateThaiPhone(rawPhone: string): PhoneValidationResult {
  const trimmed = rawPhone.trim();
  if (trimmed.length === 0) {
    return {
      isValid: false,
      digits: "",
      errorMessage: "กรุณากรอกเบอร์โทรศัพท์ที่ติดต่อได้",
    };
  }

  const allowedPattern = /^[0-9\s\-()]+$/;
  if (!allowedPattern.test(trimmed)) {
    return {
      isValid: false,
      digits: trimmed.replace(/\D/g, ""),
      errorMessage: "เบอร์โทรศัพท์ควรมีเฉพาะตัวเลขและเครื่องหมายขีด (-)",
    };
  }

  const digits = trimmed.replace(/\D/g, "");
  const isMobile = /^0[689]\d{8}$/.test(digits);
  const isLandline = /^0[23457]\d{7}$/.test(digits);

  if (isMobile || isLandline) {
    return {
      isValid: true,
      digits,
      errorMessage: "",
    };
  }

  if (digits.length < 9 || digits.length > 10) {
    return {
      isValid: false,
      digits,
      errorMessage:
        "กรุณากรอกมือถือ 10 หลัก (เช่น 081-234-5678) หรือเบอร์บ้าน 9 หลัก",
    };
  }

  return {
    isValid: false,
    digits,
    errorMessage:
      "กรุณากรอกเบอร์ไทยที่ขึ้นต้นด้วย 06, 08, 09 หรือเบอร์บ้าน 02–07",
  };
}

export function maskPhoneNumber(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length < 10) {
    return rawPhone;
  }
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-XXXX`;
}

export function buildBatchDeliveryCopyText(group: BatchDeliveryGroup): string {
  const area = getAreaById(group.areaId);
  let totalAmount = 0;
  let codAmount = 0;

  const lines: string[] = [
    `ใบสรุปรอบจัดส่งตลาดชุมชน — ใกล้บ้าน (KlaiBaan)`,
    `${group.slotLabel} • ${area.shortName} (${group.orders.length} ออเดอร์)`,
    `ผู้จัดส่ง: ${group.riderName}`,
    `--------------------------------`,
  ];

  group.orders.forEach((order, index) => {
    totalAmount += order.totalPrice;
    let paymentLabel = "โอนแล้ว";
    if (order.isCod) {
      paymentLabel = `เก็บปลายทาง ${order.totalPrice}.-`;
      codAmount += order.totalPrice;
    }

    let noteLine = "";
    if (order.note.trim().length > 0) {
      noteLine = ` (หมายเหตุ: ${order.note})`;
    }

    lines.push(
      `${index + 1}. [${order.id}] ${order.customerName} (${order.phone})`,
    );
    lines.push(`   ที่อยู่: ${order.houseAddress}`);
    lines.push(
      `   รายการ: ${order.shopName} - ${order.itemsSummary} | ${paymentLabel}${noteLine}`,
    );
  });

  lines.push(`--------------------------------`);
  lines.push(`ยอดรวมทั้งรอบ: ${totalAmount.toLocaleString("th-TH")} บาท`);
  lines.push(
    `ยอดต้องเก็บเงินปลายทาง (COD): ${codAmount.toLocaleString("th-TH")} บาท`,
  );

  return lines.join("\n");
}

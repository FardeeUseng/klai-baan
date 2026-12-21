import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "กรุณากรอกอีเมล")
    .email("รูปแบบอีเมลไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง"),
  password: z
    .string()
    .min(1, "กรุณากรอกรหัสผ่าน")
    .min(6, "รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร"),
});

export const registerSchema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(2, "กรุณากรอกชื่อ-นามสกุลอย่างน้อย 2 ตัวอักษร")
      .max(100, "ชื่อ-นามสกุลต้องไม่เกิน 100 ตัวอักษร"),
    phone: z
      .string()
      .transform((value) => {
        return value.replace(/\D/g, "");
      })
      .refine(
        (digits) => {
          return /^0\d{9}$/.test(digits);
        },
        {
          message: "กรุณากรอกเบอร์โทรศัพท์ 10 หลักที่ขึ้นต้นด้วย 0",
        }
      ),
    email: z
      .string()
      .trim()
      .min(1, "กรุณากรอกอีเมล")
      .email("รูปแบบอีเมลไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง"),
    password: z
      .string()
      .min(6, "รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร")
      .max(128, "รหัสผ่านต้องไม่เกิน 128 ตัวอักษร"),
    confirm_password: z
      .string()
      .min(1, "กรุณากรอกยืนยันรหัสผ่าน"),
  })
  .refine(
    (data) => {
      return data.password === data.confirm_password;
    },
    {
      message: "รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน",
      path: ["confirm_password"],
    }
  );

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;

export function getFirstZodErrorMessage(error: z.ZodError): string {
  const firstIssue = error.issues[0];
  if (firstIssue && firstIssue.message.length > 0) {
    return firstIssue.message;
  }
  return "ข้อมูลไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง";
}

import "server-only";
import { log } from "@/lib/log";

type Mail = { to: string; subject: string; html: string; text: string };

/**
 * Envía correo transaccional con Resend. En desarrollo sin clave, imprime el texto
 * en la consola del servidor (no contiene datos de salud, solo el enlace).
 */
export async function sendMail(mail: Mail): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (process.env.NODE_ENV === "production") {
      log.error("email.missing_provider");
      return false;
    }
    console.info(`\n──── Correo (dev) ────\nAsunto: ${mail.subject}\n${mail.text}\n──────────────────────\n`);
    return true;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "Núcleo <no-reply@example.com>",
      to: [mail.to],
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
    }),
  });
  if (!res.ok) log.error("email.send_failed", undefined, { status: res.status });
  return res.ok;
}

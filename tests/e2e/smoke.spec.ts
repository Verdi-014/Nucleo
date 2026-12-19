import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const PASSWORD = "nucleo1234";

async function login(page: Page, email = "demo@nucleo.test", password = PASSWORD) {
  await page.goto("/entrar");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.waitForURL("**/inicio");
}

function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !/hydrat/i.test(m.text())) errors.push(m.text());
  });
  return errors;
}

test.describe("páginas públicas", () => {
  test("legal, ayuda y cabeceras de seguridad", async ({ page }) => {
    const res = await page.goto("/legal/privacidad");
    const headers = res!.headers();
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/privacidad/i);
    await expect(page.locator("#ia")).toBeVisible();

    await page.goto("/legal/terminos");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/términos/i);

    await page.goto("/ayuda");
    await expect(page.getByText("024").first()).toBeVisible();
    await expect(page.getByText("112").first()).toBeVisible();
  });

  test("sin sesión: la app redirige y la API responde 401", async ({ page, request }) => {
    await page.goto("/inicio");
    await expect(page).toHaveURL(/\/entrar/);
    const r = await request.post("/api/ai/captura", { data: { text: "hola" } });
    expect(r.status()).toBe(401);
  });
});

test.describe("con sesión (demo)", () => {
  test("recorre las cinco áreas sin errores @movil", async ({ page }) => {
    const errors = trackErrors(page);
    await login(page);
    await expect(page.getByRole("heading", { name: "Tu día" })).toBeVisible();
    for (const [name, url, heading] of [
      ["Estudios", "/estudios", /Estudios/],
      ["Organización", "/organizacion", /Organización/],
      ["Bienestar", "/bienestar", /Bienestar/],
      ["Perfil", "/perfil", /Perfil/],
    ] as const) {
      await page.getByRole("navigation", { name: "Navegación principal" }).getByRole("link", { name }).first().click();
      await page.waitForURL(`**${url}`);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(heading);
    }
    await page.goto("/bienestar");
    await expect(page.getByRole("note").first()).toContainText(/terapia/i);
    expect(errors).toEqual([]);
  });

  test("captura rápida crea una tarea", async ({ page }) => {
    await login(page);
    const title = `Smoke ${Date.now()}`;
    await page.getByRole("button", { name: "Captura rápida" }).click();
    const input = page.locator("#qc-text");
    await expect(input).toBeVisible();
    await input.fill(`${title} hoy`);
    await input.press("Enter");
    // Al guardarse, el campo se vacía y se anuncia "Añadida: …"
    await expect(input).toHaveValue("");
    await expect(page.locator("#qc-preview")).toContainText(title);
    await page.goto("/organizacion");
    await expect(page.getByText(title)).toBeVisible();
  });

  test("suscripción y exportación de datos", async ({ page }) => {
    await login(page);
    await page.goto("/perfil/suscripcion");
    await expect(page.getByText("Tu plan")).toBeVisible();
    await expect(page.getByText(/Pro/).first()).toBeVisible();

    const res = await page.request.get("/api/cuenta/exportar");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-disposition"]).toContain("attachment");
    const data = await res.json();
    expect(data.data.profiles).toHaveLength(1);
    expect(data.data).toHaveProperty("checkins");
    expect(JSON.stringify(data)).not.toContain("stripe_customer_id");
  });
});

test.describe("plan Pro (pro@nucleo.test)", () => {
  test("la captura con IA responde (modo simulado o real)", async ({ page }) => {
    await login(page, "pro@nucleo.test");
    const r = await page.request.post("/api/ai/captura", { data: { text: "estudiar física mañana 1h" } });
    // 200 con IA activa; 503 si no hay clave ni AI_MOCK; 429 si se agotó la cuota de hoy.
    expect([200, 429, 503]).toContain(r.status());
  });
});

test.describe("borrado de cuenta", () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const secret = process.env.SUPABASE_SECRET_KEY ?? "";
  test.skip(!url || !secret || !/127\.0\.0\.1|localhost/.test(url), "requiere Supabase local");

  test("borra la cuenta y sus datos", async ({ page }) => {
    const admin = createClient(url, secret, { auth: { persistSession: false } });
    const email = `borrar-${Date.now()}@nucleo.test`;
    const { data } = await admin.auth.admin.createUser({
      email, password: PASSWORD, email_confirm: true,
      user_metadata: { display_name: "Temporal", birthdate: "2000-01-01", terms_version: "2026-12", terms_accepted: true, health_consent: true },
    });
    const uid = data.user!.id;
    await admin.from("tasks").insert({ user_id: uid, title: "se borrará" });

    await login(page, email);
    await page.goto("/perfil/datos");
    await page.getByLabel("Escribe BORRAR para confirmar").fill("BORRAR");
    await page.getByRole("button", { name: "Borrar mi cuenta y mis datos" }).click();
    await page.waitForURL(/\/entrar\?cuenta=borrada/);

    const { data: user } = await admin.auth.admin.getUserById(uid);
    expect(user.user).toBeNull();
    const { data: tasks } = await admin.from("tasks").select("id").eq("user_id", uid);
    expect(tasks).toEqual([]);
  });
});

import Link from "next/link";
import { Prose } from "./prose";

// Borrador. Debe revisarlo un profesional antes de publicar la app.
export default function TerminosEs() {
  return (
    <Prose>
      <h1>Términos de uso</h1>
      <p className="text-sm text-muted">Versión 2026-12</p>
      <h2>Qué es Núcleo</h2>
      <p>
        Una herramienta para que estudiantes organicen su semana, estudien con método y cuiden su energía. Es un servicio
        de organización personal: <strong>no es terapia, ni diagnóstico, ni consejo médico</strong>. Ante una emergencia
        llama al 112 o consulta los <Link href="/ayuda">recursos de ayuda</Link>.
      </p>
      <h2>Tu cuenta</h2>
      <p>
        Eres responsable de mantener segura tu contraseña. Si tienes menos de 14 años, necesitas el consentimiento de tu
        madre, padre o tutor legal para usar la app.
      </p>
      <h2>Planes y pagos</h2>
      <p>
        El plan gratuito incluye organización, hábitos, Pomodoro y check-ins. El plan Pro (suscripción mensual o anual)
        añade funciones de IA, flashcards ilimitadas y estadísticas avanzadas. Puedes cancelar cuando quieras desde
        Perfil; mantendrás el acceso hasta el final del periodo pagado. Se aplica el derecho de desistimiento previsto en la
        normativa de consumidores.
      </p>
      <h2>Uso aceptable</h2>
      <p>No uses Núcleo para actividades ilegales ni intentes acceder a datos de otras personas.</p>
      <h2>IA</h2>
      <p>
        Las funciones de IA requieren tu consentimiento, tienen un límite de usos diario y pueden contener errores:
        revisa sus propuestas antes de guardarlas. No sustituyen a tu profesorado ni a ningún profesional sanitario.
      </p>
      <h2>Baja</h2>
      <p>Puedes exportar tus datos y borrar tu cuenta en cualquier momento desde Perfil → Mis datos.</p>
      <h2>Responsabilidad</h2>
      <p>Prestamos el servicio con diligencia, pero no garantizamos que esté libre de interrupciones.</p>
      <h2>Cambios</h2>
      <p>Si cambiamos estos términos de forma relevante, te avisaremos dentro de la app.</p>
      <h2>Ley aplicable</h2>
      <p>Ley española. Para consumidores, los tribunales de su domicilio.</p>
    </Prose>
  );
}

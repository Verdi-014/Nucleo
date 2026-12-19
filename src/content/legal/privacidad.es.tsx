import Link from "next/link";
import { Prose } from "./prose";

// Borrador. Debe revisarlo un profesional antes de publicar la app.
export default function PrivacidadEs() {
  return (
    <Prose>
      <h1>Política de privacidad</h1>
      <p className="text-sm text-muted">Versión 2026-12 · Última actualización: diciembre de 2026</p>
      <p>
        En Núcleo tratamos tus datos con el mínimo necesario para que la app funcione. No vendemos datos, no mostramos
        publicidad y no hacemos perfiles comerciales.
      </p>

      <h2>Responsable</h2>
      <p>[Nombre o razón social] · [NIF] · [Dirección] · Contacto de privacidad: [correo]. Completa estos datos antes de publicar.</p>

      <h2>Qué datos tratamos y para qué</h2>
      <ul>
        <li><strong>Cuenta</strong>: correo, contraseña cifrada (hash) o identificador de Google, nombre opcional y fecha de nacimiento (solo para comprobar si necesitas el permiso de un tutor). Base: ejecución del contrato.</li>
        <li><strong>Contenido de estudio y organización</strong>: asignaturas, evaluaciones, tareas, notas, flashcards y sesiones Pomodoro. Base: ejecución del contrato.</li>
        <li><strong>Datos de bienestar</strong> (categoría especial, art. 9 RGPD): sueño, agua, comidas, movimiento, hábitos, ánimo, estrés, energía y diario. Solo los que tú decidas registrar. Base: tu <strong>consentimiento explícito</strong>, que das al registrarte y puedes retirar en cualquier momento.</li>
        <li><strong>Pagos</strong> (plan Pro): los gestiona Stripe. Nosotros solo guardamos el estado de la suscripción; nunca vemos los datos de tu tarjeta.</li>
      </ul>

      <h2>Menores de 14 años</h2>
      <p>
        Según el art. 7 de la LOPDGDD, si tienes menos de 14 años necesitamos el consentimiento de tu madre, padre o tutor
        legal. Le enviamos un correo y la cuenta no se activa hasta que lo confirma. Si lo rechaza, borramos la cuenta y
        todos sus datos. El tutor puede retirar el consentimiento escribiéndonos.
      </p>

      <h2>Funciones de inteligencia artificial</h2>
      <p>
        Solo si tienes el plan Pro y usas una función de IA, enviamos el texto necesario para esa petición concreta a
        Anthropic (proveedor del modelo Claude), que actúa como encargado del tratamiento. Para la reflexión sobre tu
        check-in te pedimos un consentimiento aparte, porque implica datos de bienestar. No enviamos datos a terceros en
        ningún otro caso. La IA nunca diagnostica ni da consejo médico.
      </p>

      <h2>Encargados del tratamiento</h2>
      <ul>
        <li>Supabase (base de datos y autenticación).</li>
        <li>Vercel (alojamiento de la web).</li>
        <li>Stripe (pagos, solo plan Pro).</li>
        <li>Anthropic (IA, solo cuando usas esas funciones).</li>
        <li>Proveedor de correo transaccional (solo para el correo al tutor).</li>
      </ul>
      <p>Cuando haya transferencias fuera del EEE, se amparan en cláusulas contractuales tipo u otras garantías adecuadas.</p>

      <h2>Seguridad</h2>
      <p>
        Toda la comunicación va cifrada (HTTPS/TLS) y los datos se cifran en reposo en la infraestructura del proveedor.
        Cada usuario solo puede leer y modificar sus propios datos (Row Level Security). No registramos datos de salud en
        los registros técnicos (logs).
      </p>

      <h2>Conservación</h2>
      <p>Mientras mantengas la cuenta. Al borrarla eliminamos tus datos de forma inmediata, salvo lo que la ley obligue a conservar (por ejemplo, facturas).</p>

      <h2>Tus derechos</h2>
      <p>
        Puedes acceder, rectificar, suprimir, oponerte, limitar el tratamiento y portar tus datos. Desde Perfil puedes
        exportar todos tus datos en JSON y borrar tu cuenta. También puedes reclamar ante la Agencia Española de Protección
        de Datos (aepd.es).
      </p>

      <h2>Importante</h2>
      <p>
        Núcleo no es terapia ni un servicio sanitario. Si lo estás pasando mal, consulta los{" "}
        <Link href="/ayuda">recursos de ayuda</Link>.
      </p>
    </Prose>
  );
}

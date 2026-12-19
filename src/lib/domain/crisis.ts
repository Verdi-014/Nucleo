/**
 * Detección determinista de posibles señales de crisis en texto libre (es/en).
 * No diagnostica nada: si salta, la app muestra los recursos de ayuda y no llama a la IA.
 * Mejor pecar de prudente (falsos positivos) que de lo contrario.
 */
const PATTERNS = [
  /suicid/,
  /quitarme la vida/,
  /matarme/,
  /no quiero (seguir )?viv(ir|iendo)/,
  /no tengo ganas de vivir/,
  /no quiero seguir aqui/,
  /ganas de morir/,
  /quiero morir(me)?/,
  /acabar con todo/,
  /acabar con mi vida/,
  /hacerme dano/,
  /(me )?(quiero|voy a) hacer(me)? dano/,
  /autolesi/,
  /cortarme/,
  /desaparecer para siempre/,
  /mejor (estarian|estaria todo) sin mi/,
  /no vale la pena vivir/,
  /kill myself/,
  /want to die/,
  /self[- ]?harm/,
  /end my life/,
];

export function detectCrisis(text: string | null | undefined): boolean {
  if (!text) return false;
  const norm = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return PATTERNS.some((p) => p.test(norm));
}

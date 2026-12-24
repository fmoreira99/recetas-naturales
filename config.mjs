// Todo lo que cambia entre publicaciones vive aquí.
export const idiomas = ['es', 'en'];
export const idiomaPorDefecto = 'es'; // la gente llega desde Facebook en español (México, Colombia, Argentina, Perú…)

const config = {
  nombre: { en: "Nature's Daily Finds", es: 'Hallazgos Naturales' },
  lema: {
    en: 'Simple natural recipes with what you already have at home',
    es: 'Recetas naturales con lo que ya tienes en casa',
  },
  // Dominio final, sin barra al final. Se usa en los links para Facebook y en las vistas previas.
  url: process.env.SITIO_URL || 'http://127.0.0.1:4321',
  base: (process.env.SITIO_BASE || '').replace(/\/+$/, ''),
  facebook: 'https://www.facebook.com/profile.php?id=61584237454869',

  // Adsterra: solo el banner nativo (24 dic 2026). En los datos propios de 2026 dejó 0,38 de los 0,49 dólares ganados.
  // Apagados a propósito: Popunder y Social Bar (imitan avisos o chats: espantan al público mayor, arriesgan la página de Facebook y Google no los acepta si se pide AdSense)
  // y el 300x250 (paga solo si alguien compra o se registra). Para volver a encenderlos, pasar su código de `apagados` a `adsterra`.
  // Sitio natures-daily-finds.pages.dev (ID 6290233). Unidades: NativeBanner_1 32930352, SocialBar_1 32930353, 300x250_1 32930354, 320x50_1 32930355.
  // Regla: un Native Banner y un banner iframe por página como máximo (comparten variables globales).
  adsterra: {
    nativeBanner: '<script async="async" data-cfasync="false" src="https://bauval.org/21/aa4db849442510bc4c0aa6615ad24000"></script>\n<div id="container-aa4db849442510bc4c0aa6615ad24000"></div>',
    socialBar: '',
    banner300: '',
  },
  apagados: {
    socialBar: '<script data-cfasync="false" src="https://bauval.org/14/b1619195c47467a411e7af679c32b336"></script>',
    banner300: '<script>atOptions = { \'key\': \'b32e25c6d2599aef102b2e34ee01035d\', \'format\': \'iframe\', \'height\': 250, \'width\': 300, \'params\': {} };</script>\n<script data-cfasync="false" src="https://bauval.org/22/b32e25c6d2599aef102b2e34ee01035d"></script>',
  },

  categorias: {
    remedios: { en: 'Home remedies', es: 'Remedios caseros' },
    bebidas: { en: 'Natural drinks', es: 'Bebidas naturales' },
    recetas: { en: 'Easy recipes', es: 'Recetas fáciles' },
    belleza: { en: 'Natural beauty', es: 'Belleza natural' },
    hogar: { en: 'Home tips', es: 'Trucos del hogar' },
  },
  // Categorías que llevan el aviso de salud al pie de la receta.
  conAvisoSalud: ['remedios', 'bebidas', 'belleza'],

  // Guías (guias/<id>.<idioma>.json) en el orden de la portada: primero lo que más gente trae desde Facebook.
  grupos: {
    cocina: ['curcuma', 'remolacha', 'ajo', 'jengibre', 'chia', 'aguacate', 'limon', 'avena', 'cebolla', 'te-verde', 'canela', 'papaya', 'zanahoria', 'linaza', 'tomate', 'legumbres', 'jamaica', 'manzanilla'],
    cuidar: ['digestion', 'corazon', 'energia', 'agua', 'higado', 'rinones', 'sin-azucar', 'dormir', 'huesos', 'caldos'],
  },
  // Guías escritas que aún no pasan la revisión de salud: no se publican. Al aprobarlas, se sacan de aquí.
  enRevision: [],
  // Vistas reales del video de Facebook de donde sale cada guía (medidas el 24 dic 2026).
  vistas: {
    curcuma: { es: '2,4 millones', en: '2.4 million' },
    remolacha: { es: '950 mil', en: '950,000' },
    digestion: { es: '107 mil', en: '107,000' },
    ajo: { es: '91 mil', en: '91,000' },
    jengibre: { es: '90 mil', en: '90,000' },
    corazon: { es: '90 mil', en: '90,000' },
    energia: { es: '85 mil', en: '85,000' },
    agua: { es: '80 mil', en: '80,000' },
    chia: { es: '76 mil', en: '76,000' },
    aguacate: { es: '74 mil', en: '74,000' },
    higado: { es: '57 mil', en: '57,000' },
    rinones: { es: '50 mil', en: '50,000' },
  },
  // Recetas retiradas: su link manda a la guía que las reemplaza. (El ajo crudo en miel por semanas es riesgo de botulismo; la guía trae la versión segura.)
  // El agua de canela hervida con 2 ramas pasaba la cantidad prudente de cassia que explica la guía de canela.
  retiradas: { 'honey-garlic-jar': 'ajo', 'cinnamon-water-morning': 'canela' },
  // Receta suelta → guía con más recetas del mismo ingrediente.
  guiaDeReceta: {
    'golden-milk-turmeric': 'curcuma',
    'ginger-lemon-honey-tea': 'jengibre',
    'oatmeal-every-day': 'avena',
    'three-ingredient-banana-cookies': 'sin-azucar',
  },
};
// Para revisar el diseño sin sumar impresiones propias: SIN_ANUNCIOS=1 node build.mjs
if (process.env.SIN_ANUNCIOS) for (const k of Object.keys(config.adsterra)) config.adsterra[k] = '';
export default config;

export const textos = {
  en: {
    necesitas: 'What you need',
    pasos: 'How to make it',
    consejo: 'Good to know',
    masRecetas: 'Keep reading',
    ultimas: 'Quick recipes',
    todas: 'All',
    min: 'min',
    rinde: (n) => `Serves ${n}`,
    verReceta: 'See the recipe',
    verTodas: 'See everything',
    compartir: 'Share on Facebook',
    aviso: 'This is home cooking and general information, not medical advice. It does not replace your doctor. If you take medicine, are pregnant or have a health condition, ask first.',
    inicio: 'Home',
    noEncontrada: 'We could not find that page, but here are all our recipes.',
    publicidad: 'Advertisement',
    saltar: 'Skip to content',
    // Portada
    cocina: 'What do you have in your kitchen?',
    cocinaTexto: 'Pick an ingredient and cook with it today.',
    cuidar: 'What do you want to take care of?',
    recetasN: (n) => `${n} recipes`,
    // Guías
    verLasRecetas: (n) => `See the ${n} recipes`,
    delVideo: (v) => `Video with ${v} views`,
    carta: 'Pick your recipe',
    preguntas: 'What people ask us most',
    recetaDe: (i, n) => `Recipe ${i} of ${n}`,
    volver: 'Back to the list',
    truco: 'The trick',
    cuidado: 'Careful',
    evita: 'Check with your doctor first if…',
    errores: 'Mistakes that ruin it',
    mito: 'Myth',
    verdad: 'Truth',
    fuentes: 'Where this information comes from',
    whatsapp: 'Send on WhatsApp',
    guardar: 'Do you want to keep these recipes?',
    guardarTexto: 'Send them to yourself or to someone who loves to cook.',
    tambien: 'You might also like',
    masCon: (n, chip) => `${n} recipes with this ingredient: ${chip}`,
    sigue: 'Now try one of these',
    legal: { acerca: 'About us', privacidad: 'Privacy' },
    seguir: 'Our Facebook page',
  },
  es: {
    necesitas: 'Lo que necesitas',
    pasos: 'Cómo se prepara',
    consejo: 'Para tener en cuenta',
    masRecetas: 'Sigue leyendo',
    ultimas: 'Recetas rápidas',
    todas: 'Todas',
    min: 'min',
    rinde: (n) => `Rinde ${n}`,
    verReceta: 'Ver la receta',
    verTodas: 'Ver todo',
    compartir: 'Compartir en Facebook',
    aviso: 'Es cocina de casa e información general, no un consejo médico, y no reemplaza a tu doctor. Si tomas medicinas, estás embarazada o tienes una enfermedad, consulta antes.',
    inicio: 'Inicio',
    noEncontrada: 'No encontramos esa página, pero aquí están todas las recetas.',
    publicidad: 'Publicidad',
    saltar: 'Saltar al contenido',
    // Portada
    cocina: '¿Qué tienes en tu cocina?',
    cocinaTexto: 'Elige un ingrediente y cocínalo hoy.',
    cuidar: '¿Qué quieres cuidar?',
    recetasN: (n) => `${n} recetas`,
    // Guías
    verLasRecetas: (n) => `Ver las ${n} recetas`,
    delVideo: (v) => `Video con ${v} de vistas`,
    carta: 'Elige tu receta',
    preguntas: 'Lo que más nos preguntan',
    recetaDe: (i, n) => `Receta ${i} de ${n}`,
    volver: 'Volver a la lista',
    truco: 'El truco',
    cuidado: 'Cuidado',
    evita: 'Consulta antes con tu médico si…',
    errores: 'Errores que lo arruinan',
    mito: 'Mito',
    verdad: 'Verdad',
    fuentes: 'De dónde sale esta información',
    whatsapp: 'Enviar por WhatsApp',
    guardar: '¿Quieres guardar estas recetas?',
    guardarTexto: 'Envíatelas a ti o a alguien que le guste cocinar.',
    tambien: 'También te puede gustar',
    masCon: (n, chip) => `${n} recetas más de este tema: ${chip}`,
    sigue: 'Ahora prueba con esto',
    legal: { acerca: 'Quiénes somos', privacidad: 'Privacidad' },
    seguir: 'Nuestra página de Facebook',
  },
};

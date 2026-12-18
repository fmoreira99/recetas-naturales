// Todo lo que cambia entre publicaciones vive aquí.
export const idiomas = ['en', 'es'];
export const idiomaPorDefecto = 'en';

export default {
  nombre: { en: "Nature's Daily Finds", es: 'Hallazgos Naturales' },
  lema: {
    en: 'Simple natural recipes and home tips',
    es: 'Recetas naturales y trucos caseros, fáciles',
  },
  // Dominio final, sin barra al final. Se usa en los links para Facebook y en las vistas previas.
  url: process.env.SITIO_URL || 'http://127.0.0.1:4321',
  base: (process.env.SITIO_BASE || '').replace(/\/+$/, ''),

  // Adsterra: pegar aquí el código que da el panel (vacío = no se muestra nada).
  // Popunder a propósito NO: asusta al público mayor y Facebook bloquea el dominio.
  adsterra: {
    nativeBanner: '', // HTML del "Native Banner" (va entre ingredientes y pasos, y antes de "más recetas")
    socialBar: '',    // <script> del "Social Bar" (una vez por página)
    banner300: '',    // HTML de un banner 300x250 (opcional, en la lista de la portada)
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
};

export const textos = {
  en: {
    necesitas: 'What you need',
    pasos: 'How to make it',
    consejo: 'Good to know',
    masRecetas: 'Keep reading',
    ultimas: 'Latest recipes',
    todas: 'All',
    min: 'min',
    rinde: (n) => `Serves ${n}`,
    verReceta: 'See the recipe',
    verTodas: 'See all recipes',
    compartir: 'Share with a friend',
    aviso: 'This is traditional home knowledge, not medical advice. If you take medicine, are pregnant or have a health condition, ask your doctor first.',
    inicio: 'Home',
    noEncontrada: 'We could not find that page, but here are all our recipes.',
    publicidad: 'Advertisement',
    destacada: 'New this week',
    saltar: 'Skip to content',
    idiomaNombre: 'English',
  },
  es: {
    necesitas: 'Lo que necesitas',
    pasos: 'Cómo se prepara',
    consejo: 'Para tener en cuenta',
    masRecetas: 'Sigue leyendo',
    ultimas: 'Últimas recetas',
    todas: 'Todas',
    min: 'min',
    rinde: (n) => `Rinde ${n}`,
    verReceta: 'Ver la receta',
    verTodas: 'Ver todas las recetas',
    compartir: 'Compartir con una amiga',
    aviso: 'Es conocimiento casero tradicional, no un consejo médico. Si tomas medicinas, estás embarazada o tienes una enfermedad, consulta antes a tu médico.',
    inicio: 'Inicio',
    noEncontrada: 'No encontramos esa página, pero aquí están todas las recetas.',
    publicidad: 'Publicidad',
    destacada: 'Nueva esta semana',
    saltar: 'Saltar al contenido',
    idiomaNombre: 'Español',
  },
};

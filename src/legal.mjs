// Páginas «Quiénes somos» y «Privacidad» en los dos idiomas (HTML simple).
import config from '../config.mjs';
export const legal = {
  acerca: {
    es: {
      titulo: 'Quiénes somos',
      descripcion: 'Quién escribe Hallazgos Naturales, de dónde salen los datos y cómo escribirnos.',
      html: (c) => `<p>Hallazgos Naturales es un sitio de recetas sencillas con ingredientes de mercado. Nació de los videos cortos de nuestra página de Facebook: la gente nos pedía «la receta, con las cantidades», y aquí está.</p>
<h2>Cómo escribimos</h2>
<ul>
<li>Cada artículo responde primero lo que más nos preguntan en los comentarios.</li>
<li>Los datos de salud salen de instituciones y estudios publicados. Al final de cada artículo están los enlaces para que los revises.</li>
<li>Usamos herramientas de inteligencia artificial para redactar, revisar e ilustrar. Las fotos son ilustrativas: tu plato puede verse distinto.</li>
<li>No vendemos suplementos ni prometemos curas.</li>
</ul>
<h2>Lo que no somos</h2>
<p>No somos médicos ni damos consulta. Una receta de cocina no reemplaza un tratamiento. Si tomas medicinas, estás embarazada o tienes una enfermedad, pregunta antes a tu médico. Con dolor en el pecho, falta de aire o un brazo dormido, llama a emergencias.</p>
<h2>¿Viste un error?</h2>
<p>Escríbenos por mensaje en <a href="${c.facebook}" rel="noopener" target="_blank">nuestra página de Facebook</a> y lo corregimos.</p>
<h2>Publicidad</h2>
<p>El sitio es gratis porque muestra anuncios de terceros, siempre marcados como «Publicidad». No elegimos cada anuncio ni recomendamos lo que venden.</p>`,
    },
    en: {
      titulo: 'About us',
      descripcion: "Who writes Nature's Daily Finds, where the facts come from and how to reach us.",
      html: (c) => `<p>Nature's Daily Finds is a site of simple recipes made with everyday ingredients. It grew out of the short videos on our Facebook page: people kept asking for "the recipe, with the amounts", so here it is.</p>
<h2>How we write</h2>
<ul>
<li>Every article starts with the questions people ask most in the comments.</li>
<li>Health facts come from institutions and published studies. You will find the links at the end of each article.</li>
<li>We use artificial intelligence tools to write, review and illustrate. Photos are illustrative: your dish may look different.</li>
<li>We do not sell supplements or promise cures.</li>
</ul>
<h2>What we are not</h2>
<p>We are not doctors and we do not give medical advice. A recipe does not replace treatment. If you take medicine, are pregnant or have a health condition, ask your doctor first. With chest pain, trouble breathing or a numb arm, call emergency services.</p>
<h2>Did you spot a mistake?</h2>
<p>Send us a message on <a href="${c.facebook}" rel="noopener" target="_blank">our Facebook page</a> and we will fix it.</p>
<h2>Advertising</h2>
<p>The site is free because it shows third-party ads, always labeled "Advertisement". We do not choose each ad or endorse what they sell.</p>`,
    },
  },
  privacidad: {
    es: {
      titulo: 'Privacidad',
      descripcion: 'Qué datos se guardan al visitar Hallazgos Naturales y qué hacen los anuncios.',
      html: () => `<p>No pedimos tu nombre, tu correo ni ningún registro.</p>
<h2>Lo que contamos</h2>
<p>Contamos cuántas veces se abre cada página, desde qué país y si fue en celular o computadora. No guardamos tu dirección IP ni usamos cookies propias, así que no podemos saber quién eres.</p>
<h2>Anuncios</h2>
<p>Los anuncios son de Adsterra y sus anunciantes. Ellos pueden usar cookies o tecnologías parecidas para mostrar publicidad y medirla, según sus propias políticas. Puedes bloquear o borrar las cookies en los ajustes de tu navegador; las recetas se ven igual.</p>
<h2>Enlaces a otros sitios</h2>
<p>Al tocar «Enviar por WhatsApp», «Compartir en Facebook» o una fuente, sales de este sitio y valen las reglas del otro.</p>
${config.recetario?.es?.url ? '<p>El recetario en PDF se vende en Hotmart. Ahí dejas tu correo y pagas; nosotros nunca vemos los datos de tu tarjeta.</p>\n' : ''}<h2>Menores</h2>
<p>El sitio está pensado para adultos.</p>
<p>Última actualización: 24 de diciembre de 2026.</p>`,
    },
    en: {
      titulo: 'Privacy',
      descripcion: "What is stored when you visit Nature's Daily Finds and what the ads do.",
      html: () => `<p>We never ask for your name, your email or any sign-up.</p>
<h2>What we count</h2>
<p>We count how many times each page is opened, from which country, and whether it was a phone or a computer. We do not store your IP address or set our own cookies, so we cannot tell who you are.</p>
<h2>Ads</h2>
<p>Ads come from Adsterra and its advertisers. They may use cookies or similar technologies to show and measure advertising, under their own policies. You can block or delete cookies in your browser settings; the recipes will still work.</p>
<h2>Links to other sites</h2>
<p>When you tap "Send on WhatsApp", "Share on Facebook" or a source, you leave this site and the other site's rules apply.</p>
<h2>Children</h2>
<p>This site is meant for adults.</p>
<p>Last updated: December 24, 2026.</p>`,
    },
  },
};

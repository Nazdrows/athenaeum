# Publicación de Athenaeum

Cada tarea escribe un archivo JSON independiente por fecha. No debe escribir un
índice compartido, actualizar los archivos de otras series ni alterar los
archivos de diseño:

    articles/AAAA-MM-DD/historia-mexico.json
    articles/AAAA-MM-DD/cultura-universal.json
    articles/AAAA-MM-DD/actualidad-mundial.json

El sistema publica una fecha solo cuando están las tres series y sus datos son
válidos. La hemeroteca conserva todas las fechas completas. Si una serie llega
tarde, la edición anterior permanece visible. GitHub Pages se actualiza tras cada
cambio en la rama principal; puede tardar unos minutos.

Cada archivo contiene un objeto JSON UTF-8 con:

- id: identificador estable, por ejemplo "2026-12-01-historia-mexico".
- series: uno de los tres identificadores del nombre de archivo.
- section: "Historia de México", "Cultura universal" o "Actualidad mundial".
- published: fecha AAAA-MM-DD coincidente con la carpeta.
- title, subtitle, excerpt y readTime: textos.
- tags: arreglo de etiquetas.
- body: arreglo de párrafos de texto, con citas identificadas como [1], [2], etc.
  El cuerpo debe tener al menos 1,600 palabras; el objetivo editorial es de
  1,800 a 2,200 palabras por artículo, sin contar bibliografía ni preguntas.
- citations: arreglo de objetos con text y url HTTPS. Los números de las citas
  corresponden al orden en esta lista.
- images: al menos tres objetos con url, source (enlaces HTTPS), alt y credit
  (autor, título, licencia y atribución). Solo publicar imágenes cuyo permiso de
  publicación pública se haya verificado en la fuente.
- questions: exactamente tres objetos con question y answer.

La validación comprueba estructura, no verifica hechos ni licencias. Cada tarea
debe verificar ambas cosas antes de escribir. Si no encuentra suficiente
evidencia o las tres imágenes, no debe publicar contenido incompleto.
Reintentar solo después de comprobar si su archivo ya existe; ante conflicto de
versiones, releer y reintentar sin sobrescribir artículos ajenos.

Las tareas diarias están conectadas. Una prueba de escritura programada tuvo éxito;
la publicación diaria completa requiere verificar cada ejecución.

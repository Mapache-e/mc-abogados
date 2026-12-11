# M&C Abogados — actualización de clientes, practicantes y perfil

Proyecto completo consolidado a partir de `M&C Abogados(1).zip` y la actualización final 01. Incluye todos los archivos fuente de ambas entregas. Conserva tu copia anterior y tu archivo local `backend/.env`.

## Instalación en Windows

1. Detén Node.js con Ctrl+C. Haz una copia de tu proyecto y un respaldo de PostgreSQL.
2. En pgAdmin 4, abre Query Tool dentro de la base existente `mc_abogados`. Ejecuta únicamente `database/actualizacion_final_01.sql` (F5). Añade las columnas `genero` y `tratamiento` a la tabla `personas` sin borrar filas. Puede repetirse.
3. Renombra la carpeta anterior (por ejemplo, `M&C Abogados_respaldo`) y extrae el ZIP en la misma ubicación. Se creará la carpeta completa `M&C Abogados`. Copia desde el respaldo `backend/.env` y, si deseas conservar el vínculo y el historial del repositorio GitHub, la carpeta oculta `.git` a la raíz del nuevo proyecto. No copies `node_modules`. Si tienes cambios posteriores al ZIP de origen o dashboards de otros roles ya implementados, recupéralos del respaldo antes de descartar la carpeta antigua.
4. Conserva las credenciales de `backend/.env`. Si no tienes ese archivo, usa `.env.example` como plantilla y establece tus propios valores. Nunca publiques las credenciales en GitHub.
5. Desde la terminal de VS Code, en la raíz del proyecto:

   ```powershell
   cd backend
   npm install
   node server.js
   ```

6. Abre http://localhost:3000. Cierra sesión y vuelve a entrar para cargar los campos nuevos. Actualiza el navegador con Ctrl+F5.

## Pruebas funcionales en tu instalación

- Crear cliente con DNI/RUC válido, con y sin consentimiento; editarlo; comprobar mensaje para un documento duplicado.
- Crear practicante, con materia opcional, editarlo y abrir su detalle.
- Subir JPG, PNG o WebP desde la PC en Clientes, Abogados, Practicantes y Mi perfil; previsualizar; guardar y recargar; quitar la foto y guardar. Las imágenes se redimensionan a un máximo de 768 px y se guardan como JPEG en la columna `foto_url` existente; no se necesita una carpeta de archivos separada. Se admite un original de hasta 10 MB y un resultado de hasta 512 KiB. Las URLs HTTP/HTTPS ya guardadas se mantienen al editar mientras no se quite o cambie la imagen.
- En Configuración > Mi perfil, elegir género opcional y tratamiento «Automático», «Dr.», «Dra.» o «Sin tratamiento». El automático usa el género indicado explícitamente; para Otro/No especificado no muestra prefijo. El valor inicial es Sin tratamiento. Los encabezados administrativos muestran el tratamiento guardado y la foto.
- Verificar que se guarda el perfil de la persona autenticada y no el de otro usuario.

## Instalación desde cero (solo base vacía)

`database/mc_abogados_bd_unificada_final.sql` incorpora el SQL unificado anterior y la migración al final. No ejecutar el unificado en la base existente. Para la base en uso, solo `actualizacion_final_01.sql`.

## Comprobaciones de la actualización 01 y límites

- Sintaxis de todos los JS del proyecto revisada con `node --check`.
- Pruebas de las rutas Express con PostgreSQL simulado: `cd backend; node test-mejoras.js`. Incluye registro y edición, consentimiento, catálogo, foto, perfil, autorización y errores JSON. No utiliza la base real.
- No se ejecutó la migración ni los servicios contra PostgreSQL real en este entorno. La prueba visual automatizada en navegador no pudo iniciarse por restricciones del entorno; valida la interfaz localmente.
- El ZIP de origen contiene dashboards vacíos para Abogado y Practicante. El paquete completo conserva esos archivos vacíos del original; no implementa esos dashboards. Si tienes versiones locales funcionales, recupéralas del respaldo. Tampoco es una auditoría completa de los otros módulos. Registrar personal no equivale a crear una cuenta de inicio de sesión; esta actualización respeta esa separación.
- La ruta de disponibilidad se coloca en `backend/routes/disponibilidadRoutes.js`; la copia antigua en `backend/controllers/` puede eliminarse si existe y no se usa.
- No se incluyen `.env`, `node_modules`, ni el directorio `.git`. El `.gitignore` protege futuros archivos de credenciales; si se publicaron anteriormente, cambia las credenciales comprometidas y revisa el historial.

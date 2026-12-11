# M&C Abogados E.I.R.L. — proyecto completo

Aplicación web con Node.js, Express y PostgreSQL.

## Instalación
1. Conserva una copia del proyecto anterior y un respaldo de PostgreSQL. Detén Node.js.
2. Extrae este ZIP. Copia `backend/.env` de tu proyecto anterior; para conservar el historial de Git y el remoto, copia también la carpeta oculta `.git` a la raíz.
3. Si ya existe la base `mc_abogados`, ejecuta **solo** `database/actualizacion_final_01.sql` en pgAdmin 4. Para una base nueva y vacía, utiliza `database/mc_abogados_bd_unificada_final.sql` en su lugar. No ejecutes los scripts históricos por separado.
4. Abre la nueva carpeta en VS Code. En la terminal:

```powershell
cd backend
npm install
node server.js
```

5. Abre http://localhost:3000, vuelve a iniciar sesión y presiona Ctrl+F5.

## Alcance
Incluye el código del ZIP original y todas las correcciones de la actualización 01: guardado de clientes y practicantes, fotos desde PC y tratamiento profesional en el perfil. Los dashboards de Abogado y Practicante estaban vacíos en el original y permanecen pendientes; conserva tus versiones locales si existen. No incluye secretos, dependencias instaladas ni historial Git. Las pruebas contra tu base de datos y navegador quedan pendientes. Consulta `LEEME_ACTUALIZACION_FINAL.md` para detalles.

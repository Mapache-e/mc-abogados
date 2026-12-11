// Pruebas de rutas con PostgreSQL simulado. No toca una base real.
const assert = require('node:assert/strict');
process.env.JWT_SECRET = 'pruebas-locales-no-usar-en-produccion';
const pool = require('./config/database');
const jwt = require('jsonwebtoken');
const calls = [];
const profile = {id_persona:42,nombre_completo:'Marco Muro',rol:'Administrador',correo:'admin@example.test',genero:'Masculino',tratamiento:'Automático',foto_url:null,activo:true};
const query = async (sql, params=[]) => {
    calls.push({sql,params});
    if (/SELECT id_materia, nombre FROM/.test(sql)) return {rows:[{id_materia:1,nombre:'Civil'}]};
    if (/INSERT INTO mc_abogados.clientes/.test(sql)) return {rows:[{id_cliente:18}]};
    if (/UPDATE mc_abogados.clientes/.test(sql)) return {rows:[{id_cliente:18}]};
    if (/INSERT INTO mc_abogados.personas/.test(sql)) return {rows:[{id_persona:43}]};
    if (/UPDATE mc_abogados.personas/.test(sql)) return {rows:[/tratamiento =/.test(sql)?profile:{id_persona:43}]};
    if (/FROM mc_abogados.personas\s+WHERE id_persona/.test(sql)) return {rows:[profile]};
    return {rows:[]};
};
pool.query = query;
pool.connect = async () => ({query,release(){}});
const app = require('./server');
const server = app.listen(0,'127.0.0.1', async () => {
    try {
        const base = `http://127.0.0.1:${server.address().port}/api`;
        const token=jwt.sign({id:8,personaId:42,rol:'Administrador'},process.env.JWT_SECRET);
        const api=async (path,method='GET',body,auth=token) => {
            const res=await fetch(base+path,{method,headers:{'Content-Type':'application/json',Authorization:`Bearer ${auth}`},...(body?{body:JSON.stringify(body)}:{})});
            return {status:res.status,body:await res.json()};
        };
        const cliente={codigo:'CLI-TEST',nombreCliente:'Cliente prueba',tipoDocumentoIdentidad:'DNI',numeroDocumento:'12345678'};
        assert.equal((await api('/clientes','POST',cliente)).status,201);
        assert.equal(calls.findLast(x=>x.sql.includes('INSERT INTO mc_abogados.clientes')).params[10],'No');
        assert.equal((await api('/clientes/18','PUT',{...cliente,consentimientoContacto:'Si'})).status,200);
        assert.equal(calls.findLast(x=>x.sql.includes('UPDATE mc_abogados.clientes')).params[9],'Sí');
        assert.equal((await api('/clientes','POST',{...cliente,numeroDocumento:'1'})).status,400);
        assert.equal((await api('/clientes','POST',{...cliente,fotoUrl:'data:image/svg+xml;base64,AAAA'})).status,400);
        // A real one-pixel PNG fixture.
        const foto='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jXxkAAAAASUVORK5CYII=';
        assert.equal((await api('/clientes','POST',{...cliente,fotoUrl:foto})).status,201);
        assert.equal(calls.findLast(x=>x.sql.includes('INSERT INTO mc_abogados.clientes')).params[9],foto);
        assert.equal((await api('/practicantes/catalogos')).status,200);
        const intern={nombre:'Practicante prueba',correo:'practicante@example.test',materiaId:1,fotoUrl:foto};
        assert.equal((await api('/practicantes','POST',intern)).status,201);
        assert.equal((await api('/practicantes/43','PUT',intern)).status,200);
        assert.equal((await api('/configuracion/perfil')).body.perfil.id,42);
        assert.equal((await api('/configuracion/perfil','PUT',{nombre:'Marco Muro',correo:'admin@example.test',genero:'Masculino',tratamiento:'Automático'})).status,200);
        const upd=calls.findLast(x=>x.sql.includes('tratamiento ='));
        assert.deepEqual(upd.params.slice(6),[42,'Masculino','Automático']);
        assert.equal((await api('/configuracion/perfil','PUT',{nombre:'Marco',correo:'admin@example.test',tratamiento:'inventado'})).status,400);
        const otro=jwt.sign({id:9,personaId:43,rol:'Practicante'},process.env.JWT_SECRET);
        assert.equal((await api('/practicantes','POST',intern,otro)).status,403);
        assert.equal((await api('/no-existe')).status,404);
        console.log('OK: 15 comprobaciones de rutas, validación, fotografía, identificación y autorización (DB simulada).');
    } catch(err){console.error(err);process.exitCode=1;} finally {server.close();await pool.end();}
});

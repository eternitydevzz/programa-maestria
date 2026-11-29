-- M01 va sin examen (Jose, 27 nov: «del m01 no hace falta»).
-- En producción sigue publicado el test viejo «Test de Primer paso Maestria» (M01). Con el bloqueo por examen
-- (202611270002 y 202611270004), un alumno nuevo tendría que aprobarlo para abrir M02. Se pasa a borrador en el
-- mismo despliegue que el bloqueo, así nunca bloquea. No se borra: sus preguntas e intentos se conservan y el
-- equipo puede volver a publicarlo en Panel → Tests si cambia de idea.
update public.tests
set estado = 'borrador'
where estado = 'publicada'
  and modulo_id = (select id from public.modulos where codigo = 'M01');

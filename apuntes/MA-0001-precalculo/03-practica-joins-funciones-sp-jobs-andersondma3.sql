/*
===============================================================================
XS-0131 Gestión de Bases de Datos y Análisis de Información
Práctica guiada: Joins y funciones nativas
Base requerida: EcoMovilidadCR
===============================================================================

OBJETIVO
Aplicar los distintos tipos de JOIN vistos en clase y complementar las
consultas con algunas funciones nativas.

REGLAS
1. Ejecute primero el script 01_Crear_BD_EcoMovilidadCR.sql.
2. Resuelva cada ejercicio debajo del comentario correspondiente.
3. Use alias claros para tablas y columnas.
4. No modifique los datos salvo cuando el ejercicio lo solicite.
5. En los ejercicios de JOIN, priorice el JOIN solicitado.
===============================================================================
*/

USE EcoMovilidadCR;
GO

/*=============================================================================
  PARTE A. JOINS
=============================================================================*/

/* Ejercicio 1 - INNER JOIN
Muestre ViajeID, nombre del cliente, código y tipo del vehículo,
fecha/hora de inicio y costo de cada viaje.
Ordene por ViajeID.
*/
-- Escriba su consulta aquí.



/* Ejercicio 2 - INNER JOIN con varias tablas
Muestre nombre del cliente, código del vehículo y nombre de la estación
de salida para cada viaje.
Utilice Clientes, Viajes, Vehiculos y Estaciones.
*/
-- Escriba su consulta aquí.



/* Ejercicio 3 - INNER JOIN usando la misma tabla dos veces
Para cada viaje finalizado, muestre:
- ViajeID
- estación de salida
- estación de llegada
- fecha de inicio
- fecha de finalización

Debe unir Viajes con Estaciones dos veces usando alias distintos.
*/
-- Escriba su consulta aquí.



/* Ejercicio 4 - LEFT JOIN
Liste TODOS los clientes y la cantidad de viajes de cada uno.

Requisitos:
- Deben aparecer también los clientes sin viajes.
- Muestre ClienteID, Nombre y CantidadViajes.
- Ordene de mayor a menor por CantidadViajes.
*/
-- Escriba su consulta aquí.



/* Ejercicio 5 - LEFT JOIN para buscar ausencia de coincidencia
Identifique los clientes que todavía NO han realizado ningún viaje.

Muestre:
- ClienteID
- Nombre
- Provincia

Utilice LEFT JOIN e IS NULL.
*/
-- Escriba su consulta aquí.



/* Ejercicio 6 - LEFT JOIN
Muestre todos los vehículos y, cuando exista, la información de sus
mantenimientos.

Columnas:
- Codigo
- TipoVehiculo
- Estado
- FechaMantenimiento
- TipoMantenimiento
- CostoMantenimiento

Deben aparecer también los vehículos sin mantenimiento.
*/
-- Escriba su consulta aquí.



/* Ejercicio 7 - RIGHT JOIN
Resuelva nuevamente el ejercicio 4 utilizando RIGHT JOIN.
La tabla Clientes debe quedar del lado derecho del JOIN.
*/
-- Escriba su consulta aquí.



/* Ejercicio 8 - FULL OUTER JOIN
Visualice todos los vehículos, todos los mantenimientos y sus coincidencias.

Nota:
Por integridad referencial no existen mantenimientos huérfanos, pero el
ejercicio permite practicar la sintaxis de FULL OUTER JOIN.
*/
-- Escriba su consulta aquí.



/* Ejercicio 9 - CROSS JOIN
Genere todas las combinaciones posibles entre:
- cada estación activa
- cada tipo de cliente

Para obtener los tipos de cliente puede utilizar:
    SELECT DISTINCT TipoCliente FROM dbo.Clientes
*/
-- Escriba su consulta aquí.



/* Ejercicio 10 - SELF JOIN
Usando solamente la tabla Empleados, muestre:
- nombre del empleado
- puesto
- nombre de su supervisor

Deben aparecer también los empleados sin supervisor.
*/
-- Escriba su consulta aquí.



/* Ejercicio 11 - JOIN + agregación
Calcule por estación de salida:
- nombre de estación
- cantidad de viajes iniciados
- costo promedio
- costo total

Incluya únicamente estaciones con al menos un viaje.
Ordene por costo total de mayor a menor.
*/
-- Escriba su consulta aquí.



/* Ejercicio 12 - JOIN + HAVING
Determine cuáles clientes han realizado DOS O MÁS viajes.

Muestre:
- ClienteID
- Nombre
- CantidadViajes
- TotalGastado

Ordene por TotalGastado descendente.
*/
-- Escriba su consulta aquí.



/* Ejercicio 13 - LEFT JOIN + agregación
Muestre TODAS las estaciones y cuántos vehículos están asignados a cada una.
Deben aparecer estaciones con cero vehículos.
*/
-- Escriba su consulta aquí.



/* Ejercicio 14 - JOIN múltiple
Genere un detalle de los viajes finalizados con:
- ViajeID
- Cliente
- Provincia
- Vehiculo
- TipoVehiculo
- EstacionSalida
- EstacionLlegada
- MinutosViaje
- Costo

Use DATEDIFF() para MinutosViaje.
*/
-- Escriba su consulta aquí.
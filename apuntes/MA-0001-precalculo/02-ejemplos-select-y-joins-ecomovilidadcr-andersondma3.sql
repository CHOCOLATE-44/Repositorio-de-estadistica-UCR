/*
===============================================================================
XS-0131 Gestión de Bases de Datos y Análisis de Información
Ejemplos de SELECT y JOIN
Base de datos: EcoMovilidadCR
Motor: Microsoft SQL Server
===============================================================================

PROPÓSITO
Este script contiene ejemplos progresivos para demostrar en clase:
1. SELECT básico
2. Selección de columnas y alias
3. WHERE
4. ORDER BY
5. Funciones de agregación
6. GROUP BY
7. HAVING
8. INNER JOIN
9. LEFT JOIN
10. RIGHT JOIN
11. FULL OUTER JOIN
12. CROSS JOIN
13. SELF JOIN
14. JOIN con varias tablas
15. JOIN + agregación

IMPORTANTE:
Ejecute primero el script que crea y carga la base EcoMovilidadCR.
===============================================================================
*/

USE EcoMovilidadCR;
GO


/*=============================================================================
  PARTE 1. SELECTS BÁSICOS
=============================================================================*/


/*-----------------------------------------------------------------------------
Ejemplo 1. Consultar todas las columnas de una tabla
-----------------------------------------------------------------------------*/
SELECT *
FROM dbo.Clientes;
GO


/*-----------------------------------------------------------------------------
Ejemplo 2. Consultar columnas específicas
-----------------------------------------------------------------------------*/
SELECT
    ClienteID,
    Nombre,
    Provincia,
    TipoCliente
FROM dbo.Clientes;
GO


/*-----------------------------------------------------------------------------
Ejemplo 3. Utilizar alias para columnas
-----------------------------------------------------------------------------*/
SELECT
    ClienteID AS ID,
    Nombre AS Cliente,
    Provincia AS ProvinciaResidencia,
    TipoCliente AS Categoria
FROM dbo.Clientes;
GO


/*-----------------------------------------------------------------------------
Ejemplo 4. Filtrar filas con WHERE

WHERE se evalúa antes de SELECT.
Primero SQL determina qué filas cumplen la condición y luego presenta
las columnas solicitadas.
-----------------------------------------------------------------------------*/
SELECT
    ClienteID,
    Nombre,
    Provincia,
    TipoCliente
FROM dbo.Clientes
WHERE Provincia = 'San Jose';
GO


/*-----------------------------------------------------------------------------
Ejemplo 5. Varias condiciones en WHERE
-----------------------------------------------------------------------------*/
SELECT
    ClienteID,
    Nombre,
    Provincia,
    TipoCliente
FROM dbo.Clientes
WHERE Provincia = 'San Jose'
  AND TipoCliente = 'Regular';
GO


/*-----------------------------------------------------------------------------
Ejemplo 6. Ordenar resultados

ORDER BY se aplica prácticamente al final del procesamiento lógico de la query.
-----------------------------------------------------------------------------*/
SELECT
    Nombre,
    Provincia,
    FechaRegistro
FROM dbo.Clientes
ORDER BY FechaRegistro DESC;
GO


/*-----------------------------------------------------------------------------
Ejemplo 7. TOP

Mostrar los tres viajes con mayor costo.
-----------------------------------------------------------------------------*/
SELECT TOP 3
    ViajeID,
    ClienteID,
    FechaHoraInicio,
    Costo
FROM dbo.Viajes
ORDER BY Costo DESC;
GO


/*=============================================================================
  PARTE 2. AGREGACIÓN, GROUP BY Y HAVING
=============================================================================*/


/*-----------------------------------------------------------------------------
Ejemplo 8. Funciones de agregación sobre toda la tabla

Sin GROUP BY, todas las filas forman un único grupo.
-----------------------------------------------------------------------------*/
SELECT
    COUNT(*) AS CantidadViajes,
    MIN(Costo) AS CostoMinimo,
    MAX(Costo) AS CostoMaximo,
    AVG(Costo) AS CostoPromedio,
    SUM(Costo) AS CostoTotal
FROM dbo.Viajes;
GO


/*-----------------------------------------------------------------------------
Ejemplo 9. GROUP BY

Pregunta:
¿Cuántos clientes hay en cada provincia?

Procesamiento conceptual:
1. FROM obtiene las filas de Clientes.
2. GROUP BY divide las filas según Provincia.
3. COUNT(*) se calcula dentro de cada grupo.
4. SELECT construye el resultado.
-----------------------------------------------------------------------------*/
SELECT
    Provincia,
    COUNT(*) AS CantidadClientes
FROM dbo.Clientes
GROUP BY Provincia
ORDER BY CantidadClientes DESC;
GO


/*-----------------------------------------------------------------------------
Ejemplo 10. GROUP BY con varias métricas

Se agrupan los viajes por ClienteID.
Cada ClienteID se convierte en un grupo independiente.
-----------------------------------------------------------------------------*/
SELECT
    ClienteID,
    COUNT(*) AS CantidadViajes,
    AVG(Costo) AS CostoPromedio,
    SUM(Costo) AS TotalGastado
FROM dbo.Viajes
GROUP BY ClienteID;
GO


/*-----------------------------------------------------------------------------
Ejemplo 11. HAVING

WHERE filtra filas ANTES de agrupar.
HAVING filtra grupos DESPUÉS de GROUP BY.

Pregunta:
¿Qué clientes han realizado al menos dos viajes?
-----------------------------------------------------------------------------*/
SELECT
    ClienteID,
    COUNT(*) AS CantidadViajes,
    SUM(Costo) AS TotalGastado
FROM dbo.Viajes
GROUP BY ClienteID
HAVING COUNT(*) >= 2
ORDER BY TotalGastado DESC;
GO


/*-----------------------------------------------------------------------------
Ejemplo 12. WHERE + GROUP BY + HAVING

Pregunta:
Entre los viajes con costo >= 1000, ¿qué clientes tienen al menos dos viajes?

Orden lógico simplificado:
FROM -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY
-----------------------------------------------------------------------------*/
SELECT
    ClienteID,
    COUNT(*) AS CantidadViajes,
    SUM(Costo) AS TotalGastado
FROM dbo.Viajes
WHERE Costo >= 1000
GROUP BY ClienteID
HAVING COUNT(*) >= 2
ORDER BY TotalGastado DESC;
GO


/*=============================================================================
  PARTE 3. INNER JOIN
=============================================================================*/


/*-----------------------------------------------------------------------------
Ejemplo 13. INNER JOIN entre Clientes y Viajes

INNER JOIN retorna únicamente filas que tienen coincidencia en ambas tablas.

Relación:
Clientes.ClienteID = Viajes.ClienteID
-----------------------------------------------------------------------------*/
SELECT
    c.ClienteID,
    c.Nombre,
    v.ViajeID,
    v.FechaHoraInicio,
    v.Costo
FROM dbo.Clientes AS c
INNER JOIN dbo.Viajes AS v
    ON c.ClienteID = v.ClienteID
ORDER BY c.ClienteID, v.ViajeID;
GO


/*-----------------------------------------------------------------------------
Ejemplo 14. INNER JOIN entre Viajes y Vehiculos
-----------------------------------------------------------------------------*/
SELECT
    v.ViajeID,
    ve.Codigo AS Vehiculo,
    ve.TipoVehiculo,
    v.FechaHoraInicio,
    v.Costo
FROM dbo.Viajes AS v
INNER JOIN dbo.Vehiculos AS ve
    ON v.VehiculoID = ve.VehiculoID
ORDER BY v.ViajeID;
GO


/*-----------------------------------------------------------------------------
Ejemplo 15. INNER JOIN con varias tablas

Se combinan:
Clientes
Viajes
Vehiculos
Estaciones

Pregunta:
¿Quién realizó cada viaje, en qué vehículo y desde qué estación salió?
-----------------------------------------------------------------------------*/
SELECT
    v.ViajeID,
    c.Nombre AS Cliente,
    ve.Codigo AS Vehiculo,
    ve.TipoVehiculo,
    e.NombreEstacion AS EstacionSalida,
    v.FechaHoraInicio,
    v.Costo
FROM dbo.Viajes AS v
INNER JOIN dbo.Clientes AS c
    ON v.ClienteID = c.ClienteID
INNER JOIN dbo.Vehiculos AS ve
    ON v.VehiculoID = ve.VehiculoID
INNER JOIN dbo.Estaciones AS e
    ON v.EstacionSalidaID = e.EstacionID
ORDER BY v.ViajeID;
GO


/*=============================================================================
  PARTE 4. LEFT JOIN
=============================================================================*/


/*-----------------------------------------------------------------------------
Ejemplo 16. LEFT JOIN

LEFT JOIN conserva TODAS las filas de la tabla ubicada a la izquierda.

Pregunta:
Mostrar todos los clientes, hayan realizado viajes o no.
-----------------------------------------------------------------------------*/
SELECT
    c.ClienteID,
    c.Nombre,
    v.ViajeID,
    v.Costo
FROM dbo.Clientes AS c
LEFT JOIN dbo.Viajes AS v
    ON c.ClienteID = v.ClienteID
ORDER BY c.ClienteID;
GO


/*-----------------------------------------------------------------------------
Ejemplo 17. LEFT JOIN para identificar registros sin coincidencia

Los valores NULL en ViajeID indican clientes que no tienen viajes.
-----------------------------------------------------------------------------*/
SELECT
    c.ClienteID,
    c.Nombre,
    c.Provincia
FROM dbo.Clientes AS c
LEFT JOIN dbo.Viajes AS v
    ON c.ClienteID = v.ClienteID
WHERE v.ViajeID IS NULL;
GO


/*-----------------------------------------------------------------------------
Ejemplo 18. LEFT JOIN + GROUP BY

Mostrar TODOS los clientes y la cantidad de viajes de cada uno.

Observe el uso de COUNT(v.ViajeID) en lugar de COUNT(*).
COUNT(v.ViajeID) no cuenta los NULL producidos por LEFT JOIN.
-----------------------------------------------------------------------------*/
SELECT
    c.ClienteID,
    c.Nombre,
    COUNT(v.ViajeID) AS CantidadViajes
FROM dbo.Clientes AS c
LEFT JOIN dbo.Viajes AS v
    ON c.ClienteID = v.ClienteID
GROUP BY
    c.ClienteID,
    c.Nombre
ORDER BY CantidadViajes DESC;
GO


/*-----------------------------------------------------------------------------
Ejemplo 19. LEFT JOIN con Vehiculos y Mantenimientos

Permite mostrar vehículos aunque nunca hayan recibido mantenimiento.
-----------------------------------------------------------------------------*/
SELECT
    ve.Codigo,
    ve.TipoVehiculo,
    ve.Estado,
    m.Fecha AS FechaMantenimiento,
    m.Tipo AS TipoMantenimiento,
    m.Costo AS CostoMantenimiento
FROM dbo.Vehiculos AS ve
LEFT JOIN dbo.Mantenimientos AS m
    ON ve.VehiculoID = m.VehiculoID
ORDER BY ve.Codigo, m.Fecha;
GO


/*=============================================================================
  PARTE 5. RIGHT JOIN
=============================================================================*/


/*-----------------------------------------------------------------------------
Ejemplo 20. RIGHT JOIN

RIGHT JOIN conserva TODAS las filas de la tabla ubicada a la derecha.

Este ejemplo produce conceptualmente el mismo objetivo que el LEFT JOIN
del ejemplo 16, pero colocando Clientes a la derecha.
-----------------------------------------------------------------------------*/
SELECT
    c.ClienteID,
    c.Nombre,
    v.ViajeID,
    v.Costo
FROM dbo.Viajes AS v
RIGHT JOIN dbo.Clientes AS c
    ON v.ClienteID = c.ClienteID
ORDER BY c.ClienteID;
GO


/*=============================================================================
  PARTE 6. FULL OUTER JOIN
=============================================================================*/


/*-----------------------------------------------------------------------------
Ejemplo 21. FULL OUTER JOIN

Conserva:
- coincidencias
- filas sin coincidencia de la izquierda
- filas sin coincidencia de la derecha

En esta base, la FK evita mantenimientos huérfanos, por lo que no aparecerán
mantenimientos sin vehículo. Sí pueden aparecer vehículos sin mantenimiento.
-----------------------------------------------------------------------------*/
SELECT
    ve.VehiculoID,
    ve.Codigo,
    ve.TipoVehiculo,
    m.MantenimientoID,
    m.Fecha,
    m.Tipo
FROM dbo.Vehiculos AS ve
FULL OUTER JOIN dbo.Mantenimientos AS m
    ON ve.VehiculoID = m.VehiculoID
ORDER BY ve.VehiculoID;
GO


/*=============================================================================
  PARTE 7. CROSS JOIN
=============================================================================*/


/*-----------------------------------------------------------------------------
Ejemplo 22. CROSS JOIN

CROSS JOIN genera el producto cartesiano.
Cada fila del primer conjunto se combina con cada fila del segundo.

Si hay:
6 estaciones activas
2 tipos de cliente

El resultado tendrá:
6 x 2 = 12 combinaciones.
-----------------------------------------------------------------------------*/
SELECT
    e.NombreEstacion,
    tc.TipoCliente
FROM dbo.Estaciones AS e
CROSS JOIN
(
    SELECT DISTINCT TipoCliente
    FROM dbo.Clientes
) AS tc
WHERE e.Activa = 1
ORDER BY e.NombreEstacion, tc.TipoCliente;
GO


/*=============================================================================
  PARTE 8. SELF JOIN
=============================================================================*/


/*-----------------------------------------------------------------------------
Ejemplo 23. SELF JOIN

Una tabla se combina consigo misma.

En Empleados:
SupervisorID apunta a otro EmpleadoID de la misma tabla.
-----------------------------------------------------------------------------*/
SELECT
    emp.Nombre AS Empleado,
    emp.Puesto,
    sup.Nombre AS Supervisor
FROM dbo.Empleados AS emp
LEFT JOIN dbo.Empleados AS sup
    ON emp.SupervisorID = sup.EmpleadoID
ORDER BY emp.EmpleadoID;
GO


/*=============================================================================
  PARTE 9. JOIN CON LA MISMA TABLA MÁS DE UNA VEZ
=============================================================================*/


/*-----------------------------------------------------------------------------
Ejemplo 24. Estación de salida y estación de llegada

Viajes tiene dos FK hacia Estaciones:
- EstacionSalidaID
- EstacionLlegadaID

Por ello se utiliza Estaciones dos veces con alias distintos.
-----------------------------------------------------------------------------*/
SELECT
    v.ViajeID,
    es.NombreEstacion AS EstacionSalida,
    el.NombreEstacion AS EstacionLlegada,
    v.FechaHoraInicio,
    v.FechaHoraFin
FROM dbo.Viajes AS v
INNER JOIN dbo.Estaciones AS es
    ON v.EstacionSalidaID = es.EstacionID
LEFT JOIN dbo.Estaciones AS el
    ON v.EstacionLlegadaID = el.EstacionID
ORDER BY v.ViajeID;
GO


/*=============================================================================
  PARTE 10. JOIN + GROUP BY + HAVING
=============================================================================*/


/*-----------------------------------------------------------------------------
Ejemplo 25. Resumen de viajes por cliente

Secuencia lógica conceptual:

1. FROM Clientes
2. INNER JOIN Viajes
3. Se obtienen las filas combinadas
4. GROUP BY crea un grupo por cliente
5. SUM y COUNT se calculan dentro de cada grupo
6. HAVING decide qué grupos permanecen
7. SELECT construye las columnas finales
8. ORDER BY ordena el resultado
-----------------------------------------------------------------------------*/
SELECT
    c.ClienteID,
    c.Nombre,
    COUNT(v.ViajeID) AS CantidadViajes,
    SUM(v.Costo) AS TotalGastado,
    AVG(v.Costo) AS PromedioPorViaje
FROM dbo.Clientes AS c
INNER JOIN dbo.Viajes AS v
    ON c.ClienteID = v.ClienteID
GROUP BY
    c.ClienteID,
    c.Nombre
HAVING COUNT(v.ViajeID) >= 2
ORDER BY TotalGastado DESC;
GO


/*-----------------------------------------------------------------------------
Ejemplo 26. Resumen de viajes por estación

Se agrupa después de realizar el JOIN.
La agrupación ya no trabaja únicamente con Viajes, sino con el conjunto de
filas resultante de combinar Viajes y Estaciones.
-----------------------------------------------------------------------------*/
SELECT
    e.EstacionID,
    e.NombreEstacion,
    COUNT(v.ViajeID) AS CantidadViajes,
    AVG(v.Costo) AS CostoPromedio,
    SUM(v.Costo) AS CostoTotal
FROM dbo.Estaciones AS e
INNER JOIN dbo.Viajes AS v
    ON e.EstacionID = v.EstacionSalidaID
GROUP BY
    e.EstacionID,
    e.NombreEstacion
ORDER BY CostoTotal DESC;
GO


/*-----------------------------------------------------------------------------
Ejemplo 27. Reporte completo de viajes finalizados

Combina múltiples tablas y una función nativa.
-----------------------------------------------------------------------------*/
SELECT
    v.ViajeID,
    c.Nombre AS Cliente,
    c.Provincia,
    ve.Codigo AS Vehiculo,
    ve.TipoVehiculo,
    es.NombreEstacion AS EstacionSalida,
    el.NombreEstacion AS EstacionLlegada,
    DATEDIFF(MINUTE, v.FechaHoraInicio, v.FechaHoraFin) AS MinutosViaje,
    v.Costo
FROM dbo.Viajes AS v
INNER JOIN dbo.Clientes AS c
    ON v.ClienteID = c.ClienteID
INNER JOIN dbo.Vehiculos AS ve
    ON v.VehiculoID = ve.VehiculoID
INNER JOIN dbo.Estaciones AS es
    ON v.EstacionSalidaID = es.EstacionID
INNER JOIN dbo.Estaciones AS el
    ON v.EstacionLlegadaID = el.EstacionID
WHERE v.FechaHoraFin IS NOT NULL
ORDER BY v.ViajeID;
GO


/*=============================================================================
  PARTE 11. EJEMPLO FINAL: ORDEN LÓGICO DE UNA QUERY
=============================================================================*/

/*
Aunque normalmente escribimos:

SELECT
FROM
JOIN
WHERE
GROUP BY
HAVING
ORDER BY

Conceptualmente, para explicar la ejecución lógica de una consulta se puede
seguir este orden simplificado:

1. FROM
2. JOIN / ON
3. WHERE
4. GROUP BY
5. HAVING
6. SELECT
7. DISTINCT
8. ORDER BY
9. TOP

Ejemplo:
¿Qué clientes Premium han realizado al menos 2 viajes y han gastado más de
3000 colones en total?
*/

SELECT TOP 5
    c.ClienteID,
    c.Nombre,
    COUNT(v.ViajeID) AS CantidadViajes,
    SUM(v.Costo) AS TotalGastado
FROM dbo.Clientes AS c
INNER JOIN dbo.Viajes AS v
    ON c.ClienteID = v.ClienteID
WHERE c.TipoCliente = 'Premium'
GROUP BY
    c.ClienteID,
    c.Nombre
HAVING
    COUNT(v.ViajeID) >= 2
    AND SUM(v.Costo) > 3000
ORDER BY TotalGastado DESC;
GO


/*
===============================================================================
FIN DEL SCRIPT
===============================================================================
*/

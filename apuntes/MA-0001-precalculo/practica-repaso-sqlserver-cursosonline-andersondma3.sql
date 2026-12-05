/*
===============================================================================
XS-0131 Gestión de Bases de Datos y Análisis de Información
Práctica guiada: CTEs, funciones de ranking y preparación para defensa
Dominio alternativo: plataforma de cursos en línea

Objetivos
---------
1. Repasar el orden lógico de procesamiento de consultas SQL.
2. Aplicar CASE en análisis de datos.
3. Comprender y construir Common Table Expressions (CTE).
4. Diferenciar ROW_NUMBER(), RANK() y DENSE_RANK().
5. Aplicar PARTITION BY para rankings dentro de grupos.
6. Practicar consultas similares a la defensa individual para la práctica programada
*/

/*=============================================================================
PARTE 1. CREACIÓN DE BASE DE DATOS DE PRUEBA - SQL SERVER
DOMINIO: PLATAFORMA DE CURSOS EN LÍNEA
=============================================================================*/

USE master;
GO

IF DB_ID('AulaDigital_Practica') IS NOT NULL
BEGIN
    ALTER DATABASE AulaDigital_Practica SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE AulaDigital_Practica;
END;
GO

CREATE DATABASE AulaDigital_Practica;
GO
USE AulaDigital_Practica;
GO

/*-----------------------------------------------------------------------------
1.1 Creación de tablas
-----------------------------------------------------------------------------*/

CREATE TABLE Estudiantes (
    id_estudiante INT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    pais VARCHAR(50) NOT NULL,
    fecha_registro DATE NOT NULL,
    tipo_plan VARCHAR(20) NOT NULL
        CHECK (tipo_plan IN ('Gratis','Individual','Corporativo'))
);

CREATE TABLE Instructores (
    id_instructor INT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    especialidad VARCHAR(60) NOT NULL,
    pais VARCHAR(50) NOT NULL
);

CREATE TABLE Cursos (
    id_curso INT PRIMARY KEY,
    titulo VARCHAR(120) NOT NULL,
    categoria VARCHAR(50) NOT NULL,
    nivel VARCHAR(20) NOT NULL
        CHECK (nivel IN ('Basico','Intermedio','Avanzado')),
    precio DECIMAL(10,2) NOT NULL CHECK (precio >= 0),
    horas_contenido DECIMAL(6,2) NOT NULL CHECK (horas_contenido > 0),
    id_instructor INT NOT NULL,
    estado VARCHAR(15) NOT NULL DEFAULT 'Activo'
        CHECK (estado IN ('Activo','Inactivo')),
    CONSTRAINT FK_Cursos_Instructores
        FOREIGN KEY (id_instructor) REFERENCES Instructores(id_instructor)
);

CREATE TABLE Matriculas (
    id_matricula INT PRIMARY KEY,
    id_estudiante INT NOT NULL,
    id_curso INT NOT NULL,
    fecha_matricula DATE NOT NULL,
    fecha_finalizacion DATE NULL,
    progreso DECIMAL(5,2) NOT NULL CHECK (progreso BETWEEN 0 AND 100),
    nota_final DECIMAL(5,2) NULL CHECK (nota_final BETWEEN 0 AND 100),
    estado VARCHAR(20) NOT NULL
        CHECK (estado IN ('En progreso','Completado','Abandonado')),
    CONSTRAINT FK_Matriculas_Estudiantes
        FOREIGN KEY (id_estudiante) REFERENCES Estudiantes(id_estudiante),
    CONSTRAINT FK_Matriculas_Cursos
        FOREIGN KEY (id_curso) REFERENCES Cursos(id_curso),
    CONSTRAINT CK_Matriculas_Fechas
        CHECK (fecha_finalizacion IS NULL OR fecha_finalizacion >= fecha_matricula)
);

CREATE TABLE Pagos (
    id_pago INT PRIMARY KEY,
    id_matricula INT NOT NULL UNIQUE,
    fecha_pago DATE NOT NULL,
    monto DECIMAL(10,2) NOT NULL CHECK (monto >= 0),
    metodo VARCHAR(20) NOT NULL
        CHECK (metodo IN ('Tarjeta','PayPal','Transferencia')),
    estado VARCHAR(20) NOT NULL
        CHECK (estado IN ('Aprobado','Pendiente','Rechazado','Reembolsado')),
    CONSTRAINT FK_Pagos_Matriculas
        FOREIGN KEY (id_matricula) REFERENCES Matriculas(id_matricula)
);

CREATE INDEX IX_Matriculas_Fecha ON Matriculas(fecha_matricula);
CREATE INDEX IX_Matriculas_Curso ON Matriculas(id_curso);
CREATE INDEX IX_Matriculas_Estudiante ON Matriculas(id_estudiante);
GO

/*-----------------------------------------------------------------------------
1.2 Datos de prueba
-----------------------------------------------------------------------------*/

INSERT INTO Estudiantes VALUES
(1,'Ana Solis','Costa Rica','2025-01-10','Individual'),
(2,'Carlos Mora','Costa Rica','2025-02-14','Gratis'),
(3,'Daniela Rojas','Panama','2025-03-02','Corporativo'),
(4,'Esteban Ruiz','Costa Rica','2025-04-11','Individual'),
(5,'Fernanda Vega','Guatemala','2025-05-05','Gratis'),
(6,'Gabriel Chaves','Costa Rica','2025-06-21','Corporativo'),
(7,'Helena Soto','El Salvador','2025-07-15','Individual'),
(8,'Isaac Jimenez','Costa Rica','2025-08-01','Gratis'),
(9,'Jimena Castro','Panama','2025-08-17','Individual'),
(10,'Kevin Lopez','Honduras','2025-09-03','Individual'),
(11,'Laura Mendez','Costa Rica','2025-10-01','Corporativo'),
(12,'Marco Vargas','Nicaragua','2025-10-20','Gratis');

INSERT INTO Instructores VALUES
(1,'Sofia Herrera','Bases de datos','Costa Rica'),
(2,'Miguel Castro','Python','Mexico'),
(3,'Andrea Gomez','Visualizacion','Colombia'),
(4,'Rafael Perez','Estadistica','Argentina');

INSERT INTO Cursos VALUES
(1,'SQL desde cero','Bases de datos','Basico',45.00,12.0,1,'Activo'),
(2,'SQL para analisis','Bases de datos','Intermedio',65.00,16.0,1,'Activo'),
(3,'Python para datos','Programacion','Basico',55.00,14.0,2,'Activo'),
(4,'Pandas aplicado','Programacion','Intermedio',70.00,18.0,2,'Activo'),
(5,'Dashboards efectivos','Visualizacion','Intermedio',60.00,10.0,3,'Activo'),
(6,'Power BI avanzado','Visualizacion','Avanzado',85.00,20.0,3,'Activo'),
(7,'Estadistica descriptiva','Estadistica','Basico',50.00,11.0,4,'Activo'),
(8,'Modelos predictivos','Estadistica','Avanzado',95.00,24.0,4,'Activo');

INSERT INTO Matriculas VALUES
(1,1,1,'2025-10-05','2025-10-28',100,88,'Completado'),
(2,2,3,'2025-10-18','2025-11-12',100,78,'Completado'),
(3,1,2,'2025-11-03','2025-12-10',100,92,'Completado'),
(4,3,5,'2025-11-19','2025-12-01',100,85,'Completado'),
(5,4,7,'2025-12-02','2025-12-20',100,90,'Completado'),
(6,5,3,'2025-12-16',NULL,65,NULL,'En progreso'),
(7,1,4,'2026-01-07','2026-02-05',100,94,'Completado'),
(8,6,6,'2026-01-21','2026-03-04',100,89,'Completado'),
(9,7,1,'2026-02-04','2026-02-25',100,82,'Completado'),
(10,2,5,'2026-02-18',NULL,40,NULL,'En progreso'),
(11,8,3,'2026-03-02','2026-03-29',100,76,'Completado'),
(12,1,7,'2026-03-14','2026-04-02',100,91,'Completado'),
(13,9,2,'2026-03-28','2026-05-03',100,87,'Completado'),
(14,3,6,'2026-04-06','2026-05-20',100,93,'Completado'),
(15,1,8,'2026-04-19',NULL,72,NULL,'En progreso'),
(16,10,4,'2026-04-27','2026-05-25',100,80,'Completado'),
(17,4,2,'2026-05-05','2026-06-08',100,86,'Completado'),
(18,1,5,'2026-05-12','2026-05-30',100,95,'Completado'),
(19,6,4,'2026-05-26','2026-06-25',100,88,'Completado'),
(20,7,7,'2026-06-03','2026-06-20',100,84,'Completado'),
(21,1,2,'2026-06-11','2026-07-12',100,96,'Completado'),
(22,5,1,'2026-06-22',NULL,25,NULL,'Abandonado'),
(23,9,3,'2026-07-01','2026-07-26',100,90,'Completado'),
(24,2,4,'2026-07-09',NULL,55,NULL,'En progreso'),
(25,1,6,'2026-07-17','2026-08-29',100,97,'Completado'),
(26,8,5,'2026-07-29','2026-08-15',100,83,'Completado'),
(27,3,8,'2026-08-03',NULL,68,NULL,'En progreso'),
(28,1,3,'2026-08-10','2026-09-01',100,93,'Completado'),
(29,4,7,'2026-08-18',NULL,74,NULL,'En progreso'),
(30,6,6,'2026-08-25',NULL,61,NULL,'En progreso'),
(31,1,1,'2026-09-01',NULL,35,NULL,'En progreso'),
(32,7,5,'2026-09-01',NULL,42,NULL,'En progreso'),
(33,9,2,'2026-09-02',NULL,30,NULL,'En progreso'),
(34,2,3,'2026-09-03',NULL,20,NULL,'En progreso'),
(35,11,6,'2026-09-04',NULL,15,NULL,'En progreso'),
(36,12,7,'2026-09-05',NULL,10,NULL,'En progreso');

INSERT INTO Pagos (id_pago,id_matricula,fecha_pago,monto,metodo,estado)
SELECT
    m.id_matricula,
    m.id_matricula,
    m.fecha_matricula,
    c.precio,
    CASE
        WHEN m.id_matricula % 3 = 0 THEN 'PayPal'
        WHEN m.id_matricula % 3 = 1 THEN 'Tarjeta'
        ELSE 'Transferencia'
    END,
    'Aprobado'
FROM Matriculas m
JOIN Cursos c ON m.id_curso = c.id_curso;
GO

/*=============================================================================
PARTE 2. MUESTRA TEÓRICA CON EJEMPLOS
=============================================================================*/

/*
===============================================================================
2.1 ORDEN LÓGICO DE EJECUCIÓN DE UNA CONSULTA
===============================================================================

IDEA CENTRAL
------------
Aunque una consulta se escribe comenzando por SELECT, SQL no la procesa
mentalmente en ese mismo orden. Para comprender por qué algunas expresiones
pueden utilizarse en WHERE, HAVING u ORDER BY y otras no, funciona pensar en
el orden lógico de procesamiento:

1. FROM / JOIN
   Primero se determina de dónde vienen los datos y cómo se relacionan
   las tablas.

2. WHERE
   Luego se eliminan filas individuales que no cumplen la condición.
   Este filtrado ocurre ANTES de agrupar.

3. GROUP BY *
   Las filas restantes se organizan en grupos. *: es opcional, no siempre se usa

4. FUNCIONES DE AGREGACIÓN
   Sobre cada grupo se calculan COUNT(), SUM(), AVG(), MIN(), MAX(), etc.

5. HAVING *
   Se filtran grupos completos. Por eso HAVING puede utilizar agregaciones. *: HAVING se utiliza para filtrar resultados agregados; normalmente se emplea después de un GROUP BY.

6. FUNCIONES DE VENTANA
   Se calculan expresiones como ROW_NUMBER(), RANK() y DENSE_RANK().

7. SELECT
   Se proyectan las columnas que finalmente se mostrarán.

8. ORDER BY
   Se ordena el resultado final.

9. TOP
   SQL Server puede limitar la cantidad de filas mostradas.

¿QUÉ DEBE OBSERVAR USTED?
-------------------------
En el ejemplo siguiente:
- JOIN relaciona cada matrícula con su curso.
- WHERE conserva únicamente matrículas completadas.
- GROUP BY crea un grupo por categoría.
- COUNT() y AVG() resumen cada grupo.
- HAVING elimina categorías con menos de tres matrículas.
- ORDER BY ordena el resultado final según la nota promedio.

Observe que WHERE y HAVING NO son equivalentes:
- WHERE filtra filas.
- HAVING filtra grupos.
*/

SELECT
    c.categoria,
    COUNT(*) AS matriculas,
    AVG(CAST(m.nota_final AS DECIMAL(10,2))) AS nota_promedio
FROM Matriculas m
    JOIN Cursos c ON m.id_curso = c.id_curso
WHERE m.estado = 'Completado'
GROUP BY c.categoria
HAVING COUNT(*) >= 3
ORDER BY nota_promedio DESC;

/*
PREGUNTA DE COMPROBACIÓN
------------------------
¿Qué sucedería si intentáramos escribir:

WHERE COUNT(*) >= 3

No funcionaría correctamente, porque COUNT(*) todavía no ha sido calculado
cuando SQL procesa WHERE.
*/


/*
===============================================================================
2.2 USO DE CASE
===============================================================================

IDEA CENTRAL
------------
CASE permite incorporar lógica condicional dentro de una consulta SQL.

Puede pensarse como una estructura:
SI condición 1 -> valor A
SI condición 2 -> valor B
DE LO CONTRARIO -> valor C

CASE no modifica los datos almacenados; solamente construye un valor calculado
en el resultado de la consulta.

SINTAXIS GENERAL
----------------
CASE
    WHEN condicion_1 THEN resultado_1
    WHEN condicion_2 THEN resultado_2
    ELSE resultado_final
END

¿QUÉ HACE EL EJEMPLO?
---------------------
La columna progreso contiene valores entre 0 y 100. La consulta transforma
ese valor numérico en una categoría más fácil de interpretar.

Es importante colocar primero las condiciones más específicas o restrictivas.
En este caso, progreso = 100 se evalúa antes que progreso >= 50.
*/

SELECT
    id_matricula,
    progreso,
    CASE
        WHEN progreso = 100 THEN 'Finalizado'
        WHEN progreso >= 50 THEN 'Avance alto'
        WHEN progreso >= 25 THEN 'Avance medio'
        ELSE 'Avance bajo'
    END AS categoria_progreso
FROM Matriculas
ORDER BY progreso DESC;

/*
PREGUNTA DE COMPROBACIÓN
------------------------
¿Qué ocurriría si la condición "progreso >= 50" se colocara antes de
"progreso = 100"?

Los registros con progreso 100 serían clasificados como "Avance alto",
porque CASE se detiene en la primera condición verdadera.
*/


/*
===============================================================================
2.3 COMMON TABLE EXPRESSIONS (CTE)
===============================================================================

IDEA CENTRAL
------------
Un CTE es un resultado temporal con nombre que puede utilizarse inmediatamente
en la consulta que viene después.

Su objetivo principal no es "guardar" datos permanentemente, sino dividir una
consulta compleja en pasos más fáciles de leer y explicar.

SINTAXIS BÁSICA
---------------
WITH NombreCTE AS (
    SELECT ...
)
SELECT ...
FROM NombreCTE;

FORMA DE PENSARLO
-----------------
Paso 1: construya un resultado intermedio.
Paso 2: trate ese resultado como si fuera una tabla temporal dentro de la
        siguiente consulta.

En el ejemplo:
1. ResumenEstudiantes calcula, por estudiante:
   - cantidad total de matrículas;
   - cantidad de cursos completados.
2. La consulta principal une ese resumen con Estudiantes para recuperar
   el nombre.
3. Finalmente se filtran estudiantes con tres o más matrículas.

VENTAJA DIDÁCTICA
-----------------
Sin CTE, toda esta lógica podría escribirse como una subconsulta anidada.
El CTE hace más evidente qué se calcula primero y qué se hace después.
*/

WITH ResumenEstudiantes AS (
    SELECT
        id_estudiante,
        COUNT(*) AS cantidad_cursos,
        SUM(CASE WHEN estado = 'Completado' THEN 1 ELSE 0 END) AS cursos_completados
    FROM Matriculas
    GROUP BY id_estudiante
)

SELECT
    e.nombre,
    r.cantidad_cursos,
    r.cursos_completados
FROM ResumenEstudiantes r
    JOIN Estudiantes e ON r.id_estudiante = e.id_estudiante
WHERE r.cantidad_cursos >= 3
ORDER BY r.cantidad_cursos DESC, e.nombre;

/*
PREGUNTA DE COMPROBACIÓN
------------------------
¿Por qué sí podemos usar "r.cantidad_cursos" en el WHERE de la consulta
principal?

Porque cantidad_cursos ya fue calculada dentro del CTE. Para la consulta
principal, esa columna ya existe como parte del resultado intermedio.
*/


/*
===============================================================================
2.4 CTE ENCADENADOS
===============================================================================

IDEA CENTRAL
------------
Una misma instrucción WITH puede definir varios CTE separados por comas.
Esto permite construir una solución en etapas.

En este ejemplo:
- MatriculasCurso calcula cuántas matrículas tiene cada curso.
- PromedioMatriculas calcula el promedio de esas cantidades.
- La consulta final compara cada curso contra ese promedio.

Observe la secuencia:

Matriculas
    ↓
MatriculasCurso
    ↓
PromedioMatriculas
    ↓
Consulta final

¿POR QUÉ ES ÚTIL?
-----------------
Este patrón es frecuente cuando una pregunta requiere comparar un valor
agregado contra otro valor agregado, por ejemplo:
- cursos por encima del promedio;
- clientes con compras superiores al promedio;
- departamentos con salarios superiores al promedio.
*/

WITH MatriculasCurso AS (
    SELECT
        id_curso,
        COUNT(*) AS cantidad_matriculas
    FROM Matriculas
    GROUP BY id_curso
),

PromedioMatriculas AS (
    SELECT AVG(CAST(cantidad_matriculas AS DECIMAL(10,2))) AS promedio
    FROM MatriculasCurso
)

SELECT
    c.titulo,
    mc.cantidad_matriculas,
    p.promedio
FROM MatriculasCurso mc
    JOIN Cursos c ON mc.id_curso = c.id_curso
    JOIN PromedioMatriculas p ON 1 = 1
WHERE mc.cantidad_matriculas > p.promedio
ORDER BY mc.cantidad_matriculas DESC;

/*
PREGUNTA DE COMPROBACIÓN
------------------------
¿Por qué se utiliza "1=1" con PromedioMatriculas?

Porque PromedioMatriculas produce una sola fila con un único valor promedio.
Ese valor se necesita comparar contra cada curso. La validación 1=1 obliga a que siempre se haga el join
*/


/*
===============================================================================
2.5 FUNCIONES DE RANKING
===============================================================================

IDEA CENTRAL
------------
Las funciones de ranking asignan una posición a cada fila según un criterio
de orden, pero se comportan diferente cuando existen empates.

ROW_NUMBER()
------------
Siempre produce una numeración consecutiva:
1, 2, 3, 4, 5...

Aunque dos cursos tengan la misma cantidad de matrículas, reciben posiciones
distintas.

RANK()
------
Los empates reciben el mismo rango y luego deja "huecos".

Ejemplo:
1, 2, 2, 4

DENSE_RANK()
------------
Los empates reciben el mismo rango, pero no deja huecos.

Ejemplo:
1, 2, 2, 3

¿QUÉ DEBE OBSERVAR?
-------------------
Ejecute la consulta y compare las tres columnas de ranking.
Los tres cálculos utilizan el mismo criterio principal:
cantidad de matrículas de mayor a menor.

ROW_NUMBER incluye además titulo como criterio de desempate para producir una
secuencia determinística.
*/

WITH PopularidadCurso AS (
    SELECT
        c.id_curso,
        c.titulo,
        c.categoria,
        COUNT(m.id_matricula) AS matriculas
    FROM Cursos c
    LEFT JOIN Matriculas m ON c.id_curso = m.id_curso
    GROUP BY c.id_curso, c.titulo, c.categoria
)
SELECT
    titulo,
    categoria,
    matriculas,
    ROW_NUMBER() OVER (ORDER BY matriculas DESC, titulo) AS fila,
    RANK() OVER (ORDER BY matriculas DESC) AS ranking,
    DENSE_RANK() OVER (ORDER BY matriculas DESC) AS ranking_denso
FROM PopularidadCurso
ORDER BY matriculas DESC, titulo;

/*
PREGUNTA DE COMPROBACIÓN
------------------------
¿Cuál función utilizaría si el profesor solicita "exactamente cinco cursos"?

Normalmente ROW_NUMBER(), porque garantiza una posición única por fila.

¿Cuál utilizaría si desea conservar empates de forma natural?
RANK() o DENSE_RANK(), según si desea o no huecos en la numeración.
*/


/*
===============================================================================
2.6 PARTITION BY: RANKING DENTRO DE GRUPOS
===============================================================================

IDEA CENTRAL
------------
Sin PARTITION BY, el ranking se calcula sobre todas las filas del resultado.

Con PARTITION BY, SQL divide primero las filas en grupos independientes y luego
reinicia el ranking dentro de cada grupo.

En el ejemplo:
PARTITION BY categoria

significa:
"calcule un ranking separado dentro de cada categoría de curso".

Por tanto:
- Bases de datos tiene su propio puesto 1, 2, ...
- Programación tiene su propio puesto 1, 2, ...
- Visualización tiene su propio puesto 1, 2, ...
- Estadística tiene su propio puesto 1, 2, ...

Esta construcción es fundamental para preguntas del tipo:
- mejor producto por categoría;
- empleado con mayor salario por departamento;
- curso más popular por área;
- top 3 por región.
*/

WITH PopularidadCurso AS (
    SELECT
        c.id_curso,
        c.titulo,
        c.categoria,
        COUNT(m.id_matricula) AS matriculas
    FROM Cursos c
    LEFT JOIN Matriculas m ON c.id_curso = m.id_curso
    GROUP BY c.id_curso, c.titulo, c.categoria
)

SELECT
    titulo,
    categoria,
    matriculas,
    DENSE_RANK() OVER (
        PARTITION BY categoria
        ORDER BY matriculas DESC
    ) AS ranking_categoria
FROM PopularidadCurso
ORDER BY categoria, ranking_categoria, titulo;

/*
PREGUNTA DE COMPROBACIÓN
------------------------
¿Qué cambiaría si eliminamos PARTITION BY categoria?

El ranking dejaría de reiniciarse por categoría y se convertiría en un ranking
global de todos los cursos.
*/


/*
===============================================================================
2.7 FILTRAR EL RESULTADO DE UNA FUNCIÓN DE RANKING
===============================================================================

PROBLEMA
--------
Una función de ventana se calcula después de WHERE en el orden lógico de SQL.
Por eso no podemos hacer directamente:

SELECT ...
       DENSE_RANK() OVER (...) AS posicion
FROM ...
WHERE posicion <= 3;

Cuando SQL procesa WHERE, "posicion" todavía no existe.

SOLUCIÓN
--------
1. Calcular el ranking dentro de un CTE.
2. Consultar el CTE desde una segunda consulta.
3. Filtrar allí por la posición calculada.

Este patrón es extremadamente frecuente en preguntas de "Top N".
*/

WITH RankingCursos AS (
    SELECT
        c.id_curso,
        c.titulo,
        COUNT(m.id_matricula) AS matriculas,
        DENSE_RANK() OVER (
            ORDER BY COUNT(m.id_matricula) DESC
        ) AS posicion
    FROM Cursos c
    LEFT JOIN Matriculas m ON c.id_curso = m.id_curso
    GROUP BY c.id_curso, c.titulo
)
SELECT *
FROM RankingCursos
WHERE posicion <= 3
ORDER BY posicion, titulo;

/*
PREGUNTA DE COMPROBACIÓN
------------------------
¿Por qué esta consulta podría devolver más de tres filas?

Porque DENSE_RANK() conserva empates. Si varios cursos comparten alguna de las
tres primeras posiciones, todos ellos serán incluidos.

Si se requieren exactamente tres filas, podría utilizarse ROW_NUMBER().
*/


/*
===============================================================================
RESUMEN DE LA PARTE 2
===============================================================================

Antes de continuar con las preguntas tipo defensa, usted debería poder explicar:

1. Diferencia entre WHERE y HAVING.
2. Qué problema resuelve CASE.
3. Qué es un CTE y por qué mejora la legibilidad.
4. Cómo se pueden encadenar varios CTE.
5. Diferencia entre ROW_NUMBER(), RANK() y DENSE_RANK().
6. Para qué sirve PARTITION BY.
7. Por qué normalmente se necesita un CTE para filtrar un ranking.
8. Qué función escogería si se pide:
   - exactamente N filas;
   - conservar empates;
   - ranking por categoría.
*/

/*=============================================================================
PARTE 3. EJEMPLOS RESUELTOS DE PREGUNTAS TIPO DEFENSA
=============================================================================*/

/* DEFENSA 1
¿Cuántas matrículas se realizaron por mes durante los últimos 12 meses y cuál
fue el ingreso generado en cada mes?
*/

SELECT
    YEAR(m.fecha_matricula) AS anio,
    MONTH(m.fecha_matricula) AS mes,
    COUNT(*) AS cantidad_matriculas,
    SUM(p.monto) AS ingreso_total
FROM Matriculas m
    JOIN Pagos p ON m.id_matricula = p.id_matricula
WHERE m.fecha_matricula >= DATEADD(MONTH,-11,CAST('2026-09-01' AS DATE))
  AND m.fecha_matricula < DATEADD(MONTH,1,CAST('2026-09-01' AS DATE))
  AND p.estado = 'Aprobado'
GROUP BY YEAR(m.fecha_matricula), MONTH(m.fecha_matricula)
ORDER BY anio, mes;


/* DEFENSA 2
¿Cuántas matrículas tiene cada categoría de curso y cuál presenta la mayor
nota final promedio entre matrículas completadas?
*/

SELECT
    c.categoria,
    COUNT(*) AS cantidad_matriculas,
    AVG(CAST(m.nota_final AS DECIMAL(10,2))) AS nota_promedio
FROM Matriculas m
    JOIN Cursos c ON m.id_curso = c.id_curso
WHERE m.estado = 'Completado'
GROUP BY c.categoria
ORDER BY nota_promedio DESC;


/* DEFENSA 3
¿Cuáles son los cinco cursos con mayor cantidad de matrículas?
*/

SELECT TOP 5
    c.titulo,
    COUNT(*) AS cantidad_matriculas
FROM Matriculas m
JOIN Cursos c ON m.id_curso = c.id_curso
GROUP BY c.id_curso, c.titulo
ORDER BY cantidad_matriculas DESC, c.titulo;


/* DEFENSA 4
¿Cuáles instructores tienen más matrículas acumuladas en sus cursos?
*/

SELECT
    i.nombre AS instructor,
    COUNT(m.id_matricula) AS cantidad_matriculas
FROM Instructores i
JOIN Cursos c ON i.id_instructor = c.id_instructor
LEFT JOIN Matriculas m ON c.id_curso = m.id_curso
GROUP BY i.id_instructor, i.nombre
ORDER BY cantidad_matriculas DESC, i.nombre;


/* DEFENSA 5
Identifique los cinco estudiantes con mayor número de cursos completados.
*/

WITH Resumen AS (
    SELECT
        e.id_estudiante,
        e.nombre,
        COUNT(CASE WHEN m.estado = 'Completado' THEN 1 END) AS cursos_completados
    FROM Estudiantes e
    LEFT JOIN Matriculas m ON e.id_estudiante = m.id_estudiante
    GROUP BY e.id_estudiante, e.nombre
),
Ranking AS (
    SELECT
        *,
        ROW_NUMBER() OVER (
            ORDER BY cursos_completados DESC, nombre
        ) AS posicion
    FROM Resumen
)
SELECT posicion, nombre, cursos_completados
FROM Ranking
WHERE posicion <= 5
ORDER BY posicion;


/* DEFENSA 6
¿Cuáles estudiantes han realizado más matrículas durante los últimos seis meses?
*/

WITH UsoEstudiantes AS (
    SELECT
        e.id_estudiante,
        e.nombre,
        COUNT(m.id_matricula) AS matriculas
    FROM Estudiantes e
    LEFT JOIN Matriculas m
        ON e.id_estudiante = m.id_estudiante
       AND m.fecha_matricula >= DATEADD(MONTH,-5,CAST('2026-04-01' AS DATE))
       AND m.fecha_matricula < DATEADD(MONTH,1,CAST('2026-09-01' AS DATE))
    GROUP BY e.id_estudiante, e.nombre
)
SELECT
    nombre,
    matriculas,
    DENSE_RANK() OVER (ORDER BY matriculas DESC) AS ranking
FROM UsoEstudiantes
ORDER BY ranking, nombre;


/* DEFENSA 7
¿Cuánto dinero ha generado cada categoría de curso y cuál es el ingreso
promedio por matrícula?
*/

SELECT
    c.categoria,
    SUM(p.monto) AS ingreso_total,
    AVG(p.monto) AS ingreso_promedio
FROM Pagos p
JOIN Matriculas m ON p.id_matricula = m.id_matricula
JOIN Cursos c ON m.id_curso = c.id_curso
WHERE p.estado = 'Aprobado'
GROUP BY c.categoria
ORDER BY ingreso_total DESC;


/* DEFENSA 8
Determine la nota final promedio por mes de finalización y por categoría.
*/

SELECT
    YEAR(m.fecha_finalizacion) AS anio,
    MONTH(m.fecha_finalizacion) AS mes,
    c.categoria,
    AVG(CAST(m.nota_final AS DECIMAL(10,2))) AS nota_promedio
FROM Matriculas m
JOIN Cursos c ON m.id_curso = c.id_curso
WHERE m.estado = 'Completado'
GROUP BY YEAR(m.fecha_finalizacion), MONTH(m.fecha_finalizacion), c.categoria
ORDER BY anio, mes, c.categoria;


/* DEFENSA 9
Muestre el curso más matriculado dentro de cada categoría.
*/

WITH Popularidad AS (
    SELECT
        c.id_curso,
        c.titulo,
        c.categoria,
        COUNT(m.id_matricula) AS matriculas
    FROM Cursos c
    LEFT JOIN Matriculas m ON c.id_curso = m.id_curso
    GROUP BY c.id_curso, c.titulo, c.categoria
),
RankingCategoria AS (
    SELECT
        *,
        ROW_NUMBER() OVER (
            PARTITION BY categoria
            ORDER BY matriculas DESC, titulo
        ) AS posicion
    FROM Popularidad
)
SELECT categoria, titulo, matriculas
FROM RankingCategoria
WHERE posicion = 1
ORDER BY categoria;


/* DEFENSA 10 - DEPURACIÓN
¿Por qué esta consulta es incorrecta?

SELECT
    id_curso,
    COUNT(*) AS cantidad
FROM Matriculas
WHERE cantidad > 3
GROUP BY id_curso;

WHERE se evalúa antes de GROUP BY y antes de COUNT(*).
Debe utilizarse HAVING.
*/

SELECT
    id_curso,
    COUNT(*) AS cantidad
FROM Matriculas
GROUP BY id_curso
HAVING COUNT(*) > 3;


/*=============================================================================
PARTE 4. PRÁCTICA PARA ESTUDIANTES - SIN SOLUCIÓN
=============================================================================*/

/* EJERCICIO 1
Muestre cantidad de matrículas e ingreso total por curso.
Ordene de mayor a menor ingreso.
*/


/* EJERCICIO 2
Use CASE para clasificar el progreso:
- Bajo: menos de 25
- Medio: 25 a 74.99
- Alto: 75 a 99.99
- Completado: 100
*/


/* EJERCICIO 3
Construya un CTE que calcule cantidad de matrículas e ingreso total por
estudiante. Muestre únicamente quienes tengan 3 o más matrículas.
*/


/* EJERCICIO 4
Use CTE + DENSE_RANK() para mostrar los tres cursos más matriculados.
Conserve empates.
*/


/* EJERCICIO 5
Calcule cantidad de matrículas por curso y use ROW_NUMBER() para obtener
exactamente los cinco cursos principales.
Explique por qué ROW_NUMBER() y RANK() pueden producir distinta cantidad de
filas cuando existen empates.
*/


/* EJERCICIO 6
Genere un ranking de estudiantes por cantidad de matrículas y reinícielo
dentro de cada tipo_plan mediante PARTITION BY.
*/


/* EJERCICIO 7
Muestre el curso con más matrículas dentro de cada categoría.
Use PARTITION BY y una CTE.
*/


/* EJERCICIO 8
Determine los tres instructores cuyos cursos acumulan más matrículas.
*/


/* EJERCICIO 9
Por mes de matrícula, muestre:
- cantidad de matrículas
- ingreso total
- pago promedio
Use únicamente pagos aprobados.
*/


/* EJERCICIO 10
Muestre los cursos cuya cantidad de matrículas sea superior al promedio de
matrículas por curso. Use al menos un CTE.
*/


/* EJERCICIO 11
Encuentre estudiantes cuya cantidad de cursos completados sea superior al
promedio de cursos completados por estudiante.
Puede usar dos CTE encadenados.
*/


/* EJERCICIO 12 - DEPURACIÓN
Corrija el error conceptual:

SELECT
    c.categoria,
    AVG(m.nota_final) AS promedio
FROM Matriculas m
JOIN Cursos c ON m.id_curso = c.id_curso
WHERE AVG(m.nota_final) > 85
GROUP BY c.categoria;

Explique por qué el filtro no corresponde en WHERE.
*/


/* EJERCICIO 13
Muestre el segundo curso más matriculado de cada categoría.
*/


/* EJERCICIO 14
Muestre cada estudiante, su cantidad de matrículas, cantidad de cursos
completados y una columna perfil:
- Frecuente: 5 o más matrículas
- Regular: 3 o 4
- Ocasional: menos de 3
Incluya estudiantes sin matrículas.
*/


/* EJERCICIO 15 - SIMULACIÓN DE DEFENSA
Antes de ejecutar, explique el orden lógico:

SELECT
    c.categoria,
    COUNT(*) AS matriculas,
    AVG(m.nota_final) AS nota_promedio
FROM Matriculas m
JOIN Cursos c ON m.id_curso = c.id_curso
WHERE m.estado = 'Completado'
GROUP BY c.categoria
HAVING COUNT(*) >= 3
ORDER BY nota_promedio DESC;
*/


/* EJERCICIO 16 - SIMULACIÓN DE DEFENSA
El profesor cambia el requerimiento:
"En vez del top 5 global, necesito los DOS cursos más matriculados DENTRO DE
CADA categoría."

Resuelva usando CTE, PARTITION BY y una función de ranking.
*/


/*=============================================================================
FIN
=============================================================================*/

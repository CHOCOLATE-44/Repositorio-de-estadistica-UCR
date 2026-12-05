--Uses TestDB to execute the steps below
USE TestDB; 
GO 

--Select table to confirm it exists
SELECT *
FROM dbo.Articulos;

-- Syntax of table drop ONLY if it exists
DROP TABLE IF EXISTS Articulos; 
GO
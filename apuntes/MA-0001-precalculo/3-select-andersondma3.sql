-- Selection of TestDB as database
USE TestDB;
GO

--Select table to show re-creation of table Articulos
SELECT *
FROM dbo.Articulos;

-- Select Articulos where its stock is smaller than 10
SELECT *
FROM dbo.Articulos
WHERE stockmin < 10;

-- Select Articulos where its stock is smaller than 10 and the fechbaja is greater than 2022 
SELECT *
FROM dbo.Articulos
WHERE stockmin < 10
	AND fechbaja > '2022-01-01';

-- Select Articulos where its stock is smaller than 10 and the fechbaja is only in January 2022
SELECT *
FROM dbo.Articulos
WHERE stockmin < 10
	AND fechbaja BETWEEN '2022-01-01' AND '2022-01-31';
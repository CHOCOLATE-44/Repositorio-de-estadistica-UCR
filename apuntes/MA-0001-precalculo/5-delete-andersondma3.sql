-- Selection of TestDB as database
USE TestDB;
GO

--Select table to show table Articulos
SELECT *
FROM dbo.Articulos;

--Select Articulo where its description is 'Cake Slab'
SELECT *
FROM dbo.Articulos
WHERE descrart = 'Cake Slab';

--Deletion of Articulo where its description is 'Cake Slab'
DELETE
FROM dbo.Articulos
WHERE descrart = 'Cake Slab';

-- Select Articulos where its stock is smaller than 10 and the fechbaja is only in January 2022
SELECT *
FROM dbo.Articulos
WHERE stockmin < 10
	AND fechbaja BETWEEN '2022-01-01' AND '2022-01-31';

-- Deletion of Articulos where its stock is smaller than 10 and the fechbaja is only in January 2022
DELETE
FROM dbo.Articulos
WHERE stockmin < 10
	AND fechbaja BETWEEN '2022-01-01' AND '2022-01-31';
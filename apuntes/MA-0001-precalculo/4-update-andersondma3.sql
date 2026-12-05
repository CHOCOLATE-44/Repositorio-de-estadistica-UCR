-- Selection of TestDB as database
USE TestDB;
GO

--Select table to show table Articulos
SELECT *
FROM dbo.Articulos;

-- Select Articulos where its stock is smaller than 10 and the fechbaja is only in January 2022
SELECT *
FROM dbo.Articulos
WHERE stockmin < 10
	AND fechbaja BETWEEN '2022-01-01' AND '2022-01-31';

-- Update stockmin of Articulos where its stock is smaller than 10 and the fechbaja is only in January 2022
UPDATE dbo.Articulos
SET stockmin = 9
WHERE stockmin < 10
	AND fechbaja BETWEEN '2022-01-01' AND '2022-01-31';

-- Select stockmin/stockart of Articulos where its stock is smaller than 10 and the fechbaja is only in January 2022
UPDATE dbo.Articulos
SET stockmin = 9, stockart = 5
WHERE stockmin < 10
	AND fechbaja BETWEEN '2022-01-01' AND '2022-01-31';
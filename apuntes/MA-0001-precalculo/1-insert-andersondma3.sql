-- Re-creation of Articulos
USE TestDB;
GO

CREATE TABLE Articulos(
codigart INT NOT NULL IDENTITY(1,1) CONSTRAINT id_art PRIMARY KEY,
descrart CHAR(40) NOT NULL,
precart DECIMAL(9,2) NOT NULL,
stockart INTEGER NOT NULL CHECK (stockart >= 0),
stockmin INTEGER NOT NULL CHECK (stockmin >= 0),
fechbaja DATE
)

--Select table to show re-creation of table Articulos
SELECT *
FROM dbo.Articulos;


-- Insertion of 3 initial Articulos
-- 1. Values of insert have only 5 items but table has 6 columns
-- 2. Re-creation of table without IDENTITY
-- 3. Re-creation of table without NOT NULL
-- 4. Re-creation of table without PK
insert into Articulos
	(descrart, precart, stockart, stockmin, fechbaja) 
	values ('Tarts Assorted', 270.4, 89, 74, '08/19/2021');

insert into Articulos 
	(descrart, precart, stockart, stockmin, fechbaja) 
	values ('Wine - Chablis 2003 Champs', 2436.42, 85, 40, '12/27/2020');

insert into Articulos 
	(descrart, precart, stockart, stockmin, fechbaja) 
	values ('Mayonnaise - Individual Pkg', 5630.6, 95, 86, '11/17/2021');

-- Show new data
SELECT *
FROM dbo.Articulos;

-- Try to insert a row with codigart
insert into Articulos 
	(codigart, descrart, precart, stockart, stockmin, fechbaja) 
	values (5, 'Mayonnaise - Individual Pkg', 5630.6, 95, 86, '11/17/2021');
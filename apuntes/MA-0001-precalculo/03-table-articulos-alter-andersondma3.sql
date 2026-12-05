--Select table to show it only has 6 columns
SELECT *
FROM dbo.Articulos;

--Alter to include one column into a table already created
ALTER TABLE Articulos
ADD SKU int;

--Select table to show the new column has been added
SELECT *
FROM dbo.Articulos;

--Alter to include check constraint for column
ALTER TABLE Articulos
ADD CONSTRAINT SKU CHECK (SKU >= 0);

--Select table to show there is no "visible" change, this will be confirmed when data is inserted
SELECT *
FROM dbo.Articulos;
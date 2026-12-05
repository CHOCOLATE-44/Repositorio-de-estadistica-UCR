--Uses TestDB to execute the steps below
USE TestDB;
GO

--Creation of Table Articulos
CREATE TABLE Articulos(
codigart INT NOT NULL IDENTITY(1,1) CONSTRAINT id_art PRIMARY KEY,
descrart CHAR(40) NOT NULL,
precart DECIMAL(9,2) NOT NULL,
stockart INTEGER NOT NULL CHECK (stockart >= 0),
stockmin INTEGER NOT NULL CHECK (stockmin >= 0),
fechbaja DATE
)

--Select table to show creation of table Articulos
SELECT *
FROM dbo.Articulos;
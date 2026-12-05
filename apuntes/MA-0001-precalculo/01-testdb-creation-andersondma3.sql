-- Crear la base de datos en la ubicación predeterminada
CREATE DATABASE [TestDB];
GO

-- Primero modificar el crecimiento del archivo de datos
ALTER DATABASE [TestDB]
MODIFY FILE
(
    NAME = N'TestDB',
    FILEGROWTH = 2MB
);
GO

-- Luego modificar tamaño y tamaño máximo
ALTER DATABASE [TestDB]
MODIFY FILE
(
    NAME = N'TestDB',
    SIZE = 10MB,
    MAXSIZE = 20MB
);
GO

-- Primero modificar el crecimiento del archivo de log
ALTER DATABASE [TestDB]
MODIFY FILE
(
    NAME = N'TestDB_log',
    FILEGROWTH = 2MB
);
GO

-- Luego establecer el tamaño máximo del log
ALTER DATABASE [TestDB]
MODIFY FILE
(
    NAME = N'TestDB_log',
    MAXSIZE = 20MB
);
GO
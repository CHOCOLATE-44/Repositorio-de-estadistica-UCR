/*
===============================================================================
XS-0131 Gestión de Bases de Datos y Análisis de Información
Práctica: Joins, funciones nativas, Functions y Stored Procedures
Script 1: Creación y carga de la base de datos
Motor: Microsoft SQL Server
===============================================================================
*/

USE master;
GO

IF DB_ID(N'EcoMovilidadCR') IS NULL
BEGIN
    CREATE DATABASE EcoMovilidadCR;
END;
GO

USE EcoMovilidadCR;
GO

IF OBJECT_ID(N'dbo.sp_RegistrarViaje', N'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_RegistrarViaje;
GO
IF OBJECT_ID(N'dbo.fn_ViajesCliente', N'IF') IS NOT NULL
    DROP FUNCTION dbo.fn_ViajesCliente;
GO
IF OBJECT_ID(N'dbo.fn_CalcularCostoConImpuesto', N'FN') IS NOT NULL
    DROP FUNCTION dbo.fn_CalcularCostoConImpuesto;
GO

DROP TABLE IF EXISTS dbo.Mantenimientos;
DROP TABLE IF EXISTS dbo.Viajes;
DROP TABLE IF EXISTS dbo.Vehiculos;
DROP TABLE IF EXISTS dbo.Estaciones;
DROP TABLE IF EXISTS dbo.Clientes;
DROP TABLE IF EXISTS dbo.Empleados;
GO

CREATE TABLE dbo.Clientes
(
    ClienteID       INT IDENTITY(1,1) PRIMARY KEY,
    Nombre          VARCHAR(80) NOT NULL,
    Provincia       VARCHAR(40) NOT NULL,
    FechaRegistro   DATE NOT NULL,
    TipoCliente     VARCHAR(15) NOT NULL
        CONSTRAINT CK_Clientes_Tipo
        CHECK (TipoCliente IN ('Regular', 'Premium'))
);
GO

CREATE TABLE dbo.Estaciones
(
    EstacionID      INT IDENTITY(1,1) PRIMARY KEY,
    NombreEstacion  VARCHAR(80) NOT NULL,
    Canton          VARCHAR(60) NOT NULL,
    Capacidad       INT NOT NULL
        CONSTRAINT CK_Estaciones_Capacidad CHECK (Capacidad > 0),
    Activa          BIT NOT NULL DEFAULT 1
);
GO

CREATE TABLE dbo.Vehiculos
(
    VehiculoID      INT IDENTITY(1,1) PRIMARY KEY,
    Codigo          VARCHAR(15) NOT NULL UNIQUE,
    TipoVehiculo    VARCHAR(15) NOT NULL
        CONSTRAINT CK_Vehiculos_Tipo
        CHECK (TipoVehiculo IN ('Bicicleta', 'Scooter')),
    EstacionID      INT NULL,
    Estado          VARCHAR(20) NOT NULL
        CONSTRAINT CK_Vehiculos_Estado
        CHECK (Estado IN ('Disponible', 'En uso', 'Mantenimiento')),
    CONSTRAINT FK_Vehiculos_Estaciones
        FOREIGN KEY (EstacionID) REFERENCES dbo.Estaciones(EstacionID)
);
GO

CREATE TABLE dbo.Viajes
(
    ViajeID             INT IDENTITY(1,1) PRIMARY KEY,
    ClienteID           INT NOT NULL,
    VehiculoID          INT NOT NULL,
    EstacionSalidaID    INT NOT NULL,
    EstacionLlegadaID   INT NULL,
    FechaHoraInicio     DATETIME2(0) NOT NULL,
    FechaHoraFin        DATETIME2(0) NULL,
    Costo               DECIMAL(10,2) NOT NULL
        CONSTRAINT CK_Viajes_Costo CHECK (Costo >= 0),
    CONSTRAINT FK_Viajes_Clientes
        FOREIGN KEY (ClienteID) REFERENCES dbo.Clientes(ClienteID),
    CONSTRAINT FK_Viajes_Vehiculos
        FOREIGN KEY (VehiculoID) REFERENCES dbo.Vehiculos(VehiculoID),
    CONSTRAINT FK_Viajes_EstacionSalida
        FOREIGN KEY (EstacionSalidaID) REFERENCES dbo.Estaciones(EstacionID),
    CONSTRAINT FK_Viajes_EstacionLlegada
        FOREIGN KEY (EstacionLlegadaID) REFERENCES dbo.Estaciones(EstacionID)
);
GO

CREATE TABLE dbo.Mantenimientos
(
    MantenimientoID INT IDENTITY(1,1) PRIMARY KEY,
    VehiculoID      INT NOT NULL,
    Fecha            DATE NOT NULL,
    Tipo             VARCHAR(30) NOT NULL,
    Costo            DECIMAL(10,2) NOT NULL
        CONSTRAINT CK_Mantenimientos_Costo CHECK (Costo >= 0),
    Observacion      VARCHAR(150) NULL,
    CONSTRAINT FK_Mantenimientos_Vehiculos
        FOREIGN KEY (VehiculoID) REFERENCES dbo.Vehiculos(VehiculoID)
);
GO

CREATE TABLE dbo.Empleados
(
    EmpleadoID      INT IDENTITY(1,1) PRIMARY KEY,
    Nombre          VARCHAR(80) NOT NULL,
    Puesto          VARCHAR(50) NOT NULL,
    SupervisorID    INT NULL,
    CONSTRAINT FK_Empleados_Supervisor
        FOREIGN KEY (SupervisorID) REFERENCES dbo.Empleados(EmpleadoID)
);
GO

SET IDENTITY_INSERT dbo.Clientes ON;
INSERT INTO dbo.Clientes (ClienteID, Nombre, Provincia, FechaRegistro, TipoCliente)
VALUES
(1, 'Ana Solano',      'San Jose', '2026-07-05', 'Premium'),
(2, 'Carlos Mora',     'Heredia',  '2026-07-10', 'Regular'),
(3, 'Daniela Jimenez', 'Cartago',  '2026-07-18', 'Premium'),
(4, 'Esteban Rojas',   'Alajuela', '2026-07-22', 'Regular'),
(5, 'Fernanda Vega',   'San Jose', '2026-08-02', 'Regular'),
(6, 'Gabriel Araya',   'Heredia',  '2026-08-09', 'Premium'),
(7, 'Helena Castro',   'Cartago',  '2026-08-15', 'Regular'),
(8, 'Ivan Quesada',    'San Jose', '2026-08-20', 'Regular');
SET IDENTITY_INSERT dbo.Clientes OFF;
GO

SET IDENTITY_INSERT dbo.Estaciones ON;
INSERT INTO dbo.Estaciones (EstacionID, NombreEstacion, Canton, Capacidad, Activa)
VALUES
(1, 'UCR Rodrigo Facio', 'Montes de Oca', 20, 1),
(2, 'San Pedro Centro',  'Montes de Oca', 14, 1),
(3, 'Escazu Centro',     'Escazu',        12, 1),
(4, 'Heredia Centro',    'Heredia',       16, 1),
(5, 'Cartago Centro',    'Cartago',       10, 1),
(6, 'Alajuela Centro',   'Alajuela',      10, 0),
(7, 'Curridabat Este',   'Curridabat',     8, 1);
SET IDENTITY_INSERT dbo.Estaciones OFF;
GO

SET IDENTITY_INSERT dbo.Vehiculos ON;
INSERT INTO dbo.Vehiculos (VehiculoID, Codigo, TipoVehiculo, EstacionID, Estado)
VALUES
(1,  'B-001', 'Bicicleta', 1,    'Disponible'),
(2,  'B-002', 'Bicicleta', 1,    'Disponible'),
(3,  'S-001', 'Scooter',   2,    'Disponible'),
(4,  'S-002', 'Scooter',   3,    'Mantenimiento'),
(5,  'B-003', 'Bicicleta', 4,    'Disponible'),
(6,  'S-003', 'Scooter',   5,    'Disponible'),
(7,  'B-004', 'Bicicleta', 2,    'En uso'),
(8,  'S-004', 'Scooter',   NULL, 'Mantenimiento'),
(9,  'B-005', 'Bicicleta', 7,    'Disponible'),
(10, 'S-005', 'Scooter',   7,    'Disponible');
SET IDENTITY_INSERT dbo.Vehiculos OFF;
GO

SET IDENTITY_INSERT dbo.Viajes ON;
INSERT INTO dbo.Viajes
    (ViajeID, ClienteID, VehiculoID, EstacionSalidaID, EstacionLlegadaID,
     FechaHoraInicio, FechaHoraFin, Costo)
VALUES
(1,  1, 1, 1, 2, '2026-08-01T07:30:00', '2026-08-01T07:55:00', 1650.00),
(2,  2, 3, 2, 1, '2026-08-02T08:10:00', '2026-08-02T08:28:00', 1400.00),
(3,  1, 2, 1, 3, '2026-08-03T16:15:00', '2026-08-03T17:00:00', 2800.00),
(4,  3, 5, 4, 2, '2026-08-05T09:00:00', '2026-08-05T09:42:00', 2500.00),
(5,  4, 6, 5, 5, '2026-08-06T12:20:00', '2026-08-06T12:44:00', 1500.00),
(6,  5, 1, 2, 4, '2026-08-08T18:00:00', '2026-08-08T18:38:00', 2300.00),
(7,  2, 7, 2, 1, '2026-08-10T06:50:00', '2026-08-10T07:12:00', 1450.00),
(8,  6, 3, 1, 2, '2026-08-11T14:30:00', '2026-08-11T14:55:00', 1700.00),
(9,  3, 5, 4, 5, '2026-08-13T10:10:00', '2026-08-13T11:02:00', 3100.00),
(10, 1, 7, 2, 1, '2026-08-14T17:20:00', '2026-08-14T17:37:00', 1200.00),
(11, 5, 9, 7, 1, '2026-08-17T07:15:00', '2026-08-17T07:49:00', 2100.00),
(12, 6, 10,7, 2, '2026-08-19T19:05:00', '2026-08-19T19:41:00', 2250.00),
(13, 2, 3, 2, NULL, '2026-08-22T08:00:00', NULL, 900.00);
SET IDENTITY_INSERT dbo.Viajes OFF;
GO

SET IDENTITY_INSERT dbo.Mantenimientos ON;
INSERT INTO dbo.Mantenimientos
    (MantenimientoID, VehiculoID, Fecha, Tipo, Costo, Observacion)
VALUES
(1, 4,  '2026-08-04', 'Frenos',     18000.00, 'Cambio de pastillas'),
(2, 4,  '2026-08-18', 'Bateria',    42000.00, 'Revision de bateria'),
(3, 8,  '2026-08-07', 'Bateria',    38000.00, 'Bateria fuera de rango'),
(4, 3,  '2026-08-12', 'Preventivo', 12000.00, 'Inspeccion general'),
(5, 6,  '2026-08-16', 'Llantas',    15000.00, 'Cambio de llanta trasera'),
(6, 10, '2026-08-24', 'Preventivo', 10000.00, 'Revision general');
SET IDENTITY_INSERT dbo.Mantenimientos OFF;
GO

SET IDENTITY_INSERT dbo.Empleados ON;
INSERT INTO dbo.Empleados (EmpleadoID, Nombre, Puesto, SupervisorID)
VALUES
(1, 'Laura Brenes',   'Gerente de Operaciones', NULL),
(2, 'Marco Salas',    'Coordinador Tecnico',    1),
(3, 'Natalia Campos', 'Coordinadora Servicio',  1),
(4, 'Oscar Vargas',   'Tecnico',                 2),
(5, 'Paula Chaves',   'Tecnica',                 2),
(6, 'Ricardo Soto',   'Agente de Servicio',      3),
(7, 'Sofia Mendez',   'Agente de Servicio',      3);
SET IDENTITY_INSERT dbo.Empleados OFF;
GO

SELECT COUNT(*) AS TotalClientes       FROM dbo.Clientes;        -- 8
SELECT COUNT(*) AS TotalEstaciones     FROM dbo.Estaciones;      -- 7
SELECT COUNT(*) AS TotalVehiculos      FROM dbo.Vehiculos;       -- 10
SELECT COUNT(*) AS TotalViajes         FROM dbo.Viajes;          -- 13
SELECT COUNT(*) AS TotalMantenimientos FROM dbo.Mantenimientos;  -- 6
SELECT COUNT(*) AS TotalEmpleados      FROM dbo.Empleados;       -- 7
GO

PRINT 'Base de datos EcoMovilidadCR creada y cargada correctamente.';
GO

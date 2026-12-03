// Chuletas de R, SQL y Python para los cursos de la carrera (sección «R, SQL y Python» de la portada).
// Cada ficha: título, cursos donde se usa y el código. Para agregar una, copie una ficha y cámbiela.
window.CHULETAS = {
  R: {
    nombre: "R",
    icono: "📈",
    intro: "Lo que más se usa en los cursos de la carrera. Pegue el código en RStudio o en un chunk de R Markdown.",
    formatos: ["r", "rmd", "qmd"],
    fichas: [
      {
        titulo: "Descriptivas", cursos: "AED · Inferencia",
        codigo: `datos <- read.csv("datos.csv")
summary(datos$nota)            # mínimo, cuartiles, media, máximo
mean(datos$nota); sd(datos$nota); var(datos$nota)
quantile(datos$nota, c(.1, .5, .9))
table(datos$carrera)           # frecuencias
prop.table(table(datos$carrera))
tapply(datos$nota, datos$grupo, mean)   # media por grupo`,
      },
      {
        titulo: "Distribuciones", cursos: "Probabilísticos I y II",
        codigo: `# d = densidad, p = acumulada, q = cuantil, r = aleatorios
pnorm(1.96)                    # P(Z ≤ 1.96) = 0.975
qnorm(0.975)                   # 1.959964
pt(2.1, df = 15, lower.tail = FALSE)   # P(T > 2.1)
qt(0.975, df = 15)             # valor crítico t
pf(3.2, df1 = 2, df2 = 27, lower.tail = FALSE)
qchisq(0.95, df = 4)           # 9.487729
dbinom(3, size = 10, prob = 0.3)
ppois(2, lambda = 4)           # P(X ≤ 2)
pexp(1, rate = 0.5)`,
      },
      {
        titulo: "Pruebas de hipótesis", cursos: "Inferencia",
        codigo: `t.test(x, mu = 70)                       # una media
t.test(nota ~ grupo, data = datos)       # dos medias (Welch)
t.test(antes, despues, paired = TRUE)    # pareadas
var.test(nota ~ grupo, data = datos)     # F para varianzas
prop.test(x = 45, n = 120, p = 0.5)      # una proporción
chisq.test(table(datos$sexo, datos$aprobo))  # independencia
shapiro.test(datos$nota)                 # normalidad
wilcox.test(nota ~ grupo, data = datos)  # no paramétrica`,
      },
      {
        titulo: "ANOVA", cursos: "Diseño de experimentos",
        codigo: `datos$trat <- factor(datos$trat)
mod <- aov(y ~ trat, data = datos)       # un factor
summary(mod)
TukeyHSD(mod)                            # comparaciones múltiples
mod2 <- aov(y ~ trat * bloque, data = datos)   # dos factores con interacción
plot(mod, which = 1:2)                   # residuos
bartlett.test(y ~ trat, data = datos)    # homocedasticidad`,
      },
      {
        titulo: "Regresión", cursos: "Regresión · Modelos lineales",
        codigo: `mod <- lm(y ~ x1 + x2, data = datos)
summary(mod)                   # coeficientes, R², prueba F
confint(mod)                   # IC de los betas
anova(mod)
predict(mod, newdata = data.frame(x1 = 3, x2 = 5), interval = "prediction")
par(mfrow = c(2, 2)); plot(mod)          # diagnósticos
car::vif(mod)                  # multicolinealidad
glm(aprobo ~ horas, family = binomial, data = datos)   # logística`,
      },
      {
        titulo: "Gráficos con ggplot2", cursos: "AED · Todos",
        codigo: `library(ggplot2)
ggplot(datos, aes(x = nota)) + geom_histogram(bins = 20)
ggplot(datos, aes(x = grupo, y = nota)) + geom_boxplot()
ggplot(datos, aes(x = horas, y = nota)) +
  geom_point() + geom_smooth(method = "lm") +
  labs(title = "Nota según horas de estudio", x = "Horas", y = "Nota")`,
      },
    ],
  },
  SQL: {
    nombre: "SQL",
    icono: "🗄️",
    intro: "Consultas típicas para el curso de bases de datos. Funcionan en PostgreSQL; casi todas, también en MySQL y SQLite.",
    formatos: ["sql"],
    fichas: [
      {
        titulo: "Seleccionar y filtrar", cursos: "Bases de datos",
        codigo: `SELECT carne, nombre, nota
FROM estudiantes
WHERE carrera = 'Estadística'
  AND nota >= 7
ORDER BY nota DESC
LIMIT 10;`,
      },
      {
        titulo: "Resúmenes por grupo", cursos: "Bases de datos",
        codigo: `SELECT curso,
       COUNT(*)            AS n,
       AVG(nota)           AS media,
       STDDEV_SAMP(nota)   AS desviacion,
       MIN(nota), MAX(nota)
FROM matriculas
GROUP BY curso
HAVING COUNT(*) >= 5          -- filtra grupos, no filas
ORDER BY media DESC;`,
      },
      {
        titulo: "Unir tablas (JOIN)", cursos: "Bases de datos",
        codigo: `SELECT e.nombre, c.nombre AS curso, m.nota
FROM matriculas m
JOIN estudiantes e ON e.carne = m.carne
LEFT JOIN cursos c ON c.sigla = m.sigla;   -- LEFT: deja filas sin pareja`,
      },
      {
        titulo: "Subconsultas y WITH", cursos: "Bases de datos",
        codigo: `WITH promedios AS (
  SELECT carne, AVG(nota) AS promedio
  FROM matriculas
  GROUP BY carne
)
SELECT *
FROM promedios
WHERE promedio > (SELECT AVG(nota) FROM matriculas);`,
      },
      {
        titulo: "Funciones de ventana", cursos: "Bases de datos",
        codigo: `SELECT carne, curso, nota,
       RANK()    OVER (PARTITION BY curso ORDER BY nota DESC) AS puesto,
       AVG(nota) OVER (PARTITION BY curso)                    AS media_curso,
       nota - AVG(nota) OVER (PARTITION BY curso)             AS desvio
FROM matriculas;`,
      },
      {
        titulo: "Percentiles y mediana", cursos: "Bases de datos",
        codigo: `-- PostgreSQL
SELECT curso,
       PERCENTILE_CONT(0.5)  WITHIN GROUP (ORDER BY nota) AS mediana,
       PERCENTILE_CONT(0.25) WITHIN GROUP (ORDER BY nota) AS q1,
       PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY nota) AS q3
FROM matriculas
GROUP BY curso;`,
      },
    ],
  },
  Python: {
    nombre: "Python",
    icono: "🐍",
    intro: "Equivalentes en Python con pandas, SciPy y statsmodels. Sirven en Jupyter, Colab o VS Code.",
    formatos: ["py", "ipynb"],
    fichas: [
      {
        titulo: "Descriptivas con pandas", cursos: "AED · Programación",
        codigo: `import pandas as pd
datos = pd.read_csv("datos.csv")
datos["nota"].describe()                 # n, media, sd, cuartiles
datos["carrera"].value_counts(normalize=True)
datos.groupby("grupo")["nota"].agg(["count", "mean", "std"])
pd.crosstab(datos["sexo"], datos["aprobo"], margins=True)`,
      },
      {
        titulo: "Distribuciones (scipy.stats)", cursos: "Probabilísticos I y II",
        codigo: `from scipy import stats
stats.norm.cdf(1.96)            # 0.975
stats.norm.ppf(0.975)           # 1.959964
stats.t.sf(2.1, df=15)          # P(T > 2.1)
stats.t.ppf(0.975, df=15)       # valor crítico t
stats.f.sf(3.2, dfn=2, dfd=27)
stats.chi2.ppf(0.95, df=4)      # 9.487729
stats.binom.pmf(3, n=10, p=0.3)
stats.poisson.cdf(2, mu=4)`,
      },
      {
        titulo: "Pruebas de hipótesis", cursos: "Inferencia",
        codigo: `from scipy import stats
stats.ttest_1samp(x, popmean=70)
stats.ttest_ind(a, b, equal_var=False)   # Welch
stats.ttest_rel(antes, despues)          # pareadas
stats.chi2_contingency(pd.crosstab(datos.sexo, datos.aprobo))
stats.shapiro(datos["nota"])
stats.mannwhitneyu(a, b)`,
      },
      {
        titulo: "ANOVA", cursos: "Diseño de experimentos",
        codigo: `import statsmodels.api as sm
import statsmodels.formula.api as smf
from statsmodels.stats.multicomp import pairwise_tukeyhsd

mod = smf.ols("y ~ C(trat)", data=datos).fit()
sm.stats.anova_lm(mod, typ=2)
print(pairwise_tukeyhsd(datos["y"], datos["trat"]))`,
      },
      {
        titulo: "Regresión", cursos: "Regresión · Modelos lineales",
        codigo: `import statsmodels.formula.api as smf
mod = smf.ols("y ~ x1 + x2", data=datos).fit()
print(mod.summary())            # betas, R², prueba F
mod.conf_int()                  # IC de los betas
mod.get_prediction(nuevos).summary_frame(alpha=0.05)
logit = smf.logit("aprobo ~ horas", data=datos).fit()   # logística`,
      },
      {
        titulo: "Gráficos", cursos: "AED · Todos",
        codigo: `import matplotlib.pyplot as plt
import seaborn as sns
sns.histplot(datos, x="nota", bins=20)
sns.boxplot(datos, x="grupo", y="nota")
sns.regplot(datos, x="horas", y="nota")   # dispersión + recta
plt.title("Nota según horas de estudio")
plt.show()`,
      },
    ],
  },
};

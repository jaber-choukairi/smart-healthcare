FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /build
COPY . .
RUN mvn -q -pl services/graphql-dashboard -am package -DskipTests

FROM eclipse-temurin:17-jre
COPY --from=build /build/services/graphql-dashboard/target/*.jar /app.jar
ENTRYPOINT ["java","-jar","/app.jar"]
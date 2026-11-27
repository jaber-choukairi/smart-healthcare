FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /build
COPY . .
RUN mvn -q -pl iot-simulator -am package -DskipTests

FROM eclipse-temurin:17-jre
COPY --from=build /build/iot-simulator/target/*.jar /app.jar
ENTRYPOINT ["java","-jar","/app.jar"]
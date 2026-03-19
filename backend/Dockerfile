# 1. 构建阶段：在镜像内用 Maven 打包
FROM maven:3.9-eclipse-temurin-21-alpine AS builder
WORKDIR /build
COPY pom.xml .
RUN mvn dependency:go-offline -B -q || true
COPY src ./src
RUN mvn package -DskipTests -B -q

# 2. 运行阶段
FROM eclipse-temurin:21-jdk-alpine
LABEL maintainer="CDUTVisitor"
WORKDIR /app
VOLUME /tmp
COPY --from=builder /build/target/*.jar app.jar
EXPOSE 8081
ENTRYPOINT ["java", "-Djava.security.egd=file:/dev/./urandom", "-Duser.timezone=Asia/Shanghai", "-jar", "app.jar"]
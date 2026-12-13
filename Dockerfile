FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN chmod 755 /app && mkdir /app/data && chown 10001:10001 /app/data
COPY --chmod=0444 backend/target/codekarke-backend-0.1.0.jar /app/server.jar
USER 10001:10001
ENV HOST=0.0.0.0 SPRING_PROFILES_ACTIVE=production
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 CMD wget -Y off -qO- http://127.0.0.1:8080/healthz || exit 1
ENTRYPOINT ["java","-jar","/app/server.jar"]

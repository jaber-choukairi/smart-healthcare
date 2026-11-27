package tn.enicarthage.soc.grpc.config;

import java.io.IOException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import io.grpc.Server;
import io.grpc.ServerBuilder;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import tn.enicarthage.soc.grpc.service.TelemetrieGrpcService;

@Component
public class GrpcServerRunner {

    private static final Logger log = LoggerFactory.getLogger(GrpcServerRunner.class);

    private final TelemetrieGrpcService service;

    @Value("${grpc.server.port:9090}")
    private int port;

    private Server server;

    public GrpcServerRunner(TelemetrieGrpcService service) {
        this.service = service;
    }

    @PostConstruct
    public void start() throws IOException {
        server = ServerBuilder.forPort(port)
                .addService(service)
                .build()
                .start();
        log.info("Serveur gRPC démarré sur le port {}", port);
    }

    @PreDestroy
    public void stop() {
        if (server != null) {
            server.shutdown();
        }
    }
}
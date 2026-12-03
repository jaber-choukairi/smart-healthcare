package tn.enicarthage.soc.gateway.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.route.RouteLocator;
import org.springframework.cloud.gateway.route.builder.RouteLocatorBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RoutesConfig {

    @Bean
    public RouteLocator routes(RouteLocatorBuilder builder,
                               @Value("${gateway.soap-url:http://localhost:8081}") String soapUrl,
                               @Value("${gateway.rest-url:http://localhost:8082}") String restUrl,
                               @Value("${gateway.graphql-url:http://localhost:8083}") String graphqlUrl,
                               @Value("${gateway.orchestrator-url:http://localhost:8085}") String orchestratorUrl) {

        return builder.routes()

                // Service REST : portail patient et rendez-vous
                .route("rest-portail-patient", r -> r
                        .path("/api/rendez-vous/**", "/api/creneaux/**", "/api/medecins/**",
                                "/api/urgences/**", "/api/patients/**")
                        .uri(restUrl))

                // Orchestrateur : fiches d'intervention, flux SSE, simulation d'alerte
                .route("orchestrateur", r -> r
                        .path("/api/interventions/**", "/api/workflow/**")
                        .uri(orchestratorUrl))

                // Service GraphQL : endpoint et interface de test
                .route("graphql-dashboard", r -> r
                        .path("/graphql/**", "/graphiql/**")
                        .uri(graphqlUrl))

                // Service SOAP : on garde l'en-tête Host d'origine pour que le WSDL
                // annonce l'adresse de la Gateway et non celle du service interne
                .route("soap-dossier-patient", r -> r
                        .path("/ws/**")
                        .filters(f -> f.preserveHostHeader())
                        .uri(soapUrl))

                .build();
    }
}
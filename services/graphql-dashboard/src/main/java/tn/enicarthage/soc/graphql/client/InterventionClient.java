package tn.enicarthage.soc.graphql.client;

import java.util.List;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

import tn.enicarthage.soc.graphql.model.FicheIntervention;

@Component
public class InterventionClient {

    private static final Logger log = LoggerFactory.getLogger(InterventionClient.class);

    private final RestClient client;

    public InterventionClient(RestClient.Builder builder,
                              @Value("${dashboard.orchestrator-url:http://localhost:8085}") String url) {
        this.client = builder.baseUrl(url).build();
    }

    // L'orchestrateur renvoie les fiches de la plus récente à la plus ancienne
    public List<FicheIntervention> lister() {
        log.info("Appel REST orchestrateur : GET /api/interventions");
        List<FicheIntervention> fiches = client.get()
                .uri("/api/interventions")
                .retrieve()
                .body(new ParameterizedTypeReference<List<FicheIntervention>>() {
                });
        return fiches != null ? fiches : List.of();
    }

    public Optional<FicheIntervention> trouver(String id) {
        log.info("Appel REST orchestrateur : GET /api/interventions/{}", id);
        try {
            return Optional.ofNullable(client.get()
                    .uri("/api/interventions/{id}", id)
                    .retrieve()
                    .body(FicheIntervention.class));
        } catch (HttpClientErrorException.NotFound e) {
            return Optional.empty();
        }
    }
}
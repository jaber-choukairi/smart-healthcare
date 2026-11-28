package tn.enicarthage.soc.orchestrator.client;

import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class RestPortailClient {

    public record RendezVousDto(String id, String medecinId, String date, String heure, String statut, String type) {
    }

    public record UrgenceReponse(RendezVousDto rendezVous, boolean ambulanceDeclenchee, String referenceAmbulance) {
    }

    public record UrgenceRequete(String patientId, String motif, boolean ambulance) {
    }

    private final RestClient client;

    public RestPortailClient(RestClient restPortailRestClient) {
        this.client = restPortailRestClient;
    }

    public UrgenceReponse declencherUrgence(String patientId, String motif, boolean ambulance) {
        return client.post()
                .uri("/api/urgences")
                .contentType(MediaType.APPLICATION_JSON)
                .body(new UrgenceRequete(patientId, motif, ambulance))
                .retrieve()
                .body(UrgenceReponse.class);
    }
}
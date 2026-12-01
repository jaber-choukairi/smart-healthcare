package tn.enicarthage.soc.graphql.client;

import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

import tn.enicarthage.soc.graphql.model.Contact;

@Component
public class PortailClient {

    private static final Logger log = LoggerFactory.getLogger(PortailClient.class);

    private final RestClient client;

    public PortailClient(RestClient.Builder builder,
                         @Value("${dashboard.rest-url:http://localhost:8082}") String url) {
        this.client = builder.baseUrl(url).build();
    }

    public Optional<Contact> contact(String patientId) {
        log.info("Appel REST portail : GET /api/patients/{}", patientId);
        try {
            return Optional.ofNullable(client.get()
                    .uri("/api/patients/{id}", patientId)
                    .retrieve()
                    .body(Contact.class));
        } catch (HttpClientErrorException.NotFound e) {
            return Optional.empty(); // patient inconnu du portail
        }
    }
}
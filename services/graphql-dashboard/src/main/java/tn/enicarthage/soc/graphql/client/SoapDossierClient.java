package tn.enicarthage.soc.graphql.client;

import java.util.Comparator;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.ws.client.core.WebServiceTemplate;
import org.springframework.ws.soap.client.SoapFaultClientException;

import tn.enicarthage.soc.graphql.model.ActeSoin;
import tn.enicarthage.soc.graphql.soapclient.ConsulterHistoriqueRequest;
import tn.enicarthage.soc.graphql.soapclient.ConsulterHistoriqueResponse;

@Component
public class SoapDossierClient {

    private static final Logger log = LoggerFactory.getLogger(SoapDossierClient.class);

    private final WebServiceTemplate template;

    public SoapDossierClient(WebServiceTemplate template) {
        this.template = template;
    }

    // Du plus récent au plus ancien
    public List<ActeSoin> consulterHistorique(String patientId) {
        log.info("Appel SOAP : consulterHistorique({})", patientId);
        ConsulterHistoriqueRequest request = new ConsulterHistoriqueRequest();
        request.setPatientId(patientId);
        try {
            ConsulterHistoriqueResponse response =
                    (ConsulterHistoriqueResponse) template.marshalSendAndReceive(request);
            return response.getActes().stream()
                    .map(a -> new ActeSoin(a.getFeuilleId(), a.getDateEmission(), a.getCodeActe(),
                            a.getLibelle(), a.getMedecinId(),
                            a.getMontantTotal().doubleValue(), a.getTauxRemboursement(),
                            a.getMontantRembourse().doubleValue()))
                    .sorted(Comparator.comparing(ActeSoin::dateEmission).reversed())
                    .toList();
        } catch (SoapFaultClientException e) {
            // patient inconnu du dossier SOAP : on renvoie un historique vide
            log.warn("SOAP Fault : {}", e.getMessage());
            return List.of();
        }
    }
}
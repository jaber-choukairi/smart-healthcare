package tn.enicarthage.soc.orchestrator.client;

import org.springframework.stereotype.Component;
import org.springframework.ws.client.core.WebServiceTemplate;

import tn.enicarthage.soc.orchestrator.soapclient.VerifierDroitsCNAMRequest;
import tn.enicarthage.soc.orchestrator.soapclient.VerifierDroitsCNAMResponse;

@Component
public class SoapDossierClient {

    public record Couverture(boolean droitsOuverts, int tauxRemboursement, String regime, String motif) {
    }

    private final WebServiceTemplate template;

    public SoapDossierClient(WebServiceTemplate template) {
        this.template = template;
    }

    public Couverture verifierDroits(String patientId, String numCnam, String codeActe) {
        VerifierDroitsCNAMRequest request = new VerifierDroitsCNAMRequest();
        request.setPatientId(patientId);
        request.setNumCnam(numCnam);
        request.setCodeActe(codeActe);

        VerifierDroitsCNAMResponse response = (VerifierDroitsCNAMResponse) template.marshalSendAndReceive(request);

        return new Couverture(response.isDroitsOuverts(), response.getTauxRemboursement(),
                response.getRegime(), response.getMotif());
    }
}
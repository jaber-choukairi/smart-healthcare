package tn.enicarthage.soc.grpc.service;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import io.grpc.stub.ServerCallStreamObserver;
import tn.enicarthage.soc.telemetrie.proto.Alerte;

@Component
public class AlerteBroadcaster {

    private static final Logger log = LoggerFactory.getLogger(AlerteBroadcaster.class);

    private record Abonne(String patientId, ServerCallStreamObserver<Alerte> observer) {}

    private final List<Abonne> abonnes = new CopyOnWriteArrayList<>();

    public void abonner(String patientId, ServerCallStreamObserver<Alerte> observer) {
        Abonne abonne = new Abonne(patientId, observer);
        abonnes.add(abonne);
        // quand le client se déconnecte, on le retire de la liste
        observer.setOnCancelHandler(() -> {
            abonnes.remove(abonne);
            log.info("Abonné déconnecté (filtre patient : '{}')", patientId);
        });
        log.info("Nouvel abonné aux alertes (filtre patient : '{}')", patientId);
    }

    public void publier(Alerte alerte) {
        for (Abonne abonne : abonnes) {
            boolean concerne = abonne.patientId().isBlank()
                    || abonne.patientId().equals(alerte.getPatientId());
            if (!concerne) {
                continue;
            }
            try {
                synchronized (abonne.observer()) {
                    abonne.observer().onNext(alerte);
                }
            } catch (RuntimeException e) {
                abonnes.remove(abonne);
            }
        }
    }
}
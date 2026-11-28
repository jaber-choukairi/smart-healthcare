package tn.enicarthage.soc.orchestrator.grpc;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import io.grpc.ManagedChannel;
import io.grpc.ManagedChannelBuilder;
import io.grpc.stub.StreamObserver;
import jakarta.annotation.PreDestroy;
import tn.enicarthage.soc.orchestrator.workflow.WorkflowAlerteMedicale;
import tn.enicarthage.soc.telemetrie.proto.AbonnementRequest;
import tn.enicarthage.soc.telemetrie.proto.Alerte;
import tn.enicarthage.soc.telemetrie.proto.TelemetrieServiceGrpc;

@Component
public class TelemetrieSubscriber {

    private static final Logger log = LoggerFactory.getLogger(TelemetrieSubscriber.class);

    private final WorkflowAlerteMedicale workflow;
    private final String cible;

    private final ExecutorService traitement = Executors.newSingleThreadExecutor();
    private final ScheduledExecutorService planificateur = Executors.newSingleThreadScheduledExecutor();

    private volatile ManagedChannel canal;
    private volatile boolean actif = true;

    public TelemetrieSubscriber(WorkflowAlerteMedicale workflow,
                                @Value("${orchestrator.grpc-target:localhost:9090}") String cible) {
        this.workflow = workflow;
        this.cible = cible;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void demarrer() {
        connecter();
    }

    private void connecter() {
        if (!actif) {
            return;
        }
        log.info("Abonnement aux alertes du service de télémétrie ({}) ...", cible);
        canal = ManagedChannelBuilder.forTarget(cible).usePlaintext().build();

        // AbonnementRequest vide = alertes de tous les patients
        TelemetrieServiceGrpc.newStub(canal).souscrireAlertes(
                AbonnementRequest.getDefaultInstance(),
                new StreamObserver<Alerte>() {
                    @Override
                    public void onNext(Alerte alerte) {
                        log.info("Alerte reçue : {} {} patient={}",
                                alerte.getGravite(), alerte.getType(), alerte.getPatientId());
                        traitement.submit(() -> {
                            try {
                                workflow.traiterAlerteRecue(alerte);
                            } catch (RuntimeException e) {
                                log.error("Erreur dans le workflow : {}", e.getMessage(), e);
                            }
                        });
                    }

                    @Override
                    public void onError(Throwable t) {
                        log.warn("Abonnement interrompu : {}", t.getMessage());
                        reconnecter();
                    }

                    @Override
                    public void onCompleted() {
                        log.info("Flux d'alertes terminé par le serveur");
                        reconnecter();
                    }
                });
    }

    private void reconnecter() {
        if (!actif) {
            return;
        }
        ManagedChannel ancien = canal;
        if (ancien != null) {
            ancien.shutdownNow();
        }
        planificateur.schedule(this::connecter, 3, TimeUnit.SECONDS);
    }

    @PreDestroy
    public void arreter() {
        actif = false;
        if (canal != null) {
            canal.shutdownNow();
        }
        planificateur.shutdownNow();
        traitement.shutdownNow();
    }
}